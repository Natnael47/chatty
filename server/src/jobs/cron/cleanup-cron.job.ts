import { InjectQueue } from '@nestjs/bull';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { Queue } from 'bull';
import { JobType } from '../interfaces/job.interface';

@Injectable()
export class CleanupCronJob {
  private readonly logger = new Logger(CleanupCronJob.name);

  constructor(
    @InjectQueue(JobType.MESSAGE_CLEANUP)
    private readonly cleanupQueue: Queue,
    private readonly configService: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleMessageCleanup(): Promise<void> {
    const retentionDays = this.configService.get<number>(
      'MESSAGE_RETENTION_DAYS',
      30,
    );

    this.logger.log(
      `🕐 Scheduled: Message cleanup (retention: ${retentionDays} days)`,
    );

    try {
      const job = await this.cleanupQueue.add(
        {
          retentionDays,
          batchSize: 1000,
        },
        {
          priority: 1,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 60000,
          },
          removeOnComplete: {
            age: 7 * 24 * 3600,
          },
          removeOnFail: {
            age: 30 * 24 * 3600,
          },
        },
      );

      this.logger.log(`✅ Cleanup job queued: ${job.id}`);
    } catch (error) {
      this.logger.error(
        `❌ Failed to queue cleanup job: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  @Cron(CronExpression.EVERY_6_HOURS)
  async handleCacheCleanup(): Promise<void> {
    this.logger.log('🕐 Scheduled: Cache cleanup');

    try {
      await this.cleanupQueue.add(
        {
          retentionDays: 1,
          batchSize: 500,
        },
        {
          priority: 3,
          removeOnComplete: true,
        },
      );

      this.logger.log('✅ Cache cleanup job queued');
    } catch (error) {
      this.logger.error(
        `❌ Failed to queue cache cleanup: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
