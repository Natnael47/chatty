import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsArray,
  IsMongoId,
  MinLength,
  MaxLength,
  ArrayMinSize,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RoomType } from '../interfaces/room.interface';

export class CreateRoomDto {
  @ApiProperty({
    description: 'Room name',
    minLength: 1,
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty({ message: 'Room name is required' })
  @MinLength(1, { message: 'Room name must be at least 1 character' })
  @MaxLength(100, { message: 'Room name must not exceed 100 characters' })
  name!: string;

  @ApiPropertyOptional({
    description: 'Type of room',
    enum: RoomType,
    default: RoomType.GROUP,
  })
  @IsOptional()
  @IsEnum(RoomType)
  type?: RoomType;

  @ApiPropertyOptional({
    description: 'Room description',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiPropertyOptional({
    description: 'Room avatar URL',
  })
  @IsOptional()
  @IsString()
  avatar?: string;

  @ApiProperty({
    description: 'Initial participants (user IDs)',
    type: [String],
  })
  @IsArray()
  @IsMongoId({ each: true, message: 'Each participant ID must be a valid MongoDB ID' })
  @ArrayMinSize(1, { message: 'Room must have at least 1 participant' })
  participants!: string[];
}

export class JoinRoomDto {
  @ApiProperty({ description: 'Room ID to join' })
  @IsMongoId({ message: 'Invalid room ID' })
  @IsNotEmpty()
  roomId!: string;
}

export class LeaveRoomDto {
  @ApiProperty({ description: 'Room ID to leave' })
  @IsMongoId({ message: 'Invalid room ID' })
  @IsNotEmpty()
  roomId!: string;
}

export class AddParticipantDto {
  @ApiProperty({ description: 'Room ID' })
  @IsMongoId({ message: 'Invalid room ID' })
  @IsNotEmpty()
  roomId!: string;

  @ApiProperty({ description: 'User ID to add to room' })
  @IsMongoId({ message: 'Invalid user ID' })
  @IsNotEmpty()
  userId!: string;
}

export class RemoveParticipantDto {
  @ApiProperty({ description: 'Room ID' })
  @IsMongoId({ message: 'Invalid room ID' })
  @IsNotEmpty()
  roomId!: string;

  @ApiProperty({ description: 'User ID to remove from room' })
  @IsMongoId({ message: 'Invalid user ID' })
  @IsNotEmpty()
  userId!: string;
}