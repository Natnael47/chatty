import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SocketHelper } from './helpers/socket.helper';
import { RedisIoAdapter } from './adapters/redis-io.adapter';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    SocketHelper,
    {
      provide: RedisIoAdapter,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redisEnabled = configService.get<boolean>('redis.enabled') ?? false;
        if (redisEnabled) {
          const pubClientConfig = configService.get('redis.pubsub');
          const subClientConfig = configService.get('redis.pubsub');
          return new RedisIoAdapter(configService, pubClientConfig, subClientConfig);
        }
        return null;
      },
    },
  ],
  exports: [SocketHelper, RedisIoAdapter],
})
export class SocketsModule {}