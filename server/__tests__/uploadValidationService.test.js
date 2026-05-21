import { describe, it, expect, beforeAll, afterAll, afterEach } from '@jest/globals';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import ActivityLog from '../src/models/ActivityLog.js';
import User from '../src/models/User.js';
import { validateUploadBuffer, assertMaxUploadSize } from '../src/services/uploadValidationService.js';
import { ApiError } from '../src/utils/ApiError.js';

const PNG_1x1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l1V9WQAAAABJRU5ErkJggg==',
  'base64'
);

let mongoServer;
let userId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  const u = await User.create({
    name: 'Uploader',
    email: `uploader_${Date.now()}@validation.test`,
    password: 'Password1',
  });
  userId = u._id;
});

afterAll(async () => {
  await User.deleteMany({ email: /validation\.test$/ });
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await ActivityLog.deleteMany({});
});

describe('uploadValidationService', () => {
  it('accepts PNG when declared as image/png', async () => {
    const r = await validateUploadBuffer({
      buffer: PNG_1x1,
      declaredMime: 'image/png',
      originalFilename: 'x.png',
      userId,
      ip: '127.0.0.1',
      userAgent: 'jest',
    });
    expect(r.effectiveMime).toBe('image/png');
    expect(r.detectedMime).toBe('image/png');
  });

  it('rejects PNG declared as image/jpeg (spoof)', async () => {
    await expect(
      validateUploadBuffer({
        buffer: PNG_1x1,
        declaredMime: 'image/jpeg',
        originalFilename: 'evil.jpg',
        userId,
        ip: '127.0.0.1',
        userAgent: 'jest',
      })
    ).rejects.toThrow(ApiError);

    const log = await ActivityLog.findOne({ action: 'suspicious_upload' });
    expect(log).toBeTruthy();
    expect(log.metadata.reason).toBe('mime_spoof');
  });

  it('assertMaxUploadSize rejects empty', () => {
    expect(() => assertMaxUploadSize(0)).toThrow(ApiError);
  });
});
