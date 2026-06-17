import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { MessageStatus, MessageType } from '../interfaces/message.interface';

export type MessageDocument = Message & Document;

@Schema({
  timestamps: true,
  collection: 'messages',
  toJSON: {
    transform: (_doc: Document, ret: Record<string, unknown>) => {
      ret['id'] = String(ret['_id']);
      delete ret['_id'];
      delete ret['__v'];
      return ret;
    },
  },
  toObject: {
    transform: (_doc: Document, ret: Record<string, unknown>) => {
      ret['id'] = String(ret['_id']);
      delete ret['_id'];
      delete ret['__v'];
      return ret;
    },
  },
})
export class Message {
  @Prop({ type: Types.ObjectId, ref: 'Room', required: true, index: true })
  roomId!: Types.ObjectId;

  // FIXED: Allow null for system messages
  @Prop({ type: Types.ObjectId, ref: 'User', default: null, index: true })
  senderId!: Types.ObjectId | null;

  @Prop({ required: true, trim: true })
  senderUsername!: string;

  @Prop({ required: true, trim: true, maxlength: 5000 })
  content!: string;

  @Prop({
    type: String,
    enum: Object.values(MessageType),
    default: MessageType.TEXT,
  })
  type!: MessageType;

  @Prop({
    type: String,
    enum: Object.values(MessageStatus),
    default: MessageStatus.SENT,
  })
  status!: MessageStatus;

  @Prop({
    type: [
      {
        url: { type: String, required: true },
        filename: { type: String, required: true },
        mimetype: { type: String, required: true },
        size: { type: Number, required: true },
        thumbnailUrl: { type: String, default: null },
      },
    ],
    default: [],
  })
  attachments!: Array<{
    url: string;
    filename: string;
    mimetype: string;
    size: number;
    thumbnailUrl?: string;
  }>;

  @Prop({ type: Types.ObjectId, ref: 'Message', default: null })
  replyTo!: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  editedAt!: Date | null;

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;

  @Prop({ type: [Types.ObjectId], ref: 'User', default: [] })
  readBy!: Types.ObjectId[];
}

export const MessageSchema = SchemaFactory.createForClass(Message);

// Indexes
MessageSchema.index({ roomId: 1, createdAt: -1 });
MessageSchema.index({ senderId: 1, createdAt: -1 });
MessageSchema.index({ roomId: 1, senderId: 1 });
MessageSchema.index({ content: 'text' });
MessageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2592000 });
