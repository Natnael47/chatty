import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { CacheService } from './cache.service';

export const CacheTTL = (ttl: number) => SetMetadata('cache_ttl', ttl);
export const NoCache = () => SetMetadata('no_cache', true);

interface RequestWithUser {
  method: string;
  originalUrl: string;
  params: Record<string, string>;
  query: Record<string, string>;
  user?: { id?: string };
}

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  constructor(
    private readonly cacheService: CacheService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const noCache = this.reflector.get<boolean>(
      'no_cache',
      context.getHandler(),
    );
    if (noCache) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();

    if (request.method !== 'GET') {
      return next.handle();
    }

    const cacheKey = this.generateCacheKey(request);
    const ttl = this.reflector.get<number>('cache_ttl', context.getHandler());

    return new Observable<unknown>((subscriber) => {
      this.cacheService
        .get(cacheKey)
        .then((cachedResponse) => {
          if (cachedResponse) {
            subscriber.next(cachedResponse);
            subscriber.complete();
            return;
          }

          next.handle().subscribe({
            next: (response) => {
              this.cacheService.set(cacheKey, response, ttl).catch(() => {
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
          next.handle().subscribe({
            next: (response) => {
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
