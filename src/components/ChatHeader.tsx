import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookOpen, RotateCcw, Edit2, Check, X, FileDown, FileText, MessageSquare } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ChatHeaderProps {
  messageCount: number;
  onClear: () => void;
  storyTitle?: string;
  onUpdateTitle?: (title: string) => void;
  onExportPdf?: () => void;
  onExportTxt?: () => void;
  onExportApprovedPdf?: () => void;
  onExportConversationPdf?: () => void;
  onExportConversationTxt?: () => void;
}

export function ChatHeader({ 
  messageCount, 
  onClear, 
  storyTitle, 
  onUpdateTitle,
  onExportPdf,
  onExportTxt,
  onExportApprovedPdf,
  onExportConversationPdf,
  onExportConversationTxt,
}: ChatHeaderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(storyTitle || "");

  const handleSaveTitle = () => {
    if (editedTitle.trim() && onUpdateTitle) {
      onUpdateTitle(editedTitle.trim());
    }
    setIsEditing(false);
  };

  const hasExportHandlers = onExportPdf || onExportTxt || onExportApprovedPdf || onExportConversationPdf || onExportConversationTxt;

  return (
    <div className="flex-1 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div>
          {isEditing ? (
            <div className="flex items-center gap-2">
              <Input
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                className="h-8 w-48 bg-background"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSaveTitle();
                  if (e.key === "Escape") setIsEditing(false);
                }}
              />
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleSaveTitle}>
                <Check className="w-4 h-4 text-primary" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsEditing(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="font-serif font-semibold text-lg text-foreground">
                {storyTitle || "Light Novel Studio"}
              </h1>
              {storyTitle && onUpdateTitle && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => {
                    setEditedTitle(storyTitle);
                    setIsEditing(true);
                  }}
                >
                  <Edit2 className="w-3 h-3" />
                </Button>
              )}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            {messageCount > 0
              ? `${Math.ceil(messageCount / 2)} ${messageCount === 2 ? "cena" : "cenas"} na história`
              : "Pronto para criar"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Export dropdown */}
        {messageCount > 0 && hasExportHandlers && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                <FileDown className="w-4 h-4 mr-2" />
                Exportar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {onExportPdf && (
                <DropdownMenuItem onClick={onExportPdf} className="gap-2">
                  <FileDown className="w-4 h-4" />
                  PDF Completo
                </DropdownMenuItem>
              )}
              {onExportTxt && (
                <DropdownMenuItem onClick={onExportTxt} className="gap-2">
                  <FileText className="w-4 h-4" />
                  TXT Completo
                </DropdownMenuItem>
              )}
              {(onExportPdf || onExportTxt) && onExportApprovedPdf && <DropdownMenuSeparator />}
              {onExportApprovedPdf && (
                <DropdownMenuItem onClick={onExportApprovedPdf} className="gap-2">
                  <BookOpen className="w-4 h-4" />
                  PDF Trechos Aprovados
                </DropdownMenuItem>
              )}
              {(onExportApprovedPdf) && (onExportConversationPdf || onExportConversationTxt) && <DropdownMenuSeparator />}
              {onExportConversationPdf && (
                <DropdownMenuItem onClick={onExportConversationPdf} className="gap-2">
                  <MessageSquare className="w-4 h-4" />
                  PDF Histórico Conversa
                </DropdownMenuItem>
              )}
              {onExportConversationTxt && (
                <DropdownMenuItem onClick={onExportConversationTxt} className="gap-2">
                  <MessageSquare className="w-4 h-4" />
                  TXT Histórico Conversa
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Clear/New story button */}
        {messageCount > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                <RotateCcw className="w-4 h-4 mr-2" />
                Nova história
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-card border-border">
              <AlertDialogHeader>
                <AlertDialogTitle className="font-serif">Iniciar nova história?</AlertDialogTitle>
                <AlertDialogDescription>
                  A história atual será fechada. Você pode retomá-la na barra lateral.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-border">Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={onClear}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  Confirmar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
}
