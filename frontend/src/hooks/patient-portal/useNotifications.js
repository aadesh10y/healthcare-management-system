import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import patientApiClient from '../../api/patientClient';
import { queryKeys } from '../queries/queryKeys';
import { useNotificationStore } from '../../store/notificationStore';
import { useEffect } from 'react';

/**
 * Hook to fetch notifications with pagination
 */
export const useNotifications = (page = 1, limit = 20) => {
  const setNotifications = useNotificationStore((state) => state.setNotifications);

  const query = useQuery({
    queryKey: queryKeys.patientPortal.notifications.list({ page, limit }),
    queryFn: async () => {
      const response = await patientApiClient.get('/patient-portal/notifications', {
        params: { page, limit },
      });
      return response.data.data;
    },
    staleTime: 30000, // 30 seconds
  });

  useEffect(() => {
    if (query.data?.notifications) {
      setNotifications(query.data.notifications);
    }
  }, [query.data, setNotifications]);

  return query;
};

/**
 * Hook to fetch unread count with polling
 */
export const useUnreadCount = (enabled = true) => {
  const setUnreadCount = useNotificationStore((state) => state.setUnreadCount);

  const query = useQuery({
    queryKey: queryKeys.patientPortal.notifications.unreadCount(),
    queryFn: async () => {
      const response = await patientApiClient.get('/patient-portal/notifications/unread-count');
      return response.data.data.count;
    },
    enabled,
    refetchInterval: 30000, // Poll every 30 seconds
    staleTime: 10000, // 10 seconds
  });

  useEffect(() => {
    if (typeof query.data === 'number') {
      setUnreadCount(query.data);
    }
  }, [query.data, setUnreadCount]);

  return query;
};

/**
 * Hook to mark notification as read
 */
export const useMarkAsRead = () => {
  const queryClient = useQueryClient();
  const markAsReadOptimistic = useNotificationStore((state) => state.markAsReadOptimistic);

  return useMutation({
    mutationFn: async (notificationId) => {
      const response = await patientApiClient.put(
        `/patient-portal/notifications/${notificationId}/read`
      );
      return response.data;
    },
    onMutate: (notificationId) => {
      // Optimistic update
      markAsReadOptimistic(notificationId);
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: queryKeys.patientPortal.notifications.all });
    },
  });
};

/**
 * Hook to mark all notifications as read
 */
export const useMarkAllAsRead = () => {
  const queryClient = useQueryClient();
  const markAllAsReadOptimistic = useNotificationStore((state) => state.markAllAsReadOptimistic);

  return useMutation({
    mutationFn: async () => {
      const response = await patientApiClient.put('/patient-portal/notifications/read-all');
      return response.data;
    },
    onMutate: () => {
      // Optimistic update
      markAllAsReadOptimistic();
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: queryKeys.patientPortal.notifications.all });
    },
  });
};
