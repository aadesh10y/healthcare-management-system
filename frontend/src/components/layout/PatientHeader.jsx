import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, User, Settings, LogOut, ChevronDown, ChevronLeft } from 'lucide-react';
import { usePatientAuthStore } from '../../store/patientAuthStore';
import { usePatientProfile } from '../../hooks/patient-portal/usePatientProfile';
import NotificationBell from '../notifications/NotificationBell';
import toast from 'react-hot-toast';

const PatientHeader = ({ title, subtitle, showBackButton = false }) => {
  const navigate = useNavigate();
  const { patient, isAuthenticated, logout } = usePatientAuthStore();
  const [showMenu, setShowMenu] = useState(false);

  // Fetch full profile data using the hook
  const { data: profile } = usePatientProfile();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/patient/login');
  };

  if (!isAuthenticated || !patient) return null;

  // Use profile data if available, otherwise fall back to localStorage data
  const displayData = profile || patient;

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {showBackButton && (
              <button
                onClick={() => navigate('/patient/dashboard')}
                className="text-gray-600 hover:text-gray-900"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}
            {title ? (
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
                {subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center">
                  <Heart className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Patient Portal</h1>
                  <p className="text-sm text-gray-600">Welcome back, {displayData.firstName}</p>
                </div>
              </div>
            )}
          </div>

          {/* Notifications and User Menu */}
          <div className="flex items-center gap-4">
            <NotificationBell />

            {/* User Menu Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-gray-50 transition"
              >
              <div className="flex items-center justify-center w-9 h-9 bg-primary-600 rounded-full text-white font-semibold">
                {displayData.firstName?.charAt(0).toUpperCase()}
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-sm font-medium text-gray-900">
                  {displayData.firstName} {displayData.lastName}
                </p>
                <p className="text-xs text-gray-500">Patient ID: {displayData.patientId}</p>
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
                    <p className="text-sm font-medium text-gray-900">
                      {displayData.firstName} {displayData.lastName}
                    </p>
                    {displayData.email ? (
                      <p className="text-xs text-gray-500 mt-1">{displayData.email}</p>
                    ) : (
                      <p className="text-xs text-gray-400 mt-1 italic">No email set</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">ID: {displayData.patientId}</p>
                  </div>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      navigate('/patient/profile');
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-3 text-gray-700"
                  >
                    <User className="w-4 h-4" />
                    My Profile
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      navigate('/patient/settings');
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-3 text-gray-700"
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      handleLogout();
                    }}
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
      </div>
    </header>
  );
};

export default PatientHeader;
