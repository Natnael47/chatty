import { HttpStatus, Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NextFunction, Request, Response } from 'express';

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RateLimitMiddleware.name);
  private readonly requestMap = new Map<string, RateLimitRecord>();
  private readonly ttl: number;
  private readonly limit: number;
  private cleanupInterval: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly configService: ConfigService) {
    this.ttl = this.configService.get<number>('THROTTLE_TTL') ?? 60;
    this.limit = this.configService.get<number>('THROTTLE_LIMIT') ?? 100;
    this.startCleanup();
  }

  use(req: Request, res: Response, next: NextFunction): void {
    const key = this.getClientKey(req);
    const now = Date.now();
    const record = this.requestMap.get(key);

    if (!record || now > record.resetTime) {
      this.requestMap.set(key, {
        count: 1,
        resetTime: now + this.ttl * 1000,
      });
      this.setRateLimitHeaders(res, this.limit - 1, this.ttl);
      next();
      return;
    }

    if (record.count >= this.limit) {
      const retryAfter = Math.ceil((record.resetTime - now) / 1000);
      this.logger.warn(
        `Rate limit exceeded for ${key} - Retry after ${retryAfter}s`,
      );

      res.status(HttpStatus.TOO_MANY_REQUESTS).json({
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: 'Too many requests, please try again later',
        retryAfter,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    record.count++;
    this.setRateLimitHeaders(res, this.limit - record.count, this.ttl);
    next();
  }

  private getClientKey(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'] as string | undefined;
    const ip = forwarded
      ? forwarded.split(',')[0].trim()
      : (req.ip ?? req.socket.remoteAddress ?? 'unknown');
    return `rate_limit:${ip}`;
  }

  private setRateLimitHeaders(
    res: Response,
    remaining: number,
    ttl: number,
  ): void {
    res.setHeader('X-RateLimit-Limit', this.limit);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', Math.ceil(Date.now() / 1000) + ttl);
  }

  private startCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, record] of this.requestMap.entries()) {
        if (now > record.resetTime) {
          this.requestMap.delete(key);
        }
      }
    }, 60 * 1000); // Cleanup every minute
  }

  onModuleDestroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }
}
