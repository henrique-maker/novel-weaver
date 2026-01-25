import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Check, Pencil, X, Sparkles, BookOpen, Trash2, Eye, Code } from "lucide-react";
import { cn } from "@/lib/utils";
import { PlanVisualizer } from "./PlanVisualizer";

export interface SavedPlan {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

interface PlanPreviewDialogProps {
  open: boolean;
  plan: string;
  savedPlans?: SavedPlan[];
  onApprove: (plan: string) => void;
  onCancel: () => void;
  onSavePlan?: (plan: string, title: string) => void;
  onDeleteSavedPlan?: (id: string) => void;
}

export function PlanPreviewDialog({ 
  open, 
  plan, 
  savedPlans = [],
  onApprove, 
  onCancel,
  onSavePlan,
  onDeleteSavedPlan,
}: PlanPreviewDialogProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedPlan, setEditedPlan] = useState(plan);
  const [showSaved, setShowSaved] = useState(false);
  const [saveTitle, setSaveTitle] = useState("");
  const [showSaveInput, setShowSaveInput] = useState(false);
  const [viewMode, setViewMode] = useState<"visual" | "raw">("visual");

  // Sync edited plan when prop changes (and not editing)
  useEffect(() => {
    if (!isEditing) {
      setEditedPlan(plan);
    }
  }, [plan, isEditing]);

  const handleApprove = () => {
    onApprove(isEditing ? editedPlan : plan);
    setIsEditing(false);
    setShowSaved(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedPlan(plan);
    setShowSaved(false);
    onCancel();
  };

  const toggleEdit = () => {
    if (isEditing) {
      setEditedPlan(plan);
    }
    setIsEditing(!isEditing);
    setShowSaved(false);
  };

  const handleSelectSavedPlan = (savedPlan: SavedPlan) => {
    setEditedPlan(savedPlan.content);
    setIsEditing(true);
    setShowSaved(false);
  };

  const handleSave = () => {
    if (saveTitle.trim() && onSavePlan) {
      onSavePlan(isEditing ? editedPlan : plan, saveTitle.trim());
      setSaveTitle("");
      setShowSaveInput(false);
    }
  };

  const currentPlan = isEditing ? editedPlan : plan;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleCancel()}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Plano Estruturado
            </DialogTitle>
            
            {/* View Mode Toggle */}
            {!isEditing && !showSaved && (
              <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
                <Button
                  variant={viewMode === "visual" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2 text-xs gap-1"
                  onClick={() => setViewMode("visual")}
                >
                  <Eye className="w-3 h-3" />
                  Visual
                </Button>
                <Button
                  variant={viewMode === "raw" ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-2 text-xs gap-1"
                  onClick={() => setViewMode("raw")}
                >
                  <Code className="w-3 h-3" />
                  Texto
                </Button>
              </div>
            )}
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          <div className="py-4">
            {showSaved ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground mb-4">
                  Selecione um plano salvo para usar como base:
                </p>
                {savedPlans.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic text-center py-8">
                    Nenhum plano salvo ainda.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {savedPlans.map((sp) => (
                      <div
                        key={sp.id}
                        className={cn(
                          "p-3 rounded-lg border cursor-pointer transition-colors",
                          "hover:bg-muted/50 hover:border-primary/50"
                        )}
                        onClick={() => handleSelectSavedPlan(sp)}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-sm">{sp.title}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {new Date(sp.createdAt).toLocaleDateString("pt-BR")}
                            </span>
                            {onDeleteSavedPlan && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteSavedPlan(sp.id);
                                }}
                              >
                                <Trash2 className="w-3 h-3 text-destructive" />
                              </Button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {sp.content.slice(0, 150)}...
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                <Button variant="outline" size="sm" onClick={() => setShowSaved(false)} className="w-full">
                  Voltar ao plano atual
                </Button>
              </div>
            ) : isEditing ? (
              <Textarea
                value={editedPlan}
                onChange={(e) => setEditedPlan(e.target.value)}
                className="min-h-[400px] font-mono text-sm resize-none"
                placeholder="Edite o plano do capítulo..."
              />
            ) : (
              <PlanVisualizer plan={currentPlan} showRaw={viewMode === "raw"} />
            )}

            {/* Save input */}
            {showSaveInput && onSavePlan && (
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={saveTitle}
                  onChange={(e) => setSaveTitle(e.target.value)}
                  placeholder="Nome do plano..."
                  className="flex-1 px-3 py-2 text-sm rounded-md border bg-background"
                  onKeyDown={(e) => e.key === "Enter" && handleSave()}
                />
                <Button size="sm" onClick={handleSave} disabled={!saveTitle.trim()}>
                  Salvar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowSaveInput(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="flex-shrink-0 gap-2 sm:gap-2 flex-wrap border-t pt-4">
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={toggleEdit} className="gap-1">
              {isEditing ? (
                <>
                  <X className="w-4 h-4" />
                  Cancelar Edição
                </>
              ) : (
                <>
                  <Pencil className="w-4 h-4" />
                  Editar
                </>
              )}
            </Button>
            {savedPlans.length > 0 && !showSaved && (
              <Button variant="ghost" size="sm" onClick={() => setShowSaved(true)} className="gap-1">
                <BookOpen className="w-4 h-4" />
                Planos Salvos ({savedPlans.length})
              </Button>
            )}
            {onSavePlan && !showSaveInput && !showSaved && (
              <Button variant="ghost" size="sm" onClick={() => setShowSaveInput(true)} className="gap-1">
                Salvar Plano
              </Button>
            )}
          </div>
          <div className="flex-1" />
          <Button variant="outline" onClick={handleCancel}>
            Cancelar Geração
          </Button>
          <Button onClick={handleApprove} className="gap-1" disabled={showSaved}>
            <Check className="w-4 h-4" />
            {isEditing ? "Aprovar Edição" : "Continuar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
