import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import patientApiClient from '../../api/patientClient';
import { queryKeys } from '../queries/queryKeys';
import toast from 'react-hot-toast';

/**
 * Hook to fetch patient's appointments
 * @param {string} filter - 'all' | 'upcoming' | 'past'
 */
export const usePatientAppointments = (filter = 'all') => {
  return useQuery({
    queryKey: queryKeys.patientPortal.appointments.list(filter),
    queryFn: async () => {
      const params = filter === 'upcoming' ? { upcoming: 'true' } : {};
      const response = await patientApiClient.get('/patient-portal/appointments', {
        params,
      });
      return response.data.data;
    },
  });
};

/**
 * Hook to fetch next upcoming appointment
 */
export const usePatientNextAppointment = () => {
  return useQuery({
    queryKey: queryKeys.patientPortal.appointments.next(),
    queryFn: async () => {
      const response = await patientApiClient.get('/patient-portal/appointments', {
        params: { filter: 'upcoming', limit: 1 },
      });
      const appointments = response.data.data?.appointments || [];
      return appointments.length > 0 ? appointments[0] : null;
    },
    staleTime: 60000, // 1 minute
  });
};

/**
 * Hook to update appointment notes
 */
export const useUpdateAppointmentNotes = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, notes }) => {
      const response = await patientApiClient.put(`/patient-portal/appointments/${id}/notes`, {
        patientNotes: notes,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patientPortal.appointments.all });
      toast.success('Notes updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to update notes');
    },
  });
};

/**
 * Hook to cancel a patient appointment
 */
export const useCancelPatientAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }) => {
      const response = await patientApiClient.put(`/patient-portal/appointments/${id}/cancel`, {
        cancellationReason: reason,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patientPortal.appointments.all });
      toast.success('Appointment cancelled successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to cancel appointment');
    },
  });
};
