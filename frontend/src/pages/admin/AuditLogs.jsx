import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, Filter, Download, Search, Calendar, ScrollText, ChevronDown } from 'lucide-react';
import apiClient from '../../api/client';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

const ACTIONS = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'READ',
  'LOGIN',
  'LOGOUT',
  'FAILED_LOGIN',
  '2FA_SETUP',
  '2FA_VERIFY',
];

const RESOURCES = [
  'Patient',
  'MedicalRecord',
  'User',
  'Role',
];

const AuditLogs = () => {
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    username: '',
    action: '',
    resource: '',
    startDate: '',
    endDate: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, filters],
    queryFn: async () => {
      const params = { page, limit: 20 };
      if (filters.username) params.username = filters.username;
      if (filters.action) params.action = filters.action;
      if (filters.resource) params.resource = filters.resource;
      if (filters.startDate) params.startDate = new Date(filters.startDate).toISOString();
      if (filters.endDate) {
        const endDate = new Date(filters.endDate);
        endDate.setHours(23, 59, 59, 999);
        params.endDate = endDate.toISOString();
      }

      const response = await apiClient.get('/admin/audit-logs', { params });
      return response.data.data;
    },
  });

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({
      username: '',
      action: '',
      resource: '',
      startDate: '',
      endDate: '',
    });
    setPage(1);
  };

  const hasActiveFilters =
    filters.username || filters.action || filters.resource || filters.startDate || filters.endDate;

  const exportLogs = () => {
    // In a real application, this would download a CSV or Excel file
    const logs = data?.logs || [];
    const csv = [
      ['Timestamp', 'Username', 'Action', 'Resource', 'Resource ID', 'IP Address', 'Details'],
      ...logs.map((log) => [
        new Date(log.timestamp).toLocaleString(),
        log.username,
        log.action,
        log.resource || '',
        log.resourceId || '',
        log.ipAddress || '',
        JSON.stringify(log.details || {}),
      ]),
    ]
      .map((row) => row.map((cell) => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="p-6">
      {/* Breadcrumb */}
      <div className="mb-4 text-sm text-gray-600">
        <Link to="/dashboard" className="hover:text-indigo-600">Dashboard</Link>
        <span className="mx-2">/</span>
        <Link to="/admin" className="hover:text-indigo-600">Admin</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-900 font-medium">Audit Logs</span>
      </div>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ScrollText className="w-7 h-7" />
          Audit Logs
        </h1>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Action</label>
            <select
              value={filters.action}
              onChange={(e) => handleFilterChange('action', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="">All Actions</option>
              {ACTIONS.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">User</label>
            <input
              type="text"
              placeholder="Search by username..."
              value={filters.username}
              onChange={(e) => handleFilterChange('username', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={() => setPage(1)}
              className="w-full px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
            >
              <Filter className="w-5 h-5" />
              Filter
            </button>
          </div>
        </div>
      </div>

      {/* Activity Log */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <h2 className="font-semibold text-gray-900">Activity Log ({data?.pagination?.total || 0} entries)</h2>
        </div>

        {/* Logs Table */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            <p className="mt-2 text-gray-600">Loading logs...</p>
          </div>
        ) : !data?.logs || data.logs.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No audit logs found
            {hasActiveFilters && ' matching the selected filters'}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Timestamp</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">User</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Action</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Resource</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Resource ID</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">IP Address</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-700 text-sm">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {data.logs.map((log, index) => (
                    <tr key={log._id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                      <td className="py-4 px-6">
                        <div className="text-sm text-gray-900">
                          {new Date(log.timestamp).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit'
                          })}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-medium text-gray-900">{log.user?.username || log.username || 'system'}</div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-700">{log.resource || '-'}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-700">{log.resourceId ? String(log.resourceId).slice(0, 10) + '...' : '-'}</span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-sm text-red-600 font-mono">{log.ipAddress || '127.0.0.1'}</div>
                      </td>
                      <td className="py-4 px-6">
                        {log.details && Object.keys(log.details).length > 0 ? (
                          <button className="text-sm text-blue-600 hover:text-blue-700">
                            <span className="inline-flex items-center gap-1">
                              page: 1
                              <ChevronDown className="w-3 h-3" />
                            </span>
                          </button>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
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
                  Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, data.pagination.total)} of {data.pagination.total} logs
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

const getActionColor = (action) => {
  const colors = {
    CREATE: 'bg-green-100 text-green-800',
    UPDATE: 'bg-blue-100 text-blue-800',
    DELETE: 'bg-red-100 text-red-800',
    READ: 'bg-gray-100 text-gray-800',
    LOGIN: 'bg-purple-100 text-purple-800',
    LOGOUT: 'bg-gray-100 text-gray-800',
    FAILED_LOGIN: 'bg-red-100 text-red-800',
    '2FA_SETUP': 'bg-indigo-100 text-indigo-800',
    '2FA_VERIFY': 'bg-indigo-100 text-indigo-800',
  };

  return colors[action] || 'bg-gray-100 text-gray-800';
};

export default AuditLogs;
