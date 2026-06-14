/* eslint-disable @typescript-eslint/no-redundant-type-constituents */
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient, RedisClientType } from 'redis';
import { ServerOptions } from 'socket.io';

interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db: number;
}

export class RedisIoAdapter extends IoAdapter {
  private readonly logger = new Logger(RedisIoAdapter.name);
  private adapterConstructor: ReturnType<typeof createAdapter> | null = null;
  private pubClient: RedisClientType | null = null;
  private subClient: RedisClientType | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly pubClientConfig: RedisConfig,
    private readonly subClientConfig: RedisConfig,
  ) {
    super();
    void this.initializeRedisClients();
  }

  private async initializeRedisClients(): Promise<void> {
    try {
      const redisUrl =
        this.configService.get<string>('redis.url') ??
        'redis://localhost:6379/0';

      this.pubClient = createClient({
        url: redisUrl,
        ...this.pubClientConfig,
      });

      this.subClient = this.pubClient.duplicate();

      this.pubClient.on('error', (err: Error) => {
        this.logger.error(`Redis pub client error: ${err.message}`);
      });

      this.subClient.on('error', (err: Error) => {
        this.logger.error(`Redis sub client error: ${err.message}`);
      });

      await Promise.all([this.pubClient.connect(), this.subClient.connect()]);

      this.adapterConstructor = createAdapter(this.pubClient, this.subClient);
      this.logger.log('✅ Redis adapter initialized for Socket.IO');
    } catch (error) {
      this.logger.warn(
        `⚠️ Failed to initialize Redis adapter: ${error instanceof Error ? error.message : 'Unknown error'}. Socket.IO will work without Redis scaling.`,
      );
      this.adapterConstructor = null;
    }
  }

  createIOServer(
    port: number,
    options?: ServerOptions,
  ): ReturnType<typeof IoAdapter.prototype.createIOServer> {
    const server = super.createIOServer(port, options);

    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
      this.logger.log(
        '🔌 Socket.IO using Redis adapter for multi-instance scaling',
      );
    } else {
      this.logger.warn(
        '🔌 Socket.IO using in-memory adapter (single instance)',
      );
    }

    return server;
  }

  async closeRedisConnections(): Promise<void> {
    if (this.pubClient) {
      await this.pubClient.quit();
    }
    if (this.subClient) {
      await this.subClient.quit();
    }
    this.logger.log('📕 Redis adapter connections closed');
  }
}
