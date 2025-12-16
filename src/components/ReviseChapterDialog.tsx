import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Wand2, Copy, Check } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface ReviseChapterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialText?: string;
  storyContext?: { characters?: string[]; locations?: string[] };
  onAccept?: (revisedText: string) => void;
}

const REVISE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/revise-chapter`;

export function ReviseChapterDialog({
  open,
  onOpenChange,
  initialText = "",
  storyContext,
  onAccept,
}: ReviseChapterDialogProps) {
  const [inputText, setInputText] = useState(initialText);
  const [revisedText, setRevisedText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleRevise = async () => {
    if (!inputText.trim() || inputText.length < 100) {
      toast({ variant: "destructive", title: "Erro", description: "Mínimo de 100 caracteres." });
      return;
    }

    setIsLoading(true);
    setRevisedText("");

    abortRef.current = new AbortController();

    try {
      const resp = await fetch(REVISE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ chapterText: inputText, storyContext }),
        signal: abortRef.current.signal,
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        throw new Error(data.error || "Erro ao revisar");
      }

      if (!resp.body) throw new Error("Sem resposta");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let result = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let idx;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") break;
          try {
            const parsed = JSON.parse(json);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              result += content;
              setRevisedText(result);
            }
          } catch {}
        }
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        console.error(e);
        toast({ variant: "destructive", title: "Erro", description: (e as Error).message });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(revisedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAccept = () => {
    onAccept?.(revisedText);
    onOpenChange(false);
  };

  const handleClose = () => {
    abortRef.current?.abort();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-card border-border max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-primary" />
            Revisar Capítulo
          </DialogTitle>
          <DialogDescription>
            Cole o capítulo que deseja revisar. A IA vai melhorar estilo e corrigir inconsistências mantendo o enredo.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 grid grid-cols-2 gap-4 min-h-0 overflow-hidden">
          {/* Input */}
          <div className="flex flex-col min-h-0">
            <label className="text-sm font-medium mb-2">Texto Original</label>
            <Textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Cole aqui o capítulo para revisar..."
              className="flex-1 min-h-[300px] bg-background resize-none"
              disabled={isLoading}
            />
            <p className="text-xs text-muted-foreground mt-1">{inputText.length} caracteres</p>
          </div>

          {/* Output */}
          <div className="flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Texto Revisado</label>
              {revisedText && (
                <Button variant="ghost" size="sm" onClick={handleCopy}>
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              )}
            </div>
            <ScrollArea className="flex-1 min-h-[300px] border rounded-md bg-muted/30 p-3">
              {isLoading && !revisedText ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Revisando...
                </div>
              ) : revisedText ? (
                <p className="whitespace-pre-wrap text-sm">{revisedText}</p>
              ) : (
                <p className="text-muted-foreground text-sm">O texto revisado aparecerá aqui...</p>
              )}
            </ScrollArea>
            <p className="text-xs text-muted-foreground mt-1">{revisedText.length} caracteres</p>
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleRevise} disabled={isLoading || inputText.length < 100}>
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Revisando...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 mr-2" />
                Revisar
              </>
            )}
          </Button>
          {revisedText && !isLoading && onAccept && (
            <Button onClick={handleAccept} className="bg-primary">
              Usar Revisão
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
