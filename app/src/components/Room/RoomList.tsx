import { useState } from 'react';
import type { Room } from '../../services/chat.service';
import type { UseChatReturn } from '../../hooks/useChat';
import CreateRoomModal from './CreateRoomModal';

interface RoomListProps {
  chat: UseChatReturn;
}

export default function RoomList({ chat }: RoomListProps) {
  const { rooms, activeRoom, setActiveRoom, joinRoom } = chat;
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [joinRoomId, setJoinRoomId] = useState('');

  const handleJoinRoom = async () => {
    if (joinRoomId.trim()) {
      try {
        await joinRoom(joinRoomId.trim());
        setJoinRoomId('');
      } catch {
        // Error handled by useChat
      }
    }
  };

  const getRoomIcon = (type: Room['type']) => {
    switch (type) {
      case 'direct': return '👤';
      case 'group': return '👥';
      case 'channel': return '📢';
      default: return '💬';
    }
  };

  const formatLastMessage = (room: Room) => {
    if (!room.lastMessage) return 'No messages yet';
    const content = room.lastMessage.content.substring(0, 30);
    return content.length < room.lastMessage.content.length ? content + '...' : content;
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-gray-900 text-sm">Chats</h3>
          <button onClick={() => setShowCreateModal(true)} className="text-blue-600 hover:text-blue-700 text-sm font-medium">
            + New
          </button>
        </div>
        <div className="flex gap-1">
          <input
            type="text"
            value={joinRoomId}
            onChange={(e) => setJoinRoomId(e.target.value)}
            placeholder="Paste room ID to join..."
            className="flex-1 px-2 py-1 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
          />
          <button onClick={handleJoinRoom} disabled={!joinRoomId.trim()}
            className="px-3 py-1 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed">
            Join
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {rooms.length === 0 ? (
          <div className="p-4 text-center text-gray-400 text-sm">
            <p>No rooms yet</p>
            <p className="text-xs mt-1">Create one or join using a room ID</p>
          </div>
        ) : (
          rooms.map((room: Room) => (
            <button
              key={room.id}
              onClick={() => {
                console.log('🖱️ Room clicked:', room.name, room.id);
                setActiveRoom(room);
              }}
              className={`w-full text-left px-3 py-2 hover:bg-gray-50 transition-colors border-b border-gray-100 ${
                activeRoom?.id === room.id ? 'bg-blue-50 border-l-2 border-l-blue-600' : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">{getRoomIcon(room.type)}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-sm text-gray-900 truncate">{room.name}</p>
                    {room.lastMessage && (
                      <span className="text-xs text-gray-400 ml-2 shrink-0">
                        {formatTime(room.lastMessage.sentAt)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate">{formatLastMessage(room)}</p>
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      {showCreateModal && (
        <CreateRoomModal chat={chat} onClose={() => setShowCreateModal(false)} />
      )}
    </div>
  );
}