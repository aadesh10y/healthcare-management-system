import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Plus, Search, Eye, Edit2, Trash2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useFilterStore } from '../../store/filterStore';
import { usePatients, useDeletePatient } from '../../hooks/queries/usePatients';

const PatientList = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuthStore();

  // Use filter store for pagination and search
  const { patients: filters, setFilter } = useFilterStore();
  const { search, page, limit } = filters;

  // Use custom hooks for data fetching
  const { data, isLoading } = usePatients({ page, limit, search });
  const deletePatientMutation = useDeletePatient();

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to deactivate this patient?')) {
      return;
    }
    deletePatientMutation.mutate(id);
  };

  const setPage = (newPage) => setFilter('patients', 'page', newPage);
  const setSearch = (newSearch) => setFilter('patients', 'search', newSearch);

  return (
    <div className="p-6">
      {/* Breadcrumb */}
      <div className="mb-4 text-sm text-gray-600">
        <Link to="/dashboard" className="hover:text-indigo-600">Dashboard</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900 font-medium">Patients</span>
      </div>

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Users className="w-7 h-7" />
          Patients
        </h1>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by Patient ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition flex items-center gap-2">
            <Search className="w-5 h-5" />
            Search
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            <p className="mt-2 text-gray-600">Loading patients...</p>
          </div>
        ) : data?.patients?.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No patients found. {hasPermission('create_patients') && 'Click "Register Patient" to add one.'}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Patient ID</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Name</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Gender</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Blood Type</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Phone</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Registered</th>
                    <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.patients?.map((patient) => (
                    <tr key={patient._id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                      <td className="py-4 px-6">
                        <span className="font-mono text-sm font-semibold text-purple-600">{patient.patientId}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-900 font-medium">{patient.firstName} {patient.lastName}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-700">{patient.gender}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-700">{patient.bloodType || 'N/A'}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-700">{patient.contactInfo?.phone || 'N/A'}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-700">
                          {new Date(patient.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => navigate(`/patients/${patient._id}`)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition border border-gray-200"
                            title="View Patient"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {hasPermission('edit_patients') && (
                            <button
                              onClick={() => navigate(`/patients/${patient._id}/edit`)}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition border border-gray-200"
                              title="Edit Patient"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                          {hasPermission('delete_patients') && (
                            <button
                              onClick={() => handleDelete(patient._id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition border border-gray-200"
                              title="Delete Patient"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data?.pagination && data.pagination.pages > 1 && (
              <div className="flex justify-between items-center px-6 py-4 bg-gray-50 border-t border-gray-200">
                <div className="text-sm text-gray-600">
                  Showing {((page - 1) * 10) + 1} to {Math.min(page * 10, data.pagination.total)} of {data.pagination.total} patients
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Previous
                  </button>
                  <div className="flex items-center px-4 py-2 text-gray-700 font-medium">
                    Page {page} of {data.pagination.pages}
                  </div>
                  <button
                    disabled={page === data.pagination.pages}
                    onClick={() => setPage(page + 1)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const Users = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

export default PatientList;
