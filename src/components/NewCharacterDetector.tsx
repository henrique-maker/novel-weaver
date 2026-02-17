import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Sparkles, UserPlus, X, Check, Link2, ArrowRight, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface DetectedCharacter {
  name: string;
  apparent_role: "protagonist" | "antagonist" | "supporting" | "mentor" | "rival";
  brief_description: string;
  first_mention_context: string;
}

export interface SuggestedRelationship {
  from: string;
  to: string;
  type: "ally" | "rival" | "mentor" | "student" | "enemy" | "lover" | "family" | "neutral";
  description: string;
  confidence: "high" | "medium" | "low";
}

export interface SuggestedEvolution {
  from: string;
  to: string;
  currentType: string;
  newType: string;
  reason: string;
  confidence: "high" | "medium" | "low";
}

interface NewCharacterDetectorProps {
  detectedCharacters: DetectedCharacter[];
  suggestedRelationships: SuggestedRelationship[];
  suggestedEvolutions: SuggestedEvolution[];
  onDismiss: () => void;
  onGenerateArchetype: (character: DetectedCharacter) => void;
  onDismissCharacter: (name: string) => void;
  onAcceptRelationship: (rel: SuggestedRelationship) => void;
  onDismissRelationship: (index: number) => void;
  onAcceptEvolution: (ev: SuggestedEvolution) => void;
  onDismissEvolution: (index: number) => void;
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

const REL_TYPE_LABELS: Record<string, string> = {
  ally: "Aliado",
  rival: "Rival",
  mentor: "Mentor",
  student: "Aluno",
  enemy: "Inimigo",
  lover: "Amante",
  family: "Família",
  neutral: "Neutro",
};

const REL_TYPE_COLORS: Record<string, string> = {
  ally: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  rival: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  mentor: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  student: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
  enemy: "bg-destructive/10 text-destructive border-destructive/30",
  lover: "bg-pink-500/10 text-pink-400 border-pink-500/30",
  family: "bg-purple-500/10 text-purple-400 border-purple-500/30",
  neutral: "bg-muted text-muted-foreground border-border",
};

const CONFIDENCE_LABELS: Record<string, string> = {
  high: "Alta",
  medium: "Média",
  low: "Baixa",
};

export function NewCharacterDetector({
  detectedCharacters,
  suggestedRelationships,
  suggestedEvolutions,
  onDismiss,
  onGenerateArchetype,
  onDismissCharacter,
  onAcceptRelationship,
  onDismissRelationship,
  onAcceptEvolution,
  onDismissEvolution,
  generatingFor,
}: NewCharacterDetectorProps) {
  const hasContent = detectedCharacters.length > 0 || suggestedRelationships.length > 0 || suggestedEvolutions.length > 0;
  if (!hasContent) return null;

  const totalItems = detectedCharacters.length + suggestedRelationships.length + suggestedEvolutions.length;

  return (
    <div className="mx-auto max-w-3xl mb-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">
              {totalItems} detecção(ões) na narrativa
            </span>
          </div>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onDismiss}>
            <X className="w-3 h-3" />
          </Button>
        </div>

        {/* New characters */}
        {detectedCharacters.length > 0 && (
          <>
            <p className="text-xs text-muted-foreground mb-2">
              Novos personagens sem perfil:
            </p>
            <div className="space-y-2 mb-3">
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
          </>
        )}

        {/* Suggested relationships */}
        {suggestedRelationships.length > 0 && (
          <>
            <div className="flex items-center gap-2 mb-2">
              <Link2 className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Relacionamentos sugeridos</span>
            </div>
            <div className="space-y-1.5 mb-3">
              {suggestedRelationships.map((rel, idx) => (
                <div
                  key={`rel-${rel.from}-${rel.to}-${idx}`}
                  className="flex items-center gap-2 p-2 rounded-md bg-background/50 border border-border/50"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                      <span className="text-xs font-medium">{rel.from}</span>
                      <ArrowRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                      <span className="text-xs font-medium">{rel.to}</span>
                      <Badge
                        variant="outline"
                        className={cn("text-[10px] px-1.5 py-0", REL_TYPE_COLORS[rel.type])}
                      >
                        {REL_TYPE_LABELS[rel.type] || rel.type}
                      </Badge>
                      {rel.confidence && rel.confidence !== "high" && (
                        <span className="text-[10px] text-muted-foreground/60">
                          ({CONFIDENCE_LABELS[rel.confidence]})
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-1">{rel.description}</p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 w-6 p-0 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                      onClick={() => onAcceptRelationship(rel)}
                      title="Aceitar"
                    >
                      <Check className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0 text-muted-foreground"
                      onClick={() => onDismissRelationship(idx)}
                      title="Ignorar"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Suggested evolutions */}
        {suggestedEvolutions.length > 0 && (
          <>
            <div className="flex items-center gap-2 mb-2">
              <RefreshCw className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Evoluções de relacionamento detectadas</span>
            </div>
            <div className="space-y-1.5">
              {suggestedEvolutions.map((ev, idx) => (
                <div
                  key={`evo-${ev.from}-${ev.to}-${idx}`}
                  className="flex items-center gap-2 p-2 rounded-md bg-background/50 border border-amber-500/20"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                      <span className="text-xs font-medium">{ev.from}</span>
                      <span className="text-[10px] text-muted-foreground">↔</span>
                      <span className="text-xs font-medium">{ev.to}</span>
                      <Badge
                        variant="outline"
                        className={cn("text-[10px] px-1.5 py-0", REL_TYPE_COLORS[ev.currentType] || "bg-muted text-muted-foreground border-border")}
                      >
                        {REL_TYPE_LABELS[ev.currentType] || ev.currentType}
                      </Badge>
                      <ArrowRight className="w-3 h-3 text-amber-400 flex-shrink-0" />
                      <Badge
                        variant="outline"
                        className={cn("text-[10px] px-1.5 py-0", REL_TYPE_COLORS[ev.newType] || "bg-muted text-muted-foreground border-border")}
                      >
                        {REL_TYPE_LABELS[ev.newType] || ev.newType}
                      </Badge>
                      {ev.confidence && ev.confidence !== "high" && (
                        <span className="text-[10px] text-muted-foreground/60">
                          ({CONFIDENCE_LABELS[ev.confidence]})
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-1">{ev.reason}</p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 w-6 p-0 border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                      onClick={() => onAcceptEvolution(ev)}
                      title="Aplicar evolução"
                    >
                      <Check className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0 text-muted-foreground"
                      onClick={() => onDismissEvolution(idx)}
                      title="Ignorar"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
