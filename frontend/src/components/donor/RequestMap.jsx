import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMapEvents, CircleMarker } from 'react-leaflet';
import { useEffect, useState } from 'react';
import L from 'leaflet';
import api from '../../services/api';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const campIcon = L.divIcon({
  className: 'camp-div-icon',
  html:
    '<div style="min-width:52px;padding:3px 8px;border-radius:6px;background:#16a34a;border:2px solid #fff;box-shadow:0 1px 4px #0004;color:#fff;font-size:11px;font-weight:800;letter-spacing:0.05em;text-align:center;white-space:nowrap">CAMP</div>',
  iconSize: [56, 26],
  iconAnchor: [28, 26]
});

const networkIcon = L.divIcon({
  className: 'network-div-icon',
  html: '<div style="width:16px;height:16px;border-radius:50%;background:#2563eb;border:2px solid #fff;box-shadow:0 0 2px #0008"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

const RequestMap = ({ requests, user, onLocationUpdate, campDrives = [], network = null }) => {
  const [mapCenter, setMapCenter] = useState([28.6139, 77.2090]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.latitude && user?.longitude) {
      setMapCenter([parseFloat(user.latitude), parseFloat(user.longitude)]);
    }
  }, [user]);

  const handleUpdateLocation = async (lat, lon) => {
    setSaving(true);
    setError('');
    try {
      await api.put('/users/profile', {
        latitude: lat,
        longitude: lon
      });
      onLocationUpdate?.({ latitude: lat, longitude: lon });
      setMapCenter([lat, lon]);
    } catch (e) {
      console.error('Failed to update location', e);
      setError('Failed to save location. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const LocationSelector = () => {
    useMapEvents({
      click: (e) => {
        const lat = parseFloat(e.latlng.lat.toFixed(6));
        const lon = parseFloat(e.latlng.lng.toFixed(6));
        handleUpdateLocation(lat, lon);
      }
    });
    return null;
  };

  const members = network?.members || [];
  const storageSites = network?.storage_sites || [];

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h2 className="text-xl font-semibold">Map: Requests, Network, and Camps</h2>
      <p className="text-sm text-gray-600 mt-1 mb-2">
        <span className="font-medium text-gray-800">Camp drives</span> show as green <span className="text-green-700 font-semibold">CAMP</span> labels at the
        exact camp coordinates. The list below matches those pins.
      </p>
      <p className="text-sm text-gray-600 mb-2">
        Click the map to set your location. Red pins: blood requests; blue: partner hospitals; light blue circles: storage
        sites.
      </p>
      <div className="h-96 rounded-lg overflow-hidden">
        <MapContainer center={mapCenter} zoom={10} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          <LocationSelector />
          {user?.latitude && user?.longitude && (
            <Marker position={[parseFloat(user.latitude), parseFloat(user.longitude)]}>
              <Popup>Your location</Popup>
            </Marker>
          )}
          {requests.map((request) => {
            if (request.hospital?.latitude && request.hospital?.longitude) {
              return (
                <Marker
                  key={request.request_id}
                  position={[parseFloat(request.hospital.latitude), parseFloat(request.hospital.longitude)]}
                >
                  <Popup>
                    <div>
                      <p>
                        <strong>Hospital:</strong> {request.hospital?.name || 'Unknown'}
                      </p>
                      <p>
                        <strong>Blood type:</strong> {request.blood_type_needed}
                      </p>
                      <p>
                        <strong>Need:</strong> {request.units_fulfilled || 0}/{request.units_required} units
                        {request.units_remaining != null
                          ? ` (${request.units_remaining} remaining)`
                          : ''}
                      </p>
                      <p>
                        <strong>Urgency:</strong>{' '}
                        <span
                          className={`font-semibold ${
                            request.urgency_level === 'critical'
                              ? 'text-red-600'
                              : request.urgency_level === 'high'
                                ? 'text-orange-600'
                                : 'text-gray-600'
                          }`}
                        >
                          {request.urgency_level}
                        </span>
                      </p>
                      {request.priority_score && (
                        <p>
                          <strong>Priority score:</strong> {Number(request.priority_score).toFixed(2)}
                        </p>
                      )}
                    </div>
                  </Popup>
                </Marker>
              );
            }
            return null;
          })}
          {campDrives
            .filter((c) => Number.isFinite(parseFloat(c.latitude)) && Number.isFinite(parseFloat(c.longitude)))
            .map((c) => {
            const label = c.name && c.name.length > 28 ? `${c.name.slice(0, 26)}…` : c.name || 'Camp drive';
            return (
              <Marker
                key={c.camp_id}
                position={[parseFloat(c.latitude), parseFloat(c.longitude)]}
                icon={campIcon}
              >
                <Tooltip direction="top" offset={[0, -24]} permanent opacity={1} className="!bg-green-800 !text-white !border-0 !shadow-md">
                  <span className="text-[11px] font-semibold">Camp: {label}</span>
                </Tooltip>
                <Popup>
                  <div className="text-sm min-w-[200px]">
                    <p className="font-semibold text-green-800 border-b border-green-200 pb-1 mb-1">Camp drive</p>
                    <p className="font-medium">{c.name}</p>
                    {c.address && <p className="text-gray-600">{c.address}</p>}
                    <p className="text-xs text-gray-500 mt-1">
                      <strong>Map location</strong> {Number(c.latitude).toFixed(5)}, {Number(c.longitude).toFixed(5)}
                    </p>
                    <p>
                      {c.start_at && new Date(c.start_at).toLocaleString()} –{' '}
                      {c.end_at && new Date(c.end_at).toLocaleString()}
                    </p>
                    {c.host && (
                      <p>
                        Host: {c.host.name}
                        {c.host.email && <span className="text-gray-600"> ({c.host.email})</span>}
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
          {members
            .filter((m) => m.latitude && m.longitude)
            .map((m) => (
              <Marker
                key={m.email || m.user_id}
                position={[parseFloat(m.latitude), parseFloat(m.longitude)]}
                icon={networkIcon}
              >
                <Popup>
                  <div className="text-sm">
                    <p className="font-medium text-blue-800">Network hospital</p>
                    <p>{m.name}</p>
                    <p className="text-xs text-gray-600">{m.email}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          {storageSites
            .filter((s) => Number.isFinite(parseFloat(s.latitude)) && Number.isFinite(parseFloat(s.longitude)))
            .map((s) => (
            <CircleMarker
              key={`s-${s.hospital_id}`}
              center={[parseFloat(s.latitude), parseFloat(s.longitude)]}
              radius={8}
              pathOptions={{ color: '#1d4ed8', fillColor: '#93c5fd', fillOpacity: 0.5 }}
            >
              <Popup>
                <div className="text-sm">
                  <p className="font-medium">Storage / bank site</p>
                  <p>{s.hospital_name}</p>
                  {s.address && <p className="text-xs">{s.address}</p>}
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
      {saving && (
        <div className="mt-2 p-2 bg-blue-100 border border-blue-400 text-blue-700 rounded text-sm">Saving location…</div>
      )}
      {error && (
        <div className="mt-2 p-2 bg-red-100 border border-red-400 text-red-700 rounded text-sm">{error}</div>
      )}
      {!saving && !error && user?.latitude && user?.longitude && (
        <div className="mt-2 p-2 bg-green-100 border border-green-400 text-green-700 rounded text-sm">
          Location saved. Click the map to update.
        </div>
      )}
      <div className="mt-4">
        <h3 className="text-lg font-semibold mb-1">Camp drives (green CAMP markers)</h3>
        {campDrives.length === 0 ? (
          <p className="text-gray-500 text-sm mb-4">No camp drives listed yet. Hospitals can add them from the hospital dashboard.</p>
        ) : (
          <ul className="text-sm space-y-1 mb-4 max-h-32 overflow-y-auto pr-1 border-b border-gray-100 pb-3">
            {campDrives.map((c) => (
              <li key={c.camp_id} className="flex flex-wrap gap-2 text-gray-700">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-green-600 shrink-0" aria-hidden />
                  <span className="font-medium text-green-800">{c.name}</span>
                </span>
                <span className="text-xs text-gray-500">
                  {c.latitude && c.longitude
                    ? `${Number(c.latitude).toFixed(4)}, ${Number(c.longitude).toFixed(4)}`
                    : ''}
                </span>
              </li>
            ))}
          </ul>
        )}

        <h3 className="text-lg font-semibold mb-2">Open blood requests (pending & partial)</h3>
        {requests.length === 0 ? (
          <p className="text-gray-500 text-sm">No open requests on the map.</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {requests.slice(0, 8).map((request) => (
              <div key={request.request_id} className="border rounded p-3 hover:bg-gray-50 text-sm">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-semibold">
                      {request.blood_type_needed} — need {request.units_remaining ?? request.units_required} of{' '}
                      {request.units_required} units
                    </p>
                    <p className="text-gray-600">{request.hospital?.name || 'Hospital'}</p>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-1 rounded text-xs font-semibold ${
                      request.urgency_level === 'critical'
                        ? 'bg-red-100 text-red-800'
                        : request.urgency_level === 'high'
                          ? 'bg-orange-100 text-orange-800'
                          : request.urgency_level === 'medium'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {request.urgency_level}
                  </span>
                </div>
                {request.priority_score && (
                  <p className="text-xs text-gray-500 mt-1">Priority: {Number(request.priority_score).toFixed(2)}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RequestMap;
