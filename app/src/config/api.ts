// API Configuration - Single source of truth for all API settings

export const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";
export const WS_URL =
  import.meta.env.VITE_WS_URL || "http://localhost:3000/chat";
export const APP_NAME = import.meta.env.VITE_APP_NAME || "Chatty";

export const apiConfig = {
  baseURL: API_URL,
  wsURL: WS_URL,
  appName: APP_NAME,
  headers: {
    "Content-Type": "application/json",
  },
};

// All API endpoints in one place
export const endpoints = {
  auth: {
    login: "/auth/login",
    register: "/auth/register",
    refresh: "/auth/refresh",
    logout: "/auth/logout",
  },
  users: {
    me: "/users/me",
    all: "/users",
    byId: (id: string) => `/users/${id}`,
    updateProfile: "/users/me",
    updatePassword: "/users/me/password",
    deleteAccount: "/users/me",
  },
  chat: {
    rooms: "/chat/rooms",
    roomById: (id: string) => `/chat/rooms/${id}`,
    joinRoom: "/chat/rooms/join",
    leaveRoom: "/chat/rooms/leave",
    addParticipant: "/chat/rooms/participants/add",
    removeParticipant: "/chat/rooms/participants/remove",
    messages: "/chat/messages",
    messagesInRoom: (roomId: string) => `/chat/messages/${roomId}`,
    messageById: (id: string) => `/chat/messages/detail/${id}`,
    editMessage: (id: string) => `/chat/messages/${id}`,
    deleteMessage: (id: string) => `/chat/messages/${id}`,
    markAsRead: "/chat/messages/read",
    sendFile: "/chat/messages/file",
  },
  upload: {
    single: "/upload/single",
    multiple: "/upload/multiple",
    file: (filename: string) => `/upload/${filename}`,
    list: "/upload",
    stats: "/upload/stats/storage",
  },
  health: "/health",
  stats: "/stats",
};
