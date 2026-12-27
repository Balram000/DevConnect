import { createClient } from 'redis';

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    reconnectStrategy: false,
  },
});

redisClient.on('error', (err) => {
  if (process.env.REDIS_URL) {
    console.warn('Redis Client Warning:', err.message);
  }
});

const connectRedis = async () => {
  if (!process.env.REDIS_URL) {
    return null;
  }
  try {
    await redisClient.connect();
    console.log('Redis Connected');
    return redisClient;
  } catch (error) {
    console.warn('Redis unavailable, continuing without cache:', error.message);
    return null;
  }
};

export { redisClient, connectRedis };
