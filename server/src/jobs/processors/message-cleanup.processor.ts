import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Job } from 'bull';
import { Model } from 'mongoose';
import {
  Message,
  MessageDocument,
} from '../../modules/chat/schemas/message.schema';
import { JobResult, JobType } from '../interfaces/job.interface';

@Processor(JobType.MESSAGE_CLEANUP)
export class MessageCleanupProcessor {
  private readonly logger = new Logger(MessageCleanupProcessor.name);

  constructor(
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
  ) {}

  @Process()
  async handleCleanup(job: Job): Promise<JobResult> {
    const { retentionDays = 30, roomId, batchSize = 1000 } = job.data;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    this.logger.log(
      `🧹 Starting message cleanup: retention=${retentionDays} days, roomId=${roomId ?? 'all'}, batch=${batchSize}`,
    );

    try {
      const query: Record<string, unknown> = {
        createdAt: { $lt: cutoffDate },
      };

      if (roomId) {
        query['roomId'] = roomId;
      }

      let totalDeleted = 0;
      let hasMore = true;

      while (hasMore) {
        const messagesToDelete = await this.messageModel
          .find(query)
          .limit(batchSize)
          .select('_id')
          .exec();

        if (messagesToDelete.length === 0) {
          hasMore = false;
          break;
        }

        const ids = messagesToDelete.map((msg) => msg._id);

        const result = await this.messageModel.deleteMany({
          _id: { $in: ids },
        });

        totalDeleted += result.deletedCount ?? 0;

        this.logger.debug(
          `Deleted batch: ${result.deletedCount} messages (total: ${totalDeleted})`,
        );

        if (messagesToDelete.length < batchSize) {
          hasMore = false;
        }

        await job.progress(Math.min(totalDeleted / 10000, 100));
      }

      const result: JobResult = {
        success: true,
        processedAt: new Date().toISOString(),
        details: `Deleted ${totalDeleted} messages older than ${retentionDays} days`,
        affected: totalDeleted,
      };

      this.logger.log(`✅ Message cleanup completed: ${result.details}`);
      return result;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`❌ Message cleanup failed: ${errorMessage}`);

      return {
        success: false,
        processedAt: new Date().toISOString(),
        details: 'Message cleanup failed',
        errors: [errorMessage],
      };
    }
  }
}
