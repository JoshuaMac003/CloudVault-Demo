import crypto from 'crypto';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  accessCookieOptions,
  refreshCookieOptions,
} from '../utils/tokenUtils.js';
import { logActivity } from '../services/activityService.js';
import { logAuthAudit } from '../services/authAuditService.js';
import { addEmailJob } from '../queues/emailQueue.js';
import { sendSuccess, sendCreated, sendMessage } from '../utils/response.js';
import * as authService from '../services/authService.js';

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie('accessToken', accessToken, accessCookieOptions);
  res.cookie('refreshToken', refreshToken, refreshCookieOptions);
};

const clearAuthCookies = (res) => {
  res.clearCookie('accessToken', accessCookieOptions);
  res.clearCookie('refreshToken', refreshCookieOptions);
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const exists = await User.findOne({ email });
  if (exists) throw ApiError.conflict('Email already registered');

  const verificationToken = crypto.randomBytes(32).toString('hex');

  const user = await User.create({
    name,
    email,
    password,
    verificationToken,
    verificationExpires: Date.now() + 24 * 60 * 60 * 1000,
    tokenVersion: 0,
  });

  await addEmailJob('verification', { userId: user._id, token: verificationToken });
  await addEmailJob('welcome', { userId: user._id });

  const { accessToken, refreshToken } = authService.issueTokenPair(user);
  setAuthCookies(res, accessToken, refreshToken);
  await authService.persistRefreshSession(user, refreshToken);

  await logActivity(user._id, 'register', { ip: req.ip, userAgent: req.get('user-agent') });

  return sendCreated(res, { user }, {
    message: 'Registration successful. Please verify your email.',
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password +refreshToken +refreshTokenHash');
  const ip = req.ip;
  const ua = req.get('user-agent');

  if (!user || !(await user.comparePassword(password))) {
    if (user) {
      await logAuthAudit({
        userId: user._id,
        action: 'login_failed',
        ip,
        userAgent: ua,
        metadata: { reason: 'invalid_password' },
      });
    }
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (!user.isActive) throw ApiError.forbidden('Account deactivated');

  const { accessToken, refreshToken } = authService.issueTokenPair(user);
  setAuthCookies(res, accessToken, refreshToken);
  await authService.persistRefreshSession(user, refreshToken);

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  await logActivity(user._id, 'login', { ip, userAgent: ua });

  return sendSuccess(res, { user });
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    req.user.refreshTokenHash = undefined;
    req.user.refreshToken = undefined;
    await req.user.save({ validateBeforeSave: false });
    await logActivity(req.user._id, 'logout');
  }

  clearAuthCookies(res);
  return sendMessage(res, 'Logged out');
});

export const refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw ApiError.unauthorized('Refresh token required');

  let decoded;
  try {
    decoded = authService.decodeRefresh(token);
  } catch {
    await logAuthAudit({
      userId: null,
      action: 'refresh_failed',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { reason: 'jwt_invalid' },
    });
    throw ApiError.unauthorized('Invalid refresh token');
  }

  if (decoded.typ && decoded.typ !== 'refresh') {
    throw ApiError.unauthorized('Invalid token type');
  }

  const user = await authService.loadUserForRefresh(decoded.id);
  const ip = req.ip;
  const ua = req.get('user-agent');

  if (!user) {
    await logAuthAudit({
      userId: null,
      action: 'refresh_failed',
      ip,
      userAgent: ua,
      metadata: { reason: 'user_not_found' },
    });
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const currentTv = user.tokenVersion ?? 0;
  const tokenTv = decoded.tv ?? 0;
  if (tokenTv !== currentTv) {
    await logAuthAudit({
      userId: user._id,
      action: 'token_version_invalid',
      ip,
      userAgent: ua,
      metadata: { tokenTv, currentTv },
    });
    throw ApiError.unauthorized('Session expired — please sign in again');
  }

  let valid = false;
  if (user.refreshTokenHash) {
    valid = await authService.verifyRefreshTokenHash(token, user.refreshTokenHash);
  } else if (user.refreshToken) {
    valid = user.refreshToken === token;
  }

  if (!valid) {
    if (user.refreshTokenHash) {
      await authService.revokeAllSessions(user);
      await logAuthAudit({
        userId: user._id,
        action: 'refresh_token_reuse',
        ip,
        userAgent: ua,
        metadata: { message: 'Possible stolen refresh — all sessions revoked' },
      });
    } else {
      await logAuthAudit({
        userId: user._id,
        action: 'refresh_failed',
        ip,
        userAgent: ua,
        metadata: { reason: 'mismatch' },
      });
    }
    clearAuthCookies(res);
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const { accessToken, refreshToken: nextRefresh } = authService.issueTokenPair(user);
  setAuthCookies(res, accessToken, nextRefresh);
  await authService.persistRefreshSession(user, nextRefresh);

  return sendSuccess(res, { user });
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user) {
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpires = Date.now() + 60 * 60 * 1000;
    await user.save({ validateBeforeSave: false });
    await addEmailJob('passwordReset', { userId: user._id, token: resetToken });
  }

  return sendMessage(res, 'If email exists, reset link sent');
});

export const resetPassword = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash('sha256').update(req.body.token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
  }).select('+password');

  if (!user) throw ApiError.badRequest('Invalid or expired reset token');

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  await authService.revokeAllSessions(user);
  await logActivity(user._id, 'password_reset');
  await logAuthAudit({
    userId: user._id,
    action: 'session_invalidated',
    ip: req.ip,
    userAgent: req.get('user-agent'),
    metadata: { reason: 'password_reset' },
  });

  clearAuthCookies(res);

  return sendMessage(res, 'Password reset successful');
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    verificationToken: req.body.token,
    verificationExpires: { $gt: Date.now() },
  }).select('+verificationToken');

  if (!user) throw ApiError.badRequest('Invalid or expired verification token');

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  return sendMessage(res, 'Email verified successfully');
});

export const resendVerification = asyncHandler(async (req, res) => {
  if (req.user.isVerified) throw ApiError.badRequest('Email already verified');

  const token = crypto.randomBytes(32).toString('hex');
  req.user.verificationToken = token;
  req.user.verificationExpires = Date.now() + 24 * 60 * 60 * 1000;
  await req.user.save({ validateBeforeSave: false });

  await addEmailJob('verification', { userId: req.user._id, token });

  return sendMessage(res, 'Verification email sent');
});
