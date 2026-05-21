import type { User } from '@/store/authStore';
import type { FileItem } from '@/services/fileService';
import type { DemoDb, NotificationItem, ActivityItem } from './types';
import {
  seedFiles,
  seedFolders,
  seedNotifications,
  seedActivity,
  seedSharedLinks,
  seedUsers,
} from './seedData';

const DB_KEY = 'cloudvault-demo-db';
const SESSION_KEY = 'cloudvault-demo-session';

const defaultDb = (): DemoDb => ({
  version: 1,
  users: seedUsers.map((u) => ({ ...u })),
  files: seedFiles.map((f) => ({ ...f })),
  folders: seedFolders.map((f) => ({ ...f })),
  notifications: seedNotifications.map((n) => ({ ...n })),
  activity: seedActivity.map((a) => ({ ...a })),
  sharedLinks: seedSharedLinks.map((s) => ({ ...s })),
});

export const loadDb = (): DemoDb => {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const db = defaultDb();
      saveDb(db);
      return db;
    }
    const parsed = JSON.parse(raw) as DemoDb;
    if (!parsed.version) return defaultDb();
    return parsed;
  } catch {
    return defaultDb();
  }
};

export const saveDb = (db: DemoDb) => {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
};

export const resetDemoData = () => {
  localStorage.removeItem(DB_KEY);
  return loadDb();
};

export const getSessionUserId = (): string | null => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { userId } = JSON.parse(raw) as { userId: string };
    return userId;
  } catch {
    return null;
  }
};

export const setSessionUserId = (userId: string | null) => {
  if (!userId) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, JSON.stringify({ userId, at: Date.now() }));
};

export const findUserByCredentials = (email: string, password: string): User | null => {
  const normalized = email.trim().toLowerCase();
  const match = loadDb().users.find((u) => u.email.toLowerCase() === normalized);
  if (!match) return null;
  if (normalized.endsWith('@cloudvault.demo') && password !== 'password123') return null;
  if (password.length < 6) return null;
  return { ...match };
};

export const registerUser = (data: { name: string; email: string; password: string }): User => {
  const db = loadDb();
  const existing = db.users.find((u) => u.email.toLowerCase() === data.email.trim().toLowerCase());
  if (existing) throw new Error('Email already registered');

  const user: User = {
    _id: `user-${Date.now()}`,
    name: data.name,
    email: data.email.trim().toLowerCase(),
    role: 'user',
    isVerified: true,
    storageUsed: 0,
    storageLimit: 10_737_418_240,
    preferences: { theme: 'dark', emailNotifications: true },
  };
  db.users.push(user);
  saveDb(db);
  return user;
};

export const getUserById = (id: string): User | null => {
  const u = loadDb().users.find((x) => x._id === id);
  return u ? { ...u } : null;
};

export const updateUserStorage = (userId: string, delta: number) => {
  const db = loadDb();
  const idx = db.users.findIndex((u) => u._id === userId);
  if (idx < 0) return;
  db.users[idx].storageUsed = Math.max(0, db.users[idx].storageUsed + delta);
  saveDb(db);
};

export const getFilesForUser = (userId: string) =>
  loadDb().files.filter((f) => (f.owner ?? 'demo-user-001') === userId);

export const addFile = (file: FileItem) => {
  const db = loadDb();
  db.files.unshift(file);
  saveDb(db);
};

export const updateFile = (id: string, patch: Partial<FileItem>) => {
  const db = loadDb();
  const idx = db.files.findIndex((f) => f._id === id);
  if (idx < 0) return null;
  db.files[idx] = { ...db.files[idx], ...patch, updatedAt: new Date().toISOString() };
  saveDb(db);
  return db.files[idx];
};

export const removeFile = (id: string) => {
  const db = loadDb();
  db.files = db.files.filter((f) => f._id !== id);
  saveDb(db);
};

export const pushNotification = (n: Omit<NotificationItem, '_id'>) => {
  const db = loadDb();
  db.notifications.unshift({
    ...n,
    _id: `n-${Date.now()}`,
    createdAt: new Date().toISOString(),
  });
  saveDb(db);
};

export const pushActivity = (a: Omit<ActivityItem, '_id' | 'createdAt'>) => {
  const db = loadDb();
  db.activity.unshift({
    ...a,
    _id: `act-${Date.now()}`,
    createdAt: new Date().toISOString(),
  });
  saveDb(db);
};

export const getNotifications = (userId: string) =>
  loadDb().notifications.filter((n) => n.userId === userId);

export const markNotificationRead = (id: string) => {
  const db = loadDb();
  const n = db.notifications.find((x) => x._id === id);
  if (n) n.read = true;
  saveDb(db);
};

export const markAllNotificationsRead = (userId: string) => {
  const db = loadDb();
  db.notifications.forEach((n) => {
    if (n.userId === userId) n.read = true;
  });
  saveDb(db);
};
