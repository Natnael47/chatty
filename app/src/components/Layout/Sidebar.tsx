import { useState, useEffect } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { socketService } from '@/services/socket.service';
import { Button } from '@/components/ui/button';
import RoomList from '@/components/Room/RoomList';
import type { UseChatReturn } from '@/hooks/useChat';

interface SidebarProps {
  chat: UseChatReturn;
}

export default function Sidebar({ chat }: SidebarProps) {
  const { user, logout } = useAuth();
  const [isConnected, setIsConnected] = useState(() => socketService.isConnected());

  useEffect(() => {
    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);

    const socket = socketService.getSocket();
    socket?.on('connect', handleConnect);
    socket?.on('disconnect', handleDisconnect);

    return () => {
      socket?.off('connect', handleConnect);
      socket?.off('disconnect', handleDisconnect);
    };
  }, []);

  return (
    <div className="flex h-full w-72 shrink-0 flex-col border-r bg-background">
      <div className="border-b p-3">
        <div className="flex items-center justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
              {user?.displayName?.charAt(0)?.toUpperCase() || user?.username?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {user?.displayName || user?.username || 'User'}
              </p>
              <p className="text-xs text-muted-foreground">{isConnected ? 'Online' : 'Connecting...'}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={logout} title="Logout">
            <LogOut className="size-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <RoomList chat={chat} />
      </div>
    </div>
  );
}
