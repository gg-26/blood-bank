import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png'
});

const toNum = (v) => {
  const n = parseFloat(String(v), 10);
  return Number.isFinite(n) ? n : null;
};

function MapRecenter({ lat, lon }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lon != null) {
      const z = map.getZoom();
      map.setView([lat, lon], z < 11 ? 12 : z);
    }
  }, [lat, lon, map]);
  return null;
}

/**
 * Map to pick camp latitude/longitude by clicking. Values sync with parent form fields.
 */
const CampLocationPicker = ({ latitude, longitude, onLocationChange, defaultCenter }) => {
  const lat = toNum(latitude);
  const lon = toNum(longitude);
  const [mapCenter, setMapCenter] = useState(
    defaultCenter && defaultCenter[0] != null && defaultCenter[1] != null
      ? [defaultCenter[0], defaultCenter[1]]
      : [30.3165, 78.0322]
  );

  useEffect(() => {
    if (lat != null && lon != null) {
      setMapCenter([lat, lon]);
    } else if (defaultCenter && defaultCenter[0] != null && defaultCenter[1] != null) {
      setMapCenter([defaultCenter[0], defaultCenter[1]]);
    }
  }, [lat, lon, defaultCenter?.[0], defaultCenter?.[1]]);

  const hasMarker = useMemo(() => lat != null && lon != null, [lat, lon]);

  const ClickHandler = () => {
    useMapEvents({
      click: (e) => {
        const nextLat = parseFloat(e.latlng.lat.toFixed(6), 10);
        const nextLng = parseFloat(e.latlng.lng.toFixed(6), 10);
        onLocationChange({ latitude: String(nextLat), longitude: String(nextLng) });
      }
    });
    return null;
  };

  return (
    <div className="mt-1">
      <h3 className="text-sm font-semibold text-gray-800 mb-1">Camp location on the map</h3>
      <p className="text-xs text-gray-600 mb-1">Click the map to place the camp pin (or type latitude and longitude below).</p>
      <div className="h-56 rounded-lg overflow-hidden border border-gray-200 z-0">
        <MapContainer center={mapCenter} zoom={12} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          {lat != null && lon != null && <MapRecenter lat={lat} lon={lon} />}
          <ClickHandler />
          {hasMarker && (
            <Marker position={[lat, lon]}>
              <Popup>Camp location</Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
    </div>
  );
};

export default CampLocationPicker;
