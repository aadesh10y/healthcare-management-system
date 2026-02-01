import { create } from 'zustand';

/**
 * UI Store - manages global UI state
 * Modals, selections, sidebar state
 */
export const useUIStore = create((set, get) => ({
  // Modal States
  modals: {
    createUser: false,
    editUser: false,
    resetPassword: false,
    createRecord: false,
    confirmDelete: false,
    patientCredentials: false,
    appointmentCancel: false,
  },

  // Data for currently open modal
  modalData: null,

  // Selected items for bulk operations
  selectedItems: {
    patients: [],
    records: [],
    appointments: [],
    users: [],
  },

  // Sidebar state
  sidebarCollapsed: false,

  // ============ Modal Actions ============

  /**
   * Open a modal with optional data
   * @param {string} modalName - Name of the modal to open
   * @param {any} data - Optional data to pass to the modal
   */
  openModal: (modalName, data = null) => {
    set((state) => ({
      modals: {
        ...state.modals,
        [modalName]: true,
      },
      modalData: data,
    }));
  },

  /**
   * Close a specific modal
   * @param {string} modalName - Name of the modal to close
   */
  closeModal: (modalName) => {
    set((state) => ({
      modals: {
        ...state.modals,
        [modalName]: false,
      },
      modalData: null,
    }));
  },

  /**
   * Close all modals
   */
  closeAllModals: () => {
    set((state) => ({
      modals: Object.keys(state.modals).reduce((acc, key) => {
        acc[key] = false;
        return acc;
      }, {}),
      modalData: null,
    }));
  },

  /**
   * Check if a modal is open
   * @param {string} modalName - Name of the modal
   */
  isModalOpen: (modalName) => {
    return get().modals[modalName] || false;
  },

  // ============ Selection Actions ============

  /**
   * Set selected items for a type
   * @param {string} type - Type of items (patients, records, etc.)
   * @param {array} items - Array of item IDs
   */
  setSelectedItems: (type, items) => {
    set((state) => ({
      selectedItems: {
        ...state.selectedItems,
        [type]: items,
      },
    }));
  },

  /**
   * Toggle selection of a single item
   * @param {string} type - Type of item
   * @param {string} itemId - ID of the item to toggle
   */
  toggleSelectedItem: (type, itemId) => {
    set((state) => {
      const currentItems = state.selectedItems[type] || [];
      const isSelected = currentItems.includes(itemId);

      return {
        selectedItems: {
          ...state.selectedItems,
          [type]: isSelected
            ? currentItems.filter((id) => id !== itemId)
            : [...currentItems, itemId],
        },
      };
    });
  },

  /**
   * Clear selection for a type
   * @param {string} type - Type of items to clear
   */
  clearSelection: (type) => {
    set((state) => ({
      selectedItems: {
        ...state.selectedItems,
        [type]: [],
      },
    }));
  },

  /**
   * Clear all selections
   */
  clearAllSelections: () => {
    set((state) => ({
      selectedItems: Object.keys(state.selectedItems).reduce((acc, key) => {
        acc[key] = [];
        return acc;
      }, {}),
    }));
  },

  // ============ Sidebar Actions ============

  /**
   * Toggle sidebar collapsed state
   */
  toggleSidebar: () => {
    set((state) => ({
      sidebarCollapsed: !state.sidebarCollapsed,
    }));
  },

  /**
   * Set sidebar collapsed state
   * @param {boolean} collapsed - Whether sidebar should be collapsed
   */
  setSidebarCollapsed: (collapsed) => {
    set({ sidebarCollapsed: collapsed });
  },
}));
