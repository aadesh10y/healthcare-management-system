// Patient Profile Hooks
export {
  usePatientProfile,
  useUpdatePatientProfile,
  usePatientChangePassword,
} from './usePatientProfile';

// Patient Records Hooks
export {
  usePatientRecords,
  usePatientRecord,
} from './usePatientRecords';

// Patient Appointments Hooks
export {
  usePatientAppointments,
  usePatientNextAppointment,
  useUpdateAppointmentNotes,
  useCancelPatientAppointment,
} from './usePatientAppointments';

// Patient Booking Hooks
export {
  useDepartments,
  useProviders,
  useAppointmentTypes,
  useAvailableSlots,
  useBookAppointment,
} from './usePatientBooking';

// Patient Notifications Hooks
export {
  useNotifications,
  useUnreadCount,
  useMarkAsRead,
  useMarkAllAsRead,
} from './useNotifications';
