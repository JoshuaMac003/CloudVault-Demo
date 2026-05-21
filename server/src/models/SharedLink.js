import mongoose from 'mongoose';
import crypto from 'crypto';

const sharedLinkSchema = new mongoose.Schema(
  {
    file: { type: mongoose.Schema.Types.ObjectId, ref: 'File', required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    token: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(32).toString('hex'),
      index: true,
    },
    visibility: { type: String, enum: ['public', 'private'], default: 'private' },
    password: { type: String, select: false },
    /** Application-level expiry only — do NOT use MongoDB TTL on this field */
    expiresAt: { type: Date, default: null },
    maxDownloads: { type: Number, default: null },
    downloadCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    lastAccessedAt: { type: Date },
  },
  { timestamps: true }
);

sharedLinkSchema.index({ token: 1, isActive: 1 });
sharedLinkSchema.index({ owner: 1, isActive: 1, createdAt: -1 });
sharedLinkSchema.index({ expiresAt: 1, isActive: 1 });

/**
 * REMOVED: TTL index with expireAfterSeconds: 0
 * That configuration deleted documents immediately when expiresAt was set.
 * Expiry is enforced in shareLinkService + validateShareLink middleware.
 *
 * If upgrading an existing DB, run: node scripts/dropShareLinkTtlIndex.js
 */

const SharedLink = mongoose.model('SharedLink', sharedLinkSchema);
export default SharedLink;
