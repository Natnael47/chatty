/**
 * Socket.IO User Event Constants
 * 
 * These constants define all user-related events for type-safe Socket.IO communication.
 */

export const USER_EVENTS = {
  // Client → Server events
  STATUS: 'user:status',
  GET_ONLINE: 'user:get-online',
  UPDATE_PROFILE: 'user:update-profile',

  // Server → Client events
  ONLINE: 'user:online',
  OFFLINE: 'user:offline',
  ONLINE_LIST: 'user:online-list',
  STATUS_CHANGED: 'user:status-changed',
  PROFILE_UPDATED: 'user:profile-updated',
} as const;

export type UserEvent = (typeof USER_EVENTS)[keyof typeof USER_EVENTS];

export interface UserOnlinePayload {
  userId: string;
  username: string;
  online: boolean;
}

export interface UserOfflinePayload {
  userId: string;
  username: string;
  online: boolean;
}

export interface OnlineUser {
  userId: string;
  username: string;
  socketId: string;
  lastActive?: string;
}

export interface OnlineUserListPayload {
  users: OnlineUser[];
}

export interface UserStatusPayload {
  onlineUsers: string[];
}

export interface UserProfileUpdatePayload {
  userId: string;
  displayName?: string;
  avatar?: string;
}