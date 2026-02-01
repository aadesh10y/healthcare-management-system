import { useQuery } from '@tanstack/react-query';
import apiClient from '../../api/client';
import { queryKeys } from './queryKeys';

/**
 * Hook to fetch analytics statistics
 * Aggregates patient, record counts and high-risk patients
 */
export const useAnalyticsStats = () => {
  return useQuery({
    queryKey: queryKeys.analytics.stats(),
    queryFn: async () => {
      const [patientsRes, recordsRes] = await Promise.all([
        apiClient.get('/patients?page=1&limit=1'),
        apiClient.get('/records?page=1&limit=1'),
      ]);

      return {
        patients: patientsRes.data.data.pagination?.total || 0,
        records: recordsRes.data.data.pagination?.total || 0,
        highRisk: 0,
        users: 11, // Default value until we have real user stats API
      };
    },
    staleTime: 60000, // 1 minute
  });
};

/**
 * Hook to fetch patient statistics (gender, age distribution, etc.)
 * Returns mock data for now - can be connected to real API later
 */
export const usePatientStats = () => {
  return useQuery({
    queryKey: queryKeys.analytics.patientStats(),
    queryFn: async () => {
      // TODO: Connect to real analytics API when available
      return {
        genderData: [
          { name: 'Female', value: 30, percentage: 40.0 },
          { name: 'Male', value: 20, percentage: 60.0 },
        ],
        bloodTypeData: [
          { name: 'A+ (EON)', value: 14.6, color: '#60a5fa' },
          { name: 'A- (6.0%)', value: 6.0, color: '#a78bfa' },
          { name: 'B+ (12.2%)', value: 12.2, color: '#34d399' },
          { name: 'B- (1.0%)', value: 1.0, color: '#fbbf24' },
          { name: 'AB+ (3.6%)', value: 3.6, color: '#f87171' },
          { name: 'AB- (0.4%)', value: 0.4, color: '#fb923c' },
          { name: 'O+ (24.0%)', value: 24.0, color: '#4ade80' },
          { name: 'O- (14.6%)', value: 14.6, color: '#22d3ee' },
        ],
        ageGroupsData: [
          { name: '0-18', value: 8 },
          { name: '19-30', value: 10 },
          { name: '31-45', value: 12 },
          { name: '46-60', value: 11 },
          { name: '60+', value: 9 },
        ],
      };
    },
    staleTime: 300000, // 5 minutes
  });
};

/**
 * Hook to fetch record statistics (types, diagnoses, etc.)
 * Returns mock data for now - can be connected to real API later
 */
export const useRecordStats = () => {
  return useQuery({
    queryKey: queryKeys.analytics.recordStats(),
    queryFn: async () => {
      // TODO: Connect to real analytics API when available
      return {
        recordTypesData: [
          { name: 'consultation (27.5%)', value: 27.5, color: '#ef4444' },
          { name: 'emergency (14.2%)', value: 14.2, color: '#3b82f6' },
          { name: 'follow_up (24.2%)', value: 24.2, color: '#10b981' },
          { name: 'lab_result (24.0%)', value: 24.0, color: '#f59e0b' },
          { name: 'prescription (12.7%)', value: 12.7, color: '#a855f7' },
        ],
        diagnosesData: [
          { name: 'Acute gastritis', value: 8 },
          { name: 'COPD', value: 7 },
          { name: 'Conjunctivitis', value: 5 },
          { name: 'Hypertension Stage 1', value: 6 },
          { name: 'Lumbar spondylosis', value: 8 },
          { name: 'Osteoarthritis', value: 7 },
          { name: 'Pharyngitis', value: 8 },
          { name: 'Pneumonia', value: 6 },
          { name: 'Type 2 Diabetes', value: 7 },
          { name: 'Upper respiratory tract infection', value: 5 },
        ],
      };
    },
    staleTime: 300000, // 5 minutes
  });
};
