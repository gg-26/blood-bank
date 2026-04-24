import { useState, useEffect } from 'react';
import api from '../../services/api';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ role: '', account_status: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchUsers();
  }, [filter]);

  const fetchUsers = async () => {
    try {
      const params = {};
      if (filter.role) params.role = filter.role;
      if (filter.account_status) params.account_status = filter.account_status;

      const response = await api.get('/users', { params });
      setUsers(response.data.users || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      setError('Could not load users.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (userId, newStatus) => {
    setError('');
    setMessage('');
    try {
      await api.put(`/users/${userId}/status`, { account_status: newStatus });
      setMessage('User status updated.');
      fetchUsers();
    } catch (error) {
      console.error('Failed to update user status:', error);
      setError(error?.response?.data?.error || 'Failed to update user status');
    }
  };

  if (loading) {
    return (
      <div className="bg-white shadow rounded-xl border border-slate-100 p-6">
        <div className="h-6 w-40 rounded skeleton mb-4" />
        <div className="h-10 rounded-lg skeleton mb-2" />
        <div className="h-10 rounded-lg skeleton mb-2" />
        <p className="text-sm text-slate-500 mt-2">Loading users...</p>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-xl border border-slate-100 p-6 card-hover">
      <h2 className="text-xl font-semibold mb-4">User Management</h2>

      {message && (
        <div className="mb-3 p-2 bg-green-100 border border-green-200 text-green-800 rounded-lg text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-3 p-2 bg-red-100 border border-red-200 text-red-800 rounded-lg text-sm">
          {error}
        </div>
      )}
      
      <div className="mb-4 flex flex-wrap gap-3">
        <select
          value={filter.role}
          onChange={(e) => setFilter({ ...filter, role: e.target.value })}
          className="rounded-lg border-gray-300 shadow-sm"
        >
          <option value="">All Roles</option>
          <option value="donor">Donor</option>
          <option value="hospital">Hospital</option>
          <option value="admin">Admin</option>
        </select>
        <select
          value={filter.account_status}
          onChange={(e) => setFilter({ ...filter, account_status: e.target.value })}
          className="rounded-lg border-gray-300 shadow-sm"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.email}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.role}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.account_status}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <button
                    onClick={() => handleStatusChange(
                      user.user_id,
                      user.account_status === 'active' ? 'inactive' : 'active'
                    )}
                    className={`px-3 py-1 rounded-lg ${
                      user.account_status === 'active'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {user.account_status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UserManagement;

