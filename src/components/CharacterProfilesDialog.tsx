import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { User, Plus, Trash2, Pencil, Save, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CharacterProfile {
  id: string;
  name: string;
  voiceStyle: string;
  personality: string;
  speechPatterns: string;
}

interface CharacterProfilesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profiles: CharacterProfile[];
  onChange: (profiles: CharacterProfile[]) => void;
}

const EMPTY_PROFILE: Omit<CharacterProfile, "id"> = {
  name: "",
  voiceStyle: "",
  personality: "",
  speechPatterns: "",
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

  const startEdit = (profile: CharacterProfile) => {
    setEditingId(profile.id);
    setEditForm({
      name: profile.name,
      voiceStyle: profile.voiceStyle,
      personality: profile.personality,
      speechPatterns: profile.speechPatterns,
    });
    setIsAdding(false);
  };

  const startAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setEditForm(EMPTY_PROFILE);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setIsAdding(false);
    setEditForm(EMPTY_PROFILE);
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Perfis de Voz dos Personagens
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          Defina como cada personagem fala. A IA usará esses perfis para criar diálogos únicos.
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
                {editingId === profile.id ? (
                  <div className="space-y-3">
                    <div>
                      <Label className="text-xs">Nome do Personagem</Label>
                      <Input
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder="Ex: Sylas"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Estilo de Fala</Label>
                      <Input
                        value={editForm.voiceStyle}
                        onChange={(e) => setEditForm({ ...editForm, voiceStyle: e.target.value })}
                        placeholder="Ex: Formal, sarcástico, direto"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Personalidade</Label>
                      <Input
                        value={editForm.personality}
                        onChange={(e) => setEditForm({ ...editForm, personality: e.target.value })}
                        placeholder="Ex: Frio, calculista, mas leal"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Padrões de Fala / Tiques</Label>
                      <Textarea
                        value={editForm.speechPatterns}
                        onChange={(e) => setEditForm({ ...editForm, speechPatterns: e.target.value })}
                        placeholder="Ex: Usa 'hmph' quando irritado, nunca diz 'por favor', fala em frases curtas"
                        className="min-h-[60px]"
                      />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button variant="ghost" size="sm" onClick={cancelEdit}>
                        <X className="w-4 h-4 mr-1" /> Cancelar
                      </Button>
                      <Button size="sm" onClick={saveEdit} disabled={!editForm.name.trim()}>
                        <Save className="w-4 h-4 mr-1" /> Salvar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <h4 className="font-semibold">{profile.name}</h4>
                      {profile.voiceStyle && (
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium">Estilo:</span> {profile.voiceStyle}
                        </p>
                      )}
                      {profile.personality && (
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium">Personalidade:</span> {profile.personality}
                        </p>
                      )}
                      {profile.speechPatterns && (
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium">Padrões:</span> {profile.speechPatterns}
                        </p>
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
              <div className="p-4 rounded-lg border border-primary bg-primary/5 space-y-3">
                <div>
                  <Label className="text-xs">Nome do Personagem</Label>
                  <Input
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    placeholder="Ex: Elara"
                    autoFocus
                  />
                </div>
                <div>
                  <Label className="text-xs">Estilo de Fala</Label>
                  <Input
                    value={editForm.voiceStyle}
                    onChange={(e) => setEditForm({ ...editForm, voiceStyle: e.target.value })}
                    placeholder="Ex: Gentil, hesitante, usa diminutivos"
                  />
                </div>
                <div>
                  <Label className="text-xs">Personalidade</Label>
                  <Input
                    value={editForm.personality}
                    onChange={(e) => setEditForm({ ...editForm, personality: e.target.value })}
                    placeholder="Ex: Curiosa, empática, ingênua"
                  />
                </div>
                <div>
                  <Label className="text-xs">Padrões de Fala / Tiques</Label>
                  <Textarea
                    value={editForm.speechPatterns}
                    onChange={(e) => setEditForm({ ...editForm, speechPatterns: e.target.value })}
                    placeholder="Ex: Termina frases com 'né?', gagueja quando nervosa"
                    className="min-h-[60px]"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="ghost" size="sm" onClick={cancelEdit}>
                    <X className="w-4 h-4 mr-1" /> Cancelar
                  </Button>
                  <Button size="sm" onClick={saveEdit} disabled={!editForm.name.trim()}>
                    <Save className="w-4 h-4 mr-1" /> Adicionar
                  </Button>
                </div>
              </div>
            )}

            {profiles.length === 0 && !isAdding && (
              <div className="text-center py-8 text-muted-foreground">
                <User className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhum perfil de personagem definido.</p>
                <p className="text-xs">Adicione perfis para que a IA crie diálogos únicos.</p>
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
