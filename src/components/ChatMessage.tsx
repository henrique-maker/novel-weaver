import { memo, useMemo, useState, useCallback, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Message } from "@/hooks/useChat";
import { BookOpen, User, RefreshCw, Sparkles, MessageSquare, Copy, Check, Pencil, Undo2, CheckCircle2, Circle, Trash2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import { MobileEditSheet } from "./MobileEditSheet";

interface ChatMessageProps {
  message: Message;
  messageIndex: number;
  isStreaming?: boolean;
  onRequestEdit?: (editType: string, context?: string) => void;
  onRequestPipelineEdit?: (editPrompt: string) => void;
  onToggleApproval?: (index: number) => void;
  onRejectMessage?: (index: number, reason?: string) => void;
  showActions?: boolean;
  isEditingViaoPipeline?: boolean;
  canUndo?: boolean;
  onUndo?: () => void;
  isMobileMode?: boolean;
}

// Parse content into paragraphs for better reading
function formatNarrativeContent(content: string): React.ReactNode[] {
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
  messageIndex,
  isStreaming, 
  onRequestEdit,
  onRequestPipelineEdit,
  onToggleApproval,
  onRejectMessage,
  showActions = true,
  isEditingViaoPipeline = false,
  canUndo = false,
  onUndo,
  isMobileMode = false
}: ChatMessageProps) {
  const isUser = message.role === "user";
  const [showEditInput, setShowEditInput] = useState(false);
  const [customEdit, setCustomEdit] = useState("");
  const [copied, setCopied] = useState(false);
  const [selectedText, setSelectedText] = useState("");
  const [showSelectionPopup, setShowSelectionPopup] = useState(false);
  const [popupPosition, setPopupPosition] = useState({ x: 0, y: 0 });
  const [editingSelection, setEditingSelection] = useState(false);
  const [selectionEditText, setSelectionEditText] = useState("");
  const narrativeRef = useRef<HTMLDivElement>(null);
  
  // Mobile edit sheet state
  const [mobileEditOpen, setMobileEditOpen] = useState(false);
  const [mobileEditType, setMobileEditType] = useState<"rewrite" | "expand" | "custom" | "selection">("custom");
  const [mobileSelectedText, setMobileSelectedText] = useState("");
  
  // Rejection state
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // Memoize formatted content to prevent re-renders
  const formattedContent = useMemo(() => {
    if (isUser) return null;
    return formatNarrativeContent(message.content);
  }, [message.content, isUser]);

  const handleQuickEdit = (option: typeof quickEditOptions[0]) => {
    if (isMobileMode) {
      // On mobile, open the edit sheet
      setMobileEditType(option.id as "rewrite" | "expand" | "custom");
      setMobileEditOpen(true);
    } else if (option.prompt) {
      // Use pipeline edit for all quick edits (full rewrite with loading bar)
      onRequestPipelineEdit?.(option.prompt);
    } else {
      setShowEditInput(true);
    }
  };

  const handleMobileEditSubmit = (prompt: string) => {
    onRequestPipelineEdit?.(prompt);
  };

  const handleMobileSelectionEdit = () => {
    setMobileSelectedText(selectedText);
    setMobileEditType("selection");
    setMobileEditOpen(true);
    setShowSelectionPopup(false);
  };

  const handleCustomEdit = () => {
    if (customEdit.trim()) {
      // Use pipeline edit for custom edits too
      onRequestPipelineEdit?.(customEdit.trim());
      setCustomEdit("");
      setShowEditInput(false);
    }
  };

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      toast.success("Texto copiado!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Erro ao copiar texto");
    }
  }, [message.content]);

  const handleTextSelection = useCallback(() => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      const text = selection.toString().trim();
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      // Check if selection is within our narrative text
      if (narrativeRef.current?.contains(range.commonAncestorContainer)) {
        setSelectedText(text);
        setPopupPosition({
          x: rect.left + rect.width / 2,
          y: rect.top - 10
        });
        setShowSelectionPopup(true);
      }
    } else {
      setShowSelectionPopup(false);
      setSelectedText("");
    }
  }, []);

  const handleSelectionEdit = () => {
    if (isMobileMode) {
      handleMobileSelectionEdit();
    } else {
      setEditingSelection(true);
      setShowSelectionPopup(false);
    }
  };

  const submitSelectionEdit = () => {
    if (selectionEditText.trim() && selectedText) {
      const fullText = message.content;
      const editPrompt = `Reescreva o texto completo a seguir, fazendo APENAS esta alteração específica:

TEXTO ORIGINAL COMPLETO:
"""
${fullText}
"""

TRECHO A MODIFICAR: "${selectedText}"

INSTRUÇÃO DE EDIÇÃO: ${selectionEditText.trim()}

IMPORTANTE: Retorne o texto COMPLETO reescrito, mantendo tudo igual exceto pelo trecho indicado que deve ser modificado conforme a instrução. Não adicione explicações, apenas o texto final.`;

      // Use pipeline edit for selection edits (full rewrite with loading bar)
      onRequestPipelineEdit?.(editPrompt);
      setSelectionEditText("");
      setEditingSelection(false);
      setSelectedText("");
    }
  };

  useEffect(() => {
    document.addEventListener("mouseup", handleTextSelection);
    return () => document.removeEventListener("mouseup", handleTextSelection);
  }, [handleTextSelection]);

  return (
    <div
      className={cn(
        "animate-fade-in px-2 sm:px-4 py-2 sm:py-3 transition-all duration-300",
        isUser ? "flex gap-2 sm:gap-4 justify-end" : "reader-container"
      )}
    >
      {isUser ? (
        <>
          <div className="user-message text-foreground">
            <p className="text-sm md:text-base leading-relaxed">{message.content}</p>
          </div>
          <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-secondary flex items-center justify-center border border-border">
            <User className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
          </div>
        </>
      ) : (
        <div className="assistant-message relative">
          {/* Selection Popup */}
          {showSelectionPopup && (
            <div 
              className="fixed z-50 bg-popover border border-border rounded-lg shadow-lg p-1 animate-in fade-in zoom-in-95"
              style={{ 
                left: popupPosition.x, 
                top: popupPosition.y,
                transform: "translate(-50%, -100%)"
              }}
            >
              <Button
                size="sm"
                variant="ghost"
                onClick={handleSelectionEdit}
                className="h-7 px-2 text-xs"
              >
                <Pencil className="w-3 h-3 mr-1" />
                Editar seleção
              </Button>
            </div>
          )}

          {/* Selection Edit Input */}
          {editingSelection && (
            <div className="mb-4 p-3 bg-secondary/30 border border-border rounded-lg">
              <p className="text-xs text-muted-foreground mb-2">
                Editando: <span className="italic">"{selectedText.slice(0, 50)}{selectedText.length > 50 ? "..." : ""}"</span>
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={selectionEditText}
                  onChange={(e) => setSelectionEditText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitSelectionEdit()}
                  placeholder="O que mudar? Ex: 'Torne mais dramático'"
                  className="flex-1 h-8 px-3 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                  autoFocus
                />
                <Button size="sm" onClick={submitSelectionEdit} className="h-8">
                  Aplicar
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={() => { setEditingSelection(false); setSelectionEditText(""); setSelectedText(""); }}
                  className="h-8"
                >
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mb-4 pb-3 border-b border-border/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-primary" />
              </div>
              <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
                Narrativa
              </span>
              {/* Approval badge */}
              {message.approved && (
                <span className="text-xs text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Aprovado
                </span>
              )}
              {/* Rejected badge */}
              {message.rejected && (
                <span className="text-xs text-destructive bg-destructive/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <XCircle className="w-3 h-3" />
                  Descartado
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {/* Reject button */}
              {onRejectMessage && !isStreaming && !message.rejected && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowRejectConfirm(true)}
                  className="h-7 px-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  title="Descartar geração (marcar como rejeitado)"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
              {/* Approval toggle button */}
              {onToggleApproval && !isStreaming && !message.rejected && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onToggleApproval(messageIndex)}
                  className={cn(
                    "h-7 px-2",
                    message.approved 
                      ? "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title={message.approved ? "Remover aprovação" : "Aprovar para exportação"}
                >
                  {message.approved ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Circle className="w-4 h-4" />
                  )}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                className="h-7 px-2 text-muted-foreground hover:text-foreground"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>
          
          {/* Rejection confirmation dialog */}
          {showRejectConfirm && (
            <div className="mb-4 p-4 bg-destructive/5 border border-destructive/20 rounded-lg animate-in fade-in zoom-in-95">
              <div className="flex items-start gap-3 mb-3">
                <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">Descartar esta geração?</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    A IA entenderá que este trecho não agradou e não deve repetir o mesmo estilo/abordagem.
                  </p>
                </div>
              </div>
              <div className="mb-3">
                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Opcional: Por que não gostou? (ex: 'muito genérico', 'fora de personagem')"
                  className="w-full h-9 px-3 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-destructive"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={() => { setShowRejectConfirm(false); setRejectReason(""); }}
                  className="h-8"
                >
                  Cancelar
                </Button>
                <Button 
                  size="sm" 
                  variant="destructive"
                  onClick={() => {
                    onRejectMessage?.(messageIndex, rejectReason || undefined);
                    setShowRejectConfirm(false);
                    setRejectReason("");
                  }}
                  className="h-8"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                  Descartar
                </Button>
              </div>
            </div>
          )}

          {/* Rejected message display */}
          {message.rejected ? (
            <div className="opacity-50">
              <div className="p-4 bg-muted/30 rounded-lg border border-dashed border-border">
                <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                  <XCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">Geração descartada</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {message.rejectionReason 
                    ? `Motivo: ${message.rejectionReason}` 
                    : "Este trecho foi descartado e será desconsiderado em futuras gerações."
                  }
                </p>
                <details className="mt-3">
                  <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                    Ver conteúdo original
                  </summary>
                  <div 
                    ref={narrativeRef}
                    className="narrative-text mt-2 text-sm opacity-70"
                  >
                    {formattedContent}
                  </div>
                </details>
              </div>
            </div>
          ) : (
            <div 
              ref={narrativeRef}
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
          )}

          {/* Quick Edit Actions */}
          {!isStreaming && showActions && onRequestPipelineEdit && (
            <div className={cn(
              "mt-4 pt-3 border-t border-border/30",
              isMobileMode ? "mt-5 pt-4" : "sm:mt-6 sm:pt-4"
            )}>
              {!showEditInput ? (
                <div className={cn(
                  "flex flex-wrap items-center",
                  isMobileMode ? "gap-2" : "gap-1.5 sm:gap-2"
                )}>
                  {!isMobileMode && (
                    <span className="text-xs text-muted-foreground mr-1 sm:mr-2 self-center hidden sm:inline">Não gostou?</span>
                  )}
                  {canUndo && onUndo && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onUndo}
                      className={cn(
                        "text-amber-600 hover:text-amber-700 border-amber-500/30 hover:bg-amber-500/10",
                        isMobileMode 
                          ? "h-10 px-4 text-sm gap-2 flex-1 min-w-[120px]" 
                          : "h-6 sm:h-7 px-2 sm:px-3 text-xs"
                      )}
                    >
                      <Undo2 className={isMobileMode ? "w-4 h-4" : "w-3 h-3 sm:mr-1.5"} />
                      {isMobileMode ? "Desfazer" : <span className="hidden sm:inline">Desfazer</span>}
                    </Button>
                  )}
                  {quickEditOptions.map((option) => (
                    <Button
                      key={option.id}
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickEdit(option)}
                      className={cn(
                        "border-border/50 hover:bg-secondary/50",
                        isMobileMode 
                          ? "h-10 px-4 text-sm gap-2 flex-1 min-w-[100px]" 
                          : "h-6 sm:h-7 px-2 sm:px-3 text-xs text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <option.icon className={isMobileMode ? "w-4 h-4" : "w-3 h-3 sm:mr-1.5"} />
                      {isMobileMode ? option.label : <span className="hidden sm:inline">{option.label}</span>}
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

      {/* Mobile Edit Sheet */}
      {isMobileMode && (
        <MobileEditSheet
          open={mobileEditOpen}
          onOpenChange={setMobileEditOpen}
          onSubmit={handleMobileEditSubmit}
          selectedText={mobileSelectedText}
          editType={mobileEditType}
        />
      )}
    </div>
  );
});