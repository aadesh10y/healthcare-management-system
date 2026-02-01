import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const usePatientAuthStore = create(
  persist(
    (set, get) => ({
      patient: null,
      accessToken: null,
      refreshToken: null,
      tempToken: null, // For first-time password change flow
      isAuthenticated: false,

      // Login
      login: (patientData, accessToken, refreshToken) => {
        set({
          patient: patientData,
          accessToken,
          refreshToken,
          tempToken: null,
          isAuthenticated: true,
        });
      },

      // Logout
      logout: () => {
        set({
          patient: null,
          accessToken: null,
          refreshToken: null,
          tempToken: null,
          isAuthenticated: false,
        });
      },

      // Update patient data
      setPatient: (patientData) => {
        set({ patient: patientData });
      },

      // Update tokens
      setTokens: (accessToken, refreshToken) => {
        set({ accessToken, refreshToken });
      },

      // Update access token only (for token refresh)
      setAccessToken: (accessToken) => {
        set({ accessToken });
      },

      // Set temp token for password change flow
      setTempToken: (tempToken) => {
        set({ tempToken, isAuthenticated: false });
      },

      // Clear temp token after password change
      clearTempToken: () => {
        set({ tempToken: null });
      },

      // Initialize auth from storage
      initializeAuth: () => {
        const state = get();
        if (state.accessToken && state.patient) {
          set({ isAuthenticated: true });
        }
      },

      // Get current patient ID
      getPatientId: () => {
        const { patient } = get();
        return patient?.patientId || patient?._id || null;
      },
    }),
    {
      name: 'patient-auth-storage',
      partialize: (state) => ({
        patient: state.patient,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    }
  )
);
