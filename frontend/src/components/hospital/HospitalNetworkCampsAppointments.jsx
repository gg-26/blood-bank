import { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import CampLocationPicker from './CampLocationPicker';

function toNumber(v) {
  if (v == null || v === '') return null;
  const n = parseFloat(String(v), 10);
  return Number.isFinite(n) ? n : null;
}

const HospitalNetworkCampsAppointments = ({ user, onRefresh }) => {
  const [networkMine, setNetworkMine] = useState(null);
  const [camps, setCamps] = useState([]);
  const [campForm, setCampForm] = useState({
    name: '',
    address: '',
    latitude: user?.latitude || '30.3165',
    longitude: user?.longitude || '78.0322',
    start_at: '',
    end_at: '',
    max_donors: 50,
    notes: ''
  });
  const [slotForm, setSlotForm] = useState({ start_at: '', end_at: '', capacity: 3 });
  const [slots, setSlots] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [mine, c, s] = await Promise.all([
        api.get('/networks/mine'),
        api.get('/camps'),
        api.get('/appointments/slots', { params: { hospital_user_id: user?.user_id, from: '2000-01-01' } })
      ]);
      setNetworkMine(mine.data);
      setCamps(c.data.camps || []);
      setSlots(s.data.slots || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (user?.email) load();
  }, [user?.email]);

  const createCamp = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.post('/camps', {
        ...campForm,
        latitude: parseFloat(campForm.latitude, 10),
        longitude: parseFloat(campForm.longitude, 10),
        max_donors: campForm.max_donors ? parseInt(campForm.max_donors, 10) : null
      });
      setMessage('Camp created.');
      setCampForm((f) => ({ ...f, name: '', address: '', notes: '' }));
      load();
      onRefresh?.();
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to create camp');
    }
  };

  const createSlot = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.post('/appointments/slots', {
        start_at: slotForm.start_at,
        end_at: slotForm.end_at,
        capacity: parseInt(slotForm.capacity, 10) || 1
      });
      setMessage('Appointment slot created.');
      setSlotForm({ start_at: '', end_at: '', capacity: 3 });
      load();
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to create slot');
    }
  };

  const mapDefaultCenter = useMemo(
    () => [toNumber(user?.latitude) ?? 30.3165, toNumber(user?.longitude) ?? 78.0322],
    [user?.latitude, user?.longitude]
  );

  const delCamp = async (id) => {
    if (!window.confirm('Delete this camp?')) return;
    setError('');
    try {
      await api.delete(`/camps/${id}`);
      setMessage('Camp deleted.');
      load();
      onRefresh?.();
    } catch (e) {
      setError(e.response?.data?.error || 'Delete failed');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-2">Hospital Network</h2>
        {networkMine && !networkMine.network && (
          <p className="text-sm text-amber-800 bg-amber-50 p-2 rounded">
            {networkMine.message || 'Not linked to a network yet. Run the latest database migration/seed to assign a network_id.'}
          </p>
        )}
        {networkMine?.network && (
          <div className="text-sm space-y-2">
            <p>
              <strong>Network:</strong> {networkMine.network.name}
            </p>
            <p className="font-medium text-gray-700">Partner hospitals (same network)</p>
            <ul className="list-disc pl-4 text-gray-600">
              {(networkMine.members || []).map((m) => (
                <li key={m.email || m.user_id}>
                  {m.name} — {m.email}
                </li>
              ))}
            </ul>
            <p className="font-medium text-gray-700 mt-2">Storage / collection sites</p>
            <ul className="list-disc pl-4 text-gray-600">
              {(networkMine.storage_sites || []).map((s) => (
                <li key={s.hospital_id}>
                  {s.hospital_name} {s.address ? `— ${s.address}` : ''}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold">Create Camp Drive</h2>
        <p className="text-sm text-gray-600 mt-1 mb-3">
          Define when and where the camp runs. Pin the exact spot on the map so donors see a clear{' '}
          <span className="text-green-700 font-medium">CAMP</span> marker on their dashboard. Storage and partner
          hospitals stay separate from camp pins.
        </p>
        {message && <p className="text-sm text-green-700 mb-2">{message}</p>}
        {error && <p className="text-sm text-red-700 mb-2">{error}</p>}
        <form onSubmit={createCamp} className="space-y-2 text-sm">
          <input
            className="w-full border rounded px-2 py-1"
            placeholder="Camp name"
            value={campForm.name}
            onChange={(e) => setCampForm({ ...campForm, name: e.target.value })}
            required
          />
          <input
            className="w-full border rounded px-2 py-1"
            placeholder="Address"
            value={campForm.address}
            onChange={(e) => setCampForm({ ...campForm, address: e.target.value })}
          />
          <CampLocationPicker
            latitude={campForm.latitude}
            longitude={campForm.longitude}
            defaultCenter={mapDefaultCenter}
            onLocationChange={({ latitude: la, longitude: lo }) =>
              setCampForm((f) => ({ ...f, latitude: la, longitude: lo }))
            }
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              className="border rounded px-2 py-1"
              placeholder="Lat"
              value={campForm.latitude}
              onChange={(e) => setCampForm({ ...campForm, latitude: e.target.value })}
              required
            />
            <input
              className="border rounded px-2 py-1"
              placeholder="Lng"
              value={campForm.longitude}
              onChange={(e) => setCampForm({ ...campForm, longitude: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              className="border rounded px-2 py-1"
              type="datetime-local"
              value={campForm.start_at}
              onChange={(e) => setCampForm({ ...campForm, start_at: e.target.value })}
              required
            />
            <input
              className="border rounded px-2 py-1"
              type="datetime-local"
              value={campForm.end_at}
              onChange={(e) => setCampForm({ ...campForm, end_at: e.target.value })}
              required
            />
          </div>
          <input
            className="w-full border rounded px-2 py-1"
            type="number"
            placeholder="Max donors (optional)"
            value={campForm.max_donors}
            onChange={(e) => setCampForm({ ...campForm, max_donors: e.target.value })}
          />
          <button type="submit" className="px-3 py-1 bg-primary-600 text-white rounded text-sm">
            Save camp
          </button>
        </form>
        <h3 className="font-medium mt-4 mb-1">Your Camps</h3>
        <ul className="text-sm space-y-1">
          {camps
            .filter((c) => c.host_hospital_user_id === user?.user_id)
            .map((c) => (
              <li key={c.camp_id} className="flex justify-between gap-2 border-b pb-1">
                <span>{c.name}</span>
                <button type="button" className="text-red-600" onClick={() => delCamp(c.camp_id)}>
                  Delete
                </button>
              </li>
            ))}
        </ul>
      </div>

      <div className="bg-white shadow rounded-lg p-6 lg:col-span-2">
        <h2 className="text-xl font-semibold mb-2">Appointment Slots (Donor Booking)</h2>
        <form onSubmit={createSlot} className="flex flex-wrap gap-2 items-end text-sm mb-4">
          <div>
            <label className="block text-xs text-gray-500">Start</label>
            <input
              type="datetime-local"
              className="border rounded px-2 py-1"
              value={slotForm.start_at}
              onChange={(e) => setSlotForm({ ...slotForm, start_at: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500">End</label>
            <input
              type="datetime-local"
              className="border rounded px-2 py-1"
              value={slotForm.end_at}
              onChange={(e) => setSlotForm({ ...slotForm, end_at: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500">Capacity</label>
            <input
              type="number"
              min="1"
              className="border rounded px-2 py-1 w-20"
              value={slotForm.capacity}
              onChange={(e) => setSlotForm({ ...slotForm, capacity: e.target.value })}
            />
          </div>
          <button type="submit" className="px-3 py-1 bg-primary-600 text-white rounded">
            Add slot
          </button>
        </form>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="pr-2">Start</th>
                <th className="pr-2">End</th>
                <th className="pr-2">Booked / cap</th>
              </tr>
            </thead>
            <tbody>
              {slots.map((s) => (
                <tr key={s.slot_id} className="border-t">
                  <td className="py-1">{new Date(s.start_at).toLocaleString()}</td>
                  <td>{new Date(s.end_at).toLocaleString()}</td>
                  <td>
                    {s.booked_count} / {s.capacity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HospitalNetworkCampsAppointments;
