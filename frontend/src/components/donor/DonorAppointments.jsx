import { useState, useEffect } from 'react';
import api from '../../services/api';

const DonorAppointments = () => {
  const [slots, setSlots] = useState([]);
  const [mine, setMine] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [s, m] = await Promise.all([
        api.get('/appointments/slots', { params: { from: new Date().toISOString(), only_available: 1 } }),
        api.get('/appointments/mine')
      ]);
      setSlots(s.data.slots || []);
      setMine(m.data.appointments || []);
    } catch (e) {
      console.error(e);
      setErr('Could not load appointments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const book = async (slotId) => {
    setMsg('');
    setErr('');
    try {
      await api.post('/appointments/book', { slot_id: slotId });
      setMsg('Booked! See “My appointments” below.');
      load();
    } catch (e) {
      setErr(
        e.response?.data?.error ||
        e.response?.data?.message ||
        'Could not book (check eligibility and profile).'
      );
    }
  };

  const cancel = async (id) => {
    setErr('');
    try {
      await api.delete(`/appointments/mine/${id}`);
      setMsg('Cancelled.');
      load();
    } catch (e) {
      setErr(e.response?.data?.error || 'Cancel failed');
    }
  };

  if (loading) {
    return (
      <div className="bg-white shadow rounded-xl border border-slate-100 p-6 mt-6 text-gray-500 text-sm">Loading appointment slots…</div>
    );
  }

  return (
    <div className="bg-white shadow rounded-xl border border-slate-100 p-6 mt-6">
      <h2 className="text-xl font-semibold mb-2">Donation Appointments</h2>
      <p className="text-sm text-gray-600 mb-4">
        Book a slot at a hospital. You must be eligible (age, weight, 56 days since last donation) and have
        date of birth and weight saved in your profile.
      </p>
      {msg && <div className="mb-3 p-2 bg-green-100 border border-green-300 text-green-800 rounded-lg text-sm">{msg}</div>}
      {err && <div className="mb-3 p-2 bg-red-100 border border-red-300 text-red-800 rounded-lg text-sm">{err}</div>}

      <h3 className="font-medium text-gray-800 mb-2">Upcoming Open Slots</h3>
      {slots.length === 0 ? (
        <p className="text-sm text-gray-500">No public slots in the system yet.</p>
      ) : (
        <ul className="space-y-2 mb-6">
          {slots
            .filter((slot) => (slot.capacity || 0) - (slot.booked_count || 0) > 0)
            .map((slot) => {
              const rem = (slot.capacity || 0) - (slot.booked_count || 0);
              return (
                <li
                  key={slot.slot_id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-slate-200 rounded-lg p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{slot.hospital?.name || 'Hospital'}</p>
                    <p className="text-gray-600">
                      {new Date(slot.start_at).toLocaleString()} — {new Date(slot.end_at).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">
                      {rem} of {slot.capacity} places left
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => book(slot.slot_id)}
                    className="px-3 py-1 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700"
                  >
                    Book
                  </button>
                </li>
              );
            })}
        </ul>
      )}

      <h3 className="font-medium text-gray-800 mb-2">My Appointments</h3>
      {mine.length === 0 ? (
        <p className="text-sm text-gray-500">None yet.</p>
      ) : (
        <ul className="space-y-2">
          {mine.map((a) => (
            <li key={a.appointment_id} className="border border-slate-200 rounded-lg p-3 text-sm flex justify-between gap-2">
              <div>
                <p className="font-medium">{a.slot?.hospital?.name || 'Hospital'}</p>
                <p className="text-gray-600">
                  {a.slot && new Date(a.slot.start_at).toLocaleString()}
                </p>
                <p className="text-xs text-gray-500">Status: {a.status}</p>
              </div>
              <button
                type="button"
                onClick={() => cancel(a.appointment_id)}
                className="text-red-600 text-sm"
              >
                Cancel
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default DonorAppointments;
