import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../api/client';
import { queryKeys } from './queryKeys';
import toast from 'react-hot-toast';

/**
 * Hook to fetch paginated list of appointments
 * @param {Object} filters - { page, limit, status, appointmentType, department, startDate, endDate, search }
 */
export const useAppointments = (filters = {}) => {
  const { page = 1, limit = 20, status, appointmentType, department, startDate, endDate, search } = filters;

  return useQuery({
    queryKey: queryKeys.appointments.list(filters),
    queryFn: async () => {
      const params = { page, limit };
      if (status) params.status = status;
      if (appointmentType) params.appointmentType = appointmentType;
      if (department) params.department = department;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (search) params.search = search;

      const response = await apiClient.get('/appointments', { params });
      return response.data.data;
    },
  });
};

/**
 * Hook to fetch a single appointment by ID
 * @param {string} id - Appointment ID
 */
export const useAppointment = (id) => {
  return useQuery({
    queryKey: queryKeys.appointments.detail(id),
    queryFn: async () => {
      const response = await apiClient.get(`/appointments/${id}`);
      return response.data.data;
    },
    enabled: !!id,
  });
};

/**
 * Hook to create a new appointment
 */
export const useCreateAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      const response = await apiClient.post('/appointments', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      toast.success('Appointment created successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to create appointment');
    },
  });
};

/**
 * Hook to update an appointment
 */
export const useUpdateAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await apiClient.put(`/appointments/${id}`, data);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.detail(variables.id) });
      toast.success('Appointment updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update appointment');
    },
  });
};

/**
 * Hook to cancel an appointment
 */
export const useCancelAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }) => {
      const response = await apiClient.delete(`/appointments/${id}`, {
        data: { cancellationReason: reason },
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.detail(variables.id) });
      toast.success('Appointment cancelled successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to cancel appointment');
    },
  });
};
