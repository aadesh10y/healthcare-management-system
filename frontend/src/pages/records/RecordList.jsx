import React from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Plus, Eye, FileText, Filter } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useFilterStore } from '../../store/filterStore';
import { useRecords } from '../../hooks/queries/useRecords';

const RecordList = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const patientFilter = searchParams.get('patient');
  const { hasPermission } = useAuthStore();

  // Use filter store for filters and pagination
  const { records: filters, setFilter, resetFilters } = useFilterStore();
  const { page, limit, patientId, recordType, recordId } = filters;

  // Use URL patient filter or store filter
  const effectivePatientId = patientFilter || patientId;

  // Use custom hook for data fetching
  const { data, isLoading } = useRecords({
    page,
    limit,
    patientId: effectivePatientId,
    recordType,
    recordId,
  });

  // Helper functions to update filters
  const setPage = (newPage) => setFilter('records', 'page', newPage);
  const setSelectedPatient = (value) => setFilter('records', 'patientId', value);
  const setSelectedType = (value) => setFilter('records', 'recordType', value);
  const setRecordIdSearch = (value) => setFilter('records', 'recordId', value);
  const selectedPatient = patientId;
  const selectedType = recordType;
  const recordIdSearch = recordId;

  const getStatusBadge = (status) => {
    const statusConfig = {
      'draft': { bg: 'bg-gray-100', text: 'text-gray-700', label: 'Draft' },
      'completed': { bg: 'bg-green-100', text: 'text-green-700', label: 'Completed' },
      'pending': { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Pending' },
      'archived': { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Archived' },
    };

    const config = statusConfig[status?.toLowerCase()] || statusConfig.draft;

    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  const getTypeBadge = (type) => {
    return (
      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
        {type}
      </span>
    );
  };

  return (
    <div className="p-6">
      {/* Breadcrumb */}
      <div className="mb-4 text-sm text-gray-600">
        <Link to="/dashboard" className="hover:text-indigo-600">Dashboard</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900 font-medium">Medical Records</span>
      </div>

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FileText className="w-7 h-7" />
          Medical Records
        </h1>
        {hasPermission('create_records') && (
          <button
            onClick={() => navigate('/records/create')}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Record
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Record ID
            </label>
            <input
              type="text"
              placeholder="Search by Record ID..."
              value={recordIdSearch}
              onChange={(e) => {
                setRecordIdSearch(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Patient ID
            </label>
            <input
              type="text"
              placeholder="Filter by Patient ID..."
              value={selectedPatient}
              onChange={(e) => {
                setSelectedPatient(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Record Type
            </label>
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="">All Types</option>
              <option value="Consultation">Consultation</option>
              <option value="Emergency">Emergency</option>
              <option value="Follow-up">Follow Up</option>
              <option value="Lab Test">Lab Test</option>
              <option value="Procedure">Procedure</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => resetFilters('records')}
              className="w-full px-6 py-2.5 bg-gray-600 hover:bg-gray-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            <p className="mt-2 text-gray-600">Loading records...</p>
          </div>
        ) : data?.records?.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No medical records found. {hasPermission('create_records') && 'Click "Create Record" to add one.'}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Record ID</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Patient</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Type</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Department</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Visit Date</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Status</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Created By</th>
                    <th className="text-center py-4 px-6 font-semibold text-gray-700 text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.records?.map((record) => (
                    <tr key={record._id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                      <td className="py-4 px-6">
                        <span className="font-mono text-sm font-semibold text-purple-600">
                          {record.recordId || record._id.slice(-8).toUpperCase()}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => navigate(`/patients/${record.patient?._id}`)}
                            className="text-blue-600 hover:text-blue-700 font-medium hover:underline"
                          >
                            {record.patient?.firstName} {record.patient?.lastName}
                          </button>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        {getTypeBadge(record.recordType)}
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-700">{record.department || 'General Medicine'}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-700">
                          {new Date(record.visitDate).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        {getStatusBadge(record.status || 'completed')}
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-700">
                          {record.createdBy?.fullName || record.createdBy?.username || 'System'}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => navigate(`/records/${record._id}`)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition border border-gray-200"
                            title="View Record"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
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
                  Showing {((page - 1) * 10) + 1} to {Math.min(page * 10, data.pagination.total)} of {data.pagination.total} records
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

export default RecordList;
