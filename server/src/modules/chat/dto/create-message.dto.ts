import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  IsUrl,
  IsNumber,
  Min,
  MaxLength,
  IsMongoId,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MessageType } from '../interfaces/message.interface';

export class MessageAttachmentDto {
  @ApiProperty({ description: 'URL of the attachment' })
  @IsUrl({}, { message: 'Attachment URL must be a valid URL' })
  url!: string;

  @ApiProperty({ description: 'Original filename' })
  @IsString()
  @IsNotEmpty()
  filename!: string;

  @ApiProperty({ description: 'MIME type of the file' })
  @IsString()
  @IsNotEmpty()
  mimetype!: string;

  @ApiProperty({ description: 'File size in bytes' })
  @IsNumber()
  @Min(1)
  size!: number;

  @ApiPropertyOptional({ description: 'Thumbnail URL for images/videos' })
  @IsOptional()
  @IsUrl({}, { message: 'Thumbnail URL must be a valid URL' })
  thumbnailUrl?: string;
}

export class CreateMessageDto {
  @ApiProperty({ description: 'Room ID to send message to' })
  @IsMongoId({ message: 'Invalid room ID' })
  @IsNotEmpty()
  roomId!: string;

  @ApiProperty({ description: 'Message content', maxLength: 5000 })
  @IsString()
  @IsNotEmpty({ message: 'Message content is required' })
  @MaxLength(5000, { message: 'Message must not exceed 5000 characters' })
  content!: string;

  @ApiPropertyOptional({
    description: 'Type of message',
    enum: MessageType,
    default: MessageType.TEXT,
  })
  @IsOptional()
  @IsEnum(MessageType)
  type?: MessageType;

  @ApiPropertyOptional({
    description: 'Attachments for the message',
    type: [MessageAttachmentDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MessageAttachmentDto)
  attachments?: MessageAttachmentDto[];

  @ApiPropertyOptional({
    description: 'ID of the message being replied to',
  })
  @IsOptional()
  @IsMongoId({ message: 'Invalid reply message ID' })
  replyTo?: string;
}