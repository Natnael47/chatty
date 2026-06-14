import { Exclude, Expose, Transform } from 'class-transformer';
import {
  MessageType,
  MessageStatus,
  IMessageAttachment,
} from '../interfaces/message.interface';

@Exclude()
export class MessageEntity {
  @Expose()
  id!: string;

  @Expose()
  roomId!: string;

  @Expose()
  senderId!: string;

  @Expose()
  senderUsername!: string;

  @Expose()
  content!: string;

  @Expose()
  type!: MessageType;

  @Expose()
  status!: MessageStatus;

  @Expose()
  attachments!: IMessageAttachment[];

  @Expose()
  @Transform(({ value }) => value?.toString() ?? null)
  replyTo!: string | null;

  @Expose()
  editedAt!: Date | null;

  @Expose()
  @Transform(({ obj }) => obj.deletedAt !== null)
  isDeleted!: boolean;

  @Expose()
  @Transform(({ value }) => (value ?? []).map((v: { toString: () => string }) => v.toString()))
  readBy!: string[];

  @Expose()
  createdAt!: Date;

  @Expose()
  updatedAt!: Date;

  constructor(partial: Partial<MessageEntity>) {
    Object.assign(this, partial);
  }

  isEdited(): boolean {
    return this.editedAt !== null;
  }

  isRead(): boolean {
    return this.status === MessageStatus.READ;
  }

  hasAttachments(): boolean {
    return this.attachments.length > 0;
  }
}