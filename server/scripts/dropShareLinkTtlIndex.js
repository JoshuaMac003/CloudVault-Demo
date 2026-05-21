/**
 * One-time migration: remove broken TTL index on sharedlinks.expiresAt
 *
 * Run: node scripts/dropShareLinkTtlIndex.js
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const collection = mongoose.connection.collection('sharedlinks');
  const indexes = await collection.indexes();

  const ttlIndex = indexes.find(
    (idx) => idx.expireAfterSeconds !== undefined && idx.key?.expiresAt
  );

  if (ttlIndex) {
    await collection.dropIndex(ttlIndex.name);
    console.log(`Dropped TTL index: ${ttlIndex.name}`);
  } else {
    console.log('No TTL index on expiresAt found — nothing to drop');
  }

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
