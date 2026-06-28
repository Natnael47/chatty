import {
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
  private readonly logger = new Logger(RateLimitGuard.name);

  protected getTracker(req: Request): Promise<string> {
    const forwarded = req.headers['x-forwarded-for'] as string | undefined;
    const ip = forwarded
      ? forwarded.split(',')[0].trim()
      : (req.ip ?? req.socket.remoteAddress ?? 'unknown');

    return Promise.resolve(`rate_limit:${ip}`);
  }

  protected throwThrottlingException(
    context: ExecutionContext,
    throttlerLimitDetail: { ttl: number; limit: number; key: string },
  ): Promise<void> {
    const request = context.switchToHttp().getRequest<Request>();
    const ttl = throttlerLimitDetail.ttl;

    this.logger.warn(
      `🚫 Rate limit exceeded: ${request.method} ${request.url} - IP: ${throttlerLimitDetail.key.replace('rate_limit:', '')} - Retry after ${ttl}s`,
    );

    throw new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: 'Too many requests, please try again later',
        retryAfter: ttl,
        timestamp: new Date().toISOString(),
        path: request.url,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
