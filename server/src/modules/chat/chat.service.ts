import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserService } from '../user/user.service';
import { CreateMessageDto } from './dto/create-message.dto';
import {
  AddParticipantDto,
  CreateRoomDto,
  JoinRoomDto,
  LeaveRoomDto,
  RemoveParticipantDto,
} from './dto/join-room.dto';
import { MarkAsReadDto, TypingIndicatorDto } from './dto/typing-indicator.dto';
import {
  IMessageResponse,
  MessageStatus,
  MessageType,
} from './interfaces/message.interface';
import { IRoomResponse, RoomType } from './interfaces/room.interface';
import { Message, MessageDocument } from './schemas/message.schema';
import { Room, RoomDocument } from './schemas/room.schema';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
    @InjectModel(Room.name) private roomModel: Model<RoomDocument>,
    private readonly userService: UserService,
  ) {}

  // ============================================
  // MESSAGE METHODS
  // ============================================

  async createMessage(
    userId: string,
    username: string,
    dto: CreateMessageDto,
  ): Promise<IMessageResponse> {
    // Verify room exists and user is a participant
    const room = await this.findRoomOrFail(dto.roomId);
    this.ensureParticipant(room, userId);

    // Verify reply message exists if provided
    if (dto.replyTo) {
      const replyMessage = await this.messageModel.findById(dto.replyTo);
      if (!replyMessage) {
        throw new NotFoundException('Reply message not found');
      }
    }

    const message = new this.messageModel({
      roomId: new Types.ObjectId(dto.roomId),
      senderId: new Types.ObjectId(userId),
      senderUsername: username,
      content: dto.content,
      type: dto.type ?? MessageType.TEXT,
      status: MessageStatus.SENT,
      attachments: dto.attachments ?? [],
      replyTo: dto.replyTo ? new Types.ObjectId(dto.replyTo) : null,
    });

    const savedMessage = await message.save();
    const savedMessageObj = savedMessage.toObject();

    // Update room's last message
    await this.roomModel.findByIdAndUpdate(dto.roomId, {
      lastMessage: {
        messageId: String(savedMessage._id),
        content: savedMessageObj.content.substring(0, 100),
        senderId: userId,
        senderUsername: username,
        type: savedMessageObj.type,
        sentAt: (savedMessage as any).createdAt,
      },
    });

    this.logger.log(`Message sent by ${username} in room ${dto.roomId}`);
    return this.toMessageResponse(savedMessage);
  }

  async getMessages(
    roomId: string,
    userId: string,
    limit = 50,
    before?: string,
  ): Promise<IMessageResponse[]> {
    const room = await this.findRoomOrFail(roomId);
    this.ensureParticipant(room, userId);

    const query: Record<string, unknown> = {
      roomId: new Types.ObjectId(roomId),
      deletedAt: null,
    };

    if (before) {
      query['_id'] = { $lt: new Types.ObjectId(before) };
    }

    const messages = await this.messageModel
      .find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();

    return messages.map((msg) => this.toMessageResponse(msg));
  }

  async getMessageById(
    messageId: string,
    userId: string,
  ): Promise<IMessageResponse> {
    const message = await this.messageModel.findById(messageId);
    if (!message) {
      throw new NotFoundException('Message not found');
    }

    const room = await this.findRoomOrFail(String(message.roomId));
    this.ensureParticipant(room, userId);

    return this.toMessageResponse(message);
  }

  async editMessage(
    messageId: string,
    userId: string,
    content: string,
  ): Promise<IMessageResponse> {
    const message = await this.messageModel.findById(messageId);
    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (String(message.senderId) !== userId) {
      throw new ForbiddenException('You can only edit your own messages');
    }

    if (message.deletedAt) {
      throw new BadRequestException('Cannot edit a deleted message');
    }

    message.content = content;
    message.editedAt = new Date();
    await message.save();

    return this.toMessageResponse(message);
  }

  async deleteMessage(messageId: string, userId: string): Promise<void> {
    const message = await this.messageModel.findById(messageId);
    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (String(message.senderId) !== userId) {
      const room = await this.findRoomOrFail(String(message.roomId));
      const isAdmin = room.admins.some((adminId) => String(adminId) === userId);
      if (!isAdmin) {
        throw new ForbiddenException('You can only delete your own messages');
      }
    }

    // Soft delete
    message.deletedAt = new Date();
    message.content = '[Message deleted]';
    message.attachments = [];
    await message.save();

    this.logger.log(`Message ${messageId} deleted by user ${userId}`);
  }

  async markAsRead(dto: MarkAsReadDto, userId: string): Promise<void> {
    const room = await this.findRoomOrFail(dto.roomId);
    this.ensureParticipant(room, userId);

    await this.messageModel.updateMany(
      {
        roomId: new Types.ObjectId(dto.roomId),
        senderId: { $ne: new Types.ObjectId(userId) },
        readBy: { $ne: new Types.ObjectId(userId) },
        _id: { $lte: new Types.ObjectId(dto.messageId) },
        deletedAt: null,
      },
      {
        $addToSet: { readBy: new Types.ObjectId(userId) },
        $set: { status: MessageStatus.READ },
      },
    );

    this.logger.log(
      `Messages marked as read in room ${dto.roomId} by user ${userId}`,
    );
  }

  async handleTyping(
    dto: TypingIndicatorDto,
    userId: string,
  ): Promise<{
    roomId: string;
    userId: string;
    isTyping: boolean;
  }> {
    const room = await this.findRoomOrFail(dto.roomId);
    this.ensureParticipant(room, userId);

    return {
      roomId: dto.roomId,
      userId,
      isTyping: dto.isTyping,
    };
  }

  // ============================================
  // ROOM METHODS
  // ============================================

  async createRoom(userId: string, dto: CreateRoomDto): Promise<IRoomResponse> {
    // Ensure all participants exist
    const participantsList = dto.participants ?? [];
    const allParticipants = [...new Set([userId, ...participantsList])];

    for (const participantId of allParticipants) {
      try {
        await this.userService.findById(participantId);
      } catch {
        throw new NotFoundException(`User with ID ${participantId} not found`);
      }
    }

    // Check if direct room already exists
    if (dto.type === RoomType.DIRECT && allParticipants.length === 2) {
      const existingRoom = await this.roomModel.findOne({
        type: RoomType.DIRECT,
        participants: {
          $all: allParticipants.map((id) => new Types.ObjectId(id)),
          $size: 2,
        },
      });

      if (existingRoom) {
        return this.toRoomResponse(existingRoom, userId);
      }
    }

    const room = new this.roomModel({
      name: dto.name,
      type: dto.type ?? RoomType.GROUP,
      description: dto.description ?? '',
      avatar: dto.avatar ?? 'https://via.placeholder.com/150',
      participants: allParticipants.map((id) => new Types.ObjectId(id)),
      admins: [new Types.ObjectId(userId)],
      createdBy: new Types.ObjectId(userId),
    });

    const savedRoom = await room.save();
    this.logger.log(`Room created: ${savedRoom.name} by user ${userId}`);

    // Create system message for room creation
    await this.createSystemMessage(
      String(savedRoom._id),
      `${await this.getUsername(userId)} created the room`,
    );

    return this.toRoomResponse(savedRoom, userId);
  }

  async joinRoom(
    userId: string,
    username: string,
    dto: JoinRoomDto,
  ): Promise<IRoomResponse> {
    const room = await this.findRoomOrFail(dto.roomId);

    if (room.type === RoomType.DIRECT) {
      throw new BadRequestException('Cannot join a direct message room');
    }

    const isAlreadyParticipant = room.participants.some(
      (p) => String(p) === userId,
    );

    if (!isAlreadyParticipant) {
      room.participants.push(new Types.ObjectId(userId));
      await room.save();

      await this.createSystemMessage(dto.roomId, `${username} joined the room`);
    }

    return this.toRoomResponse(room, userId);
  }

  async leaveRoom(
    userId: string,
    username: string,
    dto: LeaveRoomDto,
  ): Promise<void> {
    const room = await this.findRoomOrFail(dto.roomId);

    if (room.type === RoomType.DIRECT) {
      throw new BadRequestException('Cannot leave a direct message room');
    }

    room.participants = room.participants.filter((p) => String(p) !== userId);
    room.admins = room.admins.filter((a) => String(a) !== userId);

    if (room.participants.length === 0) {
      room.isActive = false;
    }

    await room.save();

    await this.createSystemMessage(dto.roomId, `${username} left the room`);
  }

  async addParticipant(
    userId: string,
    dto: AddParticipantDto,
  ): Promise<IRoomResponse> {
    const room = await this.findRoomOrFail(dto.roomId);

    // Check if requester is admin
    const isAdmin = room.admins.some((a) => String(a) === userId);
    if (!isAdmin) {
      throw new ForbiddenException('Only room admins can add participants');
    }

    const isAlreadyParticipant = room.participants.some(
      (p) => String(p) === dto.userId,
    );

    if (!isAlreadyParticipant) {
      room.participants.push(new Types.ObjectId(dto.userId));
      await room.save();

      const addedUsername = await this.getUsername(dto.userId);
      await this.createSystemMessage(
        dto.roomId,
        `${addedUsername} was added to the room`,
      );
    }

    return this.toRoomResponse(room, userId);
  }

  async removeParticipant(
    userId: string,
    dto: RemoveParticipantDto,
  ): Promise<IRoomResponse> {
    const room = await this.findRoomOrFail(dto.roomId);

    const isAdmin = room.admins.some((a) => String(a) === userId);
    if (!isAdmin) {
      throw new ForbiddenException('Only room admins can remove participants');
    }

    room.participants = room.participants.filter(
      (p) => String(p) !== dto.userId,
    );
    room.admins = room.admins.filter((a) => String(a) !== dto.userId);
    await room.save();

    const removedUsername = await this.getUsername(dto.userId);
    await this.createSystemMessage(
      dto.roomId,
      `${removedUsername} was removed from the room`,
    );

    return this.toRoomResponse(room, userId);
  }

  async getUserRooms(userId: string): Promise<IRoomResponse[]> {
    const rooms = await this.roomModel
      .find({
        participants: new Types.ObjectId(userId),
        isActive: true,
      })
      .sort({ updatedAt: -1 })
      .exec();

    return rooms.map((room) => this.toRoomResponse(room, userId));
  }

  async getRoomById(roomId: string, userId: string): Promise<IRoomResponse> {
    const room = await this.findRoomOrFail(roomId);
    this.ensureParticipant(room, userId);

    return this.toRoomResponse(room, userId);
  }

  async deleteRoom(roomId: string, userId: string): Promise<void> {
    const room = await this.findRoomOrFail(roomId);

    if (String(room.createdBy) !== userId) {
      throw new ForbiddenException('Only the room creator can delete the room');
    }

    room.isActive = false;
    await room.save();

    this.logger.log(`Room ${roomId} deleted by user ${userId}`);
  }

  // ============================================
  // HELPER METHODS
  // ============================================

  private async findRoomOrFail(roomId: string): Promise<RoomDocument> {
    const room = await this.roomModel.findById(roomId);
    if (!room) {
      throw new NotFoundException(`Room with ID "${roomId}" not found`);
    }
    return room;
  }

  private ensureParticipant(room: RoomDocument, userId: string): void {
    const isParticipant = room.participants.some((p) => String(p) === userId);
    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant of this room');
    }
  }

  private async createSystemMessage(
    roomId: string,
    content: string,
  ): Promise<void> {
    const message = new this.messageModel({
      roomId: new Types.ObjectId(roomId),
      senderId: null,
      senderUsername: 'System',
      content,
      type: MessageType.SYSTEM,
      status: MessageStatus.SENT,
    });
    await message.save();
  }

  private async getUsername(userId: string): Promise<string> {
    try {
      const user = await this.userService.findById(userId);
      return user.username;
    } catch {
      return 'Unknown User';
    }
  }

  private toMessageResponse(message: MessageDocument): IMessageResponse {
    return {
      id: String(message._id),
      roomId: String(message.roomId),
      senderId: message.senderId ? String(message.senderId) : 'system',
      senderUsername: message.senderUsername,
      content: message.content,
      type: message.type,
      status: message.status,
      attachments: message.attachments ?? [],
      replyTo: message.replyTo ? String(message.replyTo) : null,
      editedAt: message.editedAt ?? null,
      isDeleted: message.deletedAt !== null,
      readBy: (message.readBy ?? []).map((id: Types.ObjectId) => String(id)),
      createdAt: (message as any).createdAt || new Date(),
      updatedAt: (message as any).updatedAt || new Date(),
    };
  }

  private toRoomResponse(room: RoomDocument, _userId: string): IRoomResponse {
    return {
      id: String(room._id),
      name: room.name,
      type: room.type,
      description: room.description,
      avatar: room.avatar,
      participants: (room.participants ?? []).map((id: Types.ObjectId) =>
        String(id),
      ),
      admins: (room.admins ?? []).map((id: Types.ObjectId) => String(id)),
      createdBy: String(room.createdBy),
      lastMessage: room.lastMessage ?? null,
      isActive: room.isActive,
      createdAt: (room as any).createdAt || new Date(),
      updatedAt: (room as any).updatedAt || new Date(),
    };
  }
}
