import { apiConfig, endpoints } from "../config/api";
import { authService } from "./auth.service";

// Type definitions
export interface Room {
  id: string;
  name: string;
  type: "direct" | "group" | "channel";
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

export interface Message {
  id: string;
  roomId: string;
  senderId: string;
  senderUsername: string;
  content: string;
  type: "text" | "image" | "video" | "file" | "link" | "system";
  status: "sent" | "delivered" | "read";
  attachments: Array<{
    url: string;
    filename: string;
    mimetype: string;
    size: number;
    thumbnailUrl?: string;
  }>;
  replyTo: string | null;
  editedAt: string | null;
  isDeleted: boolean;
  readBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoomData {
  name: string;
  type?: "direct" | "group" | "channel";
  description?: string;
  participants?: string[];
}

export interface SendMessageData {
  roomId: string;
  content: string;
  type?: string;
  replyTo?: string;
}

class ChatService {
  private getHeaders(): Record<string, string> {
    return authService.getAuthHeaders();
  }

  async getRooms(): Promise<Room[]> {
    const response = await fetch(
      `${apiConfig.baseURL}${endpoints.chat.rooms}`,
      { headers: this.getHeaders() },
    );

    if (!response.ok) {
      throw new Error("Failed to fetch rooms");
    }

    const result = await response.json();
    return result.data ?? [];
  }

  async getRoom(roomId: string): Promise<Room> {
    const response = await fetch(
      `${apiConfig.baseURL}${endpoints.chat.roomById(roomId)}`,
      { headers: this.getHeaders() },
    );

    if (!response.ok) {
      throw new Error("Failed to fetch room");
    }

    const result = await response.json();
    return result.data;
  }

  async createRoom(data: CreateRoomData): Promise<Room> {
    const response = await fetch(
      `${apiConfig.baseURL}${endpoints.chat.rooms}`,
      {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify({
          name: data.name,
          type: data.type ?? "group",
          description: data.description ?? "",
          participants: data.participants ?? [],
        }),
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to create room");
    }

    const result = await response.json();
    return result.data;
  }

  async joinRoom(roomId: string): Promise<Room> {
    const response = await fetch(
      `${apiConfig.baseURL}${endpoints.chat.joinRoom}`,
      {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify({ roomId }),
      },
    );

    if (!response.ok) {
      throw new Error("Failed to join room");
    }

    const result = await response.json();
    return result.data;
  }

  async leaveRoom(roomId: string): Promise<void> {
    await fetch(`${apiConfig.baseURL}${endpoints.chat.leaveRoom}`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({ roomId }),
    });
  }

  async getMessages(
    roomId: string,
    limit = 50,
    before?: string,
  ): Promise<Message[]> {
    let url = `${apiConfig.baseURL}${endpoints.chat.messagesInRoom(roomId)}?limit=${limit}`;
    if (before) {
      url += `&before=${before}`;
    }

    const response = await fetch(url, { headers: this.getHeaders() });

    if (!response.ok) {
      throw new Error("Failed to fetch messages");
    }

    const result = await response.json();
    return result.data ?? [];
  }

  async sendMessage(data: SendMessageData): Promise<Message> {
    console.log(
      "🌐 [chatService.sendMessage] Sending to API:",
      JSON.stringify(data),
    );

    const response = await fetch(
      `${apiConfig.baseURL}${endpoints.chat.messages}`,
      {
        method: "POST",
        headers: this.getHeaders(),
        body: JSON.stringify(data),
      },
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error("❌ [chatService.sendMessage] API error:", errorData);
      throw new Error(errorData.message || "Failed to send message");
    }

    const result = await response.json();
    console.log("✅ [chatService.sendMessage] API success:", result.data?.id);
    return result.data;
  }

  async editMessage(messageId: string, content: string): Promise<Message> {
    const response = await fetch(
      `${apiConfig.baseURL}${endpoints.chat.editMessage(messageId)}`,
      {
        method: "PATCH",
        headers: this.getHeaders(),
        body: JSON.stringify({ content }),
      },
    );

    if (!response.ok) {
      throw new Error("Failed to edit message");
    }

    const result = await response.json();
    return result.data;
  }

  async deleteMessage(messageId: string): Promise<void> {
    await fetch(
      `${apiConfig.baseURL}${endpoints.chat.deleteMessage(messageId)}`,
      {
        method: "DELETE",
        headers: this.getHeaders(),
      },
    );
  }

  async markAsRead(roomId: string, messageId: string): Promise<void> {
    await fetch(`${apiConfig.baseURL}${endpoints.chat.markAsRead}`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({ roomId, messageId }),
    });
  }
}

export const chatService = new ChatService();
