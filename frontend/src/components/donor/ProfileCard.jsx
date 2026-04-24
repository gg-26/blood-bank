import { useState, useEffect } from 'react';
import api from '../../services/api';

const ProfileCard = ({ user, onSaved }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    blood_group: user?.blood_group || '',
    latitude: user?.latitude || '',
    longitude: user?.longitude || '',
    date_of_birth: user?.date_of_birth || '',
    weight_kg: user?.weight_kg != null && user?.weight_kg !== '' ? String(user.weight_kg) : ''
  });

  useEffect(() => {
    setFormData({
      name: user?.name || '',
      phone: user?.phone || '',
      blood_group: user?.blood_group || '',
      latitude: user?.latitude || '',
      longitude: user?.longitude || '',
      date_of_birth: user?.date_of_birth ? String(user.date_of_birth).slice(0, 10) : '',
      weight_kg: user?.weight_kg != null && user?.weight_kg !== '' ? String(user.weight_kg) : ''
    });
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await api.put('/users/profile', {
        name: formData.name,
        phone: formData.phone,
        blood_group: formData.blood_group,
        latitude: formData.latitude,
        longitude: formData.longitude,
        date_of_birth: formData.date_of_birth || null,
        weight_kg: formData.weight_kg === '' ? null : formData.weight_kg
      });
      setIsEditing(false);
      setSuccessMessage('Profile updated successfully!');
      onSaved?.();
      setTimeout(() => {
        setSuccessMessage('');
      }, 2000);
    } catch (error) {
      console.error('Failed to update profile:', error);
      setErrorMessage(error.response?.data?.error || 'Failed to update profile');
      setTimeout(() => setErrorMessage(''), 5000);
    }
  };

  return (
    <div className="bg-white shadow rounded-xl border border-slate-100 p-6 mb-6">
      <h2 className="text-xl font-semibold mb-4">Profile</h2>
      
      {successMessage && (
        <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-700 rounded-lg text-sm">
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm">
          {errorMessage}
        </div>
      )}

      {isEditing ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            <input
              type="text"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Blood Group</label>
            <select
              value={formData.blood_group}
              onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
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
            <label className="block text-sm font-medium text-gray-700">Latitude</label>
            <input
              type="number"
              step="any"
              value={formData.latitude}
              onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Longitude</label>
            <input
              type="number"
              step="any"
              value={formData.longitude}
              onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Date of birth (eligibility)</label>
            <input
              type="date"
              value={formData.date_of_birth}
              onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Weight (kg)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={formData.weight_kg}
              onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
              className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm"
            />
          </div>
          <div className="flex space-x-2">
            <button
              type="submit"
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="space-y-2">
            <p><strong>Name:</strong> {user?.name}</p>
            <p>
              <strong>Account (unique):</strong>{' '}
              <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded break-all">{user?.email}</span>
            </p>
            <p className="text-xs text-gray-500">Your account is identified by this email in the system.</p>
            <p><strong>Phone:</strong> {user?.phone || 'Not set'}</p>
            <p><strong>Blood Group:</strong> {user?.blood_group || 'Not set'}</p>
            <p><strong>Location:</strong> {user?.latitude && user?.longitude ? `${user.latitude}, ${user.longitude}` : 'Not set'}</p>
            <p>
              <strong>Date of birth:</strong>{' '}
              {user?.date_of_birth ? String(user.date_of_birth).slice(0, 10) : 'Not set'}
            </p>
            <p>
              <strong>Weight:</strong> {user?.weight_kg != null && user?.weight_kg !== '' ? `${user.weight_kg} kg` : 'Not set'}
            </p>
            <div className="pt-2 border-t">
              <p><strong>Total Donations:</strong> <span className="text-primary-600 font-semibold">{user?.donation_count || 0}</span></p>
              <p><strong>Last Donation:</strong> {user?.last_donation_date ? new Date(user.last_donation_date).toLocaleDateString() : 'Never'}</p>
            </div>
          </div>
          <button
            onClick={() => setIsEditing(true)}
            className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            Edit Profile
          </button>
        </>
      )}
    </div>
  );
};

export default ProfileCard;

