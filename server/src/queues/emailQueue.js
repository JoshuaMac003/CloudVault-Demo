import { Queue } from 'bullmq';
import { getRedis } from '../config/redis.js';
import logger from '../utils/logger.js';

let emailQueue = null;

export const getEmailQueue = () => {
  if (!emailQueue) {
    emailQueue = new Queue('email', {
      connection: getRedis(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    });
  }
  return emailQueue;
};

export const addEmailJob = async (type, data) => {
  try {
    const queue = getEmailQueue();
    await queue.add(type, data, { priority: type === 'passwordReset' ? 1 : 2 });
  } catch (error) {
    logger.warn('Email queue unavailable, skipping:', error.message);
  }
};

export const closeEmailQueue = async () => {
  if (!emailQueue) return;
  const q = emailQueue;
  emailQueue = null;
  try {
    await q.close();
    logger.info('Email queue closed');
  } catch (error) {
    logger.warn('Email queue close failed:', error.message);
  }
};
