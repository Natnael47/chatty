import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useChat } from '@/hooks/useChat';
import ChatWindow from '@/components/Chat/ChatWindow';
import Header from '@/components/Layout/Header';
import Sidebar from '@/components/Layout/Sidebar';

export default function ChatPage() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const chat = useChat();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto mb-3 size-10 animate-spin rounded-full border-4 border-muted border-t-primary" />
          <p className="text-sm text-muted-foreground">Loading Chatty...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar chat={chat} />
        <ChatWindow chat={chat} />
      </div>
    </div>
  );
}
