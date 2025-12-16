import { memo } from "react";
import { cn } from "@/lib/utils";
import { Message } from "@/hooks/useChat";
import { BookOpen, User } from "lucide-react";

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
}

export const ChatMessage = memo(function ChatMessage({ message, isStreaming }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "animate-slide-up flex gap-4 px-4 py-2",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center border border-primary/20">
          <BookOpen className="w-5 h-5 text-primary" />
        </div>
      )}

      <div
        className={cn(
          "max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4",
          isUser
            ? "user-message text-foreground"
            : "assistant-message"
        )}
        style={{ 
          willChange: isStreaming ? "contents" : "auto",
          contain: "layout style"
        }}
      >
        {isUser ? (
          <p className="text-sm md:text-base leading-relaxed">{message.content}</p>
        ) : (
          <div className="narrative-text whitespace-pre-wrap">
            {message.content}
            {isStreaming && (
              <span className="inline-block w-2 h-5 ml-1 bg-primary/80 animate-pulse-soft" />
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-secondary flex items-center justify-center border border-border">
          <User className="w-5 h-5 text-muted-foreground" />
        </div>
      )}
    </div>
  );
});
