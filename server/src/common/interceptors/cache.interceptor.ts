import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CacheService } from '../../shared/cache/cache.service';

export const CACHE_TTL_KEY = 'cache_ttl';
export const NO_CACHE_KEY = 'no_cache';

export const CacheTTL = (ttl: number) =>
  Reflect.metadata(CACHE_TTL_KEY, ttl) as MethodDecorator;

export const NoCache = () =>
  Reflect.metadata(NO_CACHE_KEY, true) as MethodDecorator;

interface RequestWithUser {
  method: string;
  originalUrl: string;
  params: Record<string, string>;
  query: Record<string, string>;
  user?: { id?: string };
}

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CacheInterceptor.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly reflector: Reflector,
  ) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    // Check if caching is disabled for this route
    const noCache = this.reflector.get<boolean>(
      NO_CACHE_KEY,
      context.getHandler(),
    );
    if (noCache) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();

    // Only cache GET requests
    if (request.method !== 'GET') {
      return next.handle();
    }

    const cacheKey = this.generateCacheKey(request);
    const ttl = this.reflector.get<number>(
      CACHE_TTL_KEY,
      context.getHandler(),
    );

    return new Observable<unknown>((subscriber) => {
      this.cacheService
        .get<unknown>(cacheKey)
        .then((cachedResponse) => {
          if (cachedResponse !== null && cachedResponse !== undefined) {
            this.logger.debug(`Cache HIT: ${cacheKey}`);
            subscriber.next(cachedResponse);
            subscriber.complete();
            return;
          }

          this.logger.debug(`Cache MISS: ${cacheKey}`);
          next.handle().subscribe({
            next: (response: unknown) => {
              this.cacheService
                .set(cacheKey, response, ttl)
                .catch(() => {
                  // Silently fail cache set
                });
              subscriber.next(response);
            },
            error: (err: unknown) => {
              subscriber.error(err);
            },
            complete: () => {
              subscriber.complete();
            },
          });
        })
        .catch(() => {
          // Cache failed, bypass and call handler directly
          next.handle().subscribe({
            next: (response: unknown) => {
              subscriber.next(response);
            },
            error: (err: unknown) => {
              subscriber.error(err);
            },
            complete: () => {
              subscriber.complete();
            },
          });
        });
    });
  }

  private generateCacheKey(request: RequestWithUser): string {
    const { method, originalUrl, params, query } = request;
    const userId = request.user?.id ?? 'anonymous';

    return `cache:${method}:${userId}:${originalUrl}:${JSON.stringify(params)}:${JSON.stringify(query)}`;
  }
}