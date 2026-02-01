import { create } from 'zustand';

export const useNotificationStore = create((set, get) => ({
  unreadCount: 0,
  notifications: [],
  isDropdownOpen: false,

  // Actions
  setUnreadCount: (count) => set({ unreadCount: count }),
  setNotifications: (notifications) => set({ notifications }),
  toggleDropdown: () => set((state) => ({ isDropdownOpen: !state.isDropdownOpen })),
  closeDropdown: () => set({ isDropdownOpen: false }),

  // Mark single as read (optimistic update)
  markAsReadOptimistic: (notificationId) => {
    const { notifications, unreadCount } = get();
    const notification = notifications.find((n) => n._id === notificationId);
    if (notification && !notification.isRead) {
      const updatedNotifications = notifications.map((n) =>
        n._id === notificationId ? { ...n, isRead: true, readAt: new Date() } : n
      );
      set({
        notifications: updatedNotifications,
        unreadCount: Math.max(0, unreadCount - 1),
      });
    }
  },

  // Mark all as read (optimistic update)
  markAllAsReadOptimistic: () => {
    const { notifications } = get();
    const updatedNotifications = notifications.map((n) => ({
      ...n,
      isRead: true,
      readAt: new Date(),
    }));
    set({
      notifications: updatedNotifications,
      unreadCount: 0,
    });
  },

  // Add new notification (for real-time updates if implemented later)
  addNotification: (notification) => {
    const { notifications, unreadCount } = get();
    set({
      notifications: [notification, ...notifications],
      unreadCount: unreadCount + 1,
    });
  },
}));
