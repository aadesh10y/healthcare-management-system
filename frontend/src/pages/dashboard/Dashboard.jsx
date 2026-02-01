import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { Users, FileText, UserCircle, Shield, Search, Eye, BarChart3, UserCog, X } from 'lucide-react';
import { useDashboardStats, useRecentActivity } from '../../hooks/queries/useDashboard';

const Dashboard = () => {
  const { user } = useAuthStore();
  const [showWelcome, setShowWelcome] = useState(true);

  // Use React Query hooks for data fetching
  const { data: stats = { patients: 0, records: 0, users: 0, roles: 0 }, isLoading: statsLoading } = useDashboardStats();
  const { data: recentActivity = [] } = useRecentActivity(3);

  const metricCards = [
    {
      name: 'Total Patients',
      value: stats.patients,
      icon: Users,
      bgColor: 'bg-gradient-to-br from-purple-500 to-purple-600',
      textColor: 'text-white',
      change: '+50 this month'
    },
    {
      name: 'Medical Records',
      value: stats.records,
      icon: FileText,
      bgColor: 'bg-gradient-to-br from-green-500 to-green-600',
      textColor: 'text-white',
      change: '+99 this month'
    },
    {
      name: 'Active Users',
      value: stats.users,
      icon: UserCircle,
      bgColor: 'bg-gradient-to-br from-pink-500 to-pink-600',
      textColor: 'text-white',
      change: 'System staff'
    },
    {
      name: 'Your Roles',
      value: stats.roles,
      icon: Shield,
      bgColor: 'bg-gradient-to-br from-cyan-400 to-cyan-500',
      textColor: 'text-white',
      change: ''
    },
  ];

  const quickActions = [
    {
      name: 'Search Patients',
      icon: Search,
      link: '/patients',
      iconColor: 'text-blue-600'
    },
    {
      name: 'View Records',
      icon: Eye,
      link: '/records',
      iconColor: 'text-green-600'
    },
    {
      name: 'View Analytics',
      icon: BarChart3,
      link: '/analytics',
      iconColor: 'text-purple-600'
    },
    {
      name: 'Manage Users',
      icon: UserCog,
      link: '/admin/users',
      iconColor: 'text-orange-600'
    },
  ];

  return (
    <div className="p-6">
      {/* Welcome Banner */}
      {showWelcome && (
        <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between">
          <div>
            <p className="text-green-800 font-medium">Welcome back, {user?.username}!</p>
          </div>
          <button
            onClick={() => setShowWelcome(false)}
            className="text-green-600 hover:text-green-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      <h1 className="text-2xl font-bold text-gray-900 mb-6">Welcome, {user?.username}!</h1>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {metricCards.map((card) => (
          <div key={card.name} className={`${card.bgColor} rounded-lg shadow-lg p-6 ${card.textColor}`}>
            <div className="flex items-center justify-between mb-3">
              <card.icon className="w-10 h-10" />
            </div>
            <p className="text-4xl font-bold mb-1">{card.value}</p>
            <p className="text-sm opacity-90 mb-1">{card.name}</p>
            {card.change && <p className="text-xs opacity-75">{card.change}</p>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-gray-700" />
              <h2 className="text-lg font-bold text-gray-900">Quick Actions</h2>
            </div>
            <div className="space-y-3">
              {quickActions.map((action) => (
                <Link
                  key={action.name}
                  to={action.link}
                  className="block w-full"
                >
                  <button className="w-full flex items-center gap-3 px-4 py-3 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg transition text-left">
                    <action.icon className={`w-5 h-5 ${action.iconColor}`} />
                    <span className="text-gray-700 font-medium">{action.name}</span>
                  </button>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Recent System Activity */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-gray-700" />
                <h2 className="text-lg font-bold text-gray-900">Recent System Activity</h2>
              </div>
              {user?.roles?.includes('Admin') && (
                <Link to="/admin/audit-logs" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                  View All
                </Link>
              )}
            </div>

            {!user?.roles?.includes('Admin') ? (
              <p className="text-gray-500 text-center py-8">This section is only available for administrators</p>
            ) : recentActivity.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left text-xs font-semibold text-gray-600 pb-3">Time</th>
                      <th className="text-left text-xs font-semibold text-gray-600 pb-3">User</th>
                      <th className="text-left text-xs font-semibold text-gray-600 pb-3">Action</th>
                      <th className="text-left text-xs font-semibold text-gray-600 pb-3">Resource</th>
                      <th className="text-left text-xs font-semibold text-gray-600 pb-3">IP Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentActivity.map((log, index) => (
                      <tr key={index} className="border-b border-gray-100">
                        <td className="py-3 text-sm text-gray-700">
                          {new Date(log.timestamp).toLocaleString('en-US', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>
                        <td className="py-3 text-sm text-gray-700">{log.user?.username || 'system'}</td>
                        <td className="py-3">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-700 text-white">
                            {log.action}
                          </span>
                        </td>
                        <td className="py-3 text-sm text-gray-700">{log.resource || '-'}</td>
                        <td className="py-3 text-sm text-red-600">{log.ipAddress}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No recent activity</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
