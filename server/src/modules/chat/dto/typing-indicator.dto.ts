import { IsString, IsNotEmpty, IsBoolean, IsMongoId } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TypingIndicatorDto {
  @ApiProperty({ description: 'Room ID where user is typing' })
  @IsMongoId({ message: 'Invalid room ID' })
  @IsNotEmpty()
  roomId!: string;

  @ApiProperty({ description: 'Whether the user is typing or stopped' })
  @IsBoolean()
  isTyping!: boolean;
}

export class MarkAsReadDto {
  @ApiProperty({ description: 'Room ID' })
  @IsMongoId({ message: 'Invalid room ID' })
  @IsNotEmpty()
  roomId!: string;

  @ApiProperty({ description: 'Message ID to mark as read' })
  @IsMongoId({ message: 'Invalid message ID' })
  @IsNotEmpty()
  messageId!: string;
}

export class GetMessagesDto {
  @ApiProperty({ description: 'Room ID' })
  @IsMongoId({ message: 'Invalid room ID' })
  @IsNotEmpty()
  roomId!: string;
}