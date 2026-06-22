import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { RoomType } from '../interfaces/room.interface';

export type RoomDocument = Room & Document;

@Schema({
  timestamps: true,
  collection: 'rooms',
  toJSON: {
    transform: (_doc: Document, ret: Record<string, unknown>) => {
      // Use the document's _id directly instead of ret['_id']
      ret['id'] = _doc._id ? String(_doc._id) : '';
      delete ret['_id'];
      delete ret['__v'];
      return ret;
    },
  },
  toObject: {
    transform: (_doc: Document, ret: Record<string, unknown>) => {
      // Use the document's _id directly instead of ret['_id']
      ret['id'] = _doc._id ? String(_doc._id) : '';
      delete ret['_id'];
      delete ret['__v'];
      return ret;
    },
  },
})
export class Room {
  @Prop({ required: true, trim: true, minlength: 1, maxlength: 100 })
  name!: string;

  @Prop({
    type: String,
    enum: Object.values(RoomType),
    default: RoomType.GROUP,
  })
  type!: RoomType;

  @Prop({ trim: true, maxlength: 500, default: '' })
  description!: string;

  @Prop({
    default: 'https://via.placeholder.com/150',
    trim: true,
  })
  avatar!: string;

  @Prop({ type: [Types.ObjectId], ref: 'User', required: true })
  participants!: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'User', default: [] })
  admins!: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy!: Types.ObjectId;

  @Prop({
    type: Object,
    default: null,
  })
  lastMessage!: {
    messageId: string;
    content: string;
    senderId: string;
    senderUsername: string;
    type: string;
    sentAt: Date;
  } | null;

  @Prop({ default: true })
  isActive!: boolean;
}

export const RoomSchema = SchemaFactory.createForClass(Room);

// Indexes
RoomSchema.index({ participants: 1 });
RoomSchema.index({ type: 1 });
RoomSchema.index({ createdBy: 1 });
RoomSchema.index({ name: 'text', description: 'text' });
