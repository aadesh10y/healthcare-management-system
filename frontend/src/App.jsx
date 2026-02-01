import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Login from './pages/auth/Login';
import Setup2FA from './pages/auth/Setup2FA';
import Dashboard from './pages/dashboard/Dashboard';
import Analytics from './pages/analytics/Analytics';
import ChangePassword from './pages/auth/ChangePassword';
import PatientList from './pages/patients/PatientList';
import PatientRegister from './pages/patients/PatientRegister';
import PatientEdit from './pages/patients/PatientEdit';
import PatientView from './pages/patients/PatientView';
import RecordList from './pages/records/RecordList';
import RecordCreate from './pages/records/RecordCreate';
import RecordView from './pages/records/RecordView';
import AppointmentList from './pages/appointments/AppointmentList';
import AppointmentCreate from './pages/appointments/AppointmentCreate';
import AppointmentView from './pages/appointments/AppointmentView';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import RoleManagement from './pages/admin/RoleManagement';
import AuditLogs from './pages/admin/AuditLogs';
import Settings from './pages/settings/Settings';
import PatientLogin from './pages/patientPortal/PatientLogin';
import PatientPortalRegister from './pages/patientPortal/PatientRegister';
import PatientChangePassword from './pages/patientPortal/PatientChangePassword';
import PatientDashboard from './pages/patientPortal/PatientDashboard';
import PatientRecords from './pages/patientPortal/PatientRecords';
import PatientProfile from './pages/patientPortal/PatientProfile';
import PatientAppointments from './pages/patientPortal/PatientAppointments';
import PatientBookAppointment from './pages/patientPortal/PatientBookAppointment';
import PatientSettings from './pages/patientPortal/PatientSettings';
import PatientNotifications from './pages/patientPortal/PatientNotifications';
import Layout from './components/layout/Layout';

function App() {
  const { isAuthenticated, user, initializeAuth } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <Routes>
      {/* Staff Login Route */}
      <Route
        path="/login"
        element={
          isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
        }
      />

      {/* 2FA Setup Route (Public - accessed during mandatory setup) */}
      <Route path="/setup-2fa" element={<Setup2FA />} />

      {/* Patient Portal Routes (Public) */}
      <Route path="/patient/login" element={<PatientLogin />} />
      <Route path="/patient/register" element={<PatientPortalRegister />} />
      <Route path="/patient/change-password" element={<PatientChangePassword />} />
      <Route path="/patient/dashboard" element={<PatientDashboard />} />
      <Route path="/patient/appointments" element={<PatientAppointments />} />
      <Route path="/patient/appointments/book" element={<PatientBookAppointment />} />
      <Route path="/patient/records" element={<PatientRecords />} />
      <Route path="/patient/records/:id" element={<PatientRecords />} />
      <Route path="/patient/profile" element={<PatientProfile />} />
      <Route path="/patient/settings" element={<PatientSettings />} />
      <Route path="/patient/notifications" element={<PatientNotifications />} />

      {/* Protected Staff Routes */}
      <Route
        path="/*"
        element={
          isAuthenticated ? (
            <Layout>
              <Routes>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/change-password" element={<ChangePassword />} />
                <Route path="/settings" element={<Settings />} />

                {/* Patient Management routes */}
                <Route path="/patients" element={<PatientList />} />
                <Route path="/patients/register" element={<PatientRegister />} />
                <Route path="/patients/:id/edit" element={<PatientEdit />} />
                <Route path="/patients/:id" element={<PatientView />} />

                {/* Medical Record routes */}
                <Route path="/records" element={<RecordList />} />
                <Route path="/records/create" element={<RecordCreate />} />
                <Route path="/records/:id" element={<RecordView />} />

                {/* Appointment routes */}
                <Route path="/appointments" element={<AppointmentList />} />
                <Route path="/appointments/create" element={<AppointmentCreate />} />
                <Route path="/appointments/:id" element={<AppointmentView />} />

                {/* Admin routes */}
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<UserManagement />} />
                <Route path="/admin/roles" element={<RoleManagement />} />
                <Route path="/admin/audit-logs" element={<AuditLogs />} />

                {/* Default route */}
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  );
}

export default App;
