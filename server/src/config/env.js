import dotenv from 'dotenv';
import Joi from 'joi';

dotenv.config();

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(5000),
  CLIENT_URL: Joi.string().uri().required(),
  MONGODB_URI: Joi.string().required(),
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),
  REDIS_URL: Joi.string().default('redis://localhost:6379'),
  SMTP_HOST: Joi.string().required(),
  SMTP_PORT: Joi.number().default(587),
  SMTP_USER: Joi.string().required(),
  SMTP_PASS: Joi.string().required(),
  EMAIL_FROM: Joi.string().required(),
  CLOUDINARY_CLOUD_NAME: Joi.string().when('STORAGE_PROVIDER', {
    is: 'cloudinary',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  CLOUDINARY_API_KEY: Joi.string().when('STORAGE_PROVIDER', {
    is: 'cloudinary',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  CLOUDINARY_API_SECRET: Joi.string().when('STORAGE_PROVIDER', {
    is: 'cloudinary',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  STORAGE_PROVIDER: Joi.string().valid('cloudinary', 's3').default('cloudinary'),
  AWS_REGION: Joi.string().optional(),
  AWS_ACCESS_KEY_ID: Joi.string().optional(),
  AWS_SECRET_ACCESS_KEY: Joi.string().optional(),
  AWS_S3_BUCKET: Joi.string().optional(),
  CSRF_SECRET: Joi.string().min(32).required(),
  COOKIE_DOMAIN: Joi.string().optional().allow(''),
  MAX_FILE_SIZE_MB: Joi.number().default(100),
  ALLOWED_FILE_TYPES: Joi.string().default('image/jpeg,image/png,application/pdf'),
}).unknown(true);

const { error, value } = envSchema.validate(process.env, { abortEarly: false });

if (error && process.env.NODE_ENV !== 'test') {
  console.error('Environment validation failed:', error.details.map((d) => d.message).join(', '));
  if (process.env.NODE_ENV === 'production') process.exit(1);
}

export const env = {
  nodeEnv: value.NODE_ENV,
  port: value.PORT,
  clientUrl: value.CLIENT_URL,
  mongodbUri: value.MONGODB_URI,
  jwt: {
    accessSecret: value.JWT_ACCESS_SECRET,
    refreshSecret: value.JWT_REFRESH_SECRET,
    accessExpiresIn: value.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: value.JWT_REFRESH_EXPIRES_IN,
  },
  redisUrl: value.REDIS_URL,
  smtp: {
    host: value.SMTP_HOST,
    port: value.SMTP_PORT,
    user: value.SMTP_USER,
    pass: value.SMTP_PASS,
    from: value.EMAIL_FROM,
  },
  cloudinary: {
    cloudName: value.CLOUDINARY_CLOUD_NAME,
    apiKey: value.CLOUDINARY_API_KEY,
    apiSecret: value.CLOUDINARY_API_SECRET,
  },
  storage: {
    provider: value.STORAGE_PROVIDER,
    aws: {
      region: value.AWS_REGION,
      accessKeyId: value.AWS_ACCESS_KEY_ID,
      secretAccessKey: value.AWS_SECRET_ACCESS_KEY,
      bucket: value.AWS_S3_BUCKET,
    },
  },
  csrfSecret: value.CSRF_SECRET,
  cookieDomain: value.COOKIE_DOMAIN || undefined,
  maxFileSizeMb: value.MAX_FILE_SIZE_MB,
  allowedFileTypes: value.ALLOWED_FILE_TYPES.split(',').map((t) => t.trim()),
  isProduction: value.NODE_ENV === 'production',
  isTest: value.NODE_ENV === 'test',
};
