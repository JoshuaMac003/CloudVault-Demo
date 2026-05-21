import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Health probes', () => {
  it('GET /api/v1/health/live returns 200', async () => {
    const res = await request(app).get('/api/v1/health/live').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('live');
  });

  it('GET /api/v1/health/ready returns 200 when Mongo is connected', async () => {
    const res = await request(app).get('/api/v1/health/ready').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ready');
    expect(res.body.data.checks.mongo).toBe(true);
  });

  it('GET /api/v1/health returns legacy summary', async () => {
    const res = await request(app).get('/api/v1/health').expect(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.meta?.probes?.ready).toBe('/api/v1/health/ready');
  });
});
