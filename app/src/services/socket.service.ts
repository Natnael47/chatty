import { io, Socket } from "socket.io-client";
import { apiConfig } from "../config/api";
import { authService } from "./auth.service";

// Socket event types
export interface MessagePayload {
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

export interface MessageResponse {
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

export interface TypingPayload {
  roomId: string;
  isTyping: boolean;
}

export interface TypingEvent {
  roomId: string;
  userId: string;
  username: string;
  isTyping: boolean;
}

export interface UserOnlineEvent {
  userId: string;
  username: string;
  online: boolean;
}

export interface ReadReceiptEvent {
  roomId: string;
  userId: string;
  messageId: string;
  readAt: string;
}

type EventCallback<T = unknown> = (data: T) => void;

class SocketService {
  private socket: Socket | null = null;
  private isConnecting = false;

  connect(): Socket {
    // Return existing socket if already connected
    if (this.socket?.connected) {
      return this.socket;
    }

    // Prevent multiple connection attempts
    if (this.isConnecting) {
      return this.socket!;
    }

    this.isConnecting = true;

    const token = authService.getAccessToken();
    const user = authService.getUser();

    this.socket = io(apiConfig.wsURL, {
      auth: {
        token: token || "",
      },
      query: {
        userId: user?.id || "",
        username: user?.username || "",
      },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    this.socket.on("connect", () => {
      console.log("🟢 Socket connected:", this.socket?.id);
      this.isConnecting = false;
    });

    this.socket.on("disconnect", (reason: string) => {
      console.log("🔴 Socket disconnected:", reason);
    });

    this.socket.on("connect_error", (error: Error) => {
      console.error("⚠️ Socket connection error:", error.message);
      this.isConnecting = false;
    });

    this.socket.on("exception", (data: { message: string }) => {
      console.error("Socket exception:", data.message);
    });

    return this.socket;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.isConnecting = false;
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

 onConnect(callback: () => void): void {
  // If already connected, call immediately
  if (this.socket?.connected) {
    callback();
  }
  // Always subscribe for future connect events
  this.socket?.on("connect", callback);
}

  onDisconnect(callback: (reason: string) => void): void {
    this.socket?.on("disconnect", callback);
  }

  onNewMessage(callback: EventCallback<MessageResponse>): void {
    this.socket?.on("message:new", callback);
  }

  onMessageEdited(callback: EventCallback<MessageResponse>): void {
    this.socket?.on("message:edited", callback);
  }

  onMessageDeleted(
    callback: EventCallback<{ messageId: string; roomId: string }>,
  ): void {
    this.socket?.on("message:deleted", callback);
  }

  onUserTyping(callback: EventCallback<TypingEvent>): void {
    this.socket?.on("user:typing", callback);
  }

  onUserOnline(callback: EventCallback<UserOnlineEvent>): void {
    this.socket?.on("user:online", callback);
  }

  onUserOffline(callback: EventCallback<UserOnlineEvent>): void {
    this.socket?.on("user:offline", callback);
  }

  onReadReceipt(callback: EventCallback<ReadReceiptEvent>): void {
    this.socket?.on("message:read-receipt", callback);
  }

  onUserJoinedRoom(
    callback: EventCallback<{
      roomId: string;
      user: { userId: string; username: string };
    }>,
  ): void {
    this.socket?.on("room:user-joined", callback);
  }

  onUserLeftRoom(
    callback: EventCallback<{
      roomId: string;
      user: { userId: string; username: string };
    }>,
  ): void {
    this.socket?.on("room:user-left", callback);
  }

  // Emit methods (client → server)
  sendMessage(payload: MessagePayload): void {
    this.socket?.emit("message:send", payload);
  }

  editMessage(messageId: string, content: string): void {
    this.socket?.emit("message:edit", { messageId, content });
  }

  deleteMessage(messageId: string): void {
    this.socket?.emit("message:delete", { messageId });
  }

  sendTyping(roomId: string, isTyping: boolean): void {
    this.socket?.emit("message:typing", { roomId, isTyping });
  }

  markAsRead(roomId: string, messageId: string): void {
    this.socket?.emit("message:read", { roomId, messageId });
  }

  joinRoom(roomId: string): void {
    this.socket?.emit("room:join", { roomId });
  }

  leaveRoom(roomId: string): void {
    this.socket?.emit("room:leave", { roomId });
  }

  // Remove specific listener
  off(event: string, callback: EventCallback): void {
    this.socket?.off(event, callback);
  }
}

// Export singleton instance
export const socketService = new SocketService();
