import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Message, MessageSchema } from '../modules/chat/schemas/message.schema';
import { Room, RoomSchema } from '../modules/chat/schemas/room.schema';
import { User, UserSchema } from '../modules/user/schemas/user.schema';
import { MessageCleanupProcessor } from './processors/message-cleanup.processor';
import { NotificationProcessor } from './processors/notification.processor';
import { CleanupCronJob } from './cron/cleanup-cron.job';
import { StatsCronJob } from './cron/stats-cron.job';
import { JobType } from './interfaces/job.interface';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const bullConfig = configService.get('redis.bull');
        return {
          redis: {
            host: bullConfig?.host ?? 'localhost',
            port: bullConfig?.port ?? 6379,
            password: bullConfig?.password || undefined,
          },
          prefix: bullConfig?.prefix ?? 'chatty',
          defaultJobOptions: bullConfig?.defaultJobOptions ?? {
            attempts: 3,
            backoff: {
              type: 'exponential',
              delay: 1000,
            },
            removeOnComplete: {
              age: 24 * 3600,
              count: 1000,
            },
            removeOnFail: {
              age: 7 * 24 * 3600,
            },
          },
        };
      },
    }),
    BullModule.registerQueue(
      {
        name: JobType.MESSAGE_CLEANUP,
      },
      {
        name: JobType.NOTIFICATION_SEND,
      },
    ),
    MongooseModule.forFeature([
      { name: Message.name, schema: MessageSchema },
      { name: Room.name, schema: RoomSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [
    MessageCleanupProcessor,
    NotificationProcessor,
    CleanupCronJob,
    StatsCronJob,
  ],
  exports: [BullModule],
})
export class JobsModule {}