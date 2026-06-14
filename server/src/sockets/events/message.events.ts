/**
 * Socket.IO Message Event Constants
 * 
 * These constants define all message-related events for type-safe Socket.IO communication.
 * Use these instead of magic strings to prevent typos and enable IDE autocompletion.
 */

export const MESSAGE_EVENTS = {
  // Client → Server events
  SEND: 'message:send',
  EDIT: 'message:edit',
  DELETE: 'message:delete',
  TYPING: 'message:typing',
  READ: 'message:read',
  GET_MESSAGES: 'message:get',

  // Server → Client events
  NEW: 'message:new',
  EDITED: 'message:edited',
  DELETED: 'message:deleted',
  READ_RECEIPT: 'message:read-receipt',
  MESSAGE_LIST: 'message:list',
  MESSAGE_ERROR: 'message:error',
} as const;

export type MessageEvent = (typeof MESSAGE_EVENTS)[keyof typeof MESSAGE_EVENTS];

export interface MessageSendPayload {
  roomId: string;
  content: string;
  type?: string;
  attachments?: Array<{
    url: string;
    filename: string;
    mimetype: string;
    size: number;
    thumbnailUrl?: string;
  }>;
  replyTo?: string;
}

export interface MessageEditPayload {
  messageId: string;
  content: string;
}

export interface MessageDeletePayload {
  messageId: string;
}

export interface MessageTypingPayload {
  roomId: string;
  isTyping: boolean;
}

export interface MessageReadPayload {
  roomId: string;
  messageId: string;
}

export interface MessageNewResponse {
  id: string;
  roomId: string;
  senderId: string;
  senderUsername: string;
  content: string;
  type: string;
  status: string;
  attachments: unknown[];
  replyTo: string | null;
  editedAt: string | null;
  isDeleted: boolean;
  readBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface MessageDeletedResponse {
  messageId: string;
  roomId: string;
}

export interface ReadReceiptResponse {
  roomId: string;
  userId: string;
  messageId: string;
  readAt: string;
}