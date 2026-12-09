import 'dotenv/config';
import mongoose from 'mongoose';
import { resolve } from 'node:path';
import { backupDatabase } from './dbArchive.js';

const uri = process.env.MONGO_URI;
if (!uri) throw new Error('Set MONGO_URI before backing up');
const destination = resolve(process.argv[2] || `backups/pixelverse-${new Date().toISOString().replaceAll(':', '-')}`);
await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
try {
  const result = await backupDatabase(mongoose.connection.db, destination);
  console.log(`Backup complete: ${result.collections.length} collections in ${destination}`);
} finally { await mongoose.disconnect(); }
