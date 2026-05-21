import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const generateAccessToken = (payload) =>
  jwt.sign(payload, env.jwt.accessSecret, { expiresIn: env.jwt.accessExpiresIn });

export const generateRefreshToken = (payload) =>
  jwt.sign(payload, env.jwt.refreshSecret, { expiresIn: env.jwt.refreshExpiresIn });

export const verifyAccessToken = (token) =>
  jwt.verify(token, env.jwt.accessSecret);

export const verifyRefreshToken = (token) =>
  jwt.verify(token, env.jwt.refreshSecret);

/**
 * httpOnly cookies — refresh uses SameSite=None + Secure in production for cross-site SPA.
 * Optional COOKIE_DOMAIN for shared parent domain (e.g. .app.com).
 */
const baseCookie = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? 'none' : 'lax',
  path: '/',
  ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
};

export const cookieOptions = baseCookie;

export const accessCookieOptions = {
  ...baseCookie,
  maxAge: 15 * 60 * 1000,
};

export const refreshCookieOptions = {
  ...baseCookie,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};
