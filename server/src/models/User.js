import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    avatar: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    verificationToken: { type: String, select: false },
    verificationExpires: { type: Date, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    /** @deprecated Legacy plain refresh — migrate to refreshTokenHash only */
    refreshToken: { type: String, select: false },
    /** bcrypt hash of current refresh JWT (rotation) */
    refreshTokenHash: { type: String, select: false },
    /** Increment to invalidate all access + refresh JWTs */
    tokenVersion: { type: Number, default: 0, min: 0 },
    storageUsed: { type: Number, default: 0 },
    storageLimit: { type: Number, default: 5 * 1024 * 1024 * 1024 }, // 5GB
    starredFileIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'File' }],
    preferences: {
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
      emailNotifications: { type: Boolean, default: true },
    },
    lastLoginAt: { type: Date },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.index({ createdAt: -1 });
userSchema.index({ email: 1, isActive: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.refreshTokenHash;
  delete obj.verificationToken;
  delete obj.resetPasswordToken;
  return obj;
};

const User = mongoose.model('User', userSchema);
export default User;
