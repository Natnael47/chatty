/**
 * Mock Socket.IO Client for Unit Testing
 * 
 * Provides mock Socket and Server implementations for testing WebSocket gateways.
 */

export interface MockSocketData {
  userId?: string;
  username?: string;
  [key: string]: unknown;
}

export class MockSocket {
  id: string;
  data: MockSocketData;
  handshake: {
    auth: Record<string, unknown>;
    query: Record<string, unknown>;
    headers: Record<string, string>;
  };
  rooms: Set<string>;
  private listeners: Map<string, Array<(...args: unknown[]) => void>>;
  private broadcastListeners: Map<string, Array<(...args: unknown[]) => void>>;

  constructor(id = 'test-socket-id') {
    this.id = id;
    this.data = {};
    this.handshake = {
      auth: {},
      query: {},
      headers: {},
    };
    this.rooms = new Set([id]);
    this.listeners = new Map();
    this.broadcastListeners = new Map();
  }

  emit(event: string, ...args: unknown[]): boolean {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      for (const listener of eventListeners) {
        listener(...args);
      }
    }
    return true;
  }

  on(event: string, listener: (...args: unknown[]) => void): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)?.push(listener);
    return this;
  }

  off(event: string, listener?: (...args: unknown[]) => void): this {
    if (!listener) {
      this.listeners.delete(event);
    } else {
      const eventListeners = this.listeners.get(event);
      if (eventListeners) {
        const index = eventListeners.indexOf(listener);
        if (index !== -1) eventListeners.splice(index, 1);
      }
    }
    return this;
  }

  join(room: string): Promise<void> {
    this.rooms.add(room);
    return Promise.resolve();
  }

  leave(room: string): Promise<void> {
    this.rooms.delete(room);
    return Promise.resolve();
  }

  to(room: string): MockSocket {
    const broadcastSocket = new MockSocket(`broadcast-${this.id}`);
    broadcastSocket.rooms = new Set([room]);
    return broadcastSocket;
  }

  disconnect(close?: boolean): void {
    this.rooms.clear();
    if (close) {
      this.listeners.clear();
    }
  }

  // Test helpers
  simulateEvent(event: string, ...args: unknown[]): void {
    this.emit(event, ...args);
  }

  getListeners(event: string): Array<(...args: unknown[]) => void> {
    return this.listeners.get(event) ?? [];
  }
}

export class MockServer {
  private sockets: Map<string, MockSocket>;
  private roomMembers: Map<string, Set<string>>;
  private listeners: Map<string, Array<(...args: unknown[]) => void>>;

  constructor() {
    this.sockets = new Map();
    this.roomMembers = new Map();
    this.listeners = new Map();
  }

  on(event: string, listener: (...args: unknown[]) => void): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)?.push(listener);
    return this;
  }

  emit(event: string, ...args: unknown[]): boolean {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      for (const listener of eventListeners) {
        listener(...args);
      }
    }
    return true;
  }

  to(room: string): {
    emit: (event: string, ...args: unknown[]) => boolean;
  } {
    return {
      emit: (event: string, ...args: unknown[]) => {
        const memberIds = this.roomMembers.get(room);
        if (memberIds) {
          for (const socketId of memberIds) {
            const socket = this.sockets.get(socketId);
            if (socket) {
              socket.emit(event, ...args);
            }
          }
        }
        return true;
      },
    };
  }

  addSocket(socket: MockSocket): void {
    this.sockets.set(socket.id, socket);
  }

  removeSocket(socketId: string): void {
    this.sockets.delete(socketId);
    for (const members of this.roomMembers.values()) {
      members.delete(socketId);
    }
  }

  joinRoom(socketId: string, room: string): void {
    if (!this.roomMembers.has(room)) {
      this.roomMembers.set(room, new Set());
    }
    this.roomMembers.get(room)?.add(socketId);
  }

  leaveRoom(socketId: string, room: string): void {
    this.roomMembers.get(room)?.delete(socketId);
  }

  // Test helpers
  simulateConnection(socket: MockSocket): void {
    this.addSocket(socket);
    const connectionListeners = this.listeners.get('connection');
    if (connectionListeners) {
      for (const listener of connectionListeners) {
        listener(socket);
      }
    }
  }

  simulateDisconnection(socketId: string): void {
    const disconnectListeners = this.listeners.get('disconnect');
    if (disconnectListeners) {
      for (const listener of disconnectListeners) {
        listener(socketId);
      }
    }
    this.removeSocket(socketId);
  }

  getSocketCount(): number {
    return this.sockets.size;
  }

  getRoomCount(): number {
    return this.roomMembers.size;
  }
}

/**
 * Create a mock authenticated socket for testing
 */
export function createMockAuthSocket(
  userId = '507f1f77bcf86cd799439011',
  username = 'testuser',
): MockSocket {
  const socket = new MockSocket(`socket-${userId}`);
  socket.data.userId = userId;
  socket.data.username = username;
  socket.handshake.auth = {
    token: 'mock-jwt-token',
  };
  socket.handshake.headers = {
    authorization: 'Bearer mock-jwt-token',
  };
  return socket;
}

/**
 * Create a mock unauthenticated socket for testing
 */
export function createMockUnauthSocket(): MockSocket {
  return new MockSocket('unauth-socket-id');
}