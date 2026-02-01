import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import patientApiClient from '../../api/patientClient';
import { queryKeys } from '../queries/queryKeys';
import toast from 'react-hot-toast';

/**
 * Hook to fetch available departments for booking
 */
export const useDepartments = () => {
  return useQuery({
    queryKey: queryKeys.patientPortal.booking.departments(),
    queryFn: async () => {
      const response = await patientApiClient.get('/patient-portal/booking/departments');
      return response.data.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

/**
 * Hook to fetch providers for a specific department
 * @param {string} departmentId - Department ID
 */
export const useProviders = (departmentId) => {
  return useQuery({
    queryKey: queryKeys.patientPortal.booking.providers(departmentId),
    queryFn: async () => {
      const response = await patientApiClient.get('/patient-portal/booking/providers', {
        params: { departmentId },
      });
      return response.data.data;
    },
    enabled: !!departmentId,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

/**
 * Hook to fetch appointment types
 */
export const useAppointmentTypes = () => {
  return useQuery({
    queryKey: queryKeys.patientPortal.booking.appointmentTypes(),
    queryFn: async () => {
      const response = await patientApiClient.get('/patient-portal/booking/appointment-types');
      return response.data.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

/**
 * Hook to fetch available time slots
 * @param {Object} params - { providerId, date, departmentId, appointmentType }
 */
export const useAvailableSlots = (params) => {
  const { providerId, date, departmentId, appointmentType } = params || {};

  return useQuery({
    queryKey: queryKeys.patientPortal.booking.slots(params),
    queryFn: async () => {
      const response = await patientApiClient.get('/patient-portal/booking/available-slots', {
        params: { providerId, date, departmentId, appointmentType },
      });
      return response.data.data;
    },
    enabled: !!(providerId && date && departmentId && appointmentType),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

/**
 * Hook to book an appointment
 */
export const useBookAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      const response = await patientApiClient.post('/patient-portal/appointments/book', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patientPortal.appointments.all });
      toast.success('Appointment booked successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to book appointment');
    },
  });
};
