import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env.js';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'CloudVault API',
      version: '1.0.0',
      description: 'Enterprise Cloud File Management System API',
      contact: { name: 'CloudVault Support', email: 'support@cloudvault.app' },
    },
    servers: [
      { url: `http://localhost:${env.port}/api/v1`, description: 'Development' },
      { url: 'https://api.cloudvault.app/api/v1', description: 'Production' },
    ],
    components: {
      securitySchemes: {
        cookieAuth: { type: 'apiKey', in: 'cookie', name: 'accessToken' },
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    tags: [
      { name: 'Health', description: 'Liveness and readiness probes' },
    ],
    security: [{ cookieAuth: [] }, { bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js', './src/controllers/*.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
