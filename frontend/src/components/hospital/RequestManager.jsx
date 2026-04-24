import { useState, useEffect } from 'react';
import api from '../../services/api';

const RequestManager = ({ requests, onRefresh }) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    blood_type_needed: '',
    units_required: 1,
    urgency_level: 'medium'
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [inventory, setInventory] = useState([]);
  const [fulfillId, setFulfillId] = useState(null);
  const [selectedUnitIds, setSelectedUnitIds] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await api.get('/inventory', { params: { status: 'available' } });
        setInventory(r.data.inventory || []);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, [requests, fulfillId]);

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await api.post('/requests', formData);
      setShowCreateForm(false);
      setFormData({
        blood_type_needed: '',
        units_required: 1,
        urgency_level: 'medium'
      });
      setSuccessMessage('Blood request created successfully.');
      setTimeout(() => setSuccessMessage(''), 3000);
      onRefresh();
    } catch (error) {
      console.error('Failed to create request:', error);
      setErrorMessage(error.response?.data?.error || 'Failed to create request');
      setTimeout(() => setErrorMessage(''), 5000);
    }
  };

  const openFulfill = (requestId) => {
    setFulfillId(fulfillId === requestId ? null : requestId);
    setSelectedUnitIds([]);
  };

  const toggleUnit = (unitId) => {
    setSelectedUnitIds((prev) =>
      prev.includes(unitId) ? prev.filter((u) => u !== unitId) : [...prev, unitId]
    );
  };

  const fulfillWithUnits = async (request) => {
    setErrorMessage('');
    setSuccessMessage('');
    const rem =
      (request.units_remaining != null
        ? request.units_remaining
        : (request.units_required || 0) - (request.units_fulfilled || 0)) || 0;
    if (selectedUnitIds.length === 0) {
      setErrorMessage('Select at least one unit, or use “mark complete (no stock)” below.');
      setTimeout(() => setErrorMessage(''), 5000);
      return;
    }
    if (selectedUnitIds.length > rem) {
      setErrorMessage(`This request only needs ${rem} more unit(s).`);
      setTimeout(() => setErrorMessage(''), 5000);
      return;
    }
    try {
      await api.post(`/requests/${request.request_id}/fulfill`, { unit_ids: selectedUnitIds });
      setSuccessMessage(
        selectedUnitIds.length >= rem ? 'Request fully fulfilled.' : 'Partial fulfillment applied.'
      );
      setTimeout(() => setSuccessMessage(''), 4000);
      setFulfillId(null);
      setSelectedUnitIds([]);
      onRefresh();
    } catch (error) {
      console.error('Failed to fulfill request:', error);
      setErrorMessage(error.response?.data?.error || 'Failed to fulfill request');
      setTimeout(() => setErrorMessage(''), 6000);
    }
  };

  const markCompleteNoUnits = async (requestId) => {
    setErrorMessage('');
    if (!window.confirm('Mark the entire request as fulfilled without deducting stock (demo)?')) {
      return;
    }
    try {
      await api.post(`/requests/${requestId}/fulfill`, { unit_ids: [] });
      setSuccessMessage('Request closed as fulfilled.');
      setTimeout(() => setSuccessMessage(''), 3000);
      setFulfillId(null);
      onRefresh();
    } catch (error) {
      setErrorMessage(error.response?.data?.error || 'Failed to fulfill request');
    }
  };

  return (
    <div className="bg-white shadow rounded-xl border border-slate-100 p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Blood Requests</h2>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          {showCreateForm ? 'Cancel' : 'Create Request'}
        </button>
      </div>

      {successMessage && (
        <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-700 rounded-lg">{successMessage}</div>
      )}

      {errorMessage && (
        <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg">{errorMessage}</div>
      )}

      {showCreateForm && (
        <form onSubmit={handleCreateRequest} className="mb-6 p-4 bg-gray-50 rounded-xl border border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Blood type</label>
              <select
                required
                value={formData.blood_type_needed}
                onChange={(e) => setFormData({ ...formData, blood_type_needed: e.target.value })}
                className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
              >
                <option value="">Select</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Units</label>
              <input
                type="number"
                min="1"
                required
                value={formData.units_required}
                onChange={(e) => setFormData({ ...formData, units_required: parseInt(e.target.value, 10) })}
                className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Urgency</label>
              <select
                value={formData.urgency_level}
                onChange={(e) => setFormData({ ...formData, urgency_level: e.target.value })}
                className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="col-span-3">
              <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
                Create
              </button>
            </div>
          </div>
        </form>
      )}

      <p className="text-sm text-gray-600 mb-2">
        Partial fulfillment: select available units of the right type, up to the remaining need. You can also
        mark complete without stock for demos.
      </p>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Progress</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Urgency</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Priority</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Requester</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Donations</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {requests.map((request) => {
              const rem =
                request.units_remaining != null
                  ? request.units_remaining
                  : Math.max(0, (request.units_required || 0) - (request.units_fulfilled || 0));
              const canFulfill = request.status === 'pending' || request.status === 'partial';
              const unitsForType = inventory.filter(
                (u) => u.blood_type === request.blood_type_needed && u.status === 'available'
              );
              return (
                <tr key={request.request_id}>
                  <td className="px-4 py-3 text-sm text-gray-900">{request.blood_type_needed}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {request.units_fulfilled || 0} / {request.units_required}
                    {rem > 0 && <span className="text-amber-700"> ({rem} left)</span>}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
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
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {request.priority_score != null ? request.priority_score.toFixed(2) : '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {request.requester?.name || '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {request.requester?.donation_count ?? 0}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        request.status === 'fulfilled'
                          ? 'bg-green-100 text-green-800'
                          : request.status === 'partial'
                            ? 'bg-indigo-100 text-indigo-800'
                            : request.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {request.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {canFulfill && (
                      <div>
                        <button
                          type="button"
                          onClick={() => openFulfill(request.request_id)}
                          className="text-primary-600 hover:text-primary-900 mr-2"
                        >
                          {fulfillId === request.request_id ? 'Close' : 'Fulfill…'}
                        </button>
                        {fulfillId === request.request_id && (
                          <div className="mt-2 p-2 bg-gray-50 border border-slate-200 rounded-lg text-xs max-w-md">
                            <p className="text-gray-700 mb-1">
                              Available {request.blood_type_needed} units (checkbox up to {rem} need):
                            </p>
                            <div className="max-h-32 overflow-y-auto space-y-1">
                              {unitsForType.length === 0 && (
                                <p className="text-amber-700">No matching units in inventory.</p>
                              )}
                              {unitsForType.map((u) => (
                                <label key={u.unit_id} className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={selectedUnitIds.includes(u.unit_id)}
                                    onChange={() => toggleUnit(u.unit_id)}
                                    disabled={!selectedUnitIds.includes(u.unit_id) && selectedUnitIds.length >= rem}
                                  />
                                  <span>
                                    {u.unit_id.slice(0, 8)}… exp.{' '}
                                    {u.expiration_date
                                      ? new Date(u.expiration_date).toLocaleDateString()
                                      : '—'}
                                  </span>
                                </label>
                              ))}
                            </div>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => fulfillWithUnits(request)}
                                className="px-2 py-1 bg-primary-600 text-white rounded-lg"
                              >
                                Apply selected units
                              </button>
                              <button
                                type="button"
                                onClick={() => markCompleteNoUnits(request.request_id)}
                                className="px-2 py-1 border border-gray-300 rounded-lg"
                              >
                                Mark complete (no stock)
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RequestManager;
