import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../api/client';
import { queryKeys } from './queryKeys';
import toast from 'react-hot-toast';

/**
 * Hook to fetch paginated list of records
 * @param {Object} filters - { page, limit, patientId, recordType, status, recordId }
 */
export const useRecords = (filters = {}) => {
  const { page = 1, limit = 10, patientId, recordType, status, recordId } = filters;

  return useQuery({
    queryKey: queryKeys.records.list(filters),
    queryFn: async () => {
      const params = { page, limit };
      if (patientId) params.patientId = patientId;
      if (recordType) params.recordType = recordType;
      if (status) params.status = status;
      if (recordId) params.recordId = recordId;

      const response = await apiClient.get('/records', { params });
      return response.data.data;
    },
  });
};

/**
 * Hook to fetch a single record by ID
 * @param {string} id - Record ID
 */
export const useRecord = (id) => {
  return useQuery({
    queryKey: queryKeys.records.detail(id),
    queryFn: async () => {
      const response = await apiClient.get(`/records/${id}`);
      return response.data.data;
    },
    enabled: !!id,
  });
};

/**
 * Hook to fetch records for a specific patient
 * @param {string} patientId - Patient ID
 * @param {Object} options - { page, limit }
 */
export const useRecordsByPatient = (patientId, options = {}) => {
  const { page = 1, limit = 10 } = options;

  return useQuery({
    queryKey: queryKeys.records.byPatient(patientId),
    queryFn: async () => {
      const response = await apiClient.get('/records', {
        params: { patientId, page, limit },
      });
      return response.data.data;
    },
    enabled: !!patientId,
  });
};

/**
 * Hook to create a new medical record
 */
export const useCreateRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      // Transform data for API
      const payload = {
        ...data,
        visitDate: new Date(data.visitDate).toISOString(),
        labResults: data.labResults?.length > 0 ? data.labResults : undefined,
        vitalSigns: data.vitalSigns ? {
          bloodPressureSystolic: data.vitalSigns.bloodPressureSystolic || undefined,
          bloodPressureDiastolic: data.vitalSigns.bloodPressureDiastolic || undefined,
          heartRate: data.vitalSigns.heartRate || undefined,
          temperature: data.vitalSigns.temperature || undefined,
          respiratoryRate: data.vitalSigns.respiratoryRate || undefined,
          oxygenSaturation: data.vitalSigns.oxygenSaturation || undefined,
          weight: data.vitalSigns.weight || undefined,
          height: data.vitalSigns.height || undefined,
          bmi: data.vitalSigns.bmi || undefined,
        } : undefined,
      };

      // Remove undefined values from vitalSigns
      if (payload.vitalSigns) {
        Object.keys(payload.vitalSigns).forEach(key => {
          if (payload.vitalSigns[key] === undefined) {
            delete payload.vitalSigns[key];
          }
        });
        if (Object.keys(payload.vitalSigns).length === 0) {
          delete payload.vitalSigns;
        }
      }

      const response = await apiClient.post('/records', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.records.all });
      toast.success('Medical record created successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to create record');
    },
  });
};

/**
 * Hook to update a medical record
 */
export const useUpdateRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await apiClient.put(`/records/${id}`, data);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.records.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.records.detail(variables.id) });
      toast.success('Record updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update record');
    },
  });
};

/**
 * Hook to delete a medical record
 */
export const useDeleteRecord = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.delete(`/records/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.records.all });
      toast.success('Record deleted successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to delete record');
    },
  });
};
