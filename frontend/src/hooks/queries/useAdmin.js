import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../api/client';
import { queryKeys } from './queryKeys';
import toast from 'react-hot-toast';

// ============== Users ==============

/**
 * Hook to fetch paginated list of users
 * @param {Object} filters - { page, limit, search }
 */
export const useUsers = (filters = {}) => {
  const { page = 1, limit = 10, search = '' } = filters;

  return useQuery({
    queryKey: queryKeys.admin.users.list({ page, limit, search }),
    queryFn: async () => {
      const response = await apiClient.get('/admin/users', {
        params: { page, limit, search },
      });
      return response.data.data;
    },
  });
};

/**
 * Hook to fetch a single user by ID
 * @param {string} id - User ID
 */
export const useUser = (id) => {
  return useQuery({
    queryKey: queryKeys.admin.users.detail(id),
    queryFn: async () => {
      const response = await apiClient.get(`/admin/users/${id}`);
      return response.data.data;
    },
    enabled: !!id,
  });
};

/**
 * Hook to create a new user
 */
export const useCreateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      const response = await apiClient.post('/admin/users', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.users.all });
      toast.success('User created successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to create user');
    },
  });
};

/**
 * Hook to update a user
 */
export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await apiClient.put(`/admin/users/${id}`, data);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.users.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.users.detail(variables.id) });
      toast.success('User updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update user');
    },
  });
};

/**
 * Hook to unlock a locked user account
 */
export const useUnlockUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.post(`/admin/users/${id}/unlock`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.users.all });
      toast.success('User account unlocked');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to unlock user');
    },
  });
};

/**
 * Hook to toggle user active status
 */
export const useToggleUserStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.post(`/admin/users/${id}/toggle-status`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.users.all });
      toast.success('User status updated');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to update status');
    },
  });
};

/**
 * Hook to reset user password
 */
export const useResetUserPassword = () => {
  return useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.post(`/admin/users/${id}/reset-password`);
      return response.data;
    },
    onSuccess: () => {
      toast.success('Password reset successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to reset password');
    },
  });
};

// ============== Roles ==============

/**
 * Hook to fetch all roles
 */
export const useRoles = () => {
  return useQuery({
    queryKey: queryKeys.admin.roles.list(),
    queryFn: async () => {
      const response = await apiClient.get('/admin/roles');
      return response.data.data;
    },
  });
};

/**
 * Hook to fetch a single role with details
 * @param {string} id - Role ID
 */
export const useRoleDetails = (id) => {
  return useQuery({
    queryKey: queryKeys.admin.roles.detail(id),
    queryFn: async () => {
      const response = await apiClient.get(`/admin/roles/${id}`);
      return response.data.data;
    },
    enabled: !!id,
  });
};

// ============== Audit Logs ==============

/**
 * Hook to fetch paginated audit logs
 * @param {Object} filters - { page, limit, username, action, resource, startDate, endDate }
 */
export const useAuditLogs = (filters = {}) => {
  const { page = 1, limit = 20, username, action, resource, startDate, endDate } = filters;

  return useQuery({
    queryKey: queryKeys.admin.auditLogs.list(filters),
    queryFn: async () => {
      const params = { page, limit };
      if (username) params.username = username;
      if (action) params.action = action;
      if (resource) params.resource = resource;
      if (startDate) params.startDate = new Date(startDate).toISOString();
      if (endDate) params.endDate = new Date(endDate).toISOString();

      const response = await apiClient.get('/admin/audit-logs', { params });
      return response.data.data;
    },
  });
};

// ============== Admin Stats ==============

/**
 * Hook to fetch admin dashboard stats
 */
export const useAdminStats = () => {
  return useQuery({
    queryKey: queryKeys.admin.stats(),
    queryFn: async () => {
      const response = await apiClient.get('/admin/stats');
      return response.data.data;
    },
  });
};
