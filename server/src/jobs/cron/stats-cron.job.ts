import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import { Message, MessageDocument } from '../../modules/chat/schemas/message.schema';
import { Room, RoomDocument } from '../../modules/chat/schemas/room.schema';
import { User, UserDocument } from '../../modules/user/schemas/user.schema';
import { ChatStats } from '../interfaces/job.interface';
import { CacheService } from '../../shared/cache/cache.service';

@Injectable()
export class StatsCronJob {
  private readonly logger = new Logger(StatsCronJob.name);

  constructor(
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
    @InjectModel(Room.name) private roomModel: Model<RoomDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private readonly cacheService: CacheService,
    private readonly configService: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async generateHourlyStats(): Promise<void> {
    this.logger.log('📊 Generating hourly stats...');
    await this.generateStats('hourly', 1);
  }

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async generateDailyStats(): Promise<void> {
    this.logger.log('📊 Generating daily stats...');
    await this.generateStats('daily', 24);
  }

  @Cron(CronExpression.EVERY_WEEK)
  async generateWeeklyStats(): Promise<void> {
    this.logger.log('📊 Generating weekly stats...');
    await this.generateStats('weekly', 168);
  }

  private async generateStats(
    period: 'hourly' | 'daily' | 'weekly' | 'monthly',
    hours: number,
  ): Promise<void> {
    try {
      const sinceDate = new Date();
      sinceDate.setHours(sinceDate.getHours() - hours);

      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const startOfHour = new Date();
      startOfHour.setMinutes(0, 0, 0);

      const [
        totalUsers,
        onlineUsers,
        totalRooms,
        activeRooms,
        totalMessages,
        messagesToday,
        messagesThisHour,
        topRooms,
      ] = await Promise.all([
        this.userModel.countDocuments(),
        this.userModel.countDocuments({ isOnline: true }),
        this.roomModel.countDocuments(),
        this.roomModel.countDocuments({ isActive: true }),
        this.messageModel.countDocuments(),
        this.messageModel.countDocuments({
          createdAt: { $gte: startOfToday },
        }),
        this.messageModel.countDocuments({
          createdAt: { $gte: startOfHour },
        }),
        this.messageModel.aggregate([
          {
            $match: {
              createdAt: { $gte: sinceDate },
            },
          },
          {
            $group: {
              _id: '$roomId',
              messageCount: { $sum: 1 },
            },
          },
          {
            $sort: { messageCount: -1 },
          },
          {
            $limit: 10,
          },
          {
            $lookup: {
              from: 'rooms',
              localField: '_id',
              foreignField: '_id',
              as: 'room',
            },
          },
          {
            $unwind: '$room',
          },
          {
            $project: {
              roomId: { $toString: '$_id' },
              roomName: '$room.name',
              messageCount: 1,
            },
          },
        ]),
      ]);

      const stats: ChatStats = {
        totalUsers,
        onlineUsers,
        totalRooms,
        activeRooms,
        totalMessages,
        messagesToday,
        messagesThisHour,
        averageMessagesPerRoom:
          activeRooms > 0 ? Math.round(totalMessages / activeRooms) : 0,
        topActiveRooms: topRooms.map((r) => ({
          roomId: r.roomId,
          roomName: r.roomName,
          messageCount: r.messageCount,
        })),
        generatedAt: new Date().toISOString(),
        period,
      };

      // Cache the stats
      const cacheKey = `stats:${period}`;
      const cacheTTL = this.getCacheTTL(period);
      await this.cacheService.set(cacheKey, stats, cacheTTL);

      this.logger.log(
        `✅ ${period} stats generated: ${totalUsers} users, ${activeRooms} active rooms, ${messagesThisHour} msg/hr`,
      );
    } catch (error) {
      this.logger.error(
        `❌ Failed to generate ${period} stats: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private getCacheTTL(
    period: 'hourly' | 'daily' | 'weekly' | 'monthly',
  ): number {
    switch (period) {
      case 'hourly':
        return 3600; // 1 hour
      case 'daily':
        return 86400; // 24 hours
      case 'weekly':
        return 604800; // 7 days
      case 'monthly':
        return 2592000; // 30 days
    }
  }
}