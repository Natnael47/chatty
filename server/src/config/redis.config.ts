import { registerAs } from '@nestjs/config';
import { env } from './env';

export default registerAs('redis', () => ({
  // Core Redis Configuration
  enabled: env.REDIS_ENABLED,
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
  db: env.REDIS_DB,
  cacheTtl: env.REDIS_CACHE_TTL,

  // Connection URL
  url: env.REDIS_PASSWORD
    ? `redis://:${env.REDIS_PASSWORD}@${env.REDIS_HOST}:${env.REDIS_PORT}/${env.REDIS_DB}`
    : `redis://${env.REDIS_HOST}:${env.REDIS_PORT}/${env.REDIS_DB}`,

  // Redis Connection Options
  connection: {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD || undefined,
    db: env.REDIS_DB,
    retryStrategy: (times: number) => {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
    maxRetriesPerRequest: null, // Required for BullMQ
    enableReadyCheck: false,
    lazyConnect: true,
  },

  // Bull Queue Configuration
  bull: {
    host: env.BULL_REDIS_HOST,
    port: env.BULL_REDIS_PORT,
    password: env.BULL_REDIS_PASSWORD || undefined,
    prefix: env.BULL_QUEUE_PREFIX,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
      removeOnComplete: {
        age: 24 * 3600, // Keep completed jobs for 24 hours
        count: 1000, // Keep up to 1000 completed jobs
      },
      removeOnFail: {
        age: 7 * 24 * 3600, // Keep failed jobs for 7 days
      },
    },
  },

  // Cache Configuration
  cache: {
    ttl: env.REDIS_CACHE_TTL,
    max: 100, // Maximum number of items in cache
    isGlobal: true,
  },

  // Pub/Sub Configuration (for Socket.IO)
  pubsub: {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD || undefined,
    db: 1, // Use separate DB for pub/sub
  },
}));
