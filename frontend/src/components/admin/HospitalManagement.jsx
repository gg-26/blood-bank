import { useEffect, useState } from 'react';
import api from '../../services/api';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png'
});

const toNum = (v) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

function RecenterMap({ lat, lon }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lon != null) {
      map.setView([lat, lon], map.getZoom() < 12 ? 13 : map.getZoom());
    }
  }, [lat, lon, map]);
  return null;
}

function ClickLocationPicker({ onPick }) {
  useMapEvents({
    click: (e) => {
      onPick({
        latitude: String(Number.parseFloat(e.latlng.lat.toFixed(6))),
        longitude: String(Number.parseFloat(e.latlng.lng.toFixed(6)))
      });
    }
  });
  return null;
}

const HospitalManagement = () => {
  const [hospitals, setHospitals] = useState([]);
  const [networks, setNetworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [selectedHospitalId, setSelectedHospitalId] = useState(null);

  const load = async () => {
    setLoading(true);
    setErr('');
    try {
      const [hRes, nRes] = await Promise.all([
        api.get('/networks/hospitals'),
        api.get('/networks/list')
      ]);
      const rows = (hRes.data.hospitals || []).map((h) => ({
        ...h,
        editAddress: h.address || '',
        editNetworkId: h.network_id || '',
        editLatitude: h.latitude != null ? String(h.latitude) : '',
        editLongitude: h.longitude != null ? String(h.longitude) : ''
      }));
      setHospitals(rows);
      setNetworks(nRes.data.networks || []);
      if (!selectedHospitalId && rows.length > 0) {
        setSelectedHospitalId(rows[0].hospital_id);
      }
    } catch (e) {
      console.error(e);
      setErr('Failed to load hospitals/networks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateLocal = (hospitalId, patch) => {
    setHospitals((prev) =>
      prev.map((h) => (h.hospital_id === hospitalId ? { ...h, ...patch } : h))
    );
  };

  const saveHospital = async (hospital) => {
    setSavingId(hospital.hospital_id);
    setMsg('');
    setErr('');
    try {
      await api.put(`/networks/hospitals/${hospital.hospital_id}`, {
        address: hospital.editAddress,
        network_id: hospital.editNetworkId || null,
        latitude: hospital.editLatitude,
        longitude: hospital.editLongitude
      });
      setMsg(`Updated ${hospital.hospital_name}`);
      await load();
    } catch (e) {
      console.error(e);
      setErr(e?.response?.data?.error || 'Failed to update hospital');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-white shadow rounded-xl border border-slate-100 p-6 mt-6">
        <div className="h-6 w-72 rounded skeleton mb-4" />
        <div className="h-12 rounded-lg skeleton mb-2" />
        <div className="h-12 rounded-lg skeleton mb-2" />
        <p className="text-sm text-slate-500 mt-2">Loading hospital management...</p>
      </div>
    );
  }

  const selected = hospitals.find((h) => h.hospital_id === selectedHospitalId) || hospitals[0];
  const selectedLat = toNum(selected?.editLatitude);
  const selectedLon = toNum(selected?.editLongitude);
  const mapCenter = selectedLat != null && selectedLon != null ? [selectedLat, selectedLon] : [30.3165, 78.0322];
  const allWithCoords = hospitals
    .map((h) => ({
      ...h,
      lat: toNum(h.editLatitude),
      lon: toNum(h.editLongitude)
    }))
    .filter((h) => h.lat != null && h.lon != null);

  return (
    <div className="bg-white shadow rounded-xl border border-slate-100 p-6 mt-6 card-hover">
      <h2 className="text-xl font-semibold mb-2">Hospital Network & Address Management</h2>
      <p className="text-sm text-gray-600 mb-4">
        Assign hospitals to a network, update addresses, and set location by clicking on the map.
      </p>

      {msg && <div className="mb-3 p-2 bg-green-100 border border-green-300 text-green-800 rounded-lg text-sm">{msg}</div>}
      {err && <div className="mb-3 p-2 bg-red-100 border border-red-300 text-red-800 rounded-lg text-sm">{err}</div>}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Hospital</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Latitude</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Longitude</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Network</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {hospitals.map((h) => (
              <tr
                key={h.hospital_id}
                className={h.hospital_id === selectedHospitalId ? 'bg-blue-50' : ''}
              >
                <td className="px-4 py-3 text-sm text-gray-900">
                  <button
                    type="button"
                    className="text-left underline text-primary-700"
                    onClick={() => setSelectedHospitalId(h.hospital_id)}
                  >
                    {h.hospital_name}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <input
                    value={h.editAddress}
                    onChange={(e) => updateLocal(h.hospital_id, { editAddress: e.target.value })}
                    className="w-full rounded-lg border-gray-300 shadow-sm text-sm"
                    placeholder="Hospital address"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    value={h.editLatitude}
                    onChange={(e) => updateLocal(h.hospital_id, { editLatitude: e.target.value })}
                    className="w-36 rounded-lg border-gray-300 shadow-sm text-sm"
                    placeholder="30.3165"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    value={h.editLongitude}
                    onChange={(e) => updateLocal(h.hospital_id, { editLongitude: e.target.value })}
                    className="w-36 rounded-lg border-gray-300 shadow-sm text-sm"
                    placeholder="78.0322"
                  />
                </td>
                <td className="px-4 py-3">
                  <select
                    value={h.editNetworkId}
                    onChange={(e) => updateLocal(h.hospital_id, { editNetworkId: e.target.value })}
                    className="w-full rounded-lg border-gray-300 shadow-sm text-sm"
                  >
                    <option value="">No network</option>
                    {networks.map((n) => (
                      <option key={n.network_id} value={n.network_id}>
                        {n.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => saveHospital(h)}
                    disabled={savingId === h.hospital_id}
                    className="px-3 py-1 rounded-lg bg-primary-600 text-white text-sm hover:bg-primary-700 disabled:opacity-60"
                  >
                    {savingId === h.hospital_id ? 'Saving...' : 'Save'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-gray-800 mb-1">
            Hospital location map - {selected.hospital_name}
          </h3>
          <p className="text-xs text-gray-600 mb-2">
            Click anywhere on the map to set the selected hospital&apos;s location.
          </p>
          <div className="h-72 rounded-lg overflow-hidden border border-gray-200 z-0">
            <MapContainer center={mapCenter} zoom={12} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <RecenterMap lat={selectedLat} lon={selectedLon} />
              <ClickLocationPicker
                onPick={({ latitude, longitude }) =>
                  updateLocal(selected.hospital_id, {
                    editLatitude: latitude,
                    editLongitude: longitude
                  })
                }
              />
              {allWithCoords.map((h) => (
                <Marker key={h.hospital_id} position={[h.lat, h.lon]}>
                  <Popup>
                    <div className="text-sm">
                      <p className="font-medium">{h.hospital_name}</p>
                      <p>{h.editAddress || 'No address set'}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalManagement;
