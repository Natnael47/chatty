import { useEffect, useRef } from 'react';
import { MessageSquareText } from 'lucide-react';
import type { UseChatReturn } from '@/hooks/useChat';
import type { Message } from '@/services/chat.service';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';

interface ChatWindowProps {
  chat: UseChatReturn;
}

export default function ChatWindow({ chat }: ChatWindowProps) {
  const { activeRoom, messages, typingUsers, loading, error, sendMessage, editMessage, deleteMessage, loadMoreMessages, sendTyping } = chat;

  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleScroll = () => {
    if (containerRef.current && containerRef.current.scrollTop === 0) {
      loadMoreMessages();
    }
  };

  if (!activeRoom) {
    return (
      <div className="flex flex-1 items-center justify-center bg-muted/30">
        <div className="text-center text-muted-foreground">
          <MessageSquareText className="mx-auto mb-3 size-12" strokeWidth={1} />
          <p className="text-base">Select a room to start chatting</p>
          <p className="mt-1 text-sm">Click on a room in the sidebar</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col min-w-0">
      <div className="shrink-0 border-b bg-background px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">{activeRoom.name}</h2>
        <p className="text-xs text-muted-foreground">
          {activeRoom.participants?.length ?? 0} participant{(activeRoom.participants?.length ?? 0) !== 1 ? 's' : ''}
        </p>
      </div>

      <div ref={containerRef} onScroll={handleScroll} className="flex-1 overflow-y-auto bg-muted/20 px-4 py-2">
        {loading && messages.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <div className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary" />
          </div>
        )}

        {error && (
          <div className="mb-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>
        )}

        {!loading && messages.length === 0 && !error && (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No messages yet. Start the conversation!
          </div>
        )}

        {messages.map((message: Message) => (
          <MessageBubble key={message.id} message={message} onEdit={editMessage} onDelete={deleteMessage} />
        ))}

        <TypingIndicator users={typingUsers} />
        <div ref={bottomRef} />
      </div>

      <MessageInput onSend={sendMessage} onTyping={sendTyping} disabled={loading} />
    </div>
  );
}
