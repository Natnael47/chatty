import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ChatService } from './chat.service';
import { CreateMessageDto } from './dto/create-message.dto';
import {
  CreateRoomDto,
  JoinRoomDto,
  LeaveRoomDto,
  AddParticipantDto,
  RemoveParticipantDto,
} from './dto/join-room.dto';
import { SendFileDto } from './dto/send-file.dto';
import { MarkAsReadDto } from './dto/typing-indicator.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { IMessageResponse } from './interfaces/message.interface';
import { IRoomResponse } from './interfaces/room.interface';

interface JwtPayload {
  sub: string;
  username: string;
  roles: string[];
}

@ApiTags('Chat')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // ============================================
  // MESSAGE ENDPOINTS
  // ============================================

  @Post('messages')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Send a message to a room' })
  @ApiResponse({ status: 201, description: 'Message sent successfully' })
  @ApiResponse({ status: 403, description: 'Not a room participant' })
  @ApiResponse({ status: 404, description: 'Room not found' })
  async sendMessage(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateMessageDto,
  ): Promise<IMessageResponse> {
    return this.chatService.createMessage(user.sub, user.username, dto);
  }

  @Get('messages/:roomId')
  @ApiOperation({ summary: 'Get messages from a room' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of messages (default: 50)' })
  @ApiQuery({ name: 'before', required: false, description: 'Cursor for pagination (message ID)' })
  @ApiResponse({ status: 200, description: 'List of messages' })
  async getMessages(
    @CurrentUser() user: JwtPayload,
    @Param('roomId', ParseObjectIdPipe) roomId: string,
    @Query('limit') limit?: number,
    @Query('before') before?: string,
  ): Promise<IMessageResponse[]> {
    return this.chatService.getMessages(
      roomId,
      user.sub,
      limit ? Number(limit) : 50,
      before,
    );
  }

  @Get('messages/detail/:messageId')
  @ApiOperation({ summary: 'Get a single message by ID' })
  @ApiParam({ name: 'messageId', description: 'Message ID' })
  @ApiResponse({ status: 200, description: 'Message found' })
  @ApiResponse({ status: 404, description: 'Message not found' })
  async getMessage(
    @CurrentUser() user: JwtPayload,
    @Param('messageId', ParseObjectIdPipe) messageId: string,
  ): Promise<IMessageResponse> {
    return this.chatService.getMessageById(messageId, user.sub);
  }

  @Patch('messages/:messageId')
  @ApiOperation({ summary: 'Edit a message' })
  @ApiParam({ name: 'messageId', description: 'Message ID' })
  @ApiResponse({ status: 200, description: 'Message edited' })
  @ApiResponse({ status: 403, description: 'Not the message sender' })
  async editMessage(
    @CurrentUser() user: JwtPayload,
    @Param('messageId', ParseObjectIdPipe) messageId: string,
    @Body('content') content: string,
  ): Promise<IMessageResponse> {
    return this.chatService.editMessage(messageId, user.sub, content);
  }

  @Delete('messages/:messageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a message (soft delete)' })
  @ApiParam({ name: 'messageId', description: 'Message ID' })
  @ApiResponse({ status: 204, description: 'Message deleted' })
  async deleteMessage(
    @CurrentUser() user: JwtPayload,
    @Param('messageId', ParseObjectIdPipe) messageId: string,
  ): Promise<void> {
    return this.chatService.deleteMessage(messageId, user.sub);
  }

  @Post('messages/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Mark messages as read' })
  @ApiResponse({ status: 204, description: 'Messages marked as read' })
  async markAsRead(
    @CurrentUser() user: JwtPayload,
    @Body() dto: MarkAsReadDto,
  ): Promise<void> {
    return this.chatService.markAsRead(dto, user.sub);
  }

  @Post('messages/file')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Send a file message' })
  async sendFile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: SendFileDto,
  ): Promise<IMessageResponse> {
    return this.chatService.createMessage(user.sub, user.username, {
      roomId: dto.roomId,
      content: dto.content ?? '',
      type: dto.type,
      replyTo: dto.replyTo,
    });
  }

  // ============================================
  // ROOM ENDPOINTS
  // ============================================

  @Post('rooms')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new chat room' })
  @ApiResponse({ status: 201, description: 'Room created' })
  async createRoom(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateRoomDto,
  ): Promise<IRoomResponse> {
    return this.chatService.createRoom(user.sub, dto);
  }

  @Get('rooms')
  @ApiOperation({ summary: 'Get all rooms for current user' })
  @ApiResponse({ status: 200, description: 'List of rooms' })
  async getUserRooms(
    @CurrentUser() user: JwtPayload,
  ): Promise<IRoomResponse[]> {
    return this.chatService.getUserRooms(user.sub);
  }

  @Get('rooms/:roomId')
  @ApiOperation({ summary: 'Get room by ID' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  async getRoom(
    @CurrentUser() user: JwtPayload,
    @Param('roomId', ParseObjectIdPipe) roomId: string,
  ): Promise<IRoomResponse> {
    return this.chatService.getRoomById(roomId, user.sub);
  }

  @Post('rooms/join')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Join a room' })
  async joinRoom(
    @CurrentUser() user: JwtPayload,
    @Body() dto: JoinRoomDto,
  ): Promise<IRoomResponse> {
    return this.chatService.joinRoom(user.sub, user.username, dto);
  }

  @Post('rooms/leave')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Leave a room' })
  async leaveRoom(
    @CurrentUser() user: JwtPayload,
    @Body() dto: LeaveRoomDto,
  ): Promise<void> {
    return this.chatService.leaveRoom(user.sub, user.username, dto);
  }

  @Post('rooms/participants/add')
  @ApiOperation({ summary: 'Add participant to room (admin only)' })
  async addParticipant(
    @CurrentUser() user: JwtPayload,
    @Body() dto: AddParticipantDto,
  ): Promise<IRoomResponse> {
    return this.chatService.addParticipant(user.sub, dto);
  }

  @Post('rooms/participants/remove')
  @ApiOperation({ summary: 'Remove participant from room (admin only)' })
  async removeParticipant(
    @CurrentUser() user: JwtPayload,
    @Body() dto: RemoveParticipantDto,
  ): Promise<IRoomResponse> {
    return this.chatService.removeParticipant(user.sub, dto);
  }

  @Delete('rooms/:roomId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a room (creator only)' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  async deleteRoom(
    @CurrentUser() user: JwtPayload,
    @Param('roomId', ParseObjectIdPipe) roomId: string,
  ): Promise<void> {
    return this.chatService.deleteRoom(roomId, user.sub);
  }
}