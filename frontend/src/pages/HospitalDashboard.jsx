import { Suspense, lazy, useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const InventoryOverview = lazy(() => import('../components/hospital/InventoryOverview'));
const RequestManager = lazy(() => import('../components/hospital/RequestManager'));
const DonorSearch = lazy(() => import('../components/hospital/DonorSearch'));
const DonorFrequency = lazy(() => import('../components/hospital/DonorFrequency'));
const HospitalNetworkCampsAppointments = lazy(() =>
  import('../components/hospital/HospitalNetworkCampsAppointments')
);

const SectionLoader = () => <div className="bg-white shadow rounded-xl border border-slate-100 p-6 mb-6">Loading section...</div>;

const HospitalDashboard = () => {
  const { user, logout } = useAuth();
  const [inventory, setInventory] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoadError('');
    try {
      const [invResponse, reqResponse] = await Promise.all([
        api.get('/inventory'),
        api.get('/requests')
      ]);
      setInventory(invResponse.data.inventory || []);
      setRequests(reqResponse.data.requests || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setLoadError('Could not load all hospital data. Please refresh to try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-600">
        <div className="w-full max-w-xl p-6">
          <div className="h-8 w-56 rounded-lg skeleton mb-4" />
          <div className="h-20 rounded-xl skeleton mb-3" />
          <div className="h-20 rounded-xl skeleton mb-3" />
          <p className="text-sm mt-2">Loading your hospital dashboard...</p>
        </div>
      </div>
    );
  }

  const pendingRequests = requests.filter((r) => r.status === 'pending' || r.status === 'partial').length;
  const availableUnits = inventory.filter((u) => u.status === 'available').length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 to-slate-50">
      <nav className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary-600 text-white font-bold flex items-center justify-center">H</div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Hospital Dashboard</h1>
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
            <p className="text-xs uppercase tracking-[0.2em] text-primary-100">Hospital Operations</p>
            <h2 className="text-2xl font-extrabold mt-2">Manage stock, requests, and donor coordination</h2>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20">Available Units: {availableUnits}</span>
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20">Open Requests: {pendingRequests}</span>
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20">Total Requests: {requests.length}</span>
            </div>
          </div>
          {loadError && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-300 text-amber-800 rounded">
              {loadError}
            </div>
          )}
          <Suspense fallback={<SectionLoader />}>
            <HospitalNetworkCampsAppointments user={user} onRefresh={fetchData} />
          </Suspense>
          <Suspense fallback={<SectionLoader />}>
            <InventoryOverview inventory={inventory} onRefresh={fetchData} />
          </Suspense>
          <Suspense fallback={<SectionLoader />}>
            <RequestManager requests={requests} onRefresh={fetchData} />
          </Suspense>
          <Suspense fallback={<SectionLoader />}>
            <DonorFrequency />
          </Suspense>
          <Suspense fallback={<SectionLoader />}>
            <DonorSearch user={user} />
          </Suspense>
        </div>
      </main>
    </div>
  );
};

export default HospitalDashboard;

