import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import mongoose from 'mongoose';
import { backupDatabase, restoreDatabase, verifyArchive } from '../scripts/dbArchive.js';
import { productionIssues } from '../backend/productionCheck.js';

test('production launch checks reject local and incomplete configuration', () => {
  const settings = { mongoUri: 'mongodb://127.0.0.1:27017/pixelverse', jwtSecret: 'x'.repeat(40),
    googleClientId: 'test.apps.googleusercontent.com', smtpHost: 'smtp.example.test',
    smtpUser: 'sender@example.test', smtpPass: 'private', mailFrom: 'sender@example.test',
    clientOrigins: ['https://pixelverse.example'], appOrigin: 'https://pixelverse.example/blank.html' };
  assert.deepEqual(productionIssues(settings), []);
  assert.ok(productionIssues({ ...settings, clientOrigins: ['http://localhost:5173'] }).length > 0);
  assert.ok(productionIssues({ ...settings, smtpPass: '' }).length > 0);
});

const baseUri = process.env.MONGO_TEST_URI;
if (baseUri) assert.equal(new URL(baseUri).pathname, '/pixelverse_m2_integration_test',
  'MONGO_TEST_URI must select the disposable pixelverse_m2_integration_test database');

test('database archive round trips IDs, dates, artwork and room events, and rejects corruption', { skip: !baseUri }, async () => {
  const sourceUri = baseUri.replace('/pixelverse_m2_integration_test', '/pixelverse_m7_backup_source_test');
  const targetUri = baseUri.replace('/pixelverse_m2_integration_test', '/pixelverse_m7_backup_restore_test');
  const directory = await mkdtemp(join(tmpdir(), 'pixelverse-m7-'));
  const id = new mongoose.Types.ObjectId();
  try {
    await mongoose.connect(sourceUri, { serverSelectionTimeoutMS: 10000 });
    const source = mongoose.connection.db;
    await source.dropDatabase();
    await source.collection('users').insertOne({ _id: id, email: 'archive@example.test', createdAt: new Date('2026-01-02T03:04:05Z') });
    await source.collection('canvases').insertOne({ ownerId: id, checkpoint: { frames: [{ id: 1, g: { s: 2, p: ['#ff2e88'], r: [1, 0, 3, -1] } }] } });
    await source.collection('pixeldeltas').insertOne({ contributorId: id, deltas: [{ seq: 1, x: 0, y: 0, from: null, to: '#ff2e88' }] });
    await source.collection('artworks').insertOne({ authorId: id, title: 'Frozen art', likes: 2 });
    const archive = await backupDatabase(source, join(directory, 'copy'));
    assert.equal(archive.collections.length, 4);
    await verifyArchive(join(directory, 'copy'));
    await assert.rejects(restoreDatabase(source, join(directory, 'copy')), /different, empty/);
    await mongoose.disconnect();
    await mongoose.connect(targetUri, { serverSelectionTimeoutMS: 10000 });
    const target = mongoose.connection.db;
    await target.dropDatabase();
    await restoreDatabase(target, join(directory, 'copy'));
    const user = await target.collection('users').findOne({ _id: id });
    assert.equal(user.email, 'archive@example.test');
    assert.equal(user.createdAt.toISOString(), '2026-01-02T03:04:05.000Z');
    assert.equal((await target.collection('pixeldeltas').findOne({ contributorId: id })).deltas[0].to, '#ff2e88');
    assert.equal((await target.collection('artworks').findOne({ authorId: id })).title, 'Frozen art');
    await assert.rejects(restoreDatabase(target, join(directory, 'copy')), /must be empty/);
    const file = join(directory, 'copy', archive.collections[0].file);
    await writeFile(file, `${await readFile(file, 'utf8')}damage`);
    await assert.rejects(verifyArchive(join(directory, 'copy')), /checksum mismatch/);
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    for (const uri of [sourceUri, targetUri]) {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
      await mongoose.connection.db.dropDatabase();
      await mongoose.disconnect();
    }
    await rm(directory, { recursive: true, force: true });
  }
});
