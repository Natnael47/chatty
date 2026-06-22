import { useState } from 'react';
import { Plus, ArrowRight, Hash, Users, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Room } from '@/services/chat.service';
import type { UseChatReturn } from '@/hooks/useChat';
import CreateRoomModal from './CreateRoomModal';

interface RoomListProps {
  chat: UseChatReturn;
}

const roomIcons: Record<Room['type'], typeof Hash> = {
  direct: MessageCircle,
  group: Users,
  channel: Hash,
};

export default function RoomList({ chat }: RoomListProps) {
  const { rooms, activeRoom, setActiveRoom, joinRoom } = chat;
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [joinId, setJoinId] = useState('');

  const handleJoin = async () => {
    if (!joinId.trim()) return;
    try {
      await joinRoom(joinId.trim());
      setJoinId('');
    } catch {
      /* handled by useChat */
    }
  };

  const formatLastMessage = (room: Room) => {
    if (!room.lastMessage) return 'No messages yet';
    const c = room.lastMessage.content;
    return c.length > 32 ? c.substring(0, 32) + '...' : c;
  };

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const dStr = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (dStr === todayStr) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b p-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Chats</h3>
          <Button variant="ghost" size="sm" onClick={() => setShowCreateModal(true)}>
            <Plus className="mr-1 size-3.5" />
            New
          </Button>
        </div>
        <div className="flex gap-1">
          <Input
            value={joinId}
            onChange={(e) => setJoinId(e.target.value)}
            placeholder="Paste room ID..."
            className="h-8 text-xs"
            onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
          />
          <Button variant="secondary" size="sm" className="h-8 shrink-0" onClick={handleJoin} disabled={!joinId.trim()}>
            <ArrowRight className="size-3.5" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {rooms.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            <p>No rooms yet</p>
            <p className="mt-1 text-xs">Create one or join using a room ID</p>
          </div>
        ) : (
          rooms.map((room) => {
            const Icon = roomIcons[room.type] || MessageCircle;
            const isActive = activeRoom?.id === room.id;
            return (
              <button
                key={room.id}
                onClick={() => setActiveRoom(room)}
                className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/50 ${
                  isActive ? 'bg-muted border-l-2 border-l-primary' : 'border-l-2 border-l-transparent'
                }`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="truncate font-medium text-foreground">{room.name}</p>
                    {room.lastMessage && (
                      <span className="ml-2 shrink-0 text-[10px] text-muted-foreground">
                        {formatTime(room.lastMessage.sentAt)}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {room.lastMessage
                      ? `${room.lastMessage.senderUsername}: ${formatLastMessage(room)}`
                      : 'No messages yet'}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {showCreateModal && (
        <CreateRoomModal chat={chat} onClose={() => setShowCreateModal(false)} />
      )}
    </div>
  );
}
