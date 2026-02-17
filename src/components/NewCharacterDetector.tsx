import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Sparkles, UserPlus, X, Check } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CharacterProfile } from "@/components/CharacterProfilesDialog";
import { cn } from "@/lib/utils";

interface DetectedCharacter {
  name: string;
  apparent_role: "protagonist" | "antagonist" | "supporting" | "mentor" | "rival";
  brief_description: string;
  first_mention_context: string;
}

interface NewCharacterDetectorProps {
  detectedCharacters: DetectedCharacter[];
  onDismiss: () => void;
  onGenerateArchetype: (character: DetectedCharacter) => void;
  onDismissCharacter: (name: string) => void;
  generatingFor: string | null;
}

const ROLE_LABELS: Record<string, string> = {
  protagonist: "Protagonista",
  antagonist: "Antagonista",
  supporting: "Coadjuvante",
  mentor: "Mentor",
  rival: "Rival",
};

const ROLE_COLORS: Record<string, string> = {
  protagonist: "bg-primary/10 text-primary border-primary/30",
  antagonist: "bg-destructive/10 text-destructive border-destructive/30",
  supporting: "bg-muted text-muted-foreground border-border",
  mentor: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  rival: "bg-amber-500/10 text-amber-400 border-amber-500/30",
};

export function NewCharacterDetector({
  detectedCharacters,
  onDismiss,
  onGenerateArchetype,
  onDismissCharacter,
  generatingFor,
}: NewCharacterDetectorProps) {
  if (detectedCharacters.length === 0) return null;

  return (
    <div className="mx-auto max-w-3xl mb-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">
              {detectedCharacters.length === 1
                ? "Novo personagem detectado!"
                : `${detectedCharacters.length} novos personagens detectados!`}
            </span>
          </div>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onDismiss}>
            <X className="w-3 h-3" />
          </Button>
        </div>

        <p className="text-xs text-muted-foreground mb-3">
          Esses personagens apareceram no texto mas não têm perfil. Gere um arquétipo para torná-los consistentes.
        </p>

        <div className="space-y-2">
          {detectedCharacters.map((char) => (
            <div
              key={char.name}
              className="flex items-center gap-3 p-2 rounded-md bg-background/50 border border-border/50"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-medium text-sm truncate">{char.name}</span>
                  <Badge
                    variant="outline"
                    className={cn("text-[10px] px-1.5 py-0", ROLE_COLORS[char.apparent_role])}
                  >
                    {ROLE_LABELS[char.apparent_role] || char.apparent_role}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {char.brief_description}
                </p>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs gap-1 border-primary/30 text-primary hover:bg-primary/10"
                  onClick={() => onGenerateArchetype(char)}
                  disabled={generatingFor !== null}
                >
                  {generatingFor === char.name ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  {generatingFor === char.name ? "Gerando..." : "Gerar Arquétipo"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0 text-muted-foreground"
                  onClick={() => onDismissCharacter(char.name)}
                  disabled={generatingFor !== null}
                  title="Ignorar"
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
