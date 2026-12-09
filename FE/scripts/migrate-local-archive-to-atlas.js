import 'dotenv/config';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import mongoose from 'mongoose';
import { verifyArchive } from './dbArchive.js';

const directory = resolve(process.argv[2] || '');
const uri = process.env.MONGO_URI;
if (!process.argv[2]) throw new Error('Pass the verified local backup directory');
if (!uri) throw new Error('MONGO_URI is missing');
const target = new URL(uri);
if (target.protocol !== 'mongodb+srv:' || !target.hostname.endsWith('.mongodb.net') || target.pathname !== '/pixelverse') {
  throw new Error('MONGO_URI must point to the pixelverse database on MongoDB Atlas');
}

const archive = await verifyArchive(directory);
if (archive.database !== 'pixelverse') throw new Error('Backup is not from the pixelverse database');
const EJSON = mongoose.mongo.BSON.EJSON;

async function connect() {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try { return await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 12000 }).asPromise(); }
    catch (error) { if (attempt === 3) throw error; }
  }
}

const connection = await connect();
try {
  const db = connection.db;
  const existing = await db.listCollections({}, { nameOnly: true }).toArray();
  for (const { name } of existing) {
    if (name.startsWith('system.')) continue;
    const count = await db.collection(name).countDocuments();
    if (count !== 0) throw new Error(`Atlas collection ${name} already has ${count} records; migration stopped without writing`);
  }

  const existingNames = new Set(existing.map(item => item.name));
  for (const entry of archive.collections) {
    if (!existingNames.has(entry.name)) await db.createCollection(entry.name);
    const collection = db.collection(entry.name);
    const lines = createInterface({ input: createReadStream(join(directory, entry.file)), crlfDelay: Infinity });
    let batch = [];
    let count = 0;
    for await (const line of lines) {
      if (!line) continue;
      batch.push(EJSON.parse(line, { relaxed: false }));
      if (batch.length >= 100) {
        await collection.insertMany(batch, { ordered: true });
        count += batch.length;
        batch = [];
      }
    }
    if (batch.length) { await collection.insertMany(batch, { ordered: true }); count += batch.length; }
    if (count !== entry.count) throw new Error(`Imported count mismatch for ${entry.name}`);
    console.log(`${entry.name}: ${count}`);
  }

  for (const entry of archive.collections) {
    const hash = createHash('sha256');
    let count = 0;
    for await (const document of db.collection(entry.name).find({}).sort({ _id: 1 })) {
      hash.update(`${EJSON.stringify(document, { relaxed: false })}\n`);
      count++;
    }
    if (count !== entry.count || hash.digest('hex') !== entry.sha256) {
      throw new Error(`Atlas verification failed for ${entry.name}`);
    }
  }
  console.log(`Verified ${archive.collections.reduce((sum, item) => sum + item.count, 0)} records across ${archive.collections.length} Atlas collections`);
} finally { await connection.close(); }
