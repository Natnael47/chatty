export enum RoomType {
  DIRECT = 'direct',
  GROUP = 'group',
  CHANNEL = 'channel',
}

export interface IRoom {
  _id: string;
  name: string;
  type: RoomType;
  description: string;
  avatar: string;
  participants: string[];
  admins: string[];
  createdBy: string;
  lastMessage: ILastMessage | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ILastMessage {
  messageId: string;
  content: string;
  senderId: string;
  senderUsername: string;
  type: string;
  sentAt: Date;
}

export interface IRoomResponse {
  id: string;
  name: string;
  type: RoomType;
  description: string;
  avatar: string;
  participants: string[];
  admins: string[];
  createdBy: string;
  lastMessage: ILastMessage | null;
  unreadCount?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}