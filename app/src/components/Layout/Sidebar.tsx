import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { socketService } from '../../services/socket.service';
import RoomList from '../Room/RoomList';
import type { UseChatReturn } from '../../hooks/useChat';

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
    <div className="w-72 border-r border-gray-200 bg-white flex flex-col h-full shrink-0">
      <div className="p-3 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium shrink-0">
              {user?.displayName?.charAt(0)?.toUpperCase() || user?.username?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user?.displayName || user?.username || 'User'}
              </p>
              <p className="text-xs text-gray-500">
                {isConnected ? '🟢 Online' : '🟡 Connecting...'}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="text-xs text-red-500 hover:text-red-700 font-medium shrink-0 ml-2"
            title="Logout"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <RoomList chat={chat} />
      </div>
    </div>
  );
}