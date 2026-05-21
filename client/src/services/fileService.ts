import api from './api';
import { isDemoMode } from '@/lib/demoMode';
import { mockUploadFile } from '@/mock/mockApi';

export interface FileItem {
  _id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
  folder?: string | null;
  owner?: string;
  isStarred: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  downloadCount: number;
}

export interface FileQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
  type?: string;
  folderId?: string | null;
  starred?: boolean;
  trashed?: boolean;
}

export const fileService = {
  getFiles: (params: FileQuery) =>
    api.get<{ data: { files: FileItem[]; total: number; page: number; pages: number } }>('/files', {
      params,
    }),

  upload: async (file: File, folderId?: string, onProgress?: (p: number) => void) => {
    if (isDemoMode) {
      return mockUploadFile(file, folderId, onProgress);
    }
    const formData = new FormData();
    formData.append('file', file);
    if (folderId) formData.append('folderId', folderId);
    return api.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e: { loaded?: number; total?: number }) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded! * 100) / e.total));
      },
    });
  },

  rename: (id: string, name: string) => api.patch(`/files/${id}/rename`, { name }),
  move: (id: string, folderId: string | null) => api.patch(`/files/${id}/move`, { folderId }),
  delete: (id: string) => api.delete(`/files/${id}`),
  restore: (id: string) => api.post(`/files/${id}/restore`),
  permanentDelete: (id: string) => api.delete(`/files/${id}/permanent`),
  toggleStar: (id: string) => api.patch(`/files/${id}/star`),
  download: (id: string) => api.get<{ data: { url: string; name: string } }>(`/files/${id}/download`),
  bulkAction: (fileIds: string[], action: string, folderId?: string) =>
    api.post('/files/bulk', { fileIds, action, folderId }),
};
