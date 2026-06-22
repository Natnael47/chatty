import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { socketService } from '../../services/socket.service';

export default function Header() {
  const { user } = useAuth();
  // Initialize state from socket service directly (no effect needed)
  const [isConnected, setIsConnected] = useState(() => socketService.isConnected());

  useEffect(() => {
    // Only subscribe to future changes, don't set initial state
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
    <header className="h-14 border-b border-gray-200 bg-white flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-bold text-blue-600">💬 Chatty</h1>
        <span className="text-xs text-gray-400 hidden sm:inline">Real-time Chat</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-400'}`} />
          <span className="text-xs text-gray-500 hidden sm:inline">
            {isConnected ? 'Connected' : 'Connecting...'}
          </span>
        </div>

        <div className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-medium">
          {user?.displayName?.charAt(0)?.toUpperCase() || user?.username?.charAt(0)?.toUpperCase() || '?'}
        </div>
      </div>
    </header>
  );
}