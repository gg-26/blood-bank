import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const demoAccounts = [
    {
      role: 'Admin',
      users: [{ label: 'System Admin', email: 'admin.new@example.in' }]
    },
    {
      role: 'Hospital',
      users: [
        { label: 'City Hospital Admin', email: 'city.hospital@example.in' },
        { label: 'Valley Hospital Admin', email: 'valley.hospital@example.in' }
      ]
    },
    {
      role: 'Donor',
      users: [
        { label: 'Aarav Mehta', email: 'aarav.donor@example.in' },
        { label: 'Nisha Verma', email: 'nisha.donor@example.in' },
        { label: 'Rohan Singh', email: 'rohan.donor@example.in' }
      ]
    }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);
    
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
        <section
          className="relative hidden lg:flex flex-col justify-between p-10 xl:p-14"
          style={{
            backgroundImage:
              "linear-gradient(rgba(2,6,23,0.78), rgba(15,23,42,0.88)), url('https://images.unsplash.com/photo-1581595219315-a187dd40c322?auto=format&fit=crop&w=1600&q=80')",
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-red-500/90 flex items-center justify-center font-bold text-lg shadow-lg">
              B
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-red-200">Lifeline Platform</p>
              <h1 className="text-xl font-bold">Blood Banking System</h1>
            </div>
          </div>

          <div className="max-w-xl">
            <p className="text-sm font-semibold text-red-200 mb-2">Smart Donor and Hospital Coordination</p>
            <h2 className="text-4xl xl:text-5xl font-black leading-tight mb-4">
              Manage requests, camps, and inventory in one place.
            </h2>
            <p className="text-slate-200/90 text-base">
              Built for fast response workflows with donor eligibility checks, appointment slots, and live location
              mapping for hospitals and camp drives.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur">
              <p className="text-xl font-bold">3</p>
              <p className="text-xs text-slate-200">Roles</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur">
              <p className="text-xl font-bold">Map</p>
              <p className="text-xs text-slate-200">Driven</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur">
              <p className="text-xl font-bold">24x7</p>
              <p className="text-xs text-slate-200">Access</p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center p-4 sm:p-8 lg:p-10 bg-gradient-to-b from-slate-50 to-slate-100">
          <div className="w-full max-w-2xl">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 p-5 sm:p-8">
              <div className="mb-6">
                <p className="text-xs uppercase tracking-[0.2em] text-primary-600 font-semibold">Welcome Back</p>
                <h2 className="text-3xl font-black text-slate-900 mt-2">Sign in to your account</h2>
                <p className="text-sm text-slate-600 mt-2">
                  Enter your credentials to access donor, hospital, or admin dashboards.
                </p>
              </div>

              <form className="space-y-4" onSubmit={handleSubmit}>
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="block w-full px-3 py-2.5 border border-slate-300 rounded-lg placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    className="block w-full px-3 py-2.5 border border-slate-300 rounded-lg placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <div className="mt-7 border-t border-slate-200 pt-5">
                <h3 className="text-base font-semibold text-slate-900 mb-1">Demo Login Details</h3>
                <p className="text-xs text-slate-600 mb-3">
                  Password for all demo users: <span className="font-semibold text-slate-800">password123</span>
                </p>

                <div className="grid gap-3 sm:grid-cols-3">
                  {demoAccounts.map((group) => (
                    <div key={group.role} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs font-bold uppercase tracking-wide text-primary-700 mb-2">{group.role}</p>
                      <div className="space-y-1.5">
                        {group.users.map((u) => (
                          <button
                            key={u.email}
                            type="button"
                            onClick={() => {
                              setEmail(u.email);
                              setPassword('password123');
                            }}
                            className="w-full text-left rounded-md border border-slate-200 bg-white hover:bg-primary-50 px-2 py-2 transition"
                          >
                            <span className="block text-xs font-medium text-slate-800">{u.label}</span>
                            <span className="block text-[11px] text-slate-500">{u.email}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  Tip: click any demo account to auto-fill credentials.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Login;

