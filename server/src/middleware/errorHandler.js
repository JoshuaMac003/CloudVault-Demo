import { ApiError } from '../utils/ApiError.js';
import logger from '../utils/logger.js';
import { env } from '../config/env.js';

export const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || [];

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0];
    message = `${field} already exists`;
  }

  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }

  if (!(err instanceof ApiError) && statusCode === 500) {
    logger.error('Unhandled error', {
      requestId: res.locals?.requestId,
      message: err.message,
      stack: err.stack,
    });
  }

  const payload = {
    success: false,
    message,
    requestId: res.locals?.requestId ?? null,
  };

  if (errors.length > 0) payload.errors = errors;
  if (!env.isProduction && err.stack) payload.stack = err.stack;

  res.status(statusCode).json(payload);
};

export const notFound = (req, res, next) => {
  next(ApiError.notFound(`Route ${req.originalUrl} not found`));
};
