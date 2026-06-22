import { useCallback, useEffect, useState } from "react";
import {
  chatService,
  type CreateRoomData,
  type Message,
  type Room,
} from "../services/chat.service";
import {
  socketService,
  type MessageResponse,
  type TypingEvent,
} from "../services/socket.service";
import { useAuth } from "./useAuth";

interface CreateRoomParams {
  name: string;
  type?: "direct" | "group" | "channel";
  description?: string;
  participants?: string[];
}

export interface UseChatReturn {
  rooms: Room[];
  activeRoom: Room | null;
  messages: Message[];
  typingUsers: Map<string, { username: string; isTyping: boolean }>;
  loading: boolean;
  error: string | null;
  setActiveRoom: (room: Room) => void;
  sendMessage: (content: string) => Promise<void>;
  editMessage: (messageId: string, content: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  loadMoreMessages: () => Promise<void>;
  createRoom: (data: CreateRoomParams) => Promise<Room>;
  joinRoom: (roomId: string) => Promise<void>;
  leaveRoom: (roomId: string) => Promise<void>;
  sendTyping: (isTyping: boolean) => void;
  refreshRooms: () => Promise<void>;
}

// Helper to validate IDs - prevents "undefined" and "null" strings
function isValidId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    id.length > 0 &&
    id !== "undefined" &&
    id !== "null"
  );
}

export function useChat(): UseChatReturn {
  const { user } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<
    Map<string, { username: string; isTyping: boolean }>
  >(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toMessage = (msg: MessageResponse): Message => ({
    id: msg.id,
    roomId: msg.roomId,
    senderId: msg.senderId,
    senderUsername: msg.senderUsername,
    content: msg.content,
    type: msg.type as Message["type"],
    status: msg.status as Message["status"],
    attachments: msg.attachments as Message["attachments"],
    replyTo: msg.replyTo,
    editedAt: msg.editedAt,
    isDeleted: msg.isDeleted,
    readBy: msg.readBy,
    createdAt: msg.createdAt,
    updatedAt: msg.updatedAt,
  });

  // Fetch rooms when user becomes available
  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    chatService
      .getRooms()
      .then((data) => {
        if (!cancelled) {
          // Filter out rooms with invalid IDs (like "undefined")
          const validRooms = data.filter((room) => isValidId(room.id));
          if (validRooms.length !== data.length) {
            console.warn(
              `⚠️ Filtered out ${data.length - validRooms.length} rooms with invalid IDs`,
            );
          }
          setRooms(validRooms);
        }
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Failed to load rooms");
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Socket subscription
  useEffect(() => {
    const socket = socketService.getSocket();
    if (!socket || !user) return;

    const handleNewMessage = (msg: MessageResponse) => {
      if (!isValidId(msg.roomId)) {
        console.error("❌ Received message with invalid roomId:", msg.roomId);
        return;
      }
      const message = toMessage(msg);

      setActiveRoom((currentRoom) => {
        if (message.roomId === currentRoom?.id) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === message.id)) return prev;
            return [...prev, message];
          });
        }
        return currentRoom;
      });

      setRooms((prev) =>
        prev.map((room) =>
          room.id === message.roomId
            ? {
                ...room,
                lastMessage: {
                  messageId: message.id,
                  content: message.content,
                  senderId: message.senderId,
                  senderUsername: message.senderUsername,
                  type: message.type,
                  sentAt: message.createdAt,
                },
              }
            : room,
        ),
      );
    };

    const handleMessageEdited = (msg: MessageResponse) => {
      const message = toMessage(msg);
      setMessages((prev) =>
        prev.map((m) => (m.id === message.id ? message : m)),
      );
    };

    const handleMessageDeleted = (data: { messageId: string }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.messageId
            ? { ...m, content: "[Message deleted]", isDeleted: true }
            : m,
        ),
      );
    };

    const handleUserTyping = (data: TypingEvent) => {
      setActiveRoom((currentRoom) => {
        if (data.roomId === currentRoom?.id && data.userId !== user.id) {
          setTypingUsers((prev) => {
            const next = new Map(prev);
            if (data.isTyping) {
              next.set(data.userId, {
                username: data.username,
                isTyping: true,
              });
            } else {
              next.delete(data.userId);
            }
            return next;
          });
        }
        return currentRoom;
      });
    };

    socketService.onNewMessage(handleNewMessage);
    socketService.onMessageEdited(handleMessageEdited);
    socketService.onMessageDeleted(handleMessageDeleted);
    socketService.onUserTyping(handleUserTyping);

    return () => {
      socketService.off("message:new", handleNewMessage as () => void);
      socketService.off("message:edited", handleMessageEdited as () => void);
      socketService.off("message:deleted", handleMessageDeleted as () => void);
      socketService.off("user:typing", handleUserTyping as () => void);
    };
  }, [user]);

  const loadMessages = useCallback(async (roomId: string) => {
    if (!isValidId(roomId)) {
      console.error("❌ loadMessages called with invalid roomId:", roomId);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await chatService.getMessages(roomId);
      setMessages(data.reverse());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load messages");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSetActiveRoom = useCallback(
    (room: Room) => {
      if (!room || !isValidId(room.id)) {
        console.error(
          "❌ handleSetActiveRoom called with invalid room:",
          JSON.stringify(room),
        );
        return;
      }
      console.log("🟢 Setting active room:", room.id, room.name);
      setActiveRoom(room);
      setMessages([]);
      setTypingUsers(new Map());
      loadMessages(room.id);
    },
    [loadMessages],
  );

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return;

    let roomId: string | null = null;

    setActiveRoom((currentRoom) => {
      if (currentRoom && isValidId(currentRoom.id)) {
        roomId = currentRoom.id;
      }
      return currentRoom;
    });

    if (!roomId) {
      console.error("❌ Cannot send message: no valid room selected");
      setError("No room selected. Please select a room first.");
      return;
    }

    // Send via WebSocket for real-time broadcast
    socketService.sendMessage({
      roomId,
      content: content.trim(),
    });
  }, []);

  const editMessage = useCallback(
    async (messageId: string, content: string) => {
      try {
        const updated = await chatService.editMessage(messageId, content);
        setMessages((prev) =>
          prev.map((m) => (m.id === updated.id ? updated : m)),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to edit message");
      }
    },
    [],
  );

  const deleteMessage = useCallback(async (messageId: string) => {
    try {
      await chatService.deleteMessage(messageId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, content: "[Message deleted]", isDeleted: true }
            : m,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete message");
    }
  }, []);

  const loadMoreMessages = useCallback(async () => {
    if (messages.length === 0) return;

    let currentRoomId: string | null = null;
    let oldestMessageId: string | null = null;

    setActiveRoom((prev) => {
      if (prev && isValidId(prev.id)) {
        currentRoomId = prev.id;
      }
      return prev;
    });

    setMessages((prev) => {
      if (prev.length > 0 && isValidId(prev[0].id)) {
        oldestMessageId = prev[0].id;
      }
      return prev;
    });

    if (!currentRoomId || !oldestMessageId) return;

    try {
      const olderMessages = await chatService.getMessages(
        currentRoomId,
        50,
        oldestMessageId,
      );
      setMessages((prev) => [...olderMessages.reverse(), ...prev]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load more messages",
      );
    }
  }, [messages]);

  const createRoom = useCallback(
    async (data: CreateRoomParams) => {
      const roomData: CreateRoomData = {
        name: data.name,
        type: data.type as CreateRoomData["type"],
        description: data.description,
        participants: data.participants,
      };
      const room = await chatService.createRoom(roomData);
      if (isValidId(room.id)) {
        setRooms((prev) => [room, ...prev]);
        handleSetActiveRoom(room);
      } else {
        console.error("❌ Created room has invalid ID:", room);
        setError("Room created but has an invalid ID. Please try again.");
      }
      return room;
    },
    [handleSetActiveRoom],
  );

  const joinRoom = useCallback(
    async (roomId: string) => {
      const room = await chatService.joinRoom(roomId);
      if (isValidId(room.id)) {
        setRooms((prev) =>
          prev.some((r) => r.id === room.id)
            ? prev.map((r) => (r.id === room.id ? room : r))
            : [...prev, room],
        );
        handleSetActiveRoom(room);
      }
    },
    [handleSetActiveRoom],
  );

  const leaveRoom = useCallback(async (roomId: string) => {
    await chatService.leaveRoom(roomId);
    setRooms((prev) => prev.filter((r) => r.id !== roomId));
    setActiveRoom((current) => {
      if (current?.id === roomId) {
        setMessages([]);
        return null;
      }
      return current;
    });
  }, []);

  const sendTyping = useCallback((isTyping: boolean) => {
    setActiveRoom((currentRoom) => {
      if (currentRoom && isValidId(currentRoom.id)) {
        socketService.sendTyping(currentRoom.id, isTyping);
      }
      return currentRoom;
    });
  }, []);

  const refreshRooms = useCallback(async () => {
    try {
      const data = await chatService.getRooms();
      const validRooms = data.filter((room) => isValidId(room.id));
      setRooms(validRooms);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load rooms");
    }
  }, []);

  return {
    rooms,
    activeRoom,
    messages,
    typingUsers,
    loading,
    error,
    setActiveRoom: handleSetActiveRoom,
    sendMessage,
    editMessage,
    deleteMessage,
    loadMoreMessages,
    createRoom,
    joinRoom,
    leaveRoom,
    sendTyping,
    refreshRooms,
  };
}
