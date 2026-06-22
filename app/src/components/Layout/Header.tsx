import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { socketService } from '@/services/socket.service';

export default function Header() {
  const { user } = useAuth();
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
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-semibold tracking-tight">chatty</h1>
        <span className="hidden text-xs text-muted-foreground sm:inline">Real-time Chat</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span className={`size-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-amber-400'}`} />
          <span className="hidden text-xs text-muted-foreground sm:inline">
            {isConnected ? 'Connected' : 'Connecting...'}
          </span>
        </div>

        <div className="flex size-7 items-center justify-center rounded-full bg-primary text-[11px] font-medium text-primary-foreground">
          {user?.displayName?.charAt(0)?.toUpperCase() || user?.username?.charAt(0)?.toUpperCase() || '?'}
        </div>
      </div>
    </header>
  );
}
