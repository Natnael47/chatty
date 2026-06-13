import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({
  timestamps: true,
  collection: 'users',
  toJSON: {
    transform: (_doc: Document, ret: Record<string, unknown>) => {
      ret['id'] = String(ret['_id']);
      delete ret['_id'];
      delete ret['__v'];
      delete ret['password'];
      return ret;
    },
  },
  toObject: {
    transform: (_doc: Document, ret: Record<string, unknown>) => {
      ret['id'] = String(ret['_id']);
      delete ret['_id'];
      delete ret['__v'];
      delete ret['password'];
      return ret;
    },
  },
})
export class User {
  @Prop({
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
  })
  username!: string;

  @Prop({ required: true, unique: true, trim: true, lowercase: true })
  email!: string;

  @Prop({ required: true, minlength: 6, select: false })
  password!: string;

  @Prop({ required: true, trim: true, maxlength: 50 })
  displayName!: string;

  @Prop({
    default: 'https://via.placeholder.com/150',
    trim: true,
  })
  avatar!: string;

  @Prop({
    type: [String],
    default: ['user'],
    enum: ['user', 'admin', 'moderator'],
  })
  roles!: string[];

  @Prop({ default: false })
  isOnline!: boolean;

  @Prop({ default: Date.now })
  lastSeen!: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Indexes
UserSchema.index({ username: 1 });
UserSchema.index({ email: 1 });
UserSchema.index({ roles: 1 });
