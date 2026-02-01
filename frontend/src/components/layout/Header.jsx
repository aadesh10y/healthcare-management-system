import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogOut, User, KeyRound, ChevronDown, Settings } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import apiClient from '../../api/client';
import toast from 'react-hot-toast';

const Header = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [showMenu, setShowMenu] = React.useState(false);

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout');
      logout();
      navigate('/login');
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      logout();
      navigate('/login');
    }
  };

  // Get current page name from pathname
  const getPageName = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard';
    if (path === '/analytics') return 'Analytics & Insights';
    if (path === '/settings') return 'Settings';
    if (path.startsWith('/patients')) return 'Patients';
    if (path.startsWith('/records')) return 'Medical Records';
    if (path.startsWith('/admin/users')) return 'User Management';
    if (path.startsWith('/admin/roles')) return 'Roles & Permissions';
    if (path.startsWith('/admin/audit-logs')) return 'Audit Logs';
    if (path.startsWith('/admin')) return 'Administration';
    return 'Dashboard';
  };

  return (
    <header className="fixed top-0 left-64 right-0 bg-white border-b border-gray-200 z-40 h-16">
      <div className="px-6 h-full flex items-center justify-between">
        {/* Page Title/Breadcrumb */}
        <div className="flex items-center">
          <h1 className="text-xl font-semibold text-gray-800">
            {getPageName()}
          </h1>
        </div>

        {/* User Menu */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-gray-50 transition"
            >
              <div className="flex items-center justify-center w-9 h-9 bg-indigo-600 rounded-full text-white font-semibold">
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user?.fullName || user?.username}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-500" />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">{user?.fullName || user?.username}</p>
                    <p className="text-xs text-gray-500 mt-1">{user?.email}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {user?.roles?.map((role) => (
                        <span key={role} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-700">
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      navigate('/settings');
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-3 text-gray-700"
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      navigate('/change-password');
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-3 text-gray-700"
                  >
                    <KeyRound className="w-4 h-4" />
                    Change Password
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-3 text-red-600"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
