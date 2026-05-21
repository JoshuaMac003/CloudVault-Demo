import api from './api';

export interface Folder {
  _id: string;
  name: string;
  parentId: string | null;
}

export const folderService = {
  list: () => api.get<{ data: { folders: Folder[] } }>('/folders'),
};
