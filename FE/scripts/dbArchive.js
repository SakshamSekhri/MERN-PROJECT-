import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, open, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import mongoose from 'mongoose';

const EJSON = mongoose.mongo.BSON.EJSON;
const BATCH_SIZE = 500;

function validCollection(name) {
  return typeof name === 'string' && name.length > 0 && !name.startsWith('system.') &&
    !name.includes('\0') && !name.includes('$');
}

export async function backupDatabase(db, directory) {
  await mkdir(dirname(directory), { recursive: true });
  await mkdir(directory, { recursive: false });
  const manifest = { format: 'pixelverse-ejson-v1', database: db.databaseName,
    createdAt: new Date().toISOString(), collections: [] };
  const names = (await db.listCollections({}, { nameOnly: true }).toArray())
    .map(item => item.name).filter(validCollection).sort();
  for (const [index, name] of names.entries()) {
    const file = `${String(index + 1).padStart(4, '0')}.ndjson`;
    const handle = await open(join(directory, file), 'wx');
    const hash = createHash('sha256');
    let count = 0;
    try {
      for await (const document of db.collection(name).find({}).sort({ _id: 1 })) {
        const line = `${EJSON.stringify(document, { relaxed: false })}\n`;
        let remaining = Buffer.from(line);
        while (remaining.length) {
          const { bytesWritten } = await handle.write(remaining, 0, remaining.length);
          if (!bytesWritten) throw new Error(`Could not write backup collection ${name}`);
          remaining = remaining.subarray(bytesWritten);
        }
        hash.update(line);
        count++;
      }
    } finally { await handle.close(); }
    manifest.collections.push({ name, file, count, sha256: hash.digest('hex') });
  }
  await writeFile(join(directory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
  return manifest;
}

export async function verifyArchive(directory) {
  const manifest = JSON.parse(await readFile(join(directory, 'manifest.json'), 'utf8'));
  if (manifest.format !== 'pixelverse-ejson-v1' || !Array.isArray(manifest.collections))
    throw new Error('Unsupported backup manifest');
  const seen = new Set();
  for (const [index, entry] of manifest.collections.entries()) {
    if (!validCollection(entry.name) || seen.has(entry.name) ||
        entry.file !== `${String(index + 1).padStart(4, '0')}.ndjson` ||
        !Number.isSafeInteger(entry.count) || entry.count < 0 ||
        !/^[a-f0-9]{64}$/.test(entry.sha256)) throw new Error('Invalid backup manifest entry');
    seen.add(entry.name);
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(join(directory, entry.file))) hash.update(chunk);
    if (hash.digest('hex') !== entry.sha256) throw new Error(`Backup checksum mismatch: ${entry.name}`);
  }
  return manifest;
}

async function* archiveDocuments(path) {
  const stream = createReadStream(path, { encoding: 'utf8' });
  let remainder = '';
  for await (const chunk of stream) {
    remainder += chunk;
    let newline;
    while ((newline = remainder.indexOf('\n')) !== -1) {
      const line = remainder.slice(0, newline);
      remainder = remainder.slice(newline + 1);
      if (line) yield EJSON.parse(line, { relaxed: false });
    }
  }
  if (remainder.trim()) throw new Error('Backup file ends with an incomplete document');
}

export async function restoreDatabase(db, directory) {
  const manifest = await verifyArchive(directory);
  if (db.databaseName === manifest.database) throw new Error('Restore into a different, empty database first');
  const existing = await db.listCollections({}, { nameOnly: true }).toArray();
  if (existing.length) throw new Error('Restore target database must be empty');
  for (const entry of manifest.collections) {
    const collection = await db.createCollection(entry.name);
    let batch = [];
    let count = 0;
    for await (const document of archiveDocuments(join(directory, entry.file))) {
      batch.push(document);
      if (batch.length >= BATCH_SIZE) {
        await collection.insertMany(batch, { ordered: true });
        count += batch.length;
        batch = [];
      }
    }
    if (batch.length) { await collection.insertMany(batch, { ordered: true }); count += batch.length; }
    if (count !== entry.count) throw new Error(`Backup document count mismatch: ${entry.name}`);
  }
  return manifest;
}
