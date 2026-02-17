import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Zap, Lock, Unlock, Star, ArrowDown, GitBranch } from "lucide-react";
import {
  CharacterPower,
  PowerForm,
  PowerEvolutionEntry,
  EVOLUTION_CHANGE_LABELS,
  EVOLUTION_CHANGE_COLORS,
} from "@/components/CharacterProfilesDialog";

interface PowerEvolutionTreeProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  power: CharacterPower;
  characterName: string;
}

function TreeNode({
  form,
  isCurrent,
  isLast,
  onClick,
  selected,
}: {
  form: PowerForm;
  isCurrent: boolean;
  isLast: boolean;
  onClick: () => void;
  selected: boolean;
}) {
  return (
    <div className="flex flex-col items-center">
      {/* Connector line from above */}
      <div className="w-px h-4 bg-border" />

      {/* Node */}
      <button
        onClick={onClick}
        className={cn(
          "relative flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 transition-all min-w-[140px] text-left",
          form.unlocked
            ? isCurrent
              ? "border-primary bg-primary/15 shadow-[0_0_16px_hsl(var(--primary)/0.25)]"
              : "border-primary/40 bg-primary/5 hover:bg-primary/10"
            : "border-border/50 bg-muted/30 opacity-60",
          selected && "ring-2 ring-primary/50 ring-offset-2 ring-offset-background"
        )}
      >
        {form.unlocked ? (
          <Unlock className="w-4 h-4 text-primary shrink-0" />
        ) : (
          <Lock className="w-4 h-4 text-muted-foreground shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <p className={cn("text-xs font-semibold truncate", !form.unlocked && "text-muted-foreground")}>
            {form.name}
          </p>
          {form.unlockedAt && (
            <p className="text-[9px] text-muted-foreground">
              {new Date(form.unlockedAt).toLocaleDateString("pt-BR")}
            </p>
          )}
        </div>
        {isCurrent && (
          <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400 shrink-0" />
        )}
      </button>

      {/* Connector line below */}
      {!isLast && <div className="w-px h-4 bg-border" />}
    </div>
  );
}

export function PowerEvolutionTree({ open, onOpenChange, power, characterName }: PowerEvolutionTreeProps) {
  const [selectedForm, setSelectedForm] = useState<string | null>(null);
  const forms = power.forms || [];
  const history = power.evolutionHistory || [];

  const selectedFormData = forms.find((f) => f.name === selectedForm);

  // Find history entries related to the selected form
  const relatedHistory = selectedForm
    ? history.filter((h) => h.description.toLowerCase().includes(selectedForm.toLowerCase()) || h.change === "new_form")
    : history;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <GitBranch className="w-5 h-5 text-primary" />
            Árvore de Evolução — {power.name}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            {characterName} · Nível {power.level || 1} · Forma atual: {power.currentForm || "Base"}
          </p>
        </DialogHeader>

        <ScrollArea className="flex-1">
          <div className="space-y-6 pr-4 pb-4">
            {/* Power summary bar */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 border border-border/50">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/15 border-2 border-primary">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{power.name}</p>
                <p className="text-[11px] text-muted-foreground line-clamp-1">{power.description}</p>
              </div>
              <div className="text-right shrink-0">
                <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">
                  Nv.{power.level || 1}
                </Badge>
                <p className="text-[9px] text-muted-foreground mt-0.5">
                  {forms.filter((f) => f.unlocked).length}/{forms.length} formas
                </p>
              </div>
            </div>

            {/* Evolution tree */}
            <div>
              <h3 className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                Caminho de Progressão
              </h3>
              <div className="flex flex-col items-center">
                {forms.length > 0 ? (
                  forms.map((form, i) => (
                    <TreeNode
                      key={i}
                      form={form}
                      isCurrent={form.name === (power.currentForm || "Base")}
                      isLast={i === forms.length - 1}
                      onClick={() => setSelectedForm(form.name === selectedForm ? null : form.name)}
                      selected={form.name === selectedForm}
                    />
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground py-4">Nenhuma forma registrada.</p>
                )}
              </div>
            </div>

            {/* Selected form detail */}
            {selectedFormData && (
              <div className="p-3 rounded-lg border border-primary/30 bg-primary/5 space-y-1.5 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                <div className="flex items-center gap-2">
                  {selectedFormData.unlocked ? (
                    <Unlock className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                  )}
                  <p className="text-sm font-semibold">{selectedFormData.name}</p>
                  {selectedFormData.name === (power.currentForm || "Base") && (
                    <Badge variant="outline" className="text-[9px] px-1 py-0 text-yellow-400 border-yellow-400/40">
                      Ativa
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{selectedFormData.description || "Sem descrição."}</p>
                {selectedFormData.unlockedAt && (
                  <p className="text-[10px] text-muted-foreground/60">
                    Desbloqueada em {new Date(selectedFormData.unlockedAt).toLocaleDateString("pt-BR")}
                  </p>
                )}
              </div>
            )}

            {/* Timeline */}
            {history.length > 0 && (
              <div>
                <h3 className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                  Linha do Tempo de Evoluções
                </h3>
                <div className="relative pl-5 space-y-3">
                  {/* Vertical line */}
                  <div className="absolute left-[7px] top-1 bottom-1 w-px bg-border" />

                  {[...history].reverse().map((entry, i) => (
                    <div key={i} className="relative">
                      {/* Dot */}
                      <div
                        className={cn(
                          "absolute -left-5 top-1.5 w-3.5 h-3.5 rounded-full border-2 bg-background",
                          entry.change === "awakening"
                            ? "border-yellow-400"
                            : entry.change === "seal"
                            ? "border-red-400"
                            : entry.change === "mutation"
                            ? "border-purple-400"
                            : entry.change === "new_form"
                            ? "border-primary"
                            : "border-emerald-400"
                        )}
                      />

                      <div className="p-2 rounded bg-muted/40 border border-border/40">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <Badge
                            variant="outline"
                            className={cn("text-[9px] px-1.5 py-0", EVOLUTION_CHANGE_COLORS[entry.change])}
                          >
                            {EVOLUTION_CHANGE_LABELS[entry.change] || entry.change}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground">
                            Nv.{entry.fromLevel} → Nv.{entry.toLevel}
                          </span>
                          <span className="text-[9px] text-muted-foreground/50 ml-auto">
                            {new Date(entry.timestamp).toLocaleDateString("pt-BR")}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">{entry.description}</p>
                        {entry.chapterContext && (
                          <p className="text-[9px] text-muted-foreground/50 mt-0.5 italic">
                            "{entry.chapterContext}"
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Locked forms preview */}
            {forms.filter((f) => !f.unlocked).length > 0 && (
              <div>
                <h3 className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                  Formas Bloqueadas
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {forms
                    .filter((f) => !f.unlocked)
                    .map((form, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 p-2 rounded border border-dashed border-border/50 bg-muted/20 opacity-60"
                      >
                        <Lock className="w-3 h-3 text-muted-foreground" />
                        <div>
                          <p className="text-[11px] font-medium text-muted-foreground">{form.name}</p>
                          <p className="text-[9px] text-muted-foreground/50 line-clamp-1">{form.description}</p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
