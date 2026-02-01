// Query Key Factory
export { queryKeys } from './queryKeys';

// Dashboard Hooks
export { useDashboardStats, useRecentActivity } from './useDashboard';

// Analytics Hooks
export { useAnalyticsStats, usePatientStats, useRecordStats } from './useAnalytics';

// Patient Hooks
export {
  usePatients,
  usePatient,
  useCreatePatient,
  useUpdatePatient,
  useDeletePatient,
  useEnablePatientPortal,
  useDisablePatientPortal,
  useResetPatientPortalPassword,
} from './usePatients';

// Record Hooks
export {
  useRecords,
  useRecord,
  useRecordsByPatient,
  useCreateRecord,
  useUpdateRecord,
  useDeleteRecord,
} from './useRecords';

// Appointment Hooks
export {
  useAppointments,
  useAppointment,
  useCreateAppointment,
  useUpdateAppointment,
  useCancelAppointment,
} from './useAppointments';

// Admin Hooks
export {
  useUsers,
  useUser,
  useCreateUser,
  useUpdateUser,
  useUnlockUser,
  useToggleUserStatus,
  useResetUserPassword,
  useRoles,
  useRoleDetails,
  useAuditLogs,
  useAdminStats,
} from './useAdmin';

// Settings Hooks
export {
  useSecuritySettings,
  use2FAStatus,
  useSystemSettings,
  useSetup2FA,
  useVerify2FA,
  useDisable2FA,
  useRegenerateBackupCodes,
  useChangePassword,
} from './useSettings';
