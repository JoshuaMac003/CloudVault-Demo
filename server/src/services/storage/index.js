import { env } from '../../config/env.js';
import { CloudinaryProvider } from './CloudinaryProvider.js';
import { S3Provider } from './S3Provider.js';

let provider = null;

export const getStorageProvider = () => {
  if (!provider) {
    provider = env.storage.provider === 's3' ? new S3Provider() : new CloudinaryProvider();
  }
  return provider;
};
