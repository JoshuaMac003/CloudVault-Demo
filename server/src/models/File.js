import mongoose from 'mongoose';

const fileVersionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    url: { type: String, required: true },
    publicId: { type: String },
    size: { type: Number, required: true },
    uploadedAt: { type: Date, default: Date.now },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: true }
);

const fileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 500 },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true, index: true },
    size: { type: Number, required: true, min: 0 },
    url: { type: String, required: true },
    publicId: { type: String },
    thumbnailUrl: { type: String },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    folder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null, index: true },
    storageProvider: { type: String, enum: ['cloudinary', 's3'], default: 'cloudinary' },
    isStarred: { type: Boolean, default: false, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
    tags: [{ type: String, trim: true }],
    versions: [fileVersionSchema],
    currentVersion: { type: Number, default: 1 },
    downloadCount: { type: Number, default: 0 },
    metadata: {
      width: Number,
      height: Number,
      duration: Number,
    },
  },
  { timestamps: true }
);

fileSchema.index({ owner: 1, folder: 1, isDeleted: 1 });
fileSchema.index({ owner: 1, isStarred: 1, isDeleted: 1 });
fileSchema.index({ name: 'text', originalName: 'text', tags: 'text' });
fileSchema.index({ createdAt: -1 });
fileSchema.index({ mimeType: 1, size: 1 });

const File = mongoose.model('File', fileSchema);
export default File;
