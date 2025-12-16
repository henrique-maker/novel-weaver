import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Sparkles, Plus, Trash2, ChevronRight } from "lucide-react";
import { StoryContextData, ContextItem } from "@/components/StoryContextSection";

interface AbsorbLoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAbsorb: (context: StoryContextData, summary: string, tags: string[]) => void;
}

interface LorePart {
  id: string;
  text: string;
  processed: boolean;
  result?: Partial<StoryContextData>;
}

const ABSORB_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/absorb-lore`;

const mergeByName = (base: ContextItem[], incoming: ContextItem[]): ContextItem[] => {
  const map = new Map<string, ContextItem>();
  for (const item of base) map.set(item.name.trim().toLowerCase(), item);
  for (const item of incoming) {
    const key = item.name.trim().toLowerCase();
    if (!key) continue;
    const prev = map.get(key);
    map.set(key, prev ? { ...prev, description: prev.description || item.description } : item);
  }
  return Array.from(map.values());
};

export function AbsorbLoreDialog({ open, onOpenChange, onAbsorb }: AbsorbLoreDialogProps) {
  const [parts, setParts] = useState<LorePart[]>([{ id: crypto.randomUUID(), text: "", processed: false }]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPartIndex, setCurrentPartIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mergedContext, setMergedContext] = useState<StoryContextData | null>(null);
  const [mergedSummary, setMergedSummary] = useState("");
  const [mergedTags, setMergedTags] = useState<string[]>([]);

  const addPart = () => {
    setParts([...parts, { id: crypto.randomUUID(), text: "", processed: false }]);
  };

  const removePart = (id: string) => {
    if (parts.length <= 1) return;
    setParts(parts.filter((p) => p.id !== id));
  };

  const updatePartText = (id: string, text: string) => {
    setParts(parts.map((p) => (p.id === id ? { ...p, text, processed: false } : p)));
  };

  const processPart = async (part: LorePart): Promise<{
    personagens?: ContextItem[];
    locais?: ContextItem[];
    cidades?: ContextItem[];
    habilidades?: ContextItem[];
    criaturas?: ContextItem[];
    summary?: string;
    tags?: string[];
  }> => {
    const resp = await fetch(ABSORB_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({ loreText: part.text }),
    });

    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error(data.error || "Erro ao processar parte");
    }

    return await resp.json();
  };

  const handleAbsorbAll = async () => {
    const validParts = parts.filter((p) => p.text.trim().length >= 50);
    if (validParts.length === 0) {
      setError("Adicione pelo menos uma parte com 50+ caracteres.");
      return;
    }

    setIsLoading(true);
    setError(null);

    let accumulated: StoryContextData = {
      characters: [],
      locations: [],
      cities: [],
      abilities: [],
      creatures: [],
    };
    let summaries: string[] = [];
    let allTags: string[] = [];

    try {
      for (let i = 0; i < validParts.length; i++) {
        setCurrentPartIndex(i);
        const part = validParts[i];
        const result = await processPart(part);

        // Merge results
        accumulated = {
          characters: mergeByName(accumulated.characters, (result.personagens || []) as ContextItem[]),
          locations: mergeByName(accumulated.locations, (result.locais || []) as ContextItem[]),
          cities: mergeByName(accumulated.cities, (result.cidades || []) as ContextItem[]),
          abilities: mergeByName(accumulated.abilities, (result.habilidades || []) as ContextItem[]),
          creatures: mergeByName(accumulated.creatures, (result.criaturas || []) as ContextItem[]),
        };

        if (result.summary) summaries.push(result.summary);
        if (result.tags) allTags.push(...result.tags);

        // Mark part as processed
        setParts((prev) =>
          prev.map((p) => (p.id === part.id ? { ...p, processed: true, result: accumulated } : p))
        );
      }

      // Dedupe tags
      const uniqueTags = [...new Set(allTags)];
      const combinedSummary = summaries.join("\n\n");

      setMergedContext(accumulated);
      setMergedSummary(combinedSummary);
      setMergedTags(uniqueTags);
    } catch (e) {
      console.error("Absorb error:", e);
      setError(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setIsLoading(false);
      setCurrentPartIndex(null);
    }
  };

  const handleConfirm = () => {
    if (mergedContext) {
      onAbsorb(mergedContext, mergedSummary, mergedTags);
      // Reset state
      setParts([{ id: crypto.randomUUID(), text: "", processed: false }]);
      setMergedContext(null);
      setMergedSummary("");
      setMergedTags([]);
      onOpenChange(false);
    }
  };

  const totalChars = parts.reduce((acc, p) => acc + p.text.length, 0);
  const processedCount = parts.filter((p) => p.processed).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Absorver Lore
          </DialogTitle>
          <DialogDescription>
            Cole o contexto do seu mundo. Para textos muito grandes, divida em partes e processe tudo de uma vez.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 max-h-[50vh]">
          <div className="space-y-4 p-1">
            {parts.map((part, index) => (
              <div key={part.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant={part.processed ? "default" : "secondary"} className="text-xs">
                      Parte {index + 1}
                    </Badge>
                    {part.processed && <span className="text-xs text-green-500">✓ Processada</span>}
                    {isLoading && currentPartIndex === index && (
                      <span className="text-xs text-primary flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Processando...
                      </span>
                    )}
                  </div>
                  {parts.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => removePart(part.id)}
                      disabled={isLoading}
                    >
                      <Trash2 className="w-3 h-3 text-destructive" />
                    </Button>
                  )}
                </div>
                <Textarea
                  value={part.text}
                  onChange={(e) => updatePartText(part.id, e.target.value)}
                  placeholder={`Cole aqui a parte ${index + 1} do seu worldbuilding...`}
                  className="min-h-[150px] bg-background resize-none"
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground">{part.text.length} caracteres</p>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Add part button */}
        <Button variant="outline" onClick={addPart} disabled={isLoading} className="mt-2">
          <Plus className="w-4 h-4 mr-2" />
          Adicionar Parte
        </Button>

        {/* Stats */}
        <div className="flex items-center justify-between text-xs text-muted-foreground py-2 border-t">
          <span>{parts.length} parte(s) • {totalChars} caracteres total</span>
          {processedCount > 0 && <span>{processedCount}/{parts.length} processadas</span>}
        </div>

        {/* Merged results preview */}
        {mergedContext && (
          <div className="p-3 rounded-lg bg-muted/50 border space-y-2">
            <h4 className="text-sm font-medium">Resultado Mesclado:</h4>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="secondary">{mergedContext.characters.length} personagens</Badge>
              <Badge variant="secondary">{mergedContext.locations.length} locais</Badge>
              <Badge variant="secondary">{mergedContext.cities.length} cidades</Badge>
              <Badge variant="secondary">{mergedContext.abilities.length} habilidades</Badge>
              <Badge variant="secondary">{mergedContext.creatures.length} criaturas</Badge>
            </div>
            {mergedTags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {mergedTags.slice(0, 8).map((tag, i) => (
                  <Badge key={i} className="text-xs bg-primary/20 text-primary">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>

          {!mergedContext ? (
            <Button
              onClick={handleAbsorbAll}
              disabled={isLoading || totalChars < 50}
              className="bg-gradient-to-r from-primary to-accent"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processando {currentPartIndex !== null ? `(${currentPartIndex + 1}/${parts.filter(p => p.text.length >= 50).length})` : "..."}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Processar Todas as Partes
                </>
              )}
            </Button>
          ) : (
            <Button onClick={handleConfirm} className="bg-primary">
              <ChevronRight className="w-4 h-4 mr-2" />
              Confirmar e Usar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
