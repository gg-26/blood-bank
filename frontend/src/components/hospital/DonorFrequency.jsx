import { useEffect, useState } from 'react';
import api from '../../services/api';

const DonorFrequency = () => {
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDonors = async () => {
      try {
        const res = await api.get('/users/donors/stats');
        setDonors(res.data.donors || []);
      } catch (err) {
        console.error('Failed to load donor stats', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDonors();
  }, []);

  return (
    <div className="bg-white shadow rounded-lg p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Donor Frequency</h2>
      </div>
      {loading ? (
        <div className="text-center py-8">
          <p className="text-sm text-gray-600">Loading donor statistics...</p>
        </div>
      ) : donors.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">No donors with recorded donations yet.</p>
          <p className="text-sm text-gray-400 mt-2">Add blood units with donor IDs to track donation history.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Blood Group</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Donations</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Donation</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {donors.map((donor) => (
                <tr key={donor.email} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{donor.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-semibold">
                      {donor.blood_group || 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className="font-semibold text-primary-600">{donor.donation_count ?? 0}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {donor.last_donation_date ? new Date(donor.last_donation_date).toLocaleDateString() : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default DonorFrequency;



