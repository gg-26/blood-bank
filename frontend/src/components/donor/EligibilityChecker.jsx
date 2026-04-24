import { useState, useEffect } from 'react';
import api from '../../services/api';

const EligibilityChecker = ({ user, onRefresh }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.get('/users/eligibility');
      setData(r.data.eligibility);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user?.email, user?.date_of_birth, user?.weight_kg, user?.last_donation_date]);

  if (loading) {
    return (
      <div className="bg-white shadow rounded-xl border border-slate-100 p-6">
        <h2 className="text-xl font-semibold mb-4">Eligibility</h2>
        <p className="text-sm text-gray-500">Loading rules…</p>
      </div>
    );
  }

  const relaxed = data?.relaxed;
  const strict = data?.strict;

  return (
    <div className="bg-white shadow rounded-xl border border-slate-100 p-6">
      <h2 className="text-xl font-semibold mb-4">Eligibility (demo rules)</h2>
      <p className="text-xs text-gray-500 mb-3">
        Age 18–65, weight ≥ 50 kg, 56 full days after last whole-blood donation. &quot;Strict&quot; is used for booking
        slots; &quot;Relaxed&quot; is informational if DOB/weight are missing.
      </p>
      {relaxed && (
        <div
          className={`p-3 rounded-lg mb-3 border ${relaxed.eligible ? 'bg-green-50 border-green-200 text-green-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}
        >
          <p className="text-sm font-medium">At a glance</p>
          <p className="text-sm mt-1">{relaxed.message}</p>
          {relaxed.reasons?.length > 0 && (
            <ul className="list-disc pl-4 mt-1 text-xs">
              {relaxed.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {strict && (
        <div
          className={`p-3 rounded-lg border ${strict.eligible ? 'bg-green-100 border-green-300' : 'bg-red-50 border-red-200'}`}
        >
          <p className="text-sm font-medium">For booking appointments (strict)</p>
          <p className="text-sm mt-1">{strict.message}</p>
        </div>
      )}
      {user?.last_donation_date && (
        <p className="mt-2 text-sm text-gray-600">
          Last donation: {new Date(user.last_donation_date).toLocaleDateString()}
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          load();
          onRefresh?.();
        }}
        className="mt-3 text-sm text-primary-600 hover:underline"
      >
        Refresh
      </button>
    </div>
  );
};

export default EligibilityChecker;
