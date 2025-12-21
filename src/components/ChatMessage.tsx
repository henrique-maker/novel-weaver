import { memo, useMemo } from "react";
import { cn } from "@/lib/utils";
import { Message } from "@/hooks/useChat";
import { BookOpen, User } from "lucide-react";

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
}

// Parse content into paragraphs for better reading
function formatNarrativeContent(content: string): React.ReactNode[] {
  // Split by double newlines or single newlines that separate paragraphs
  const paragraphs = content
    .split(/\n\n+|\n(?=[A-Z—""])/)
    .map(p => p.trim())
    .filter(p => p.length > 0);

  return paragraphs.map((paragraph, index) => (
    <p key={index} className="narrative-paragraph">
      {paragraph}
    </p>
  ));
}

export const ChatMessage = memo(function ChatMessage({ message, isStreaming }: ChatMessageProps) {
  const isUser = message.role === "user";

  // Memoize formatted content to prevent re-renders
  const formattedContent = useMemo(() => {
    if (isUser) return null;
    return formatNarrativeContent(message.content);
  }, [message.content, isUser]);

  return (
    <div
      className={cn(
        "animate-slide-up px-4 py-3",
        isUser ? "flex gap-4 justify-end" : "reader-container"
      )}
    >
      {isUser ? (
        <>
          <div className="user-message text-foreground">
            <p className="text-sm md:text-base leading-relaxed">{message.content}</p>
          </div>
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-secondary flex items-center justify-center border border-border">
            <User className="w-5 h-5 text-muted-foreground" />
          </div>
        </>
      ) : (
        <div className="assistant-message">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-border/50">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-primary" />
            </div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
              Narrativa
            </span>
          </div>
          
          <div 
            className="narrative-text"
            style={{ 
              willChange: isStreaming ? "contents" : "auto",
              contain: "layout style"
            }}
          >
            {formattedContent}
            {isStreaming && (
              <span className="inline-block w-2 h-5 ml-1 bg-primary/80 animate-pulse-soft align-middle" />
            )}
          </div>
        </div>
      )}
    </div>
  );
});