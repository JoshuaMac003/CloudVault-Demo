import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UIState {
  theme: 'light' | 'dark' | 'system';
  sidebarCollapsed: boolean;
  selectedFiles: string[];
  viewMode: 'grid' | 'list';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  toggleSidebar: () => void;
  setSelectedFiles: (ids: string[]) => void;
  toggleFileSelection: (id: string) => void;
  clearSelection: () => void;
  setViewMode: (mode: 'grid' | 'list') => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      sidebarCollapsed: false,
      selectedFiles: [],
      viewMode: 'grid',
      setTheme: (theme) => {
        set({ theme });
        document.documentElement.classList.toggle('light', theme === 'light');
        document.documentElement.classList.toggle('dark', theme !== 'light');
      },
      toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
      setSelectedFiles: (ids) => set({ selectedFiles: ids }),
      toggleFileSelection: (id) => {
        const current = get().selectedFiles;
        set({
          selectedFiles: current.includes(id)
            ? current.filter((f) => f !== id)
            : [...current, id],
        });
      },
      clearSelection: () => set({ selectedFiles: [] }),
      setViewMode: (viewMode) => set({ viewMode }),
    }),
    { name: 'cloudvault-ui' }
  )
);
