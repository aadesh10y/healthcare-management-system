import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../api/client';
import { queryKeys } from './queryKeys';
import toast from 'react-hot-toast';

/**
 * Hook to fetch paginated list of patients
 * @param {Object} filters - { page, limit, search }
 */
export const usePatients = (filters = {}) => {
  const { page = 1, limit = 10, search = '' } = filters;

  return useQuery({
    queryKey: queryKeys.patients.list({ page, limit, search }),
    queryFn: async () => {
      const response = await apiClient.get('/patients', {
        params: { page, limit, search },
      });
      return response.data.data;
    },
  });
};

/**
 * Hook to fetch a single patient by ID
 * @param {string} id - Patient ID
 */
export const usePatient = (id) => {
  return useQuery({
    queryKey: queryKeys.patients.detail(id),
    queryFn: async () => {
      const response = await apiClient.get(`/patients/${id}`);
      return response.data.data;
    },
    enabled: !!id,
  });
};

/**
 * Hook to create a new patient
 */
export const useCreatePatient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      const response = await apiClient.post('/patients', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patients.all });
      toast.success('Patient registered successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to register patient');
    },
  });
};

/**
 * Hook to update a patient
 */
export const useUpdatePatient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await apiClient.put(`/patients/${id}`, data);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patients.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.patients.detail(variables.id) });
      toast.success('Patient updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update patient');
    },
  });
};

/**
 * Hook to delete/deactivate a patient
 */
export const useDeletePatient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.delete(`/patients/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patients.all });
      toast.success('Patient deactivated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to deactivate patient');
    },
  });
};

/**
 * Hook to enable patient portal access
 */
export const useEnablePatientPortal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (patientId) => {
      const response = await apiClient.post(`/admin/patients/${patientId}/enable-portal`);
      return response.data;
    },
    onSuccess: (_, patientId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patients.detail(patientId) });
      toast.success('Patient portal access enabled');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to enable portal access');
    },
  });
};

/**
 * Hook to disable patient portal access
 */
export const useDisablePatientPortal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (patientId) => {
      const response = await apiClient.post(`/admin/patients/${patientId}/disable-portal`);
      return response.data;
    },
    onSuccess: (_, patientId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patients.detail(patientId) });
      toast.success('Patient portal access disabled');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to disable portal access');
    },
  });
};

/**
 * Hook to reset patient portal password
 */
export const useResetPatientPortalPassword = () => {
  return useMutation({
    mutationFn: async (patientId) => {
      const response = await apiClient.post(`/admin/patients/${patientId}/reset-portal-password`);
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
