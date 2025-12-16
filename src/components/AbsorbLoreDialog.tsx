import { useState } from "react";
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
import { Loader2, Sparkles } from "lucide-react";
import { StoryContextData, ContextItem } from "@/components/StoryContextSection";

interface AbsorbLoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAbsorb: (context: StoryContextData, summary: string, tags: string[]) => void;
}

const ABSORB_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/absorb-lore`;

export function AbsorbLoreDialog({ open, onOpenChange, onAbsorb }: AbsorbLoreDialogProps) {
  const [loreText, setLoreText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAbsorb = async () => {
    if (!loreText.trim() || loreText.length < 50) {
      setError("Forneça pelo menos 50 caracteres de contexto.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const resp = await fetch(ABSORB_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ loreText }),
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        throw new Error(data.error || "Erro ao processar lore");
      }

      const data = await resp.json();
      
      const context: StoryContextData = {
        characters: (data.personagens || []) as ContextItem[],
        locations: (data.locais || []) as ContextItem[],
        cities: (data.cidades || []) as ContextItem[],
        abilities: (data.habilidades || []) as ContextItem[],
        creatures: (data.criaturas || []) as ContextItem[],
      };

      onAbsorb(context, data.summary || "", data.tags || []);
      setLoreText("");
      onOpenChange(false);
    } catch (e) {
      console.error("Absorb lore error:", e);
      setError(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Absorver Lore
          </DialogTitle>
          <DialogDescription>
            Cole aqui todo o contexto do seu mundo (personagens, cenários, regras, história).
            A IA vai extrair e organizar as informações automaticamente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Textarea
            value={loreText}
            onChange={(e) => setLoreText(e.target.value)}
            placeholder="Cole aqui a descrição do seu mundo, personagens, sistema de magia, história, etc..."
            className="min-h-[300px] bg-background resize-none"
            disabled={isLoading}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{loreText.length} caracteres</span>
            <span>Mínimo: 50 caracteres</span>
          </div>
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            onClick={handleAbsorb}
            disabled={isLoading || loreText.length < 50}
            className="bg-gradient-to-r from-primary to-accent"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Absorver Lore
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
