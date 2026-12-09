import 'dotenv/config';
import mongoose from 'mongoose';
import { resolve } from 'node:path';
import { restoreDatabase, verifyArchive } from './dbArchive.js';

const directory = process.argv[2];
if (!directory) throw new Error('Pass a backup directory');
if (process.argv.includes('--verify-only')) {
  const archive = await verifyArchive(resolve(directory));
  console.log(`Backup verified: ${archive.collections.length} collections`);
} else {
  const uri = process.env.RESTORE_URI;
  if (!uri) throw new Error('Set RESTORE_URI to a different, empty database');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const archive = await restoreDatabase(mongoose.connection.db, resolve(directory));
    console.log(`Restored ${archive.collections.length} collections to ${mongoose.connection.name}`);
  } finally { await mongoose.disconnect(); }
}
