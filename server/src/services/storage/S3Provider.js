import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../../config/env.js';
import { StorageProvider } from './StorageProvider.js';
import { v4 as uuidv4 } from 'uuid';

export class S3Provider extends StorageProvider {
  constructor() {
    super();
    this.client = new S3Client({
      region: env.storage.aws.region,
      credentials: {
        accessKeyId: env.storage.aws.accessKeyId,
        secretAccessKey: env.storage.aws.secretAccessKey,
      },
    });
    this.bucket = env.storage.aws.bucket;
  }

  async upload(buffer, options = {}) {
    const key = `${options.folder || 'cloudvault'}/${uuidv4()}-${options.filename || 'file'}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: options.mimeType,
      })
    );

    const url = `https://${this.bucket}.s3.${env.storage.aws.region}.amazonaws.com/${key}`;

    return {
      url,
      publicId: key,
      thumbnailUrl: url,
      size: buffer.length,
    };
  }

  async delete(publicId) {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: publicId })
    );
  }

  async getSignedUrl(publicId, expiresIn = 3600) {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: publicId });
    return getSignedUrl(this.client, command, { expiresIn });
  }
}
