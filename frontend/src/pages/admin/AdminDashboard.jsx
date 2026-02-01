import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  Lock,
  Shield,
  Activity,
  FileText,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import apiClient from '../../api/client';
import Button from '../../components/common/Button';

const AdminDashboard = () => {
  const navigate = useNavigate();

  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const response = await apiClient.get('/admin/stats');
      return response.data.data;
    },
  });

  const { data: recentLogs } = useQuery({
    queryKey: ['recent-audit-logs'],
    queryFn: async () => {
      const response = await apiClient.get('/admin/audit-logs', {
        params: { limit: 10, page: 1 },
      });
      return response.data.data.logs;
    },
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-1">System overview and statistics</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Users"
          value={stats?.users?.total || 0}
          icon={<Users className="w-6 h-6" />}
          color="blue"
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title="Active Users"
          value={stats?.users?.active || 0}
          icon={<UserCheck className="w-6 h-6" />}
          color="green"
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title="Locked Accounts"
          value={stats?.users?.locked || 0}
          icon={<Lock className="w-6 h-6" />}
          color="red"
          alert={stats?.users?.locked > 0}
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title="Expiring Passwords"
          value={stats?.users?.expiringPasswords || 0}
          icon={<AlertTriangle className="w-6 h-6" />}
          color="yellow"
          alert={stats?.users?.expiringPasswords > 0}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <StatCard
          title="Total Patients"
          value={stats?.patients?.total || 0}
          icon={<Users className="w-6 h-6" />}
          color="purple"
          onClick={() => navigate('/patients')}
        />
        <StatCard
          title="Total Records"
          value={stats?.records?.total || 0}
          icon={<FileText className="w-6 h-6" />}
          color="indigo"
          onClick={() => navigate('/records')}
        />
        <StatCard
          title="Failed Logins (24h)"
          value={stats?.security?.failedLogins24h || 0}
          icon={<UserX className="w-6 h-6" />}
          color="red"
          alert={stats?.security?.failedLogins24h > 5}
        />
      </div>

      {/* Security Alerts */}
      {(stats?.users?.locked > 0 || stats?.security?.failedLogins24h > 5) && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-8">
          <div className="flex items-start">
            <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5 mr-3" />
            <div>
              <h3 className="text-sm font-medium text-red-800">Security Alerts</h3>
              <div className="mt-2 text-sm text-red-700">
                <ul className="list-disc list-inside space-y-1">
                  {stats?.users?.locked > 0 && (
                    <li>{stats.users.locked} account(s) are currently locked</li>
                  )}
                  {stats?.security?.failedLogins24h > 5 && (
                    <li>{stats.security.failedLogins24h} failed login attempts in the last 24 hours</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Button
            variant="secondary"
            onClick={() => navigate('/admin/users')}
            className="flex items-center justify-center gap-2"
          >
            <Users className="w-4 h-4" />
            Manage Users
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate('/admin/roles')}
            className="flex items-center justify-center gap-2"
          >
            <Shield className="w-4 h-4" />
            Manage Roles
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate('/admin/audit-logs')}
            className="flex items-center justify-center gap-2"
          >
            <Activity className="w-4 h-4" />
            View Audit Logs
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate('/patients/register')}
            className="flex items-center justify-center gap-2"
          >
            <TrendingUp className="w-4 h-4" />
            Add Patient
          </Button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Recent Activity</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/admin/audit-logs')}>
            View All
          </Button>
        </div>
        {recentLogs && recentLogs.length > 0 ? (
          <div className="space-y-3">
            {recentLogs.map((log) => (
              <div
                key={log._id}
                className="flex items-start justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{log.username}</span>
                    <span className="text-sm text-gray-600">{log.action}</span>
                    {log.resource && (
                      <>
                        <span className="text-sm text-gray-400">on</span>
                        <span className="text-sm font-medium text-gray-700">{log.resource}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                    <span>{new Date(log.timestamp).toLocaleString()}</span>
                    {log.ipAddress && (
                      <>
                        <span>•</span>
                        <span>{log.ipAddress}</span>
                      </>
                    )}
                  </div>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${getActionColor(log.action)}`}>
                  {log.action}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 py-4">No recent activity</p>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, color, onClick, alert = false }) => {
  const colors = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    red: 'bg-red-100 text-red-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    purple: 'bg-purple-100 text-purple-600',
    indigo: 'bg-indigo-100 text-indigo-600',
  };

  return (
    <div
      className={`bg-white rounded-lg shadow-md p-6 ${onClick ? 'cursor-pointer hover:shadow-lg transition-shadow' : ''} ${alert ? 'ring-2 ring-red-400' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className={`p-3 rounded-full ${colors[color]}`}>{icon}</div>
      </div>
    </div>
  );
};

const getActionColor = (action) => {
  const colors = {
    CREATE: 'bg-green-100 text-green-800',
    UPDATE: 'bg-blue-100 text-blue-800',
    DELETE: 'bg-red-100 text-red-800',
    LOGIN: 'bg-purple-100 text-purple-800',
    LOGOUT: 'bg-gray-100 text-gray-800',
    FAILED_LOGIN: 'bg-red-100 text-red-800',
    '2FA_SETUP': 'bg-indigo-100 text-indigo-800',
    '2FA_VERIFY': 'bg-indigo-100 text-indigo-800',
  };

  return colors[action] || 'bg-gray-100 text-gray-800';
};

export default AdminDashboard;
