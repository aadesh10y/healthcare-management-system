import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import patientApiClient from '../../api/patientClient';
import { queryKeys } from '../queries/queryKeys';
import toast from 'react-hot-toast';

/**
 * Hook to fetch patient profile
 */
export const usePatientProfile = () => {
  return useQuery({
    queryKey: queryKeys.patientPortal.profile(),
    queryFn: async () => {
      const response = await patientApiClient.get('/patient-portal/profile');
      return response.data.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Hook to update patient profile
 */
export const useUpdatePatientProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      const response = await patientApiClient.put('/patient-portal/profile', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.patientPortal.profile() });
      toast.success('Profile updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to update profile');
    },
  });
};

/**
 * Hook to change patient password
 */
export const usePatientChangePassword = () => {
  return useMutation({
    mutationFn: async ({ currentPassword, newPassword }) => {
      const response = await patientApiClient.post('/patient-portal/change-password', {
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
