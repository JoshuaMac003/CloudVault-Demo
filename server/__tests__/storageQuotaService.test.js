import { describe, it, expect, beforeAll, afterAll, afterEach } from '@jest/globals';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../src/models/User.js';
import { reserveStorageBytes, releaseStorageBytes } from '../src/services/storageQuotaService.js';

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

describe('storageQuotaService', () => {
  it('reserveStorageBytes enforces limit atomically', async () => {
    const u = await User.create({
      name: 'Q',
      email: 'q@quota.test',
      password: 'Password1',
      storageLimit: 1000,
      storageUsed: 800,
    });

    const a = await reserveStorageBytes(u._id, 150);
    const b = await reserveStorageBytes(u._id, 150);

    expect(a.ok).toBe(true);
    expect(b.ok).toBe(false);

    const fresh = await User.findById(u._id);
    expect(fresh.storageUsed).toBe(950);
  });

  it('releaseStorageBytes never goes below zero', async () => {
    const u = await User.create({
      name: 'R',
      email: 'r@quota.test',
      password: 'Password1',
      storageLimit: 1000,
      storageUsed: 50,
    });

    await releaseStorageBytes(u._id, 200);
    const fresh = await User.findById(u._id);
    expect(fresh.storageUsed).toBe(0);
  });
});
