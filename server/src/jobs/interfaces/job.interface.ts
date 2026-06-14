export enum JobType {
  MESSAGE_CLEANUP = 'message-cleanup',
  NOTIFICATION_SEND = 'notification-send',
  STATS_GENERATION = 'stats-generation',
  CACHE_CLEANUP = 'cache-cleanup',
}

export enum JobStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  FAILED = 'failed',
  DELAYED = 'delayed',
  WAITING = 'waiting',
  PAUSED = 'paused',
}

export interface MessageCleanupJob {
  type: JobType.MESSAGE_CLEANUP;
  data: {
    retentionDays: number;
    roomId?: string;
    batchSize?: number;
  };
}

export interface NotificationJob {
  type: JobType.NOTIFICATION_SEND;
  data: {
    userId: string;
    title: string;
    body: string;
    data?: Record<string, unknown>;
    roomId?: string;
    messageId?: string;
  };
}

export interface StatsGenerationJob {
  type: JobType.STATS_GENERATION;
  data: {
    period: 'hourly' | 'daily' | 'weekly' | 'monthly';
    date?: string;
  };
}

export interface CacheCleanupJob {
  type: JobType.CACHE_CLEANUP;
  data: {
    pattern?: string;
    maxAge?: number;
  };
}

export type ChatJob =
  | MessageCleanupJob
  | NotificationJob
  | StatsGenerationJob
  | CacheCleanupJob;

export interface JobResult {
  success: boolean;
  processedAt: string;
  details: string;
  affected?: number;
  errors?: string[];
}

export interface ChatStats {
  totalUsers: number;
  onlineUsers: number;
  totalRooms: number;
  activeRooms: number;
  totalMessages: number;
  messagesToday: number;
  messagesThisHour: number;
  averageMessagesPerRoom: number;
  topActiveRooms: Array<{
    roomId: string;
    roomName: string;
    messageCount: number;
  }>;
  generatedAt: string;
  period: string;
}