import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import xss from 'xss-clean';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { doubleCsrf } from 'csrf-csrf';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { swaggerSpec } from './config/swagger.js';
import { sendSuccess } from './utils/response.js';
import logger from './utils/logger.js';
import { healthLive, healthReady, healthSummary } from './controllers/healthController.js';

const app = express();

const { doubleCsrfProtection, generateCsrfToken } = doubleCsrf({
  getSecret: () => env.csrfSecret,
  getSessionIdentifier: (req) => req.cookies?.refreshToken || req.ip,
  cookieName: 'csrf-token',
  cookieOptions: {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
  },
});

app.set('trust proxy', 1);

app.use(requestIdMiddleware);

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: env.isProduction,
}));

app.use(cors({
  origin: env.clientUrl,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
}));

app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use(xss());

if (!env.isTest) {
  app.use(morgan('dev', { stream: { write: (msg) => logger.http(msg.trim()) } }));
}

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api/docs.json', (req, res) => res.json(swaggerSpec));

app.get('/api/v1/csrf-token', (req, res) => {
  const token = generateCsrfToken(req, res);
  sendSuccess(res, { csrfToken: token });
});

/** K8s / LB probes — before rate limit & CSRF so orchestrators can reach them */
app.get('/api/v1/health/live', healthLive);
app.get('/api/v1/health/ready', healthReady);
app.get('/api/v1/health', healthSummary);

app.use('/api/v1', apiLimiter);

if (!env.isTest) {
  app.use('/api/v1', doubleCsrfProtection);
}

app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
