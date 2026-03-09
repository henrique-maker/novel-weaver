import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Sparkles, UserPlus, X, Check, Link2, ArrowRight, RefreshCw, Pencil, Save, TrendingUp, Zap } from "lucide-react";
import { CharacterProfile } from "@/components/CharacterProfilesDialog";
import { EVOLUTION_CHANGE_LABELS, EVOLUTION_CHANGE_COLORS } from "@/components/CharacterProfilesDialog";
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

export interface SuggestedPowerEvolution {
  characterName: string;
  powerName: string;
  change: "level_up" | "new_form" | "new_limitation" | "awakening" | "seal" | "mutation";
  description: string;
  newFormName?: string;
  newFormDescription?: string;
  confidence: "high" | "medium" | "low";
}

interface NewCharacterDetectorProps {
  detectedCharacters: DetectedCharacter[];
  suggestedRelationships: SuggestedRelationship[];
  suggestedEvolutions: SuggestedEvolution[];
  suggestedPowerEvolutions: SuggestedPowerEvolution[];
  pendingProfile: CharacterProfile | null;
  isMobile?: boolean;
  onDismiss: () => void;
  onGenerateArchetype: (character: DetectedCharacter) => void;
  onDismissCharacter: (name: string) => void;
  onAcceptRelationship: (rel: SuggestedRelationship) => void;
  onDismissRelationship: (index: number) => void;
  onAcceptEvolution: (ev: SuggestedEvolution) => void;
  onDismissEvolution: (index: number) => void;
  onAcceptPowerEvolution: (pe: SuggestedPowerEvolution) => void;
  onDismissPowerEvolution: (index: number) => void;
  onSaveProfile: (profile: CharacterProfile) => void;
  onDiscardProfile: () => void;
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

function ProfilePreview({
  profile,
  onSave,
  onDiscard,
}: {
  profile: CharacterProfile;
  onSave: (p: CharacterProfile) => void;
  onDiscard: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CharacterProfile>(profile);

  const updateField = (field: keyof CharacterProfile, value: string) => {
    setDraft(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="mt-2 rounded-lg border border-primary/30 bg-primary/5 p-3 animate-in fade-in slide-in-from-top-2 duration-300">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Arquétipo gerado: {profile.name}</span>
          <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0", ROLE_COLORS[profile.role])}>
            {ROLE_LABELS[profile.role] || profile.role}
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs gap-1"
          onClick={() => setEditing(!editing)}
        >
          <Pencil className="w-3 h-3" />
          {editing ? "Fechar editor" : "Editar"}
        </Button>
      </div>

      {editing ? (
        <ScrollArea className="max-h-[300px]">
          <div className="space-y-2 pr-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-[11px] text-muted-foreground">Arquétipo</Label>
                <Input
                  value={draft.archetype}
                  onChange={(e) => updateField("archetype", e.target.value)}
                  className="h-7 text-xs"
                />
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground">Estilo de voz</Label>
                <Input
                  value={draft.voiceStyle}
                  onChange={(e) => updateField("voiceStyle", e.target.value)}
                  className="h-7 text-xs"
                />
              </div>
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">Personalidade</Label>
              <Textarea
                value={draft.personality}
                onChange={(e) => updateField("personality", e.target.value)}
                className="text-xs min-h-[50px] resize-none"
                rows={2}
              />
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">Padrões de fala</Label>
              <Input
                value={draft.speechPatterns}
                onChange={(e) => updateField("speechPatterns", e.target.value)}
                className="h-7 text-xs"
              />
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">Motivações</Label>
              <Textarea
                value={draft.motivations}
                onChange={(e) => updateField("motivations", e.target.value)}
                className="text-xs min-h-[50px] resize-none"
                rows={2}
              />
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">Backstory</Label>
              <Textarea
                value={draft.backstory}
                onChange={(e) => updateField("backstory", e.target.value)}
                className="text-xs min-h-[50px] resize-none"
                rows={2}
              />
            </div>
            {draft.powers.length > 0 && (
              <div>
                <Label className="text-[11px] text-muted-foreground">Poderes ({draft.powers.length})</Label>
                <div className="space-y-1 mt-1">
                  {draft.powers.map((p, idx) => (
                    <div key={idx} className="text-[11px] p-1.5 rounded bg-background/50 border border-border/50">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted-foreground"> — {p.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      ) : (
        <div className="space-y-1 text-xs">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            <p><span className="text-muted-foreground">Arquétipo:</span> {profile.archetype}</p>
            <p><span className="text-muted-foreground">Voz:</span> {profile.voiceStyle}</p>
          </div>
          <p><span className="text-muted-foreground">Personalidade:</span> {profile.personality}</p>
          {profile.motivations && (
            <p className="line-clamp-1"><span className="text-muted-foreground">Motivações:</span> {profile.motivations}</p>
          )}
          {profile.backstory && (
            <p className="line-clamp-1"><span className="text-muted-foreground">Backstory:</span> {profile.backstory}</p>
          )}
          {profile.powers.length > 0 && (
            <p className="text-muted-foreground">
              {profile.powers.length} poder(es): {profile.powers.map(p => p.name).join(", ")}
            </p>
          )}
        </div>
      )}

      <div className="flex gap-2 justify-end mt-3 pt-2 border-t border-border/30">
        <Button variant="ghost" size="sm" className="text-xs h-7 px-3" onClick={onDiscard}>
          Descartar
        </Button>
        <Button
          size="sm"
          className="text-xs h-7 px-3 gap-1"
          onClick={() => onSave(editing ? draft : profile)}
        >
          <Save className="w-3 h-3" />
          Salvar perfil
        </Button>
      </div>
    </div>
  );
}

export function NewCharacterDetector({
  detectedCharacters,
  suggestedRelationships,
  suggestedEvolutions,
  suggestedPowerEvolutions,
  pendingProfile,
  isMobile,
  onDismiss,
  onGenerateArchetype,
  onDismissCharacter,
  onAcceptRelationship,
  onDismissRelationship,
  onAcceptEvolution,
  onDismissEvolution,
  onAcceptPowerEvolution,
  onDismissPowerEvolution,
  onSaveProfile,
  onDiscardProfile,
  generatingFor,
}: NewCharacterDetectorProps) {
  const hasContent = detectedCharacters.length > 0 || suggestedRelationships.length > 0 || suggestedEvolutions.length > 0 || suggestedPowerEvolutions.length > 0 || pendingProfile !== null;
  if (!hasContent) return null;

  const totalItems = detectedCharacters.length + suggestedRelationships.length + suggestedEvolutions.length + suggestedPowerEvolutions.length;

  return (
    <div
      className={cn(
        "animate-in fade-in slide-in-from-bottom-2 duration-300",
        isMobile
          ? "fixed left-2 right-2 bottom-28 z-50"
          : "mx-auto max-w-3xl mb-4",
      )}
    >
      <div
        className={cn(
          "rounded-lg border border-primary/20 bg-primary/5",
          isMobile ? "shadow-xl" : "p-4",
        )}
      >
        <div className={cn("flex items-center justify-between", isMobile ? "p-3 border-b border-border/40" : "mb-3")}> 
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">
              {pendingProfile
                ? `Preview do arquétipo de ${pendingProfile.name}`
                : `${totalItems} detecção(ões) na narrativa`}
            </span>
          </div>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onDismiss}>
            <X className="w-3 h-3" />
          </Button>
        </div>

        <ScrollArea className={cn(isMobile ? "max-h-[60vh]" : "")}> 
          <div className={cn(isMobile ? "p-3" : "")}> 

        {/* Pending profile preview */}
        {pendingProfile && (
          <ProfilePreview
            profile={pendingProfile}
            onSave={onSaveProfile}
            onDiscard={onDiscardProfile}
          />
        )}

        {/* New characters (hide when reviewing a profile) */}
        {!pendingProfile && detectedCharacters.length > 0 && (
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
        {!pendingProfile && suggestedRelationships.length > 0 && (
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
        {!pendingProfile && suggestedEvolutions.length > 0 && (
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

        {/* Suggested power evolutions */}
        {!pendingProfile && suggestedPowerEvolutions.length > 0 && (
          <>
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-3.5 h-3.5 text-yellow-400" />
              <span className="text-xs font-medium text-muted-foreground">Evoluções de poderes detectadas</span>
            </div>
            <div className="space-y-1.5">
              {suggestedPowerEvolutions.map((pe, idx) => (
                <div
                  key={`pe-${pe.characterName}-${pe.powerName}-${idx}`}
                  className="flex items-center gap-2 p-2 rounded-md bg-background/50 border border-yellow-500/20"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                      <span className="text-xs font-medium">{pe.characterName}</span>
                      <span className="text-[10px] text-muted-foreground">→</span>
                      <span className="text-xs font-medium">{pe.powerName}</span>
                      <Badge
                        variant="outline"
                        className={cn("text-[10px] px-1.5 py-0", EVOLUTION_CHANGE_COLORS[pe.change] || "text-primary")}
                      >
                        {EVOLUTION_CHANGE_LABELS[pe.change] || pe.change}
                      </Badge>
                      {pe.newFormName && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-primary">
                          {pe.newFormName}
                        </Badge>
                      )}
                      {pe.confidence && pe.confidence !== "high" && (
                        <span className="text-[10px] text-muted-foreground/60">
                          ({CONFIDENCE_LABELS[pe.confidence]})
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-1">{pe.description}</p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 w-6 p-0 border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10"
                      onClick={() => onAcceptPowerEvolution(pe)}
                      title="Aplicar evolução"
                    >
                      <Check className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0 text-muted-foreground"
                      onClick={() => onDismissPowerEvolution(idx)}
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
        </ScrollArea>
      </div>
    </div>
  );
}
