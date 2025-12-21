import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Check, Pencil, X, Sparkles } from "lucide-react";

interface PlanPreviewDialogProps {
  open: boolean;
  plan: string;
  onApprove: (plan: string) => void;
  onCancel: () => void;
}

export function PlanPreviewDialog({ open, plan, onApprove, onCancel }: PlanPreviewDialogProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedPlan, setEditedPlan] = useState(plan);

  // Sync edited plan when prop changes
  if (plan !== editedPlan && !isEditing) {
    setEditedPlan(plan);
  }

  const handleApprove = () => {
    onApprove(isEditing ? editedPlan : plan);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedPlan(plan);
    onCancel();
  };

  const toggleEdit = () => {
    if (isEditing) {
      setEditedPlan(plan); // Reset changes
    }
    setIsEditing(!isEditing);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleCancel()}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Prévia do Plano
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4">
          {isEditing ? (
            <Textarea
              value={editedPlan}
              onChange={(e) => setEditedPlan(e.target.value)}
              className="min-h-[300px] font-mono text-sm resize-none"
              placeholder="Edite o plano do capítulo..."
            />
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <div className="whitespace-pre-wrap text-sm leading-relaxed bg-muted/50 rounded-lg p-4 border">
                {plan}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-shrink-0 gap-2 sm:gap-2">
          <Button variant="ghost" size="sm" onClick={toggleEdit} className="gap-1">
            {isEditing ? (
              <>
                <X className="w-4 h-4" />
                Cancelar Edição
              </>
            ) : (
              <>
                <Pencil className="w-4 h-4" />
                Editar Plano
              </>
            )}
          </Button>
          <div className="flex-1" />
          <Button variant="outline" onClick={handleCancel}>
            Cancelar Geração
          </Button>
          <Button onClick={handleApprove} className="gap-1">
            <Check className="w-4 h-4" />
            {isEditing ? "Aprovar Edição" : "Continuar com este Plano"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
