import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, sparse: true },
    action: {
      type: String,
      enum: [
        'login', 'logout', 'register', 'upload', 'download', 'delete', 'restore',
        'rename', 'move', 'share', 'star', 'unstar', 'folder_create', 'folder_delete',
        'password_reset', 'profile_update', 'bulk_delete', 'link_access',
        'login_failed', 'refresh_failed', 'refresh_token_reuse', 'token_version_invalid',
        'session_invalidated',
        'suspicious_upload',
      ],
      required: true,
      index: true,
    },
    resourceType: { type: String, enum: ['file', 'folder', 'user', 'share', 'system'], default: 'system' },
    resourceId: { type: mongoose.Schema.Types.ObjectId },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String },
    userAgent: { type: String },
  },
  { timestamps: true }
);

activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
export default ActivityLog;
