import { useEffect, useRef, useState } from 'react';
import { MessageSquareText, ChevronDown } from 'lucide-react';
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
  const isNearBottomRef = useRef(true);
  const prevCount = useRef(messages.length);
  const isLoadingMore = useRef(false);
  const showBtnRef = useRef(false);
  const [showBtn, setShowBtn] = useState(false);

  // Update showBtnRef whenever showBtn changes
  useEffect(() => {
    showBtnRef.current = showBtn;
  }, [showBtn]);

  const nearBottom = () => {
    const el = containerRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 150;
  };

  // Stable scroll handler - no dependencies that change
  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const nb = nearBottom();
    isNearBottomRef.current = nb;
    if (nb === showBtnRef.current) {
      setShowBtn(!nb);
    }

    if (el.scrollTop < 50 && !isLoadingMore.current && !loading && messages.length > 0) {
      isLoadingMore.current = true;
      const prev = el.scrollHeight;
      loadMoreMessages().finally(() => {
        requestAnimationFrame(() => {
          if (containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight - prev;
          }
          isLoadingMore.current = false;
        });
      });
    }
  };

  // Auto-scroll to bottom on new messages when already near bottom
  useEffect(() => {
    if (messages.length > prevCount.current && isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevCount.current = messages.length;
  }, [messages]);

  // Scroll to bottom on room change
  useEffect(() => {
    if (activeRoom) {
      prevCount.current = 0;
      isNearBottomRef.current = true;
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView());
    }
  }, [activeRoom]);

  const scrollToBottom = () => {
    const el = containerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
    isNearBottomRef.current = true;
    setShowBtn(false);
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

      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto min-h-0 bg-muted/20 px-4 py-2"
      >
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

      <div className="relative shrink-0">
        {showBtn && (
          <div className="absolute bottom-full left-1/2 z-10 mb-3 -translate-x-1/2">
            <button
              type="button"
              onClick={scrollToBottom}
              className="inline-flex items-center gap-1.5 rounded-full border bg-background px-4 py-1.5 text-xs font-medium text-foreground shadow-lg hover:bg-muted transition-colors"
            >
              <ChevronDown className="size-3.5" />
              New messages
            </button>
          </div>
        )}
        <MessageInput onSend={sendMessage} onTyping={sendTyping} disabled={loading} />
      </div>
    </div>
  );
}
