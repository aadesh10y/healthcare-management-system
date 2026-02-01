import { useQuery } from '@tanstack/react-query';
import apiClient from '../../api/client';
import { queryKeys } from './queryKeys';
import { useAuthStore } from '../../store/authStore';

/**
 * Hook to fetch dashboard statistics
 * Aggregates patient, record, and user counts
 */
export const useDashboardStats = () => {
  const { user } = useAuthStore();
  const isAdmin = user?.roles?.includes('Admin');

  return useQuery({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: async () => {
      // Fetch patients and records counts in parallel
      const [patientsRes, recordsRes] = await Promise.all([
        apiClient.get('/patients?page=1&limit=1'),
        apiClient.get('/records?page=1&limit=1'),
      ]);

      const stats = {
        patients: patientsRes.data.data.pagination?.total || 0,
        records: recordsRes.data.data.pagination?.total || 0,
        users: 0,
        roles: user?.roles?.length || 0,
      };

      // Fetch users count if admin
      if (isAdmin) {
        try {
          const usersRes = await apiClient.get('/admin/users?page=1&limit=1');
          stats.users = usersRes.data.data.pagination?.total || 0;
        } catch {
          // Not authorized to fetch users
        }
      }

      return stats;
    },
    staleTime: 30000, // 30 seconds
  });
};

/**
 * Hook to fetch recent audit log activity
 * Only enabled for admin users
 */
export const useRecentActivity = (limit = 3) => {
  const { user } = useAuthStore();
  const isAdmin = user?.roles?.includes('Admin');

  return useQuery({
    queryKey: queryKeys.dashboard.recentActivity(),
    queryFn: async () => {
      const response = await apiClient.get(`/admin/audit-logs?page=1&limit=${limit}`);
      return response.data.data.logs || [];
    },
    enabled: isAdmin,
    staleTime: 30000, // 30 seconds
  });
};
