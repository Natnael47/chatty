import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AppConfigModule } from './config/config.module';
import { CommonModule } from './common/common.module';
import { SharedModule } from './shared/shared.module';
import { SocketsModule } from './sockets/sockets.module';
import { JobsModule } from './jobs/jobs.module';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { ChatModule } from './modules/chat/chat.module';
import { UploadModule } from './modules/upload/upload.module';

@Module({
  imports: [
    // Static file serving for uploads
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: {
        index: false,
        maxAge: '1d',
      },
    }),

    // Configuration (global)
    AppConfigModule,

    // Common utilities (global) - Filters, Guards, Interceptors, Pipes, Decorators
    CommonModule,

    // Shared services (global) - Database, Cache
    SharedModule,

    // Socket infrastructure (global) - Redis adapter
    SocketsModule,

    // Job system - Bull queues & cron jobs
    JobsModule,

    // Feature modules
    UserModule,
    AuthModule,
    ChatModule,
    UploadModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}