import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../api/client';
import { queryKeys } from './queryKeys';
import toast from 'react-hot-toast';

/**
 * Hook to fetch security settings
 */
export const useSecuritySettings = () => {
  return useQuery({
    queryKey: queryKeys.settings.security(),
    queryFn: async () => {
      const response = await apiClient.get('/settings/security');
      return response.data.data;
    },
  });
};

/**
 * Hook to fetch 2FA status
 */
export const use2FAStatus = () => {
  return useQuery({
    queryKey: queryKeys.settings.twoFA(),
    queryFn: async () => {
      const response = await apiClient.get('/settings/2fa/status');
      return response.data.data;
    },
  });
};

/**
 * Hook to fetch system settings (admin only)
 */
export const useSystemSettings = () => {
  return useQuery({
    queryKey: queryKeys.settings.system(),
    queryFn: async () => {
      const response = await apiClient.get('/settings/system');
      return response.data.data;
    },
  });
};

/**
 * Hook to setup 2FA - generates QR code
 */
export const useSetup2FA = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.post('/settings/2fa/setup');
      return response.data.data;
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to setup 2FA');
    },
  });
};

/**
 * Hook to verify and enable 2FA
 */
export const useVerify2FA = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (token) => {
      const response = await apiClient.post('/settings/2fa/verify', { token });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.settings.twoFA() });
      toast.success('2FA enabled successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Invalid verification code');
    },
  });
};

/**
 * Hook to disable 2FA
 */
export const useDisable2FA = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (token) => {
      const response = await apiClient.post('/settings/2fa/disable', { token });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.settings.twoFA() });
      toast.success('2FA disabled successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to disable 2FA');
    },
  });
};

/**
 * Hook to regenerate backup codes
 */
export const useRegenerateBackupCodes = () => {
  return useMutation({
    mutationFn: async (token) => {
      const response = await apiClient.post('/settings/2fa/backup-codes', { token });
      return response.data.data;
    },
    onSuccess: () => {
      toast.success('Backup codes regenerated');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to regenerate codes');
    },
  });
};

/**
 * Hook to change password
 */
export const useChangePassword = () => {
  return useMutation({
    mutationFn: async ({ currentPassword, newPassword }) => {
      const response = await apiClient.post('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Password changed successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to change password');
    },
  });
};
