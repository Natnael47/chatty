import { Injectable, Logger } from '@nestjs/common';
import { Socket } from 'socket.io';

export interface AuthenticatedSocket extends Socket {
  user?: {
    sub: string;
    username: string;
    roles: string[];
  };
  data: {
    userId?: string;
    username?: string;
  };
}

@Injectable()
export class SocketHelper {
  private readonly logger = new Logger(SocketHelper.name);

  /**
   * Extract user ID from socket safely
   */
  getUserId(client: AuthenticatedSocket): string | undefined {
    return client.data?.userId;
  }

  /**
   * Extract username from socket safely
   */
  getUsername(client: AuthenticatedSocket): string | undefined {
    return client.data?.username;
  }

  /**
   * Check if socket is authenticated
   */
  isAuthenticated(client: AuthenticatedSocket): boolean {
    return !!(client.data?.userId && client.data?.username);
  }

  /**
   * Validate required fields in payload
   */
  validatePayload<T extends Record<string, unknown>>(
    payload: T,
    requiredFields: Array<keyof T>,
  ): { valid: boolean; missingFields: string[] } {
    const missingFields: string[] = [];

    for (const field of requiredFields) {
      if (
        payload[field] === undefined ||
        payload[field] === null ||
        payload[field] === ''
      ) {
        missingFields.push(String(field));
      }
    }

    return {
      valid: missingFields.length === 0,
      missingFields,
    };
  }

  /**
   * Send error to client in standardized format
   */
  sendError(
    client: AuthenticatedSocket,
    event: string,
    message: string,
    status = 'error',
  ): void {
    client.emit('exception', {
      event,
      status,
      message,
      timestamp: new Date().toISOString(),
    });

    this.logger.warn(`Socket error [${event}]: ${message}`);
  }

  /**
   * Send success response to client
   */
  sendSuccess<T>(
    client: AuthenticatedSocket,
    event: string,
    data: T,
  ): void {
    client.emit(event, {
      success: true,
      data,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Broadcast to room excluding sender
   */
  broadcastToRoom<T>(
    client: AuthenticatedSocket,
    roomId: string,
    event: string,
    data: T,
  ): void {
    client.to(roomId).emit(event, data);
  }

  /**
   * Format user object for events
   */
  formatUserForEvent(client: AuthenticatedSocket): {
    userId: string;
    username: string;
    socketId: string;
  } {
    return {
      userId: client.data?.userId ?? 'unknown',
      username: client.data?.username ?? 'Unknown',
      socketId: client.id,
    };
  }

  /**
   * Generate room name for direct messages
   */
  generateDirectRoomName(userId1: string, userId2: string): string {
    return [userId1, userId2].sort().join('_');
  }

  /**
   * Sanitize room name for socket.io room
   */
  sanitizeRoomName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  /**
   * Log socket event with context
   */
  logEvent(
    client: AuthenticatedSocket,
    event: string,
    data?: unknown,
  ): void {
    const userId = this.getUserId(client) ?? 'unknown';
    const username = this.getUsername(client) ?? 'Unknown';

    if (data) {
      this.logger.debug(
        `📨 Socket Event [${event}] from ${username}(${userId}): ${JSON.stringify(data).substring(0, 200)}`,
      );
    } else {
      this.logger.debug(
        `📨 Socket Event [${event}] from ${username}(${userId})`,
      );
    }
  }
}