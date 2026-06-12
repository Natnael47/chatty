import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis, { Redis as RedisClient } from 'ioredis';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private redisClient: RedisClient | null = null;
  private readonly redisEnabled: boolean;
  private memoryStore: Map<string, { value: string; expiresAt: number }> =
    new Map();

  constructor(
    private readonly configService: ConfigService,
    redisEnabled: boolean,
  ) {
    this.redisEnabled = redisEnabled;
    if (this.redisEnabled) {
      this.initializeRedis();
    } else {
      this.logger.warn(
        '⚠️ Redis is disabled - using in-memory cache (not recommended for production)',
      );
    }
  }

  private initializeRedis(): void {
    try {
      const redisUrl =
        this.configService.get<string>('redis.url') ??
        'redis://localhost:6379/0';
      const connectionOptions =
        this.configService.get('redis.connection') ?? {};

      this.redisClient = new Redis(redisUrl, {
        ...connectionOptions,
        maxRetriesPerRequest: 3,
        retryStrategy: (times: number) => {
          if (times > 3) {
            this.logger.error(
              '❌ Redis connection failed after 3 retries - falling back to in-memory cache',
            );
            this.redisClient = null;
            return null;
          }
          const delay = Math.min(times * 200, 2000);
          this.logger.warn(
            `⚠️ Redis connection attempt ${times}, retrying in ${delay}ms...`,
          );
          return delay;
        },
      });

      this.redisClient.on('connect', () => {
        this.logger.log('✅ Redis connected successfully');
      });

      this.redisClient.on('error', (err: Error) => {
        this.logger.error(`❌ Redis error: ${err.message}`);
      });

      this.redisClient.on('close', () => {
        this.logger.warn('⚠️ Redis connection closed');
        this.redisClient = null;
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`❌ Failed to initialize Redis: ${message}`);
      this.redisClient = null;
    }
  }

  private isRedisAvailable(): boolean {
    return this.redisEnabled && this.redisClient !== null;
  }

  async get<T = string>(key: string): Promise<T | null> {
    if (this.isRedisAvailable() && this.redisClient) {
      try {
        const value = await this.redisClient.get(key);
        if (value) {
          return JSON.parse(value) as T;
        }
        return null;
      } catch {
        this.logger.warn(
          `Redis get failed for key "${key}", falling back to memory`,
        );
      }
    }

    const item = this.memoryStore.get(key);
    if (item) {
      if (Date.now() > item.expiresAt) {
        this.memoryStore.delete(key);
        return null;
      }
      return JSON.parse(item.value) as T;
    }
    return null;
  }

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    const ttl =
      ttlSeconds ?? this.configService.get<number>('redis.cacheTtl') ?? 3600;

    if (this.isRedisAvailable() && this.redisClient) {
      try {
        const serialized = JSON.stringify(value);
        if (ttl > 0) {
          await this.redisClient.setex(key, ttl, serialized);
        } else {
          await this.redisClient.set(key, serialized);
        }
        return;
      } catch {
        this.logger.warn(
          `Redis set failed for key "${key}", falling back to memory`,
        );
      }
    }

    this.memoryStore.set(key, {
      value: JSON.stringify(value),
      expiresAt: ttl > 0 ? Date.now() + ttl * 1000 : Infinity,
    });
  }

  async del(key: string): Promise<void> {
    if (this.isRedisAvailable() && this.redisClient) {
      try {
        await this.redisClient.del(key);
        return;
      } catch {
        this.logger.warn(
          `Redis del failed for key "${key}", falling back to memory`,
        );
      }
    }

    this.memoryStore.delete(key);
  }

  async delPattern(pattern: string): Promise<void> {
    if (this.isRedisAvailable() && this.redisClient) {
      try {
        const keys = await this.redisClient.keys(pattern);
        if (keys.length > 0) {
          await this.redisClient.del(...keys);
        }
        return;
      } catch {
        this.logger.warn(
          `Redis delPattern failed for pattern "${pattern}", falling back to memory`,
        );
      }
    }

    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    for (const key of this.memoryStore.keys()) {
      if (regex.test(key)) {
        this.memoryStore.delete(key);
      }
    }
  }

  async exists(key: string): Promise<boolean> {
    if (this.isRedisAvailable() && this.redisClient) {
      try {
        const result = await this.redisClient.exists(key);
        return result === 1;
      } catch {
        this.logger.warn(
          `Redis exists failed for key "${key}", falling back to memory`,
        );
      }
    }

    const item = this.memoryStore.get(key);
    if (item) {
      if (Date.now() > item.expiresAt) {
        this.memoryStore.delete(key);
        return false;
      }
      return true;
    }
    return false;
  }

  async ttl(key: string): Promise<number> {
    if (this.isRedisAvailable() && this.redisClient) {
      try {
        return await this.redisClient.ttl(key);
      } catch {
        this.logger.warn(
          `Redis ttl failed for key "${key}", falling back to memory`,
        );
      }
    }

    const item = this.memoryStore.get(key);
    if (item) {
      const remaining = item.expiresAt - Date.now();
      return remaining > 0 ? Math.ceil(remaining / 1000) : -1;
    }
    return -2;
  }

  async reset(): Promise<void> {
    if (this.isRedisAvailable() && this.redisClient) {
      try {
        await this.redisClient.flushdb();
        return;
      } catch {
        this.logger.warn('Redis reset failed, falling back to memory');
      }
    }

    this.memoryStore.clear();
    this.logger.log('🧹 In-memory cache cleared');
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redisClient) {
      await this.redisClient.quit();
      this.logger.log('📕 Redis connection closed gracefully');
    }
  }
}
