import { useEffect, useRef } from 'react';
import type { UseChatReturn } from '../../hooks/useChat';
import type { Message } from '../../services/chat.service';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';

interface ChatWindowProps {
  chat: UseChatReturn;
}

export default function ChatWindow({ chat }: ChatWindowProps) {
  const {
    activeRoom,
    messages,
    typingUsers,
    loading,
    error,
    sendMessage,
    editMessage,
    deleteMessage,
    loadMoreMessages,
    sendTyping,
  } = chat;

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Debug: log activeRoom changes
  useEffect(() => {
    console.log('🏠 [ChatWindow] activeRoom changed:', activeRoom ? `${activeRoom.id} - ${activeRoom.name}` : 'null');
  }, [activeRoom]);

  // Debug: log when sendMessage reference changes
  useEffect(() => {
    console.log('📨 [ChatWindow] sendMessage function reference updated');
  }, [sendMessage]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (container && container.scrollTop === 0) {
      loadMoreMessages();
    }
  };

  // Wrapper to add logging
  const handleSendMessage = (content: string) => {
    console.log('📤 [ChatWindow] handleSendMessage called with:', `"${content}"`);
    console.log('📤 [ChatWindow] Current activeRoom:', activeRoom?.id, activeRoom?.name);
    sendMessage(content);
  };

  if (!activeRoom) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center text-gray-400">
          <p className="text-5xl mb-4">💬</p>
          <p className="text-lg">Select a room to start chatting</p>
          <p className="text-sm mt-2">Click on a room in the sidebar</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full min-w-0">
      <div className="px-4 py-3 border-b border-gray-200 bg-white shrink-0">
        <h2 className="font-semibold text-gray-900">{activeRoom.name}</h2>
        <p className="text-xs text-gray-500">
          ID: {activeRoom.id} | {(activeRoom.participants?.length ?? 0)} participant{(activeRoom.participants?.length ?? 0) !== 1 ? 's' : ''}
        </p>
      </div>

      <div ref={messagesContainerRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-4 py-2 bg-gray-50">
        {loading && messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm mb-2">{error}</div>
        )}

        {!loading && messages.length === 0 && !error && (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            No messages yet. Start the conversation!
          </div>
        )}

        {messages.map((message: Message) => (
          <MessageBubble key={message.id} message={message} onEdit={editMessage} onDelete={deleteMessage} />
        ))}

        <TypingIndicator users={typingUsers} />
        <div ref={messagesEndRef} />
      </div>

      <MessageInput onSend={handleSendMessage} onTyping={sendTyping} disabled={loading} />
    </div>
  );
}