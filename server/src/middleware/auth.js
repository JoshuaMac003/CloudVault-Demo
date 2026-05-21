import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/tokenUtils.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const protect = asyncHandler(async (req, res, next) => {
  const token =
    req.cookies?.accessToken ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.split(' ')[1]
      : null);

  if (!token) throw ApiError.unauthorized('Please log in');

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid or expired access token');
  }

  if (decoded.typ && decoded.typ !== 'access') {
    throw ApiError.unauthorized('Invalid token type');
  }

  const user = await User.findById(decoded.id).select('+refreshTokenHash +refreshToken');

  if (!user || !user.isActive) throw ApiError.unauthorized('User not found or deactivated');

  const currentTv = user.tokenVersion ?? 0;
  const tokenTv = decoded.tv ?? 0;
  if (tokenTv !== currentTv) {
    throw ApiError.unauthorized('Session expired — please sign in again');
  }

  req.user = user;
  next();
});

export const authorize = (...roles) =>
  asyncHandler(async (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden('You do not have permission');
    }
    next();
  });

export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.accessToken;
  if (token) {
    try {
      const decoded = verifyAccessToken(token);
      if (decoded.typ && decoded.typ !== 'access') return next();
      const user = await User.findById(decoded.id);
      if (user && (decoded.tv ?? 0) === (user.tokenVersion ?? 0)) {
        req.user = user;
      }
    } catch {
      /* optional */
    }
  }
  next();
});
