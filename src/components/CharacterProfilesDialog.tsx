import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, Plus, Trash2, Pencil, Save, X, Sparkles, Sword, Loader2, ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export interface CharacterPower {
  name: string;
  type: "offensive" | "defensive" | "support" | "passive" | "special";
  description: string;
  limitations: string;
  cost: string;
  evolution: string;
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

  const addPower = () => {
    setEditForm((prev) => ({
      ...prev,
      powers: [...(prev.powers || []), { name: "", type: "offensive" as const, description: "", limitations: "", cost: "", evolution: "" }],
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
            <Label className="text-xs">Arquétipo</Label>
            <Textarea value={editForm.archetype} onChange={(e) => setEditForm({ ...editForm, archetype: e.target.value })} rows={3} placeholder="Descrição do arquétipo..." />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Personalidade</Label>
              <Input value={editForm.personality} onChange={(e) => setEditForm({ ...editForm, personality: e.target.value })} />
            </div>
            <div>
              <Label className="text-xs">Estilo de Fala</Label>
              <Input value={editForm.voiceStyle} onChange={(e) => setEditForm({ ...editForm, voiceStyle: e.target.value })} />
            </div>
          </div>
          <div>
            <Label className="text-xs">Padrões de Fala</Label>
            <Input value={editForm.speechPatterns} onChange={(e) => setEditForm({ ...editForm, speechPatterns: e.target.value })} />
          </div>
          <div>
            <Label className="text-xs">Motivações</Label>
            <Textarea value={editForm.motivations} onChange={(e) => setEditForm({ ...editForm, motivations: e.target.value })} rows={2} />
          </div>
          <div>
            <Label className="text-xs">Backstory</Label>
            <Textarea value={editForm.backstory} onChange={(e) => setEditForm({ ...editForm, backstory: e.target.value })} rows={2} />
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Collapsible Powers */}
      <Collapsible open={showPowers} onOpenChange={setShowPowers}>
        <CollapsibleTrigger className="flex items-center gap-2 w-full text-xs font-medium text-yellow-400 hover:underline">
          <Sword className="w-3 h-3" />
          <ChevronDown className={cn("w-3 h-3 transition-transform", showPowers && "rotate-180")} />
          Poderes & Habilidades ({editForm.powers?.length || 0})
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-2 mt-2">
          {(editForm.powers || []).map((power, i) => (
            <div key={i} className="border border-border rounded p-2 space-y-2 bg-muted/30">
              <div className="flex gap-2">
                <Input value={power.name} onChange={(e) => updatePower(i, "name", e.target.value)} placeholder="Nome" className="flex-1" />
                <Select value={power.type} onValueChange={(v) => updatePower(i, "type", v)}>
                  <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(POWER_TYPE_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removePower(i)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
              <Textarea value={power.description} onChange={(e) => updatePower(i, "description", e.target.value)} placeholder="Descrição" rows={2} />
              <div className="grid grid-cols-3 gap-2">
                <Input value={power.limitations} onChange={(e) => updatePower(i, "limitations", e.target.value)} placeholder="Limitações" />
                <Input value={power.cost} onChange={(e) => updatePower(i, "cost", e.target.value)} placeholder="Custo" />
                <Input value={power.evolution} onChange={(e) => updatePower(i, "evolution", e.target.value)} placeholder="Evolução" />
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
                            <Badge key={i} variant="secondary" className="text-xs">
                              <Sword className="w-3 h-3 mr-1" />{p.name}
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
    </Dialog>
  );
}
