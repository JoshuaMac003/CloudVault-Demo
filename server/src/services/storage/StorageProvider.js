/**
 * Abstract storage provider interface.
 * Implementations: CloudinaryProvider, S3Provider
 */
export class StorageProvider {
  async upload(_buffer, _options) {
    throw new Error('upload() must be implemented');
  }

  async delete(_publicId) {
    throw new Error('delete() must be implemented');
  }

  async getSignedUrl(_publicId, _expiresIn = 3600) {
    throw new Error('getSignedUrl() must be implemented');
  }
}
