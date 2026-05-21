import type { User } from '@/store/authStore';
import type { FileItem } from '@/services/fileService';

export type { User, FileItem };

export interface FolderItem {
  _id: string;
  name: string;
  parentId: string | null;
  ownerId: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface ActivityItem {
  _id: string;
  userId: string;
  action: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface SharedLinkItem {
  token: string;
  fileId: string;
  fileName: string;
  requiresPassword: boolean;
  password?: string;
  expiresAt: string;
  revoked: boolean;
  downloadLimit: number;
  downloadCount: number;
}

export interface DemoDb {
  version: number;
  users: User[];
  files: FileItem[];
  folders: FolderItem[];
  notifications: NotificationItem[];
  activity: ActivityItem[];
  sharedLinks: SharedLinkItem[];
}
