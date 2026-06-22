import { useAuth } from '@/hooks/useAuth';
import { Pencil, Trash2 } from 'lucide-react';
import type { Message } from '@/services/chat.service';

interface MessageBubbleProps {
  message: Message;
  onEdit?: (messageId: string, content: string) => void;
  onDelete?: (messageId: string) => void;
}

export default function MessageBubble({ message, onEdit, onDelete }: MessageBubbleProps) {
  const { user } = useAuth();
  const isOwn = message.senderId === user?.id;
  const isSystem = message.type === 'system';
  const isDeleted = message.isDeleted;

  if (isSystem) {
    return (
      <div className="flex justify-center py-1.5">
        <span className="rounded-full bg-muted px-3 py-0.5 text-[11px] text-muted-foreground">
          {message.content}
        </span>
      </div>
    );
  }

  return (
    <div className={`message-enter mb-1 flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[75%] ${isOwn ? 'order-1' : 'order-2'}`}>
        {!isOwn && (
          <p className="mb-0.5 ml-1 text-[11px] text-muted-foreground">
            {message.senderUsername}
          </p>
        )}

        <div className="group relative">
          <div
            className={`rounded-2xl px-3 py-2 text-sm ${
              isOwn
                ? 'bg-primary text-primary-foreground rounded-br-sm'
                : 'bg-muted text-foreground rounded-bl-sm'
            } ${isDeleted ? 'italic opacity-60' : ''}`}
          >
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
            {message.editedAt && !isDeleted && (
              <span className="ml-1 text-[10px] opacity-60">(edited)</span>
            )}
          </div>

          <p className={`mt-0.5 text-[10px] text-muted-foreground ${isOwn ? 'text-right' : 'text-left'}`}>
            {formatTime(message.createdAt)}
          </p>

          {isOwn && !isDeleted && (
            <div className="absolute -top-2 right-0 hidden gap-0.5 rounded-lg border bg-background p-0.5 shadow-sm group-hover:flex">
              <button
                onClick={() => {
                  const next = window.prompt('Edit message:', message.content);
                  if (next && next !== message.content) onEdit?.(message.id, next);
                }}
                className="rounded-md p-1 text-muted-foreground hover:text-foreground"
                title="Edit"
              >
                <Pencil className="size-3.5" />
              </button>
              <button
                onClick={() => {
                  if (window.confirm('Delete this message?')) onDelete?.(message.id);
                }}
                className="rounded-md p-1 text-muted-foreground hover:text-destructive"
                title="Delete"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
