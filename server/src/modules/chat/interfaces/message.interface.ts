export enum MessageType {
  TEXT = 'text',
  IMAGE = 'image',
  VIDEO = 'video',
  FILE = 'file',
  LINK = 'link',
  SYSTEM = 'system',
}

export enum MessageStatus {
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
  FAILED = 'failed',
}

export interface IMessage {
  _id: string;
  roomId: string;
  senderId: string;
  senderUsername: string;
  content: string;
  type: MessageType;
  status: MessageStatus;
  attachments: IMessageAttachment[];
  replyTo: string | null;
  editedAt: Date | null;
  deletedAt: Date | null;
  readBy: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IMessageAttachment {
  url: string;
  filename: string;
  mimetype: string;
  size: number;
  thumbnailUrl?: string;
}

export interface IMessageResponse {
  id: string;
  roomId: string;
  senderId: string;
  senderUsername: string;
  content: string;
  type: MessageType;
  status: MessageStatus;
  attachments: IMessageAttachment[];
  replyTo: string | null;
  editedAt: Date | null;
  isDeleted: boolean;
  readBy: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ITypingIndicator {
  roomId: string;
  userId: string;
  username: string;
  isTyping: boolean;
}

export interface IMessageReadReceipt {
  messageId: string;
  userId: string;
  roomId: string;
  readAt: Date;
}