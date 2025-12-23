import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";
import { Send, X, RefreshCw, Sparkles, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (text: string) => void;
  selectedText?: string;
  editType?: "rewrite" | "expand" | "custom" | "selection";
  isLoading?: boolean;
}

const editTypeInfo = {
  rewrite: {
    title: "Reescrever Trecho",
    icon: RefreshCw,
    placeholder: "Descreva como quer que eu reescreva...",
    defaultPrompt: "Reescreva o último trecho de forma diferente, mantendo o mesmo conteúdo mas com outro estilo.",
  },
  expand: {
    title: "Expandir Trecho",
    icon: Sparkles,
    placeholder: "O que você quer que eu adicione ou desenvolva...",
    defaultPrompt: "Expanda e adicione mais detalhes ao último trecho, desenvolvendo mais a cena.",
  },
  custom: {
    title: "Editar Trecho",
    icon: Pencil,
    placeholder: "Descreva a mudança que você quer fazer no texto...",
    defaultPrompt: "",
  },
  selection: {
    title: "Editar Seleção",
    icon: Pencil,
    placeholder: "O que você quer mudar neste trecho selecionado...",
    defaultPrompt: "",
  },
};

export function MobileEditSheet({
  open,
  onOpenChange,
  onSubmit,
  selectedText,
  editType = "custom",
  isLoading,
}: MobileEditSheetProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const info = editTypeInfo[editType];
  const Icon = info.icon;

  useEffect(() => {
    if (open) {
      setValue("");
      // Focus textarea when opened
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  }, [open]);

  const handleSubmit = () => {
    const prompt = value.trim() || info.defaultPrompt;
    if (prompt) {
      if (editType === "selection" && selectedText) {
        // For selection edits, build the full prompt
        const fullPrompt = `Reescreva o texto completo, fazendo APENAS esta alteração específica:

TRECHO A MODIFICAR: "${selectedText}"

INSTRUÇÃO DE EDIÇÃO: ${prompt}

IMPORTANTE: Retorne o texto COMPLETO reescrito, mantendo tudo igual exceto pelo trecho indicado que deve ser modificado conforme a instrução. Não adicione explicações, apenas o texto final.`;
        onSubmit(fullPrompt);
      } else {
        onSubmit(prompt);
      }
      onOpenChange(false);
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[85vh] bg-background border-t border-border">
        <DrawerHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                <Icon className="w-4 h-4 text-primary" />
              </div>
              <DrawerTitle className="text-base font-medium">
                {info.title}
              </DrawerTitle>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => onOpenChange(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DrawerHeader>

        <div className="px-4 py-2 flex-1">
          {/* Selected text preview */}
          {selectedText && editType === "selection" && (
            <div className="mb-3 p-3 bg-secondary/30 rounded-lg border border-border/50">
              <p className="text-xs text-muted-foreground mb-1">Trecho selecionado:</p>
              <p className="text-sm italic text-foreground/80 line-clamp-3">
                "{selectedText}"
              </p>
            </div>
          )}

          {/* Main input area */}
          <Textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={info.placeholder}
            disabled={isLoading}
            className={cn(
              "min-h-[120px] resize-none bg-secondary/30 border-border rounded-xl",
              "text-base leading-relaxed p-4",
              "focus:ring-2 focus:ring-primary/50 focus:border-primary",
              "placeholder:text-muted-foreground/60"
            )}
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.metaKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
          />

          {/* Quick suggestions for empty input */}
          {!value.trim() && editType === "custom" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <p className="w-full text-xs text-muted-foreground mb-1">Sugestões:</p>
              {[
                "Torne mais dramático",
                "Adicione mais descrição",
                "Mude o tom para mais leve",
                "Desenvolva o diálogo",
              ].map((suggestion) => (
                <Button
                  key={suggestion}
                  variant="outline"
                  size="sm"
                  className="text-xs h-7 bg-secondary/30 border-border/50"
                  onClick={() => setValue(suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          )}
        </div>

        <DrawerFooter className="pt-2">
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              className="flex-1 gap-2"
              onClick={handleSubmit}
              disabled={isLoading}
            >
              <Send className="w-4 h-4" />
              {value.trim() ? "Enviar" : "Usar Padrão"}
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
