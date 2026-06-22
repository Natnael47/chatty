interface TypingUser {
  username: string;
  isTyping: boolean;
}

interface TypingIndicatorProps {
  users: Map<string, TypingUser>;
}

export default function TypingIndicator({ users }: TypingIndicatorProps) {
  const typing = Array.from(users.values()).filter((u) => u.isTyping);
  if (typing.length === 0) return null;

  const names = typing.map((u) => u.username);
  const text =
    names.length === 1
      ? `${names[0]} is typing`
      : names.length === 2
        ? `${names[0]} and ${names[1]} are typing`
        : `${names[0]} and ${names.length - 1} others are typing`;

  return (
    <div className="flex items-center gap-2 px-1 py-1.5">
      <div className="flex gap-0.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="typing-dot inline-block size-1.5 rounded-full bg-muted-foreground/60"
          />
        ))}
      </div>
      <span className="text-xs text-muted-foreground">{text}...</span>
    </div>
  );
}
