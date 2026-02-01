import { useQuery } from '@tanstack/react-query';
import patientApiClient from '../../api/patientClient';
import { queryKeys } from '../queries/queryKeys';

/**
 * Hook to fetch patient's medical records
 * @param {Object} filters - { page, limit }
 */
export const usePatientRecords = (filters = {}) => {
  const { page = 1, limit = 10 } = filters;

  return useQuery({
    queryKey: queryKeys.patientPortal.records.list({ page, limit }),
    queryFn: async () => {
      const response = await patientApiClient.get('/patient-portal/records', {
        params: { page, limit },
      });
      return response.data.data;
    },
  });
};

/**
 * Hook to fetch a single patient record by ID
 * @param {string} id - Record ID
 */
export const usePatientRecord = (id) => {
  return useQuery({
    queryKey: queryKeys.patientPortal.records.detail(id),
    queryFn: async () => {
      const response = await patientApiClient.get(`/patient-portal/records/${id}`);
      return response.data.data;
    },
    enabled: !!id,
  });
};
