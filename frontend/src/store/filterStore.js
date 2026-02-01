import { create } from 'zustand';

/**
 * Filter Store - manages filter and pagination state across pages
 * In-memory only (resets on page refresh)
 */
export const useFilterStore = create((set, get) => ({
  // Patients filters
  patients: {
    search: '',
    page: 1,
    limit: 10,
  },

  // Records filters
  records: {
    search: '',
    page: 1,
    limit: 10,
    patientId: '',
    recordType: '',
    status: '',
    recordId: '',
  },

  // Appointments filters
  appointments: {
    search: '',
    page: 1,
    limit: 20,
    status: '',
    appointmentType: '',
    department: '',
    startDate: '',
    endDate: '',
  },

  // Admin - Users filters
  users: {
    search: '',
    page: 1,
    limit: 10,
  },

  // Admin - Audit Logs filters
  auditLogs: {
    username: '',
    action: '',
    resource: '',
    startDate: '',
    endDate: '',
    page: 1,
    limit: 20,
  },

  // Patient Portal appointments filter
  patientAppointments: {
    filter: 'all', // 'all' | 'upcoming' | 'past'
  },

  // Patient Portal records filter
  patientRecords: {
    page: 1,
    limit: 10,
  },

  // ============ Actions ============

  /**
   * Set a single filter value
   * @param {string} section - Filter section (patients, records, etc.)
   * @param {string} filterKey - The filter key to update
   * @param {any} value - The new value
   */
  setFilter: (section, filterKey, value) => {
    set((state) => ({
      [section]: {
        ...state[section],
        [filterKey]: value,
        // Reset page to 1 when filters change (except for page itself)
        ...(filterKey !== 'page' && filterKey !== 'limit' ? { page: 1 } : {}),
      },
    }));
  },

  /**
   * Set multiple filters at once
   * @param {string} section - Filter section
   * @param {object} filters - Object with filter key-value pairs
   */
  setFilters: (section, filters) => {
    set((state) => ({
      [section]: {
        ...state[section],
        ...filters,
      },
    }));
  },

  /**
   * Reset filters for a section to defaults
   * @param {string} section - Filter section to reset
   */
  resetFilters: (section) => {
    const defaults = {
      patients: { search: '', page: 1, limit: 10 },
      records: { search: '', page: 1, limit: 10, patientId: '', recordType: '', status: '', recordId: '' },
      appointments: { search: '', page: 1, limit: 20, status: '', appointmentType: '', department: '', startDate: '', endDate: '' },
      users: { search: '', page: 1, limit: 10 },
      auditLogs: { username: '', action: '', resource: '', startDate: '', endDate: '', page: 1, limit: 20 },
      patientAppointments: { filter: 'all' },
      patientRecords: { page: 1, limit: 10 },
    };

    if (defaults[section]) {
      set({ [section]: defaults[section] });
    }
  },

  /**
   * Set page for a section
   * @param {string} section - Filter section
   * @param {number} page - Page number
   */
  setPage: (section, page) => {
    set((state) => ({
      [section]: {
        ...state[section],
        page,
      },
    }));
  },

  /**
   * Get filters for a section
   * @param {string} section - Filter section
   */
  getFilters: (section) => {
    return get()[section] || {};
  },

  /**
   * Reset all filters to defaults
   */
  resetAllFilters: () => {
    set({
      patients: { search: '', page: 1, limit: 10 },
      records: { search: '', page: 1, limit: 10, patientId: '', recordType: '', status: '', recordId: '' },
      appointments: { search: '', page: 1, limit: 20, status: '', appointmentType: '', department: '', startDate: '', endDate: '' },
      users: { search: '', page: 1, limit: 10 },
      auditLogs: { username: '', action: '', resource: '', startDate: '', endDate: '', page: 1, limit: 20 },
      patientAppointments: { filter: 'all' },
      patientRecords: { page: 1, limit: 10 },
    });
  },
}));
