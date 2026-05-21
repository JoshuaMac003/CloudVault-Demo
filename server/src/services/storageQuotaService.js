import User from '../models/User.js';

/**
 * Atomically increase storageUsed if storageUsed + size <= storageLimit.
 * Prevents TOCTOU races on concurrent uploads.
 *
 * @returns {{ ok: boolean, user?: import('mongoose').Document }}
 */
export const reserveStorageBytes = async (userId, sizeBytes) => {
  const n = Number(sizeBytes);
  if (!Number.isFinite(n) || n <= 0) {
    return { ok: true };
  }

  const updated = await User.findOneAndUpdate(
    {
      _id: userId,
      $expr: { $lte: [{ $add: ['$storageUsed', n] }, '$storageLimit'] },
    },
    { $inc: { storageUsed: n } },
    { new: true }
  );

  return { ok: !!updated, user: updated || undefined };
};

/**
 * Decrease storageUsed by sizeBytes, floored at 0 (aggregation pipeline update).
 */
export const releaseStorageBytes = async (userId, sizeBytes) => {
  const n = Number(sizeBytes);
  if (!Number.isFinite(n) || n <= 0) return;

  await User.updateOne({ _id: userId }, [
    {
      $set: {
        storageUsed: {
          $max: [0, { $subtract: ['$storageUsed', n] }],
        },
      },
    },
  ]);
};

/**
 * Apply a signed delta to usage with quota check for positive deltas.
 */
export const applyStorageDelta = async (userId, deltaBytes) => {
  const d = Number(deltaBytes);
  if (!Number.isFinite(d) || d === 0) return { ok: true };
  if (d > 0) return reserveStorageBytes(userId, d);
  await releaseStorageBytes(userId, -d);
  return { ok: true };
};
