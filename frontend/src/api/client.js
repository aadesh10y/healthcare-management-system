import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add auth token
apiClient.interceptors.request.use(
  (config) => {
    const { accessToken } = useAuthStore.getState();

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors and token refresh
apiClient.interceptors.response.use(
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
          const { refreshToken, setAccessToken, logout } = useAuthStore.getState();

          if (!refreshToken) {
            logout();
            window.location.href = '/login';
            return Promise.reject(error);
          }

          // Refresh token
          const response = await axios.post(`${API_URL}/auth/refresh`, {
            refreshToken,
          });

          const newAccessToken = response.data.data.accessToken;

          setAccessToken(newAccessToken);

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return apiClient(originalRequest);

        } catch (refreshError) {
          // Refresh failed, logout user
          useAuthStore.getState().logout();
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      }
    }

    // Handle other 401 errors (but not for login attempts)
    const isLoginRequest = originalRequest.url?.includes('/auth/login') ||
                           originalRequest.url?.includes('/patient-portal/login');
    if (error.response?.status === 401 && !isLoginRequest) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
      return Promise.reject(error);
    }

    // Handle error messages - backend may return error as string or object
    const errorData = error.response?.data;
    if (errorData?.error) {
      const errorMessage = typeof errorData.error === 'string'
        ? errorData.error
        : errorData.error.message;
      if (errorMessage) {
        toast.error(errorMessage);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
