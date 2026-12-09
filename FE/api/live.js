import { createServer } from 'node:http';
import mongoose from 'mongoose';
import { config } from '../backend/config.js';
import { productionIssues } from '../backend/productionCheck.js';
import { attachLiveServer } from '../backend/live.js';

const server = createServer((_request, response) => {
  response.writeHead(426, { 'Content-Type': 'text/plain' });
  response.end('WebSocket upgrade required');
});
let connectionPromise;
attachLiveServer(server, { connectDatabase: async () => {
  if (productionIssues(config).length) throw new Error('Production configuration incomplete');
  if (mongoose.connection.readyState === 1) return;
  if (!connectionPromise) connectionPromise = mongoose.connect(config.mongoUri, {
    serverSelectionTimeoutMS: 10000, maxPoolSize: 5, autoIndex: false,
  }).catch(error => { connectionPromise = null; throw error; });
  await connectionPromise;
} });

export default server;
