/**
 * Query Key Factory
 * Centralized query keys for React Query cache management
 */

export const queryKeys = {
  // Patients
  patients: {
    all: ['patients'],
    lists: () => [...queryKeys.patients.all, 'list'],
    list: (filters) => [...queryKeys.patients.lists(), filters],
    details: () => [...queryKeys.patients.all, 'detail'],
    detail: (id) => [...queryKeys.patients.details(), id],
  },

  // Records
  records: {
    all: ['records'],
    lists: () => [...queryKeys.records.all, 'list'],
    list: (filters) => [...queryKeys.records.lists(), filters],
    details: () => [...queryKeys.records.all, 'detail'],
    detail: (id) => [...queryKeys.records.details(), id],
    byPatient: (patientId) => [...queryKeys.records.all, 'byPatient', patientId],
  },

  // Appointments
  appointments: {
    all: ['appointments'],
    lists: () => [...queryKeys.appointments.all, 'list'],
    list: (filters) => [...queryKeys.appointments.lists(), filters],
    details: () => [...queryKeys.appointments.all, 'detail'],
    detail: (id) => [...queryKeys.appointments.details(), id],
  },

  // Admin
  admin: {
    stats: () => ['admin', 'stats'],
    users: {
      all: ['admin', 'users'],
      lists: () => [...queryKeys.admin.users.all, 'list'],
      list: (filters) => [...queryKeys.admin.users.lists(), filters],
      details: () => [...queryKeys.admin.users.all, 'detail'],
      detail: (id) => [...queryKeys.admin.users.details(), id],
    },
    roles: {
      all: ['admin', 'roles'],
      lists: () => [...queryKeys.admin.roles.all, 'list'],
      list: () => [...queryKeys.admin.roles.lists()],
      details: () => [...queryKeys.admin.roles.all, 'detail'],
      detail: (id) => [...queryKeys.admin.roles.details(), id],
    },
    auditLogs: {
      all: ['admin', 'audit-logs'],
      lists: () => [...queryKeys.admin.auditLogs.all, 'list'],
      list: (filters) => [...queryKeys.admin.auditLogs.lists(), filters],
    },
  },

  // Dashboard
  dashboard: {
    all: ['dashboard'],
    stats: () => [...queryKeys.dashboard.all, 'stats'],
    recentActivity: () => [...queryKeys.dashboard.all, 'recentActivity'],
  },

  // Analytics
  analytics: {
    all: ['analytics'],
    stats: () => [...queryKeys.analytics.all, 'stats'],
    patientStats: () => [...queryKeys.analytics.all, 'patientStats'],
    recordStats: () => [...queryKeys.analytics.all, 'recordStats'],
  },

  // Settings
  settings: {
    all: ['settings'],
    security: () => [...queryKeys.settings.all, 'security'],
    twoFA: () => [...queryKeys.settings.all, '2fa'],
    system: () => [...queryKeys.settings.all, 'system'],
  },

  // Patient Portal
  patientPortal: {
    profile: () => ['patient-portal', 'profile'],
    records: {
      all: ['patient-portal', 'records'],
      lists: () => [...queryKeys.patientPortal.records.all, 'list'],
      list: (filters) => [...queryKeys.patientPortal.records.lists(), filters],
      details: () => [...queryKeys.patientPortal.records.all, 'detail'],
      detail: (id) => [...queryKeys.patientPortal.records.details(), id],
    },
    appointments: {
      all: ['patient-portal', 'appointments'],
      lists: () => [...queryKeys.patientPortal.appointments.all, 'list'],
      list: (filter) => [...queryKeys.patientPortal.appointments.lists(), filter],
      next: () => [...queryKeys.patientPortal.appointments.all, 'next'],
    },
    booking: {
      departments: () => ['patient-portal', 'booking', 'departments'],
      providers: (deptId) => ['patient-portal', 'booking', 'providers', deptId],
      appointmentTypes: () => ['patient-portal', 'booking', 'appointment-types'],
      slots: (params) => ['patient-portal', 'booking', 'slots', params],
    },
    notifications: {
      all: ['patient-portal', 'notifications'],
      list: (filters) => ['patient-portal', 'notifications', 'list', filters],
      unreadCount: () => ['patient-portal', 'notifications', 'unread-count'],
    },
  },
};
