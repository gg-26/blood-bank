import { useState } from 'react';
import api from '../../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const InventoryOverview = ({ inventory, onRefresh }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const defaultDate = new Date().toISOString().split('T')[0];
  const [formData, setFormData] = useState({
    blood_type: '',
    collection_date: defaultDate,
    expiration_date: '',
    storage_location_id: '',
    donor_email: '',
    units: 1
  });

  // Calculate stock by blood type
  const stockByType = inventory.reduce((acc, unit) => {
    if (unit.status === 'available') {
      acc[unit.blood_type] = (acc[unit.blood_type] || 0) + 1;
    }
    return acc;
  }, {});

  const chartData = Object.entries(stockByType).map(([blood_type, count]) => ({
    blood_type,
    units: count
  }));

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleAddUnit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    try {
      // Build payload without empty strings to avoid UUID/date validation errors
      const payload = {
        blood_type: formData.blood_type,
        collection_date: formData.collection_date,
        expiration_date: formData.expiration_date || undefined,
        storage_location_id: formData.storage_location_id || undefined,
        donor_email: formData.donor_email?.trim() || undefined,
        units: formData.units
      };

      const response = await api.post('/inventory', payload);
      setShowAddForm(false);
      setFormData({
        blood_type: '',
        collection_date: defaultDate,
        expiration_date: '',
        storage_location_id: '',
        donor_email: '',
        units: 1
      });
      setSuccessMessage(response.data?.message || `${formData.units} blood unit(s) added successfully!`);
      setTimeout(() => setSuccessMessage(''), 3000);
      onRefresh();
    } catch (error) {
      console.error('Failed to add unit:', error?.response?.data || error);
      setErrorMessage(error?.response?.data?.error || error?.response?.data?.message || 'Failed to add blood unit');
      setTimeout(() => setErrorMessage(''), 5000);
    }
  };

  return (
    <div className="bg-white shadow rounded-xl border border-slate-100 p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Inventory Overview</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          {showAddForm ? 'Cancel' : 'Add Blood Unit'}
        </button>
      </div>

      {successMessage && (
        <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-700 rounded-lg">
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg">
          {errorMessage}
        </div>
      )}

      {showAddForm && (
        <form onSubmit={handleAddUnit} className="mb-6 p-4 bg-gray-50 rounded-xl border border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Blood Type</label>
              <select
                required
                value={formData.blood_type}
                onChange={(e) => setFormData({ ...formData, blood_type: e.target.value })}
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
              <label className="block text-sm font-medium text-gray-700">Collection Date</label>
              <input
                type="date"
                required
                value={formData.collection_date}
                onChange={(e) => setFormData({ ...formData, collection_date: e.target.value })}
                className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Units</label>
              <input
                type="number"
                min="1"
                required
                value={formData.units}
                onChange={(e) => setFormData({ ...formData, units: parseInt(e.target.value, 10) || 1 })}
                className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Donor email (optional)</label>
              <input
                type="email"
                value={formData.donor_email}
                onChange={(e) => setFormData({ ...formData, donor_email: e.target.value })}
                className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
                placeholder="e.g. rajesh@example.in — unique account id"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                Add Unit
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="h-64 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="blood_type" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="units" fill="#ef4444" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(stockByType).map(([blood_type, count]) => (
          <div key={blood_type} className="text-center p-4 bg-gray-50 rounded">
            <p className="text-2xl font-bold text-primary-600">{count}</p>
            <p className="text-sm text-gray-600">{blood_type}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InventoryOverview;

