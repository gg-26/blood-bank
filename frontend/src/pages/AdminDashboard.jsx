import { Suspense, lazy, useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const UserManagement = lazy(() => import('../components/admin/UserManagement'));
const HospitalManagement = lazy(() => import('../components/admin/HospitalManagement'));

const SectionLoader = () => <div className="bg-white shadow rounded-xl border border-slate-100 p-6 mb-6">Loading section...</div>;

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalInventory: 0,
    totalRequests: 0
  });
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoadError('');
    try {
      const [usersResponse, invResponse, reqResponse] = await Promise.all([
        api.get('/users'),
        api.get('/inventory'),
        api.get('/requests')
      ]);
      setStats({
        totalUsers: usersResponse.data.count || 0,
        totalInventory: invResponse.data.count || 0,
        totalRequests: reqResponse.data.count || 0
      });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      setLoadError('Could not load one or more admin metrics.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 to-slate-50">
      <nav className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary-600 text-white font-bold flex items-center justify-center">A</div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Admin Dashboard</h1>
              <p className="text-xs text-slate-500">Blood Banking System</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <span className="text-sm text-slate-700">Welcome, {user?.name}</span>
            <button
              onClick={logout}
              className="px-4 py-2 text-sm text-white bg-primary-600 rounded-lg hover:bg-primary-700"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-8 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          <div className="mb-6 rounded-2xl p-6 bg-gradient-to-r from-primary-700 to-primary-500 text-white shadow-lg">
            <p className="text-xs uppercase tracking-[0.2em] text-primary-100">Operations Center</p>
            <h2 className="text-2xl font-extrabold mt-2">Manage users, hospitals, and platform activity</h2>
          </div>
          {loadError && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-300 text-amber-800 rounded">
              {loadError}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-white shadow rounded-xl p-6 border border-slate-100 card-hover">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Total Users</h3>
              <p className="text-3xl font-bold text-primary-600 mt-2">{stats.totalUsers}</p>
            </div>
            <div className="bg-white shadow rounded-xl p-6 border border-slate-100 card-hover">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Total Inventory</h3>
              <p className="text-3xl font-bold text-primary-600 mt-2">{stats.totalInventory}</p>
            </div>
            <div className="bg-white shadow rounded-xl p-6 border border-slate-100 card-hover">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Total Requests</h3>
              <p className="text-3xl font-bold text-primary-600 mt-2">{stats.totalRequests}</p>
            </div>
          </div>
          <Suspense fallback={<SectionLoader />}>
            <UserManagement />
          </Suspense>
          <Suspense fallback={<SectionLoader />}>
            <HospitalManagement />
          </Suspense>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;

