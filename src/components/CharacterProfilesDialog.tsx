import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, Plus, Trash2, Pencil, Save, X, Sparkles, Sword, Loader2, ChevronDown, TrendingUp, History, RefreshCw, GitBranch } from "lucide-react";
import { PowerEvolutionTree } from "@/components/PowerEvolutionTree";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export interface PowerEvolutionEntry {
  fromLevel: number;
  toLevel: number;
  change: "level_up" | "new_form" | "new_limitation" | "awakening" | "seal" | "mutation";
  description: string;
  timestamp: string;
  chapterContext?: string;
}

export interface PowerForm {
  name: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface CharacterPower {
  name: string;
  type: "offensive" | "defensive" | "support" | "passive" | "special";
  description: string;
  limitations: string;
  cost: string;
  evolution: string;
  level: number;
  currentForm: string;
  forms: PowerForm[];
  evolutionHistory: PowerEvolutionEntry[];
}

export interface CharacterProfile {
  id: string;
  name: string;
  role: "protagonist" | "antagonist" | "supporting" | "mentor" | "rival";
  voiceStyle: string;
  personality: string;
  speechPatterns: string;
  archetype: string;
  archetypeReferences: string;
  backstory: string;
  motivations: string;
  powers: CharacterPower[];
}

interface CharacterProfilesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profiles: CharacterProfile[];
  onChange: (profiles: CharacterProfile[]) => void;
}

const EMPTY_PROFILE: Omit<CharacterProfile, "id"> = {
  name: "",
  role: "supporting",
  voiceStyle: "",
  personality: "",
  speechPatterns: "",
  archetype: "",
  archetypeReferences: "",
  backstory: "",
  motivations: "",
  powers: [],
};

const ROLE_LABELS: Record<string, string> = {
  protagonist: "Protagonista",
  antagonist: "Antagonista",
  supporting: "Coadjuvante",
  mentor: "Mentor",
  rival: "Rival",
};

const POWER_TYPE_LABELS: Record<string, string> = {
  offensive: "Ofensivo",
  defensive: "Defensivo",
  support: "Suporte",
  passive: "Passivo",
  special: "Especial",
};

export const EVOLUTION_CHANGE_LABELS: Record<string, string> = {
  level_up: "Subiu de Nível",
  new_form: "Nova Forma",
  new_limitation: "Nova Limitação",
  awakening: "Despertar",
  seal: "Selado",
  mutation: "Mutação",
};

export const EVOLUTION_CHANGE_COLORS: Record<string, string> = {
  level_up: "text-emerald-400",
  new_form: "text-primary",
  new_limitation: "text-amber-400",
  awakening: "text-yellow-300",
  seal: "text-red-400",
  mutation: "text-purple-400",
};

function PowerEvolutionHistory({ history }: { history: PowerEvolutionEntry[] }) {
  if (!history || history.length === 0) {
    return <p className="text-[11px] text-muted-foreground/60 p-2">Nenhuma evolução registrada.</p>;
  }
  return (
    <div className="space-y-1.5 max-h-[200px] overflow-y-auto p-1">
      {[...history].reverse().map((entry, i) => (
        <div key={i} className="text-[11px] p-2 rounded bg-muted/50 border border-border/50">
          <div className="flex items-center gap-1.5 mb-0.5">
            <Badge variant="outline" className={cn("text-[9px] px-1 py-0", EVOLUTION_CHANGE_COLORS[entry.change])}>
              {EVOLUTION_CHANGE_LABELS[entry.change] || entry.change}
            </Badge>
            <span className="text-muted-foreground">Nv.{entry.fromLevel} → Nv.{entry.toLevel}</span>
            <span className="text-muted-foreground/50 ml-auto text-[9px]">
              {new Date(entry.timestamp).toLocaleDateString("pt-BR")}
            </span>
          </div>
          <p className="text-muted-foreground">{entry.description}</p>
        </div>
      ))}
    </div>
  );
}

function PowerEvolveTrigger({
  power,
  onEvolve,
}: {
  power: CharacterPower;
  onEvolve: (change: PowerEvolutionEntry["change"], description: string, newForm?: PowerForm) => void;
}) {
  const [evolveType, setEvolveType] = useState<PowerEvolutionEntry["change"]>("level_up");
  const [desc, setDesc] = useState("");
  const [newFormName, setNewFormName] = useState("");
  const [newFormDesc, setNewFormDesc] = useState("");

  const handleSubmit = () => {
    if (!desc.trim()) return;
    const newForm = evolveType === "new_form" && newFormName.trim()
      ? { name: newFormName, description: newFormDesc, unlocked: true, unlockedAt: new Date().toISOString() }
      : undefined;
    onEvolve(evolveType, desc, newForm);
    setDesc("");
    setNewFormName("");
    setNewFormDesc("");
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-6 px-2 text-[10px] gap-1 border-primary/30 text-primary">
          <TrendingUp className="w-3 h-3" /> Evoluir
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3 space-y-2" align="end">
        <p className="text-xs font-medium">Evoluir: {power.name} (Nv.{power.level || 1})</p>
        <Select value={evolveType} onValueChange={(v) => setEvolveType(v as any)}>
          <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(EVOLUTION_CHANGE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k} className="text-xs">{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Textarea
          placeholder="O que mudou neste poder?"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          className="text-xs min-h-[40px] resize-none"
          rows={2}
        />
        {evolveType === "new_form" && (
          <div className="space-y-1.5 border-t border-border/50 pt-2">
            <Input
              placeholder="Nome da nova forma"
              value={newFormName}
              onChange={(e) => setNewFormName(e.target.value)}
              className="h-7 text-xs"
            />
            <Input
              placeholder="Descrição da forma"
              value={newFormDesc}
              onChange={(e) => setNewFormDesc(e.target.value)}
              className="h-7 text-xs"
            />
          </div>
        )}
        <Button size="sm" className="w-full text-xs h-7" onClick={handleSubmit} disabled={!desc.trim()}>
          Aplicar Evolução
        </Button>
      </PopoverContent>
    </Popover>
  );
}

export function CharacterProfilesDialog({
  open,
  onOpenChange,
  profiles,
  onChange,
}: CharacterProfilesDialogProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Omit<CharacterProfile, "id">>(EMPTY_PROFILE);
  const [isAdding, setIsAdding] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showArchetype, setShowArchetype] = useState(false);
  const [showPowers, setShowPowers] = useState(false);
  const [regeneratingField, setRegeneratingField] = useState<string | null>(null);
  const [treeOpen, setTreeOpen] = useState<{ power: CharacterPower; charName: string } | null>(null);

  const startEdit = (profile: CharacterProfile) => {
    setEditingId(profile.id);
    setEditForm({ ...profile });
    setIsAdding(false);
    setShowArchetype(!!profile.archetype);
    setShowPowers((profile.powers?.length || 0) > 0);
  };

  const startAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setEditForm({ ...EMPTY_PROFILE, powers: [] });
    setShowArchetype(false);
    setShowPowers(false);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setIsAdding(false);
    setEditForm({ ...EMPTY_PROFILE, powers: [] });
  };

  const saveEdit = () => {
    if (!editForm.name.trim()) return;

    if (isAdding) {
      const newProfile: CharacterProfile = {
        id: crypto.randomUUID(),
        ...editForm,
      };
      onChange([...profiles, newProfile]);
    } else if (editingId) {
      onChange(
        profiles.map((p) =>
          p.id === editingId ? { ...p, ...editForm } : p
        )
      );
    }
    cancelEdit();
  };

  const deleteProfile = (id: string) => {
    onChange(profiles.filter((p) => p.id !== id));
  };

  const handleGenerateArchetype = async () => {
    if (!editForm.name.trim() && !editForm.archetypeReferences.trim()) {
      toast({ variant: "destructive", title: "Preencha nome ou referências" });
      return;
    }
    setIsGenerating(true);
    try {
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/build-archetype`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            characterName: editForm.name,
            references: editForm.archetypeReferences,
            description: editForm.personality,
            role: editForm.role,
          }),
        }
      );
      if (!resp.ok) throw new Error("Erro");
      const data = await resp.json();
      setEditForm((prev) => ({
        ...prev,
        archetype: data.archetype || prev.archetype,
        personality: data.personality || prev.personality,
        voiceStyle: data.voiceStyle || prev.voiceStyle,
        speechPatterns: data.speechPatterns || prev.speechPatterns,
        motivations: data.motivations || prev.motivations,
        backstory: data.backstory_suggestion || prev.backstory,
        powers: data.suggested_powers?.length
          ? data.suggested_powers.map((p: any) => ({
              name: p.name || "", type: p.type || "offensive",
              description: p.description || "", limitations: p.limitations || "",
              cost: p.cost || "", evolution: p.evolution || "",
              level: 1, currentForm: "Base", forms: [{ name: "Base", description: "Forma inicial", unlocked: true }], evolutionHistory: [],
            }))
          : prev.powers,
      }));
      setShowArchetype(true);
      setShowPowers(true);
      toast({ title: "Arquétipo gerado!" });
    } catch {
      toast({ variant: "destructive", title: "Erro ao gerar arquétipo" });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateField = async (field: string) => {
    if (!editForm.name.trim()) {
      toast({ variant: "destructive", title: "Preencha o nome primeiro" });
      return;
    }
    setRegeneratingField(field);
    try {
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/build-archetype`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            characterName: editForm.name,
            references: editForm.archetypeReferences,
            role: editForm.role,
            regenerateField: field,
            currentProfile: editForm,
          }),
        }
      );
      if (!resp.ok) throw new Error("Erro");
      const data = await resp.json();

      if (field === "powers" && data.suggested_powers?.length) {
        setEditForm(prev => ({
          ...prev,
          powers: data.suggested_powers.map((p: any) => ({
            name: p.name || "", type: p.type || "offensive",
            description: p.description || "", limitations: p.limitations || "",
            cost: p.cost || "", evolution: p.evolution || "",
            level: 1, currentForm: "Base",
            forms: [{ name: "Base", description: "Forma inicial", unlocked: true }],
            evolutionHistory: [],
          })),
        }));
      } else if (field === "backstory" && data.backstory_suggestion) {
        setEditForm(prev => ({ ...prev, backstory: data.backstory_suggestion }));
      } else if (data[field]) {
        setEditForm(prev => ({ ...prev, [field]: data[field] }));
      }

      const fieldLabels: Record<string, string> = {
        archetype: "Arquétipo", personality: "Personalidade", voiceStyle: "Estilo de voz",
        speechPatterns: "Padrões de fala", motivations: "Motivações", backstory: "Backstory", powers: "Poderes",
      };
      toast({ title: `${fieldLabels[field] || field} regenerado!` });
    } catch {
      toast({ variant: "destructive", title: "Erro ao regenerar campo" });
    } finally {
      setRegeneratingField(null);
    }
  };

  const addPower = () => {
    setEditForm((prev) => ({
      ...prev,
      powers: [...(prev.powers || []), {
        name: "", type: "offensive" as const, description: "", limitations: "", cost: "", evolution: "",
        level: 1, currentForm: "Base", forms: [{ name: "Base", description: "Forma inicial", unlocked: true }], evolutionHistory: [],
      }],
    }));
    setShowPowers(true);
  };

  const updatePower = (index: number, field: keyof CharacterPower, value: string) => {
    setEditForm((prev) => {
      const powers = [...(prev.powers || [])];
      powers[index] = { ...powers[index], [field]: value };
      return { ...prev, powers };
    });
  };

  const removePower = (index: number) => {
    setEditForm((prev) => ({
      ...prev,
      powers: (prev.powers || []).filter((_, i) => i !== index),
    }));
  };

  const handleEvolvePower = (index: number, change: PowerEvolutionEntry["change"], description: string, newForm?: PowerForm) => {
    setEditForm((prev) => {
      const powers = [...(prev.powers || [])];
      const power = { ...powers[index] };
      const currentLevel = power.level || 1;
      const newLevel = change === "seal" ? Math.max(1, currentLevel - 1) : currentLevel + 1;

      const entry: PowerEvolutionEntry = {
        fromLevel: currentLevel,
        toLevel: newLevel,
        change,
        description,
        timestamp: new Date().toISOString(),
      };

      power.level = newLevel;
      power.evolutionHistory = [...(power.evolutionHistory || []), entry];

      if (newForm) {
        power.forms = [...(power.forms || []), newForm];
        power.currentForm = newForm.name;
      }

      if (change === "new_limitation") {
        power.limitations = power.limitations
          ? `${power.limitations}; ${description}`
          : description;
      }

      powers[index] = power;
      return { ...prev, powers };
    });
    toast({ title: "Poder evoluído!", description: `${EVOLUTION_CHANGE_LABELS[change]}` });
  };

  const renderEditForm = () => (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-xs">Nome *</Label>
          <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} placeholder="Ex: Sylas" />
        </div>
        <div>
          <Label className="text-xs">Papel</Label>
          <Select value={editForm.role} onValueChange={(v) => setEditForm({ ...editForm, role: v as CharacterProfile["role"] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(ROLE_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label className="text-xs">Referências (personagens conhecidos)</Label>
        <Input
          value={editForm.archetypeReferences}
          onChange={(e) => setEditForm({ ...editForm, archetypeReferences: e.target.value })}
          placeholder="Ex: Sukuna, Gojo Satoru"
        />
      </div>

      <Button
        onClick={handleGenerateArchetype}
        disabled={isGenerating}
        variant="outline"
        size="sm"
        className="w-full gap-2 border-primary/30 text-primary"
      >
        {isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
        {isGenerating ? "Gerando..." : "Gerar Arquétipo com IA"}
      </Button>

      {/* Collapsible Archetype */}
      <Collapsible open={showArchetype} onOpenChange={setShowArchetype}>
        <CollapsibleTrigger className="flex items-center gap-2 w-full text-xs font-medium text-primary hover:underline">
          <ChevronDown className={cn("w-3 h-3 transition-transform", showArchetype && "rotate-180")} />
          Arquétipo & Personalidade
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-2 mt-2">
          <div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">Arquétipo</Label>
              <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[10px] gap-1 text-muted-foreground hover:text-primary" onClick={() => handleRegenerateField("archetype")} disabled={regeneratingField !== null}>
                {regeneratingField === "archetype" ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                Regenerar
              </Button>
            </div>
            <Textarea value={editForm.archetype} onChange={(e) => setEditForm({ ...editForm, archetype: e.target.value })} rows={3} placeholder="Descrição do arquétipo..." />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">Personalidade</Label>
                <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[10px] gap-1 text-muted-foreground hover:text-primary" onClick={() => handleRegenerateField("personality")} disabled={regeneratingField !== null}>
                  {regeneratingField === "personality" ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                </Button>
              </div>
              <Input value={editForm.personality} onChange={(e) => setEditForm({ ...editForm, personality: e.target.value })} />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">Estilo de Fala</Label>
                <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[10px] gap-1 text-muted-foreground hover:text-primary" onClick={() => handleRegenerateField("voiceStyle")} disabled={regeneratingField !== null}>
                  {regeneratingField === "voiceStyle" ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                </Button>
              </div>
              <Input value={editForm.voiceStyle} onChange={(e) => setEditForm({ ...editForm, voiceStyle: e.target.value })} />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">Padrões de Fala</Label>
              <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[10px] gap-1 text-muted-foreground hover:text-primary" onClick={() => handleRegenerateField("speechPatterns")} disabled={regeneratingField !== null}>
                {regeneratingField === "speechPatterns" ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
              </Button>
            </div>
            <Input value={editForm.speechPatterns} onChange={(e) => setEditForm({ ...editForm, speechPatterns: e.target.value })} />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">Motivações</Label>
              <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[10px] gap-1 text-muted-foreground hover:text-primary" onClick={() => handleRegenerateField("motivations")} disabled={regeneratingField !== null}>
                {regeneratingField === "motivations" ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
              </Button>
            </div>
            <Textarea value={editForm.motivations} onChange={(e) => setEditForm({ ...editForm, motivations: e.target.value })} rows={2} />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">Backstory</Label>
              <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[10px] gap-1 text-muted-foreground hover:text-primary" onClick={() => handleRegenerateField("backstory")} disabled={regeneratingField !== null}>
                {regeneratingField === "backstory" ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
              </Button>
            </div>
            <Textarea value={editForm.backstory} onChange={(e) => setEditForm({ ...editForm, backstory: e.target.value })} rows={2} />
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Collapsible Powers */}
      <Collapsible open={showPowers} onOpenChange={setShowPowers}>
        <div className="flex items-center gap-2 w-full">
          <CollapsibleTrigger className="flex items-center gap-2 flex-1 text-xs font-medium text-yellow-400 hover:underline">
            <Sword className="w-3 h-3" />
            <ChevronDown className={cn("w-3 h-3 transition-transform", showPowers && "rotate-180")} />
            Poderes & Habilidades ({editForm.powers?.length || 0})
          </CollapsibleTrigger>
          {(editForm.powers?.length || 0) > 0 && (
            <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[10px] gap-1 text-muted-foreground hover:text-primary" onClick={() => handleRegenerateField("powers")} disabled={regeneratingField !== null}>
              {regeneratingField === "powers" ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
              Regenerar todos
            </Button>
          )}
        </div>
        <CollapsibleContent className="space-y-2 mt-2">
          {(editForm.powers || []).map((power, i) => (
            <div key={i} className="border border-border rounded p-2 space-y-2 bg-muted/30">
              <div className="flex gap-2 items-center">
                <Input value={power.name} onChange={(e) => updatePower(i, "name", e.target.value)} placeholder="Nome" className="flex-1" />
                <Select value={power.type} onValueChange={(v) => updatePower(i, "type", v)}>
                  <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(POWER_TYPE_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-primary shrink-0">
                  Nv.{power.level || 1}
                </Badge>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removePower(i)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>

              {/* Current form & forms list */}
              {(power.forms?.length || 0) > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] text-muted-foreground">Forma:</span>
                  {(power.forms || []).filter(f => f.unlocked).map((form, fi) => (
                    <Badge
                      key={fi}
                      variant={form.name === (power.currentForm || "Base") ? "default" : "outline"}
                      className={cn(
                        "text-[10px] px-1.5 py-0 cursor-pointer",
                        form.name === (power.currentForm || "Base") && "bg-primary/20 text-primary"
                      )}
                      onClick={() => {
                        setEditForm(prev => {
                          const powers = [...(prev.powers || [])];
                          powers[i] = { ...powers[i], currentForm: form.name };
                          return { ...prev, powers };
                        });
                      }}
                    >
                      {form.name}
                    </Badge>
                  ))}
                  {(power.forms || []).filter(f => !f.unlocked).length > 0 && (
                    <span className="text-[9px] text-muted-foreground/50">
                      +{(power.forms || []).filter(f => !f.unlocked).length} bloqueada(s)
                    </span>
                  )}
                </div>
              )}

              <Textarea value={power.description} onChange={(e) => updatePower(i, "description", e.target.value)} placeholder="Descrição" rows={2} />
              <div className="grid grid-cols-3 gap-2">
                <Input value={power.limitations} onChange={(e) => updatePower(i, "limitations", e.target.value)} placeholder="Limitações" />
                <Input value={power.cost} onChange={(e) => updatePower(i, "cost", e.target.value)} placeholder="Custo" />
                <Input value={power.evolution} onChange={(e) => updatePower(i, "evolution", e.target.value)} placeholder="Potencial" />
              </div>

              {/* Evolution controls */}
              <div className="flex items-center gap-2 pt-1 border-t border-border/30">
                <PowerEvolveTrigger
                  power={power}
                  onEvolve={(change, desc, newForm) => handleEvolvePower(i, change, desc, newForm)}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-[10px] gap-1 text-primary/70 hover:text-primary"
                  onClick={() => setTreeOpen({ power, charName: editForm.name })}
                >
                  <GitBranch className="w-3 h-3" />
                  Árvore
                </Button>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] gap-1 text-muted-foreground">
                      <History className="w-3 h-3" />
                      Histórico ({(power.evolutionHistory || []).length})
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-72 p-2" align="end">
                    <p className="text-xs font-medium mb-1">{power.name} — Histórico de Evolução</p>
                    <PowerEvolutionHistory history={power.evolutionHistory || []} />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          ))}
          <Button variant="ghost" size="sm" onClick={addPower} className="w-full text-xs">
            <Plus className="w-3 h-3 mr-1" /> Adicionar Poder
          </Button>
        </CollapsibleContent>
      </Collapsible>

      <div className="flex gap-2 justify-end">
        <Button variant="ghost" size="sm" onClick={cancelEdit}>
          <X className="w-4 h-4 mr-1" /> Cancelar
        </Button>
        <Button size="sm" onClick={saveEdit} disabled={!editForm.name.trim()}>
          <Save className="w-4 h-4 mr-1" /> {isAdding ? "Adicionar" : "Salvar"}
        </Button>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Perfis de Personagens
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          Defina arquétipos, personalidades e poderes. A IA usará esses perfis para criar interações consistentes.
        </p>

        <ScrollArea className="flex-1 py-4">
          <div className="space-y-4 pr-4">
            {profiles.map((profile) => (
              <div
                key={profile.id}
                className={cn(
                  "p-4 rounded-lg border transition-colors",
                  editingId === profile.id ? "border-primary bg-primary/5" : "bg-muted/30"
                )}
              >
                {editingId === profile.id ? renderEditForm() : (
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">{profile.name}</h4>
                        <Badge variant="outline" className="text-xs">{ROLE_LABELS[profile.role] || profile.role}</Badge>
                      </div>
                      {profile.archetypeReferences && (
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium">Refs:</span> {profile.archetypeReferences}
                        </p>
                      )}
                      {profile.archetype && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          <span className="font-medium">Arquétipo:</span> {profile.archetype}
                        </p>
                      )}
                      {profile.personality && (
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium">Personalidade:</span> {profile.personality}
                        </p>
                      )}
                      {profile.powers?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {profile.powers.map((p, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="text-xs gap-1 cursor-pointer hover:bg-secondary/80"
                              onClick={() => setTreeOpen({ power: p, charName: profile.name })}
                            >
                              <Sword className="w-3 h-3" />
                              {p.name}
                              <span className="text-primary font-semibold">Nv.{p.level || 1}</span>
                              {(p.evolutionHistory?.length || 0) > 0 && (
                                <TrendingUp className="w-3 h-3 text-emerald-400" />
                              )}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startEdit(profile)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteProfile(profile.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {isAdding && (
              <div className="p-4 rounded-lg border border-primary bg-primary/5">
                {renderEditForm()}
              </div>
            )}

            {profiles.length === 0 && !isAdding && (
              <div className="text-center py-8 text-muted-foreground">
                <User className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhum perfil de personagem definido.</p>
                <p className="text-xs">Adicione perfis com arquétipos para interações mais ricas.</p>
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter>
          {!isAdding && !editingId && (
            <Button onClick={startAdd} className="gap-1">
              <Plus className="w-4 h-4" />
              Adicionar Personagem
            </Button>
          )}
        </DialogFooter>
      </DialogContent>

      {treeOpen && (
        <PowerEvolutionTree
          open={!!treeOpen}
          onOpenChange={(v) => !v && setTreeOpen(null)}
          power={treeOpen.power}
          characterName={treeOpen.charName}
        />
      )}
    </Dialog>
  );
}
