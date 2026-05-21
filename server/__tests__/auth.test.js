import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import User from '../src/models/User.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await User.deleteMany({});
});

describe('Auth API', () => {
  const userData = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'Password1',
  };

  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(userData)
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.requestId).toBeDefined();
    expect(res.body.data.user.email).toBe(userData.email);

    const dbUser = await User.findOne({ email: userData.email }).select('+refreshTokenHash');
    expect(dbUser.refreshTokenHash).toBeTruthy();
    expect(dbUser.tokenVersion).toBe(0);
  });

  it('should reject duplicate email', async () => {
    await User.create({ ...userData, password: 'Hashedpass1' });
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(userData)
      .expect(409);

    expect(res.body.success).toBe(false);
  });

  it('should login with valid credentials', async () => {
    await request(app).post('/api/v1/auth/register').send(userData);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: userData.email, password: userData.password })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toBeDefined();
  });

  it('should reject invalid login', async () => {
    await User.create({ ...userData, password: 'Validpass1' });
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: userData.email, password: 'wrong' })
      .expect(401);

    expect(res.body.success).toBe(false);
  });

  it('should refresh session with cookie jar', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send(userData).expect(201);

    const res = await agent.post('/api/v1/auth/refresh').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(userData.email);
  });
});
