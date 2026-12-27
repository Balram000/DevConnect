import dotenv from 'dotenv';
dotenv.config();

import { createServer } from 'http';
import app from './app.js';
import connectDB from './config/database.js';
import { connectRedis } from './config/redis.js';
import { initializeSocket } from './sockets/index.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  await connectRedis();

  const server = createServer(app);
  initializeSocket(server);

  server.listen(PORT, () => {
    console.log(`CodeMandli server running on port ${PORT}`);
  });
};

startServer();
