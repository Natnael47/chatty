import { useAuth } from '../../hooks/useAuth';
import type { Message } from '../../services/chat.service';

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

  // System message
  if (isSystem) {
    return (
      <div className="flex justify-center py-2">
        <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
          {message.content}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} message-enter mb-1`}>
      <div className={`max-w-[75%] ${isOwn ? 'order-1' : 'order-2'}`}>
        {/* Sender name */}
        {!isOwn && (
          <p className="text-xs text-gray-500 mb-1 ml-1">{message.senderUsername}</p>
        )}

        <div className="group relative">
          {/* Message bubble */}
          <div
            className={`px-3 py-2 rounded-2xl text-sm ${
              isOwn
                ? 'bg-blue-600 text-white rounded-br-md'
                : 'bg-gray-100 text-gray-900 rounded-bl-md'
            } ${isDeleted ? 'italic opacity-60' : ''}`}
          >
            <p>{message.content}</p>
            
            {/* Edited indicator */}
            {message.editedAt && !isDeleted && (
              <span className="text-xs opacity-60 ml-1">(edited)</span>
            )}
          </div>

          {/* Timestamp */}
          <p className={`text-xs text-gray-400 mt-1 ${isOwn ? 'text-right mr-1' : 'text-left ml-1'}`}>
            {formatTime(message.createdAt)}
          </p>

          {/* Action buttons (own messages only) */}
          {isOwn && !isDeleted && (
            <div className="absolute -top-2 right-0 hidden group-hover:flex gap-1 bg-white shadow-sm rounded-lg p-1 border">
              <button
                onClick={() => {
                  const newContent = prompt('Edit message:', message.content);
                  if (newContent && newContent !== message.content) {
                    onEdit?.(message.id, newContent);
                  }
                }}
                className="text-xs px-2 py-0.5 text-gray-600 hover:text-blue-600 rounded"
                title="Edit"
              >
                ✏️
              </button>
              <button
                onClick={() => {
                  if (confirm('Delete this message?')) {
                    onDelete?.(message.id);
                  }
                }}
                className="text-xs px-2 py-0.5 text-gray-600 hover:text-red-600 rounded"
                title="Delete"
              >
                🗑️
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}