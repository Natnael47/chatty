import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';
import { JobResult, JobType } from '../interfaces/job.interface';

@Processor(JobType.NOTIFICATION_SEND)
export class NotificationProcessor {
  private readonly logger = new Logger(NotificationProcessor.name);

  @Process()
  async handleNotification(job: Job): Promise<JobResult> {
    const { userId, title, body, data, roomId, messageId } = job.data;

    this.logger.log(`📨 Processing notification for user ${userId}: ${title}`);

    try {
      await this.simulateNotificationSend(
        userId,
        title,
        body,
        data,
        roomId,
        messageId,
      );

      const result: JobResult = {
        success: true,
        processedAt: new Date().toISOString(),
        details: `Notification sent to user ${userId}`,
      };

      this.logger.log(`✅ Notification sent: ${title} to ${userId}`);
      return result;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `❌ Notification failed for user ${userId}: ${errorMessage}`,
      );

      if (
        !errorMessage.includes('invalid') &&
        job.attemptsMade < (job.opts.attempts ?? 3)
      ) {
        throw error;
      }

      return {
        success: false,
        processedAt: new Date().toISOString(),
        details: `Failed to send notification to user ${userId}`,
        errors: [errorMessage],
      };
    }
  }

  private async simulateNotificationSend(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
    _roomId?: string,
    _messageId?: string,
  ): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 100));

    this.logger.debug(
      `Notification payload: userId=${userId}, title="${title}", body="${body}", data=${JSON.stringify(data ?? {})}`,
    );
  }
}
