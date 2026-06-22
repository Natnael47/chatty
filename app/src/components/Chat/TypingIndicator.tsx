interface TypingUser {
  username: string;
  isTyping: boolean;
}

interface TypingIndicatorProps {
  users: Map<string, TypingUser>;
}

export default function TypingIndicator({ users }: TypingIndicatorProps) {
  const typingEntries = Array.from(users.values()).filter((u) => u.isTyping);

  if (typingEntries.length === 0) return null;

  const names = typingEntries.map((u) => u.username);
  let text = "";

  if (names.length === 1) {
    text = `${names[0]} is typing`;
  } else if (names.length === 2) {
    text = `${names[0]} and ${names[1]} are typing`;
  } else {
    text = `${names[0]} and ${names.length - 1} others are typing`;
  }

  return (
    <div className="flex items-center gap-2 px-1 py-2">
      <div className="flex gap-1">
        <span className="typing-dot w-2 h-2 bg-gray-400 rounded-full" />
        <span className="typing-dot w-2 h-2 bg-gray-400 rounded-full" />
        <span className="typing-dot w-2 h-2 bg-gray-400 rounded-full" />
      </div>
      <span className="text-xs text-gray-500">{text}...</span>
    </div>
  );
}
