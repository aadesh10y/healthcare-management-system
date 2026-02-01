import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, FileText, Bell, CheckCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import PatientHeader from '../../components/layout/PatientHeader';
import Button from '../../components/common/Button';
import { usePatientAuthStore } from '../../store/patientAuthStore';
import {
  useNotifications,
  useMarkAsRead,
  useMarkAllAsRead,
} from '../../hooks/patient-portal/useNotifications';
import { formatDistanceToNow, format } from 'date-fns';

const PatientNotifications = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = usePatientAuthStore();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useNotifications(page, 20);
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/patient/login');
    }
  }, [isAuthenticated, navigate]);

  const notifications = data?.notifications || [];
  const pagination = data?.pagination;

  const getNotificationIcon = (type) => {
    if (type.includes('appointment')) {
      return <Calendar className="w-6 h-6 text-blue-500" />;
    }
    if (type.includes('record')) {
      return <FileText className="w-6 h-6 text-green-500" />;
    }
    return <Bell className="w-6 h-6 text-gray-500" />;
  };

  const getNotificationTypeLabel = (type) => {
    const labels = {
      appointment_confirmation: 'Appointment Confirmed',
      appointment_reminder_24h: '24h Reminder',
      appointment_reminder_1h: '1h Reminder',
      appointment_cancellation: 'Appointment Cancelled',
      new_medical_record: 'New Record',
    };
    return labels[type] || 'Notification';
  };

  const handleNotificationClick = (notification) => {
    if (!notification.isRead) {
      markAsRead.mutate(notification._id);
    }

    if (notification.type.includes('appointment')) {
      navigate('/patient/appointments');
    } else if (notification.type.includes('record')) {
      if (notification.resourceId) {
        navigate(`/patient/records/${notification.resourceId}`);
      } else {
        navigate('/patient/records');
      }
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PatientHeader title="Notifications" showBackButton />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">All Notifications</h2>
              {pagination && (
                <p className="text-sm text-gray-500 mt-1">
                  {pagination.total} total notifications
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAllAsRead.mutate()}
              disabled={markAllAsRead.isPending}
            >
              <CheckCheck className="w-4 h-4 mr-2" />
              Mark all as read
            </Button>
          </div>

          {/* List */}
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-12 text-center">
              <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications yet</h3>
              <p className="text-gray-500">
                When you receive notifications about appointments or medical records, they'll appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((notification) => (
                <div
                  key={notification._id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`flex items-start gap-4 p-6 cursor-pointer hover:bg-gray-50 transition-colors ${
                    !notification.isRead ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex-shrink-0">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                        {getNotificationTypeLabel(notification.type)}
                      </span>
                      {!notification.isRead && (
                        <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-0.5 rounded">
                          New
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-base ${
                        !notification.isRead ? 'font-semibold text-gray-900' : 'text-gray-700'
                      }`}
                    >
                      {notification.title}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">{notification.message}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                      {' - '}
                      {format(new Date(notification.createdAt), 'MMM d, yyyy h:mm a')}
                    </p>
                  </div>
                  {!notification.isRead && (
                    <div className="flex-shrink-0 mt-2">
                      <div className="w-3 h-3 bg-blue-500 rounded-full" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-50">
              <p className="text-sm text-gray-600">
                Page {page} of {pagination.pages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                  disabled={page === pagination.pages}
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default PatientNotifications;
