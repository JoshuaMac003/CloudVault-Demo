import api from './api';
import { FileItem } from './fileService';

export const dashboardService = {
  getStats: () =>
    api.get<{
      data: {
        stats: {
          totalFiles: number;
          totalFolders: number;
          starredFiles: number;
          trashedFiles: number;
          totalDownloads: number;
          activeShares: number;
          storageUsed: number;
          storageLimit: number;
          storagePercent: number;
        };
        recentFiles: FileItem[];
        recentActivity: Array<{ action: string; createdAt: string; metadata?: Record<string, unknown> }>;
        uploadsByDay: Array<{ _id: string; count: number; size: number }>;
        typeBreakdown: Array<{ _id: string; count: number; size: number }>;
      };
    }>('/dashboard/stats'),
};
