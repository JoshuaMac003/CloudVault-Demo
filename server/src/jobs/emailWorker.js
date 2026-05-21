import { Worker } from 'bullmq';
import User from '../models/User.js';
import { getRedis } from '../config/redis.js';
import { emailService } from '../services/emailService.js';
import logger from '../utils/logger.js';

let emailWorker = null;

export const startEmailWorker = () => {
  if (emailWorker) return emailWorker;

  emailWorker = new Worker(
    'email',
    async (job) => {
      const { type, data } = { type: job.name, data: job.data };

      switch (type) {
        case 'welcome': {
          const user = await User.findById(data.userId);
          if (user) await emailService.sendWelcome(user);
          break;
        }
        case 'verification': {
          const user = await User.findById(data.userId);
          if (user) await emailService.sendVerification(user, data.token);
          break;
        }
        case 'passwordReset': {
          const user = await User.findById(data.userId);
          if (user) await emailService.sendPasswordReset(user, data.token);
          break;
        }
        case 'fileShared': {
          await emailService.sendFileShared(data.email, data.sharerName, data.fileName, data.shareUrl);
          break;
        }
        case 'upload': {
          const user = await User.findById(data.userId);
          if (user?.preferences?.emailNotifications) {
            await emailService.sendUploadNotification(user, data.fileName);
          }
          break;
        }
        default:
          logger.warn(`Unknown email job type: ${type}`);
      }
    },
    { connection: getRedis(), concurrency: 5 }
  );

  emailWorker.on('failed', (job, err) => {
    logger.error(`Email job ${job?.id} failed:`, err.message);
  });

  emailWorker.on('completed', (job) => {
    logger.debug(`Email job ${job.id} completed`);
  });

  return emailWorker;
};

export const stopEmailWorker = async () => {
  if (!emailWorker) return;
  const w = emailWorker;
  emailWorker = null;
  await w.close();
  logger.info('Email worker closed');
};
