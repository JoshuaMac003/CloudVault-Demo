import cloudinary from '../../config/cloudinary.js';
import { StorageProvider } from './StorageProvider.js';
import { Readable } from 'stream';

export class CloudinaryProvider extends StorageProvider {
  async upload(buffer, options = {}) {
    const { folder = 'cloudvault', resourceType = 'auto', filename } = options;

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: resourceType,
          public_id: filename ? filename.replace(/\.[^/.]+$/, '') : undefined,
          eager: resourceType === 'image' ? [{ width: 400, height: 400, crop: 'limit' }] : undefined,
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            thumbnailUrl: result.eager?.[0]?.secure_url || result.secure_url,
            size: result.bytes,
            format: result.format,
            width: result.width,
            height: result.height,
          });
        }
      );

      Readable.from(buffer).pipe(uploadStream);
    });
  }

  async delete(publicId, resourceType = 'image') {
    return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  }

  async getSignedUrl(publicId) {
    return cloudinary.url(publicId, { sign_url: true, type: 'authenticated' });
  }
}
