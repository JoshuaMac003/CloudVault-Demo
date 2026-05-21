/**
 * Seed an admin user: node scripts/seedAdmin.js
 * Usage: ADMIN_EMAIL=admin@cloudvault.app ADMIN_PASS=Admin123! node scripts/seedAdmin.js
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../src/models/User.js';

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const email = process.env.ADMIN_EMAIL || 'admin@cloudvault.app';
  const password = process.env.ADMIN_PASS || 'Admin123!';

  let user = await User.findOne({ email });
  if (user) {
    user.role = 'admin';
    user.isVerified = true;
    await user.save();
    console.log('Updated existing user to admin:', email);
  } else {
    user = await User.create({
      name: 'Admin',
      email,
      password,
      role: 'admin',
      isVerified: true,
    });
    console.log('Created admin user:', email);
  }

  await mongoose.disconnect();
};

run().catch(console.error);
