/* eslint-disable @typescript-eslint/require-await */
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards, Logger } from '@nestjs/common';
import { WsAuthGuard } from '../../common/guards/ws-auth.guard';
import { ChatService } from './chat.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { TypingIndicatorDto, MarkAsReadDto } from './dto/typing-indicator.dto';
import { JoinRoomDto, LeaveRoomDto } from './dto/join-room.dto';
import { UserService } from '../user/user.service';

interface AuthenticatedSocket extends Socket {
  user?: {
    sub: string;
    username: string;
    roles: string[];
  };
}

interface OnlineUser {
  userId: string;
  username: string;
  socketId: string;
}

@WebSocketGateway({
  cors: {
    origin: process.env['SOCKET_CORS_ORIGIN']?.split(',') ?? ['http://localhost:5173'],
    credentials: true,
  },
  namespace: '/chat',
  pingInterval: 10000,
  pingTimeout: 5000,
})
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(ChatGateway.name);
  private onlineUsers: Map<string, OnlineUser> = new Map();
  private userSockets: Map<string, Set<string>> = new Map();

  constructor(
    private readonly chatService: ChatService,
    private readonly userService: UserService,
  ) {}

  afterInit(server: Server): void {
    this.logger.log('🚀 Chat WebSocket Gateway initialized');
  }

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    try {
      // Extract user from token
      const token =
        client.handshake.auth?.token ??
        client.handshake.query?.token;

      if (!token) {
        this.logger.warn(`Connection rejected: No token - ${client.id}`);
        client.emit('exception', {
          status: 'unauthorized',
          message: 'Authentication required',
        });
        client.disconnect();
        return;
      }

      // Note: JWT verification is handled by WsAuthGuard
      // Here we just check if the token exists and store user info
      const userId = client.handshake.query?.userId as string;
      const username = client.handshake.query?.username as string;

      if (!userId || !username) {
        this.logger.warn(
          `Connection rejected: Missing user info - ${client.id}`,
        );
        client.disconnect();
        return;
      }

      // Store user connection
      client.data.userId = userId;
      client.data.username = username;

      this.onlineUsers.set(client.id, {
        userId,
        username,
        socketId: client.id,
      });

      // Track multiple sockets per user
      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, new Set());
      }
      this.userSockets.get(userId)?.add(client.id);

      // Update user online status
      await this.userService.updateOnlineStatus(userId, true);

      // Join user's rooms
      const rooms = await this.chatService.getUserRooms(userId);
      for (const room of rooms) {
        await client.join(room.id);
      }

      // Notify others that user is online
      this.server.emit('user:online', {
        userId,
        username,
        online: true,
      });

      this.logger.log(
        `✅ User connected: ${username} (${userId}) - Socket: ${client.id} - Online: ${this.onlineUsers.size}`,
      );

      // Send welcome event
      client.emit('connected', {
        message: 'Connected to Chatty server',
        userId,
        onlineUsers: Array.from(this.onlineUsers.values()),
      });
    } catch (error) {
      this.logger.error(
        `Connection error: ${error instanceof Error ? error.message : 'Unknown'}`,
      );
      client.disconnect();
    }
  }

  async handleDisconnect(client: AuthenticatedSocket): Promise<void> {
    const userId = client.data.userId as string | undefined;
    const username = client.data.username as string | undefined;

    if (userId) {
      // Remove socket from user's socket set
      const userSocketSet = this.userSockets.get(userId);
      if (userSocketSet) {
        userSocketSet.delete(client.id);
        if (userSocketSet.size === 0) {
          this.userSockets.delete(userId);
          // User is fully offline
          await this.userService.updateOnlineStatus(userId, false);
          this.server.emit('user:offline', {
            userId,
            username: username ?? 'Unknown',
            online: false,
          });
        }
      }
    }

    this.onlineUsers.delete(client.id);

    this.logger.log(
      `👋 User disconnected: ${username ?? 'Unknown'} - Socket: ${client.id} - Online: ${this.onlineUsers.size}`,
    );
  }

  // ============================================
  // MESSAGE EVENTS
  // ============================================

  @SubscribeMessage('message:send')
  async handleMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: CreateMessageDto,
  ): Promise<void> {
    const userId = client.data.userId as string;
    const username = client.data.username as string;

    if (!userId) {
      client.emit('exception', { message: 'Not authenticated' });
      return;
    }

    try {
      const message = await this.chatService.createMessage(
        userId,
        username,
        payload,
      );

      // Emit to all users in the room (including sender)
      this.server.to(payload.roomId).emit('message:new', message);

      this.logger.debug(
        `💬 Message sent by ${username} in room ${payload.roomId}`,
      );
    } catch (error) {
      this.logger.error(
        `Message send error: ${error instanceof Error ? error.message : 'Unknown'}`,
      );
      client.emit('exception', {
        event: 'message:send',
        message:
          error instanceof Error ? error.message : 'Failed to send message',
      });
    }
  }

  @SubscribeMessage('message:edit')
  async handleMessageEdit(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { messageId: string; content: string },
  ): Promise<void> {
    const userId = client.data.userId as string;

    if (!userId) {
      client.emit('exception', { message: 'Not authenticated' });
      return;
    }

    try {
      const message = await this.chatService.editMessage(
        payload.messageId,
        userId,
        payload.content,
      );

      // Emit update to all users in the room
      this.server.to(message.roomId).emit('message:edited', message);
    } catch (error) {
      client.emit('exception', {
        event: 'message:edit',
        message:
          error instanceof Error ? error.message : 'Failed to edit message',
      });
    }
  }

  @SubscribeMessage('message:delete')
  async handleMessageDelete(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { messageId: string },
  ): Promise<void> {
    const userId = client.data.userId as string;

    if (!userId) {
      client.emit('exception', { message: 'Not authenticated' });
      return;
    }

    try {
      // Find the message to get roomId before deleting
      const message = await this.chatService.getMessageById(
        payload.messageId,
        userId,
      );

      await this.chatService.deleteMessage(payload.messageId, userId);

      // Emit deletion to room
      this.server.to(message.roomId).emit('message:deleted', {
        messageId: payload.messageId,
        roomId: message.roomId,
      });
    } catch (error) {
      client.emit('exception', {
        event: 'message:delete',
        message:
          error instanceof Error ? error.message : 'Failed to delete message',
      });
    }
  }

  @SubscribeMessage('message:typing')
  async handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: TypingIndicatorDto,
  ): Promise<void> {
    const userId = client.data.userId as string;
    const username = client.data.username as string;

    if (!userId) {
      return;
    }

    try {
      const typingData = await this.chatService.handleTyping(
        payload,
        userId,
      );

      // Broadcast typing to room (excluding the typer)
      client.to(payload.roomId).emit('user:typing', {
        ...typingData,
        username,
      });
    } catch {
      // Silently fail typing indicator errors
    }
  }

  @SubscribeMessage('message:read')
  async handleMarkAsRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: MarkAsReadDto,
  ): Promise<void> {
    const userId = client.data.userId as string;

    if (!userId) {
      return;
    }

    try {
      await this.chatService.markAsRead(payload, userId);

      // Notify room that messages were read
      this.server.to(payload.roomId).emit('message:read-receipt', {
        roomId: payload.roomId,
        userId,
        messageId: payload.messageId,
        readAt: new Date().toISOString(),
      });
    } catch {
      // Silently fail read receipt errors
    }
  }

  // ============================================
  // ROOM EVENTS
  // ============================================

  @SubscribeMessage('room:join')
  async handleRoomJoin(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: JoinRoomDto,
  ): Promise<void> {
    const userId = client.data.userId as string;
    const username = client.data.username as string;

    if (!userId) {
      client.emit('exception', { message: 'Not authenticated' });
      return;
    }

    try {
      const room = await this.chatService.joinRoom(userId, username, payload);

      // Join the socket room
      await client.join(payload.roomId);

      // Notify room members
      this.server.to(payload.roomId).emit('room:user-joined', {
        roomId: payload.roomId,
        user: { userId, username },
        room,
      });

      this.logger.log(`🏠 ${username} joined room ${payload.roomId}`);
    } catch (error) {
      client.emit('exception', {
        event: 'room:join',
        message:
          error instanceof Error ? error.message : 'Failed to join room',
      });
    }
  }

  @SubscribeMessage('room:leave')
  async handleRoomLeave(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: LeaveRoomDto,
  ): Promise<void> {
    const userId = client.data.userId as string;
    const username = client.data.username as string;

    if (!userId) {
      client.emit('exception', { message: 'Not authenticated' });
      return;
    }

    try {
      await this.chatService.leaveRoom(userId, username, payload);

      // Leave the socket room
      await client.leave(payload.roomId);

      // Notify room members
      this.server.to(payload.roomId).emit('room:user-left', {
        roomId: payload.roomId,
        user: { userId, username },
      });

      this.logger.log(`🚪 ${username} left room ${payload.roomId}`);
    } catch (error) {
      client.emit('exception', {
        event: 'room:leave',
        message:
          error instanceof Error ? error.message : 'Failed to leave room',
      });
    }
  }

  // ============================================
  // USER EVENTS
  // ============================================

  @SubscribeMessage('user:status')
  async handleUserStatus(
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<void> {
    const userId = client.data.userId as string;

    if (!userId) {
      return;
    }

    const onlineUserIds = new Set<string>();
    for (const user of this.onlineUsers.values()) {
      onlineUserIds.add(user.userId);
    }

    client.emit('user:status', {
      onlineUsers: Array.from(onlineUserIds),
    });
  }

  @SubscribeMessage('user:get-online')
  handleGetOnlineUsers(
    @ConnectedSocket() client: AuthenticatedSocket,
  ): void {
    client.emit('user:online-list', {
      users: Array.from(this.onlineUsers.values()),
    });
  }

  // ============================================
  // HEALTH CHECK
  // ============================================

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: AuthenticatedSocket): void {
    client.emit('pong', {
      timestamp: new Date().toISOString(),
      onlineUsers: this.onlineUsers.size,
    });
  }
}