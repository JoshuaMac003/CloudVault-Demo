import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../utils/tokenUtils.js';

const REFRESH_HASH_ROUNDS = 10;

export const hashRefreshToken = (plainRefreshToken) =>
  bcrypt.hash(plainRefreshToken, REFRESH_HASH_ROUNDS);

export const verifyRefreshTokenHash = (plain, hash) => {
  if (!hash || !plain) return false;
  return bcrypt.compare(plain, hash);
};

/** Payload embedded in both access and refresh JWTs */
export const buildTokenPayload = (user) => ({
  id: user._id.toString(),
  role: user.role,
  tv: user.tokenVersion ?? 0,
});

export const issueTokenPair = (user) => {
  const base = buildTokenPayload(user);
  const accessToken = generateAccessToken({ ...base, typ: 'access' });
  const refreshToken = generateRefreshToken({
    ...base,
    typ: 'refresh',
    jti: crypto.randomUUID(),
  });
  return { accessToken, refreshToken };
};

export const persistRefreshSession = async (user, plainRefreshToken) => {
  user.refreshTokenHash = await hashRefreshToken(plainRefreshToken);
  user.refreshToken = undefined;
  await user.save({ validateBeforeSave: false });
};

/**
 * Invalidate all refresh sessions (password change, admin action, reuse attack).
 */
export const revokeAllSessions = async (user) => {
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  user.refreshTokenHash = undefined;
  user.refreshToken = undefined;
  await user.save({ validateBeforeSave: false });
  return user.tokenVersion;
};

export const loadUserForRefresh = (userId) =>
  User.findById(userId).select('+refreshTokenHash +refreshToken +password');

export const decodeRefresh = (token) => verifyRefreshToken(token);
