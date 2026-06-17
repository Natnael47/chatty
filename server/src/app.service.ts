import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { CacheService } from './shared/cache/cache.service';

interface HealthCheckResult {
  status: string;
  timestamp: string;
  uptime: number;
  environment: string;
  version: string;
  services: {
    database: {
      status: string;
      connected: boolean;
      latency?: number;
    };
    cache: {
      status: string;
      available: boolean;
    };
    memory: {
      heapUsed: string;
      heapTotal: string;
      rss: string;
      external: string;
    };
  };
}

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);
  private readonly startTime = Date.now();

  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly cacheService: CacheService,
  ) {}

  getHello(): { message: string; docs: string } {
    return {
      message: 'Welcome to Chatty API! 🚀',
      docs: '/api/docs',
    };
  }

  async getHealth(): Promise<HealthCheckResult> {
    // Cast to number for safe comparison
    const readyState = Number(this.connection.readyState);
    const dbConnected = readyState === 1;
    let dbLatency: number | undefined;

    if (dbConnected) {
      const start = Date.now();
      try {
        await this.connection.db?.admin().ping();
        dbLatency = Date.now() - start;
      } catch {
        dbLatency = undefined;
      }
    }

    let cacheAvailable = false;
    try {
      await this.cacheService.set('health_check', 'ok', 10);
      const value = await this.cacheService.get('health_check');
      cacheAvailable = value === 'ok';
    } catch {
      cacheAvailable = false;
    }

    const memoryUsage = process.memoryUsage();

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      environment: process.env['NODE_ENV'] ?? 'development',
      version: process.env['APP_VERSION'] ?? '1.0.0',
      services: {
        database: {
          status: dbConnected ? 'connected' : 'disconnected',
          connected: dbConnected,
          latency: dbLatency,
        },
        cache: {
          status: cacheAvailable ? 'available' : 'unavailable',
          available: cacheAvailable,
        },
        memory: {
          heapUsed: this.formatBytes(memoryUsage.heapUsed),
          heapTotal: this.formatBytes(memoryUsage.heapTotal),
          rss: this.formatBytes(memoryUsage.rss),
          external: this.formatBytes(memoryUsage.external),
        },
      },
    };
  }

  getStats(): {
    uptime: number;
    startTime: string;
    nodeVersion: string;
    platform: string;
    pid: number;
  } {
    return {
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      startTime: new Date(this.startTime).toISOString(),
      nodeVersion: process.version,
      platform: process.platform,
      pid: process.pid,
    };
  }

  private formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024)
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }
}
