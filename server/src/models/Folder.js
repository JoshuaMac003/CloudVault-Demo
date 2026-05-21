import mongoose from 'mongoose';

const folderSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 255 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null, index: true },
    path: { type: String, default: '/', index: true },
    color: { type: String, default: '#6366f1' },
    isStarred: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

folderSchema.index({ owner: 1, parent: 1, isDeleted: 1 });
folderSchema.index({ owner: 1, name: 'text' });

const Folder = mongoose.model('Folder', folderSchema);
export default Folder;
