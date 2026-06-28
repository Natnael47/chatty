import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CommonModule } from './common/common.module';
import { AppConfigModule } from './config/config.module';
import { JobsModule } from './jobs/jobs.module';
import { AuthModule } from './modules/auth/auth.module';
import { ChatModule } from './modules/chat/chat.module';
import { UploadModule } from './modules/upload/upload.module';
import { UserModule } from './modules/user/user.module';
import { SharedModule } from './shared/shared.module';
import { SocketsModule } from './sockets/sockets.module';

@Module({
  imports: [
    // Rate Limiting - Multiple throttlers
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        throttlers: [
          // General API: 30 requests per 60 seconds
          {
            name: 'default',
            ttl: configService.get<number>('THROTTLE_TTL') ?? 60000,
            limit: configService.get<number>('THROTTLE_LIMIT') ?? 30,
          },
          // Auth endpoints: 5 requests per 60 seconds (stricter)
          {
            name: 'auth',
            ttl: configService.get<number>('THROTTLE_AUTH_TTL') ?? 60000,
            limit: configService.get<number>('THROTTLE_AUTH_LIMIT') ?? 5,
          },
        ],
        errorMessage: 'Too many requests, please try again later',
      }),
    }),

    // Static file serving for uploads
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: { index: false, maxAge: '1d' },
    }),

    AppConfigModule,
    CommonModule,
    SharedModule,
    SocketsModule,
    JobsModule,
    UserModule,
    AuthModule,
    ChatModule,
    UploadModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
