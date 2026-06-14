/**
 * Socket.IO Room Event Constants
 * 
 * These constants define all room-related events for type-safe Socket.IO communication.
 */

export const ROOM_EVENTS = {
  // Client → Server events
  JOIN: 'room:join',
  LEAVE: 'room:leave',
  CREATE: 'room:create',
  DELETE: 'room:delete',
  ADD_PARTICIPANT: 'room:add-participant',
  REMOVE_PARTICIPANT: 'room:remove-participant',
  GET_ROOMS: 'room:get-rooms',

  // Server → Client events
  USER_JOINED: 'room:user-joined',
  USER_LEFT: 'room:user-left',
  CREATED: 'room:created',
  DELETED: 'room:deleted',
  UPDATED: 'room:updated',
  PARTICIPANT_ADDED: 'room:participant-added',
  PARTICIPANT_REMOVED: 'room:participant-removed',
  ROOM_LIST: 'room:list',
} as const;

export type RoomEvent = (typeof ROOM_EVENTS)[keyof typeof ROOM_EVENTS];

export interface RoomJoinPayload {
  roomId: string;
}

export interface RoomLeavePayload {
  roomId: string;
}

export interface RoomCreatePayload {
  name: string;
  type?: string;
  description?: string;
  avatar?: string;
  participants: string[];
}

export interface RoomParticipantPayload {
  roomId: string;
  userId: string;
}

export interface RoomUserJoinedPayload {
  roomId: string;
  user: {
    userId: string;
    username: string;
  };
  room: Record<string, unknown>;
}

export interface RoomUserLeftPayload {
  roomId: string;
  user: {
    userId: string;
    username: string;
  };
}

export interface RoomResponse {
  id: string;
  name: string;
  type: string;
  description: string;
  avatar: string;
  participants: string[];
  admins: string[];
  createdBy: string;
  lastMessage: {
    messageId: string;
    content: string;
    senderId: string;
    senderUsername: string;
    type: string;
    sentAt: string;
  } | null;
  unreadCount?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}