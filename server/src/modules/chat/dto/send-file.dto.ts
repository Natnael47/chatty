import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsMongoId,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MessageType } from '../interfaces/message.interface';

export class SendFileDto {
  @ApiProperty({ description: 'Room ID to send file to' })
  @IsMongoId({ message: 'Invalid room ID' })
  @IsNotEmpty()
  roomId!: string;

  @ApiPropertyOptional({
    description: 'Caption or description for the file',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'Caption must not exceed 2000 characters' })
  content?: string;

  @ApiProperty({
    description: 'Type of file being sent',
    enum: [MessageType.IMAGE, MessageType.VIDEO, MessageType.FILE],
  })
  @IsEnum([MessageType.IMAGE, MessageType.VIDEO, MessageType.FILE])
  type!: MessageType;

  @ApiPropertyOptional({
    description: 'ID of the message being replied to',
  })
  @IsOptional()
  @IsMongoId({ message: 'Invalid reply message ID' })
  replyTo?: string;
}