import { memo, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Message } from "@/hooks/useChat";
import { BookOpen, User, RefreshCw, Sparkles, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
  onRequestEdit?: (editType: string, context?: string) => void;
  showActions?: boolean;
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

const quickEditOptions = [
  { id: "rewrite", label: "Reescrever", icon: RefreshCw, prompt: "Reescreva o último trecho de forma diferente, mantendo o mesmo conteúdo mas com outro estilo." },
  { id: "expand", label: "Expandir", icon: Sparkles, prompt: "Expanda e adicione mais detalhes ao último trecho, desenvolvendo mais a cena." },
  { id: "custom", label: "Editar...", icon: MessageSquare, prompt: null },
];

export const ChatMessage = memo(function ChatMessage({ 
  message, 
  isStreaming, 
  onRequestEdit,
  showActions = true 
}: ChatMessageProps) {
  const isUser = message.role === "user";
  const [showEditInput, setShowEditInput] = useState(false);
  const [customEdit, setCustomEdit] = useState("");

  // Memoize formatted content to prevent re-renders
  const formattedContent = useMemo(() => {
    if (isUser) return null;
    return formatNarrativeContent(message.content);
  }, [message.content, isUser]);

  const handleQuickEdit = (option: typeof quickEditOptions[0]) => {
    if (option.prompt) {
      onRequestEdit?.(option.prompt);
    } else {
      setShowEditInput(true);
    }
  };

  const handleCustomEdit = () => {
    if (customEdit.trim()) {
      onRequestEdit?.(customEdit.trim());
      setCustomEdit("");
      setShowEditInput(false);
    }
  };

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

          {/* Quick Edit Actions */}
          {!isStreaming && showActions && onRequestEdit && (
            <div className="mt-6 pt-4 border-t border-border/30">
              {!showEditInput ? (
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs text-muted-foreground mr-2 self-center">Não gostou?</span>
                  {quickEditOptions.map((option) => (
                    <Button
                      key={option.id}
                      variant="ghost"
                      size="sm"
                      onClick={() => handleQuickEdit(option)}
                      className="h-7 px-3 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    >
                      <option.icon className="w-3 h-3 mr-1.5" />
                      {option.label}
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customEdit}
                    onChange={(e) => setCustomEdit(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCustomEdit()}
                    placeholder="O que você quer que eu mude? Ex: 'Faça o diálogo mais tenso'"
                    className="flex-1 h-8 px-3 text-sm bg-secondary/50 border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                    autoFocus
                  />
                  <Button size="sm" onClick={handleCustomEdit} className="h-8">
                    Enviar
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    onClick={() => { setShowEditInput(false); setCustomEdit(""); }}
                    className="h-8"
                  >
                    Cancelar
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
});