import { Suspense, lazy, useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const ProfileCard = lazy(() => import('../components/donor/ProfileCard'));
const DonationHistory = lazy(() => import('../components/donor/DonationHistory'));
const RequestMap = lazy(() => import('../components/donor/RequestMap'));
const EligibilityChecker = lazy(() => import('../components/donor/EligibilityChecker'));
const DonorAppointments = lazy(() => import('../components/donor/DonorAppointments'));

const SectionLoader = () => <div className="bg-white shadow rounded-xl border border-slate-100 p-6 mb-6">Loading section...</div>;

const DonorDashboard = () => {
  const { user, logout, fetchUser } = useAuth();
  const [requests, setRequests] = useState([]);
  const [campDrives, setCampDrives] = useState([]);
  const [networkDetails, setNetworkDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    fetchMapData();
  }, []);

  const fetchMapData = async () => {
    setLoadError('');
    try {
      const [reqRes, campRes, netList] = await Promise.all([
        api.get('/requests', { params: { open: 1 } }),
        api.get('/camps'),
        api.get('/networks/list')
      ]);
      setRequests(reqRes.data.requests || []);
      setCampDrives(campRes.data.camps || []);
      const nets = netList.data.networks || [];
      if (nets[0]) {
        const det = await api.get(`/networks/${nets[0].network_id}`);
        setNetworkDetails(det.data);
      } else {
        setNetworkDetails(null);
      }
    } catch (error) {
      console.error('Failed to fetch map data:', error);
      setLoadError('Could not load full dashboard data. Showing available information.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-600">
        <div className="w-full max-w-xl p-6">
          <div className="h-8 w-48 rounded-lg skeleton mb-4" />
          <div className="h-20 rounded-xl skeleton mb-3" />
          <div className="h-20 rounded-xl skeleton mb-3" />
          <p className="text-sm mt-2">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const openRequestsCount = requests.length;
  const campCount = campDrives.length;
  const networkSiteCount = (networkDetails?.storage_sites || []).length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 to-slate-50">
      <nav className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary-600 text-white font-bold flex items-center justify-center">D</div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Donor Dashboard</h1>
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
            <p className="text-xs uppercase tracking-[0.2em] text-primary-100">Donor Portal</p>
            <h2 className="text-2xl font-extrabold mt-2">Track eligibility, requests, and appointments</h2>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20">Open Requests: {openRequestsCount}</span>
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20">Camp Drives: {campCount}</span>
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20">Network Sites: {networkSiteCount}</span>
            </div>
          </div>
          {loadError && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-300 text-amber-800 rounded">
              {loadError}
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <Suspense fallback={<SectionLoader />}>
                <ProfileCard user={user} onSaved={() => fetchUser()} />
              </Suspense>
              <Suspense fallback={<SectionLoader />}>
                <EligibilityChecker user={user} onRefresh={fetchUser} />
              </Suspense>
            </div>
            <div className="lg:col-span-2">
              <Suspense fallback={<SectionLoader />}>
                <RequestMap
                  requests={requests}
                  user={user}
                  campDrives={campDrives}
                  network={networkDetails}
                  onLocationUpdate={() => fetchUser()}
                />
              </Suspense>
              <Suspense fallback={<SectionLoader />}>
                <DonorAppointments />
              </Suspense>
              <Suspense fallback={<SectionLoader />}>
                <DonationHistory user={user} />
              </Suspense>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DonorDashboard;

