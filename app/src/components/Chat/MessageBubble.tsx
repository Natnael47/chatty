import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Pencil, Trash2 } from 'lucide-react';
import type { Message } from '@/services/chat.service';
import EditMessageModal from './EditMessageModal';
import DeleteConfirmModal from './DeleteConfirmModal';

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
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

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
    <>
      <div className={`message-enter mb-1 flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
        <div className={`max-w-[75%] ${isOwn ? 'order-1' : 'order-2'}`}>
          {!isOwn && (
            <p className="mb-0.5 ml-1 text-[11px] text-muted-foreground">
              {message.senderUsername}
            </p>
          )}

          <div className="group">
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

            {isOwn && !isDeleted && (
              <div className="mt-0.5 hidden items-center justify-end gap-1 group-hover:flex">
                <button
                  onClick={() => setShowEdit(true)}
                  className="rounded p-0.5 text-muted-foreground/50 hover:text-foreground transition-colors"
                  title="Edit"
                >
                  <Pencil className="size-3" />
                </button>
                <button
                  onClick={() => setShowDelete(true)}
                  className="rounded p-0.5 text-muted-foreground/50 hover:text-destructive transition-colors"
                  title="Delete"
                >
                  <Trash2 className="size-3" />
                </button>
                <span className="text-[10px] text-muted-foreground/50">
                  {formatTime(message.createdAt)}
                </span>
              </div>
            )}

            {(!isOwn || isDeleted) && (
              <p className={`mt-0.5 text-[10px] text-muted-foreground ${isOwn ? 'text-right' : 'text-left'}`}>
                {formatTime(message.createdAt)}
              </p>
            )}
          </div>
        </div>
      </div>

      {showEdit && (
        <EditMessageModal
          currentContent={message.content}
          onSave={(content) => {
            onEdit?.(message.id, content);
            setShowEdit(false);
          }}
          onCancel={() => setShowEdit(false)}
        />
      )}

      {showDelete && (
        <DeleteConfirmModal
          onConfirm={() => {
            onDelete?.(message.id);
            setShowDelete(false);
          }}
          onCancel={() => setShowDelete(false)}
        />
      )}
    </>
  );
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
