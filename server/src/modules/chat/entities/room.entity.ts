import { Exclude, Expose, Transform } from 'class-transformer';
import { RoomType, ILastMessage } from '../interfaces/room.interface';

@Exclude()
export class RoomEntity {
  @Expose()
  id!: string;

  @Expose()
  name!: string;

  @Expose()
  type!: RoomType;

  @Expose()
  description!: string;

  @Expose()
  avatar!: string;

  @Expose()
  @Transform(({ value }) => (value ?? []).map((v: { toString: () => string }) => v.toString()))
  participants!: string[];

  @Expose()
  @Transform(({ value }) => (value ?? []).map((v: { toString: () => string }) => v.toString()))
  admins!: string[];

  @Expose()
  @Transform(({ value }) => value?.toString() ?? null)
  createdBy!: string;

  @Expose()
  lastMessage!: ILastMessage | null;

  @Expose()
  unreadCount?: number;

  @Expose()
  isActive!: boolean;

  @Expose()
  createdAt!: Date;

  @Expose()
  updatedAt!: Date;

  constructor(partial: Partial<RoomEntity>) {
    Object.assign(this, partial);
  }

  isDirectMessage(): boolean {
    return this.type === RoomType.DIRECT;
  }

  isGroup(): boolean {
    return this.type === RoomType.GROUP;
  }

  isChannel(): boolean {
    return this.type === RoomType.CHANNEL;
  }

  isAdmin(userId: string): boolean {
    return this.admins.includes(userId);
  }

  isParticipant(userId: string): boolean {
    return this.participants.includes(userId);
  }
}