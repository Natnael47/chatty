import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CacheInterceptor } from './cache.interceptor';
import { CacheService } from './cache.service';

@Global()
@Module({
  providers: [
    {
      provide: CacheService,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redisEnabled =
          configService.get<boolean>('redis.enabled') ?? false;
        return new CacheService(configService, redisEnabled);
      },
    },
    CacheInterceptor,
  ],
  exports: [CacheService, CacheInterceptor],
})
export class CacheModule {}
