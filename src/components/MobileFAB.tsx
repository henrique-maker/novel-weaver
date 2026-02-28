import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  FastForward,
  Copy,
  FileText,
  FileDown,
  Settings2,
  BookOpen,
  MessageSquare,
  Wand2,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileFABProps {
  onNewStory: () => void;
  onContinue: () => void;
  onCopyLast: () => void;
  onExportTxt: () => void;
  onExportPdf: () => void;
  onExportApprovedPdf: () => void;
  onExportConversationPdf: () => void;
  onExportConversationTxt: () => void;
  onOpenReadingControls: () => void;
  onOpenSceneDirector?: () => void;
  onOpenWorldDirector?: () => void;
  hasMessages: boolean;
  disabled?: boolean;
}

export function MobileFAB({
  onNewStory,
  onContinue,
  onCopyLast,
  onExportTxt,
  onExportPdf,
  onExportApprovedPdf,
  onExportConversationPdf,
  onExportConversationTxt,
  onOpenReadingControls,
  onOpenSceneDirector,
  onOpenWorldDirector,
  hasMessages,
  disabled,
}: MobileFABProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-24 right-4 z-40 animate-bounce-in">
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            disabled={disabled}
            className={cn(
              "h-14 w-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 transition-all duration-300 ease-out",
              isOpen && "rotate-45 scale-110",
              !isOpen && "hover:scale-105 active:scale-95"
            )}
          >
            <Plus className={cn("w-6 h-6 transition-transform duration-300", isOpen && "rotate-90")} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 bg-popover border-border animate-scale-in origin-bottom-right">
          <DropdownMenuItem onClick={onNewStory} className="gap-2">
            <FileText className="w-4 h-4" />
            Nova História
          </DropdownMenuItem>
          
          {hasMessages && (
            <>
              <DropdownMenuItem onClick={onContinue} className="gap-2">
                <FastForward className="w-4 h-4" />
                Continuar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onCopyLast} className="gap-2">
                <Copy className="w-4 h-4" />
                Copiar Último
              </DropdownMenuItem>
              {onOpenSceneDirector && (
                <DropdownMenuItem onClick={onOpenSceneDirector} className="gap-2">
                  <Wand2 className="w-4 h-4" />
                  Diretor de Cena
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              
              {/* Export submenu */}
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="gap-2">
                  <FileDown className="w-4 h-4" />
                  Exportar
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-52">
                  <DropdownMenuItem onClick={onExportPdf} className="gap-2">
                    <FileDown className="w-4 h-4" />
                    PDF Completo
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onExportTxt} className="gap-2">
                    <FileText className="w-4 h-4" />
                    TXT Completo
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={onExportApprovedPdf} className="gap-2">
                    <BookOpen className="w-4 h-4" />
                    PDF Trechos Aprovados
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={onExportConversationPdf} className="gap-2">
                    <MessageSquare className="w-4 h-4" />
                    PDF Histórico Conversa
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onExportConversationTxt} className="gap-2">
                    <MessageSquare className="w-4 h-4" />
                    TXT Histórico Conversa
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </>
          )}
          
          <DropdownMenuSeparator />
          {onOpenWorldDirector && (
            <DropdownMenuItem onClick={onOpenWorldDirector} className="gap-2">
              <Globe className="w-4 h-4" />
              Diretor de Mundo
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={onOpenReadingControls} className="gap-2">
            <Settings2 className="w-4 h-4" />
            Controles de Leitura
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}