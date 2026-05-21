import type { User } from '@/store/authStore';
import type { FileItem } from '@/services/fileService';
import type { FolderItem, NotificationItem, ActivityItem, SharedLinkItem } from './types';

export const DEMO_USER_ID = 'demo-user-001';
export const DEMO_ADMIN_ID = 'demo-admin-001';

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

export const seedUsers: User[] = [
  {
    _id: DEMO_ADMIN_ID,
    name: 'Alex Morgan',
    email: 'admin@cloudvault.demo',
    role: 'admin',
    isVerified: true,
    storageUsed: 4_200_000_000,
    storageLimit: 50_000_000_000,
    preferences: { theme: 'dark', emailNotifications: true },
  },
  {
    _id: DEMO_USER_ID,
    name: 'Jordan Lee',
    email: 'user@cloudvault.demo',
    role: 'user',
    isVerified: true,
    storageUsed: 2_847_392_640,
    storageLimit: 10_737_418_240,
    preferences: { theme: 'dark', emailNotifications: true },
  },
];

export const seedFolders: FolderItem[] = [
  { _id: 'folder-projects', name: 'Projects', parentId: null, ownerId: DEMO_USER_ID, createdAt: daysAgo(90) },
  { _id: 'folder-marketing', name: 'Marketing', parentId: null, ownerId: DEMO_USER_ID, createdAt: daysAgo(60) },
  { _id: 'folder-engineering', name: 'Engineering', parentId: 'folder-projects', ownerId: DEMO_USER_ID, createdAt: daysAgo(45) },
  { _id: 'folder-archives', name: 'Archives', parentId: null, ownerId: DEMO_USER_ID, createdAt: daysAgo(120) },
  { _id: 'folder-admin-ops', name: 'Operations', parentId: null, ownerId: DEMO_ADMIN_ID, createdAt: daysAgo(30) },
];

const thumb = (id: number) => `/demo/thumb-${id}.svg`;

/** 26 enterprise demo files */
export const seedFiles: FileItem[] = [
  { _id: 'f01', name: 'Q4-Financial-Report.pdf', originalName: 'Q4-Financial-Report.pdf', mimeType: 'application/pdf', size: 2_450_000, url: '/demo/sample.pdf', folder: null, isStarred: true, isDeleted: false, createdAt: daysAgo(2), updatedAt: daysAgo(2), downloadCount: 12 },
  { _id: 'f02', name: 'Brand-Guidelines-2025.pdf', originalName: 'Brand-Guidelines-2025.pdf', mimeType: 'application/pdf', size: 8_100_000, url: '/demo/sample.pdf', folder: 'folder-marketing', isStarred: true, isDeleted: false, createdAt: daysAgo(5), updatedAt: daysAgo(5), downloadCount: 34 },
  { _id: 'f03', name: 'Product-Launch-Hero.png', originalName: 'Product-Launch-Hero.png', mimeType: 'image/png', size: 4_200_000, url: thumb(1), thumbnailUrl: thumb(1), folder: 'folder-marketing', isStarred: false, isDeleted: false, createdAt: daysAgo(3), updatedAt: daysAgo(3), downloadCount: 8 },
  { _id: 'f04', name: 'Team-Offsite-2025.jpg', originalName: 'Team-Offsite-2025.jpg', mimeType: 'image/jpeg', size: 3_800_000, url: thumb(2), thumbnailUrl: thumb(2), folder: null, isStarred: true, isDeleted: false, createdAt: daysAgo(7), updatedAt: daysAgo(7), downloadCount: 21 },
  { _id: 'f05', name: 'Architecture-Overview.mp4', originalName: 'Architecture-Overview.mp4', mimeType: 'video/mp4', size: 52_000_000, url: '/demo/sample.mp4', folder: 'folder-engineering', isStarred: false, isDeleted: false, createdAt: daysAgo(10), updatedAt: daysAgo(10), downloadCount: 5 },
  { _id: 'f06', name: 'API-Integration-Guide.docx', originalName: 'API-Integration-Guide.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 1_200_000, url: '#', folder: 'folder-engineering', isStarred: true, isDeleted: false, createdAt: daysAgo(12), updatedAt: daysAgo(12), downloadCount: 18 },
  { _id: 'f07', name: 'Investor-Deck-v3.pptx', originalName: 'Investor-Deck-v3.pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', size: 15_600_000, url: '#', folder: 'folder-projects', isStarred: true, isDeleted: false, createdAt: daysAgo(4), updatedAt: daysAgo(4), downloadCount: 42 },
  { _id: 'f08', name: 'Legacy-Assets-Backup.zip', originalName: 'Legacy-Assets-Backup.zip', mimeType: 'application/zip', size: 128_000_000, url: '#', folder: 'folder-archives', isStarred: false, isDeleted: false, createdAt: daysAgo(45), updatedAt: daysAgo(45), downloadCount: 2 },
  { _id: 'f09', name: 'Security-Audit-Summary.pdf', originalName: 'Security-Audit-Summary.pdf', mimeType: 'application/pdf', size: 980_000, url: '/demo/sample.pdf', folder: 'folder-engineering', isStarred: false, isDeleted: false, createdAt: daysAgo(8), updatedAt: daysAgo(8), downloadCount: 9 },
  { _id: 'f10', name: 'Dashboard-Mockup.png', originalName: 'Dashboard-Mockup.png', mimeType: 'image/png', size: 2_100_000, url: thumb(3), thumbnailUrl: thumb(3), folder: 'folder-projects', isStarred: false, isDeleted: false, createdAt: daysAgo(6), updatedAt: daysAgo(6), downloadCount: 15 },
  { _id: 'f11', name: 'Customer-Testimonials.mp4', originalName: 'Customer-Testimonials.mp4', mimeType: 'video/mp4', size: 38_500_000, url: '/demo/sample.mp4', folder: 'folder-marketing', isStarred: false, isDeleted: false, createdAt: daysAgo(14), updatedAt: daysAgo(14), downloadCount: 7 },
  { _id: 'f12', name: 'HR-Policy-Handbook.pdf', originalName: 'HR-Policy-Handbook.pdf', mimeType: 'application/pdf', size: 5_400_000, url: '/demo/sample.pdf', folder: null, isStarred: false, isDeleted: false, createdAt: daysAgo(20), updatedAt: daysAgo(20), downloadCount: 56 },
  { _id: 'f13', name: 'Wireframe-Mobile.jpg', originalName: 'Wireframe-Mobile.jpg', mimeType: 'image/jpeg', size: 890_000, url: thumb(4), thumbnailUrl: thumb(4), folder: 'folder-projects', isStarred: false, isDeleted: false, createdAt: daysAgo(9), updatedAt: daysAgo(9), downloadCount: 11 },
  { _id: 'f14', name: 'Sprint-Retro-Notes.docx', originalName: 'Sprint-Retro-Notes.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 340_000, url: '#', folder: 'folder-engineering', isStarred: false, isDeleted: false, createdAt: daysAgo(1), updatedAt: daysAgo(1), downloadCount: 3 },
  { _id: 'f15', name: 'Conference-Keynote.pptx', originalName: 'Conference-Keynote.pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', size: 22_000_000, url: '#', folder: 'folder-marketing', isStarred: true, isDeleted: false, createdAt: daysAgo(11), updatedAt: daysAgo(11), downloadCount: 28 },
  { _id: 'f16', name: 'Database-Migration-Plan.pdf', originalName: 'Database-Migration-Plan.pdf', mimeType: 'application/pdf', size: 1_750_000, url: '/demo/sample.pdf', folder: 'folder-engineering', isStarred: false, isDeleted: false, createdAt: daysAgo(15), updatedAt: daysAgo(15), downloadCount: 6 },
  { _id: 'f17', name: 'Logo-Variants-Pack.zip', originalName: 'Logo-Variants-Pack.zip', mimeType: 'application/zip', size: 45_000_000, url: '#', folder: 'folder-marketing', isStarred: false, isDeleted: false, createdAt: daysAgo(18), updatedAt: daysAgo(18), downloadCount: 19 },
  { _id: 'f18', name: 'Office-Tour-Photo.jpg', originalName: 'Office-Tour-Photo.jpg', mimeType: 'image/jpeg', size: 5_600_000, url: thumb(5), thumbnailUrl: thumb(5), folder: null, isStarred: false, isDeleted: false, createdAt: daysAgo(13), updatedAt: daysAgo(13), downloadCount: 4 },
  { _id: 'f19', name: 'Onboarding-Video.mp4', originalName: 'Onboarding-Video.mp4', mimeType: 'video/mp4', size: 67_000_000, url: '/demo/sample.mp4', folder: null, isStarred: true, isDeleted: false, createdAt: daysAgo(16), updatedAt: daysAgo(16), downloadCount: 88 },
  { _id: 'f20', name: 'Contract-Template.docx', originalName: 'Contract-Template.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 520_000, url: '#', folder: 'folder-archives', isStarred: false, isDeleted: false, createdAt: daysAgo(25), updatedAt: daysAgo(25), downloadCount: 31 },
  { _id: 'f21', name: 'Compliance-Checklist.pdf', originalName: 'Compliance-Checklist.pdf', mimeType: 'application/pdf', size: 720_000, url: '/demo/sample.pdf', folder: null, isStarred: false, isDeleted: true, createdAt: daysAgo(30), updatedAt: daysAgo(2), downloadCount: 2 },
  { _id: 'f22', name: 'Old-Campaign-Banner.png', originalName: 'Old-Campaign-Banner.png', mimeType: 'image/png', size: 1_900_000, url: thumb(6), thumbnailUrl: thumb(6), folder: 'folder-archives', isStarred: false, isDeleted: true, createdAt: daysAgo(60), updatedAt: daysAgo(3), downloadCount: 0 },
  { _id: 'f23', name: 'Deprecated-API-Docs.pdf', originalName: 'Deprecated-API-Docs.pdf', mimeType: 'application/pdf', size: 410_000, url: '/demo/sample.pdf', folder: 'folder-archives', isStarred: false, isDeleted: true, createdAt: daysAgo(90), updatedAt: daysAgo(5), downloadCount: 1 },
  { _id: 'f24', name: 'System-Health-Report.pdf', originalName: 'System-Health-Report.pdf', mimeType: 'application/pdf', size: 1_100_000, url: '/demo/sample.pdf', folder: 'folder-admin-ops', isStarred: true, isDeleted: false, createdAt: daysAgo(1), updatedAt: daysAgo(1), downloadCount: 7, owner: DEMO_ADMIN_ID } as FileItem & { owner?: string },
  { _id: 'f25', name: 'User-Analytics-Export.zip', originalName: 'User-Analytics-Export.zip', mimeType: 'application/zip', size: 89_000_000, url: '#', folder: 'folder-admin-ops', isStarred: false, isDeleted: false, createdAt: daysAgo(2), updatedAt: daysAgo(2), downloadCount: 4, owner: DEMO_ADMIN_ID } as FileItem & { owner?: string },
  { _id: 'f26', name: 'Roadmap-2026.pptx', originalName: 'Roadmap-2026.pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', size: 9_800_000, url: '#', folder: 'folder-projects', isStarred: true, isDeleted: false, createdAt: daysAgo(0), updatedAt: daysAgo(0), downloadCount: 2 },
].map((f) => ({
  ...f,
  owner: (f as FileItem & { owner?: string }).owner ?? DEMO_USER_ID,
}));

export const seedNotifications: NotificationItem[] = [
  { _id: 'n1', userId: DEMO_USER_ID, type: 'file_upload', title: 'File uploaded', message: '"Sprint-Retro-Notes.docx" uploaded successfully', read: false, createdAt: daysAgo(0) },
  { _id: 'n2', userId: DEMO_USER_ID, type: 'file_shared', title: 'File shared', message: 'Jordan shared "Q4-Financial-Report.pdf" with you', read: false, createdAt: daysAgo(1) },
  { _id: 'n3', userId: DEMO_USER_ID, type: 'login', title: 'New login detected', message: 'Sign-in from Chrome on Windows', read: true, createdAt: daysAgo(2) },
  { _id: 'n4', userId: DEMO_USER_ID, type: 'storage', title: 'Storage almost full', message: 'You have used 78% of your storage quota', read: false, createdAt: daysAgo(3) },
  { _id: 'n5', userId: DEMO_ADMIN_ID, type: 'admin', title: 'Suspicious activity', message: 'Multiple failed login attempts detected', read: false, createdAt: daysAgo(0) },
];

export const seedActivity: ActivityItem[] = [
  { _id: 'a1', userId: DEMO_USER_ID, action: 'upload', createdAt: daysAgo(0), metadata: { name: 'Sprint-Retro-Notes.docx' } },
  { _id: 'a2', userId: DEMO_USER_ID, action: 'share', createdAt: daysAgo(1), metadata: { name: 'Q4-Financial-Report.pdf' } },
  { _id: 'a3', userId: DEMO_USER_ID, action: 'download', createdAt: daysAgo(1), metadata: { name: 'Investor-Deck-v3.pptx' } },
  { _id: 'a4', userId: DEMO_USER_ID, action: 'star', createdAt: daysAgo(2), metadata: { name: 'Roadmap-2026.pptx' } },
  { _id: 'a5', userId: DEMO_USER_ID, action: 'delete', createdAt: daysAgo(2), metadata: { name: 'Compliance-Checklist.pdf' } },
  { _id: 'a6', userId: DEMO_USER_ID, action: 'login', createdAt: daysAgo(2), metadata: { device: 'Chrome / Windows' } },
  { _id: 'a7', userId: DEMO_ADMIN_ID, action: 'login_failed', createdAt: daysAgo(0), metadata: { ip: '192.168.1.42' } },
];

export const seedSharedLinks: SharedLinkItem[] = [
  {
    token: 'demo-share-q4',
    fileId: 'f01',
    fileName: 'Q4-Financial-Report.pdf',
    requiresPassword: false,
    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    revoked: false,
    downloadLimit: 100,
    downloadCount: 12,
  },
  {
    token: 'demo-secure-deck',
    fileId: 'f07',
    fileName: 'Investor-Deck-v3.pptx',
    requiresPassword: true,
    password: 'demo123',
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    revoked: false,
    downloadLimit: 10,
    downloadCount: 3,
  },
];

/** Upload trend for dashboard (last 14 days) */
export const seedUploadsByDay = () => {
  const out: Array<{ _id: string; count: number; size: number }> = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    out.push({ _id: key, count: Math.floor(1 + Math.random() * 5), size: Math.floor(5_000_000 + Math.random() * 40_000_000) });
  }
  return out;
};

export const seedTypeBreakdown = () => [
  { _id: 'PDF', count: 7, size: 12_400_000 },
  { _id: 'Images', count: 6, size: 18_200_000 },
  { _id: 'Video', count: 3, size: 157_500_000 },
  { _id: 'Office', count: 6, size: 49_360_000 },
  { _id: 'Archive', count: 4, size: 262_000_000 },
];
