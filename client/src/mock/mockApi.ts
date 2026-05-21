import type { User } from '@/store/authStore';
import type { FileItem, FileQuery } from '@/services/fileService';
import { randomDelay, delay } from './delay';
import {
  getSessionUserId,
  setSessionUserId,
  findUserByCredentials,
  registerUser,
  getUserById,
  getFilesForUser,
  addFile,
  updateFile,
  removeFile,
  loadDb,
  pushNotification,
  pushActivity,
  updateUserStorage,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from './mockStore';
import { seedUploadsByDay, seedTypeBreakdown } from './seedData';

type ApiBody<T> = { success: boolean; requestId: string; data: T; message?: string };

const wrap = <T>(data: T): { data: ApiBody<T> } => ({
  data: { success: true, requestId: `demo-${Date.now()}`, data },
});

const fail = (message: string, status = 400) => {
  const err = new Error(message) as Error & { response: { status: number; data: { message: string } } };
  err.response = { status, data: { message, success: false } };
  throw err;
};

const requireUser = (): User => {
  const id = getSessionUserId();
  if (!id) fail('Unauthorized', 401);
  const user = getUserById(id);
  if (!user) fail('Unauthorized', 401);
  return user;
};

const filterFiles = (files: FileItem[], q: FileQuery) => {
  let list = [...files];
  if (q.trashed) list = list.filter((f) => f.isDeleted);
  else list = list.filter((f) => !f.isDeleted);
  if (q.starred) list = list.filter((f) => f.isStarred);
  if (q.search) {
    const s = q.search.toLowerCase();
    list = list.filter((f) => f.name.toLowerCase().includes(s));
  }
  if (q.type) {
    const t = q.type.toLowerCase();
    list = list.filter((f) => {
      if (t === 'image') return f.mimeType.startsWith('image/');
      if (t === 'video') return f.mimeType.startsWith('video/');
      if (t === 'pdf') return f.mimeType.includes('pdf');
      return true;
    });
  }
  if (q.folderId && q.folderId !== 'root') {
    list = list.filter((f) => (f.folder ?? null) === q.folderId);
  } else if (!q.search && !q.starred && !q.trashed) {
    list = list.filter((f) => !f.folder);
  }
  const sort = q.sort || 'createdAt';
  const order = q.order === 'asc' ? 1 : -1;
  list.sort((a, b) => {
    const av = a[sort as keyof FileItem] as string | number;
    const bv = b[sort as keyof FileItem] as string | number;
    if (av < bv) return -order;
    if (av > bv) return order;
    return 0;
  });
  return list;
};

const handleGet = async (path: string, params?: FileQuery) => {
  await randomDelay(200, 500);

  if (path === '/csrf-token') return wrap({ csrfToken: 'demo-csrf-token' });

  if (path === '/auth/me') return wrap({ user: requireUser() });

  if (path === '/folders') {
    const user = requireUser();
    const folders = loadDb().folders.filter((f) => f.ownerId === user._id);
    return wrap({ folders });
  }

  if (path === '/files') {
    const user = requireUser();
    const all = filterFiles(getFilesForUser(user._id), params || {});
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const start = (page - 1) * limit;
    return wrap({
      files: all.slice(start, start + limit),
      total: all.length,
      page,
      pages: Math.max(1, Math.ceil(all.length / limit)),
    });
  }

  const downloadMatch = path.match(/^\/files\/([^/]+)\/download$/);
  if (downloadMatch) {
    const user = requireUser();
    const file = getFilesForUser(user._id).find((f) => f._id === downloadMatch[1]);
    if (!file) fail('File not found', 404);
    updateFile(file._id, { downloadCount: file.downloadCount + 1 });
    return wrap({ url: file.url, name: file.name });
  }

  if (path === '/dashboard/stats') {
    const user = requireUser();
    const files = getFilesForUser(user._id).filter((f) => !f.isDeleted);
    const folders = loadDb().folders.filter((f) => f.ownerId === user._id);
    return wrap({
      stats: {
        totalFiles: files.length,
        totalFolders: folders.length,
        starredFiles: files.filter((f) => f.isStarred).length,
        trashedFiles: getFilesForUser(user._id).filter((f) => f.isDeleted).length,
        totalDownloads: files.reduce((s, f) => s + f.downloadCount, 0),
        activeShares: 2,
        storageUsed: user.storageUsed,
        storageLimit: user.storageLimit,
        storagePercent: Math.round((user.storageUsed / user.storageLimit) * 100),
      },
      recentFiles: [...files].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
      recentActivity: loadDb()
        .activity.filter((a) => a.userId === user._id)
        .slice(0, 8)
        .map((a) => ({ action: a.action, createdAt: a.createdAt, metadata: a.metadata })),
      uploadsByDay: seedUploadsByDay(),
      typeBreakdown: seedTypeBreakdown(),
    });
  }

  if (path === '/admin/stats') {
    const user = requireUser();
    if (user.role !== 'admin') fail('Forbidden', 403);
    const db = loadDb();
    const allUsers = db.users;
    return wrap({
      userCount: allUsers.length + 24,
      fileCount: db.files.length,
      totalStorage: db.files.reduce((s, f) => s + f.size, 0),
      activityCount24h: 142,
      newUsers7d: 18,
      uploadsToday: 47,
      suspiciousEvents: db.activity
        .filter((a) => a.action.includes('failed'))
        .slice(0, 6)
        .map((a) => ({ action: a.action, createdAt: a.createdAt, metadata: a.metadata })),
      recentUsers: allUsers.map((u) => ({
        _id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: true,
        createdAt: new Date(Date.now() - Math.random() * 30 * 86400000).toISOString(),
      })),
      userGrowth: Array.from({ length: 7 }, (_, i) => ({
        date: new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(5, 10),
        users: 120 + i * 8 + Math.floor(Math.random() * 5),
      })),
      storageByTier: [
        { tier: 'Free', gb: 12.4 },
        { tier: 'Pro', gb: 48.2 },
        { tier: 'Enterprise', gb: 210.8 },
      ],
      uploadStats: seedUploadsByDay(),
      activeSessions: 38,
    });
  }

  if (path === '/notifications') {
    const user = requireUser();
    return wrap({ notifications: getNotifications(user._id) });
  }

  const shareMatch = path.match(/^\/share\/public\/([^/]+)$/);
  if (shareMatch) {
    const link = loadDb().sharedLinks.find((s) => s.token === shareMatch[1]);
    if (!link) fail('Share link not found', 404);
    const expired = new Date(link.expiresAt) < new Date();
    return wrap({
      fileName: link.fileName,
      requiresPassword: link.requiresPassword,
      expired,
      revoked: link.revoked,
      limitReached: link.downloadCount >= link.downloadLimit,
      canAccess: !expired && !link.revoked && link.downloadCount < link.downloadLimit,
    });
  }

  fail('Not found', 404);
};

const handlePost = async (path: string, body?: Record<string, unknown>) => {
  await randomDelay(280, 650);

  if (path === '/auth/register') {
    const { name, email, password } = body as { name: string; email: string; password: string };
    if (!password || password.length < 6) fail('Password too short');
    try {
      const user = registerUser({ name, email, password });
      setSessionUserId(user._id);
      return wrap({ user });
    } catch (e) {
      fail((e as Error).message);
    }
  }

  if (path === '/auth/login') {
    const { email, password } = body as { email: string; password: string };
    const user = findUserByCredentials(email, password);
    if (!user) fail('Invalid email or password', 401);
    setSessionUserId(user._id);
    pushActivity({ userId: user._id, action: 'login', metadata: { device: 'Demo Browser' } });
    return wrap({ user });
  }

  if (path === '/auth/logout') {
    setSessionUserId(null);
    return wrap(null);
  }

  if (path === '/auth/refresh') {
    const id = getSessionUserId();
    if (!id) fail('Unauthorized', 401);
    return wrap({ user: getUserById(id) });
  }

  const restoreMatch = path.match(/^\/files\/([^/]+)\/restore$/);
  if (restoreMatch) {
    requireUser();
    const file = updateFile(restoreMatch[1], { isDeleted: false });
    return wrap({ file });
  }

  if (path === '/files/bulk') {
    const user = requireUser();
    const { fileIds, action } = body as { fileIds: string[]; action: string };
    fileIds.forEach((id) => {
      if (action === 'delete') updateFile(id, { isDeleted: true });
      if (action === 'restore') updateFile(id, { isDeleted: false });
      if (action === 'star') {
        const f = getFilesForUser(user._id).find((x) => x._id === id);
        if (f) updateFile(id, { isStarred: !f.isStarred });
      }
    });
    return wrap({ updated: fileIds.length });
  }

  const shareAccessMatch = path.match(/^\/share\/public\/([^/]+)\/access$/);
  if (shareAccessMatch) {
    const link = loadDb().sharedLinks.find((s) => s.token === shareAccessMatch[1]);
    if (!link) fail('Share link not found', 404);
    if (link.revoked) fail('Link revoked', 410);
    if (new Date(link.expiresAt) < new Date()) fail('Link expired', 410);
    if (link.requiresPassword && body?.password !== link.password) fail('Invalid password', 403);
    const file = loadDb().files.find((f) => f._id === link.fileId);
    if (!file) fail('File not found', 404);
    return wrap({ file });
  }

  if (path === '/notifications/read-all') {
    const user = requireUser();
    markAllNotificationsRead(user._id);
    return wrap(null);
  }

  const notifRead = path.match(/^\/notifications\/([^/]+)\/read$/);
  if (notifRead) {
    markNotificationRead(notifRead[1]);
    return wrap(null);
  }

  fail('Not found', 404);
};

const handlePatch = async (path: string, body?: Record<string, unknown>) => {
  await randomDelay(180, 380);
  requireUser();

  const starMatch = path.match(/^\/files\/([^/]+)\/star$/);
  if (starMatch) {
    const user = requireUser();
    const file = getFilesForUser(user._id).find((f) => f._id === starMatch[1]);
    if (!file) fail('File not found', 404);
    return wrap({ file: updateFile(file._id, { isStarred: !file.isStarred }) });
  }

  const renameMatch = path.match(/^\/files\/([^/]+)\/rename$/);
  if (renameMatch) return wrap({ file: updateFile(renameMatch[1], { name: body?.name as string }) });

  const moveMatch = path.match(/^\/files\/([^/]+)\/move$/);
  if (moveMatch) {
    return wrap({
      file: updateFile(moveMatch[1], { folder: (body?.folderId as string) || null }),
    });
  }

  fail('Not found', 404);
};

const handleDelete = async (path: string) => {
  await randomDelay(180, 380);
  const user = requireUser();

  const permMatch = path.match(/^\/files\/([^/]+)\/permanent$/);
  if (permMatch) {
    const file = getFilesForUser(user._id).find((f) => f._id === permMatch[1]);
    if (file) {
      updateUserStorage(user._id, -file.size);
      removeFile(permMatch[1]);
    }
    return wrap(null);
  }

  const delMatch = path.match(/^\/files\/([^/]+)$/);
  if (delMatch) {
    updateFile(delMatch[1], { isDeleted: true });
    return wrap(null);
  }

  fail('Not found', 404);
};

/** Simulated upload with progress + blob preview URLs */
export const mockUploadFile = async (
  file: File,
  folderId: string | undefined,
  onProgress?: (p: number) => void
) => {
  const user = requireUser();
  const steps = [8, 22, 38, 55, 72, 88, 100];
  for (const p of steps) {
    await delay(160);
    onProgress?.(p);
  }

  const objectUrl = URL.createObjectURL(file);
  const isImage = file.type.startsWith('image/');
  const newFile: FileItem = {
    _id: `f-${Date.now()}`,
    name: file.name,
    originalName: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    url: objectUrl,
    thumbnailUrl: isImage ? objectUrl : undefined,
    folder: folderId || null,
    owner: user._id,
    isStarred: false,
    isDeleted: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    downloadCount: 0,
  };

  addFile(newFile);
  updateUserStorage(user._id, file.size);
  pushNotification({
    userId: user._id,
    type: 'file_upload',
    title: 'File uploaded',
    message: `"${file.name}" uploaded successfully`,
    read: false,
  });
  pushActivity({ userId: user._id, action: 'upload', metadata: { name: file.name } });

  return wrap({ file: newFile });
};

export const demoApi = {
  get: (url: string, config?: { params?: FileQuery }) => handleGet(url, config?.params),
  post: (url: string, body?: unknown) => handlePost(url, body as Record<string, unknown>),
  patch: (url: string, body?: unknown) => handlePatch(url, body as Record<string, unknown>),
  delete: (url: string) => handleDelete(url),
};
