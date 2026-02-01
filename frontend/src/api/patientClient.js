import axios from 'axios';
import toast from 'react-hot-toast';
import { usePatientAuthStore } from '../store/patientAuthStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api';

// Create patient portal axios instance
const patientApiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add patient auth token
patientApiClient.interceptors.request.use(
  (config) => {
    const { tempToken, accessToken } = usePatientAuthStore.getState();
    // Use temp token if available (first-time password change), otherwise use access token
    const token = tempToken || accessToken;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors and token refresh
patientApiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle token expiration
    if (error.response?.status === 401 && error.response?.data?.error?.code === 'TOKEN_EXPIRED') {
      if (!originalRequest._retry) {
        originalRequest._retry = true;

        try {
          const { refreshToken, setAccessToken, logout } = usePatientAuthStore.getState();

          if (!refreshToken) {
            // Logout and redirect to patient login
            logout();
            window.location.href = '/patient/login';
            return Promise.reject(error);
          }

          // Refresh token
          const response = await axios.post(`${API_URL}/patient-portal/refresh`, {
            refreshToken,
          });

          const newAccessToken = response.data.data.accessToken;

          // Update stored token using the store
          setAccessToken(newAccessToken);

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return patientApiClient(originalRequest);

        } catch (refreshError) {
          // Refresh failed, logout patient
          usePatientAuthStore.getState().logout();
          window.location.href = '/patient/login';
          return Promise.reject(refreshError);
        }
      }
    }

    // Handle other 401 errors
    if (error.response?.status === 401) {
      const errorCode = error.response?.data?.error?.code;

      // Don't redirect for password change required or invalid credentials
      if (errorCode === 'PASSWORD_CHANGE_REQUIRED' || errorCode === 'INVALID_CREDENTIALS') {
        return Promise.reject(error);
      }

      // Clear patient session and redirect to login
      usePatientAuthStore.getState().logout();
      window.location.href = '/patient/login';
    }

    // Don't show toast for errors that will be handled by the component
    const errorCode = error.response?.data?.error?.code;
    const noToastErrors = [
      'PASSWORD_CHANGE_REQUIRED',
      'INVALID_CREDENTIALS',
      'INVALID_PASSWORD',
      'SAME_PASSWORD',
      'WEAK_PASSWORD'
    ];

    if (!noToastErrors.includes(errorCode)) {
      const errorMessage = error.response?.data?.error?.message || 'An error occurred. Please try again.';
      toast.error(errorMessage);
    }

    return Promise.reject(error);
  }
);

export default patientApiClient;
