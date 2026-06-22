import { Navigate } from "react-router-dom";
import ChatWindow from "../components/Chat/ChatWindow";
import Header from "../components/Layout/Header";
import Sidebar from "../components/Layout/Sidebar";
import { useAuth } from "../hooks/useAuth";
import { useChat } from "../hooks/useChat";

export default function ChatPage() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const chat = useChat(); // ONLY place useChat is called

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading Chatty...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="h-screen flex flex-col bg-white">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar chat={chat} />
        <ChatWindow chat={chat} />
      </div>
    </div>
  );
}
