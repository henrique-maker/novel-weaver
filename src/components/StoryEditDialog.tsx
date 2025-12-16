import { useState } from "react";
import { Story } from "@/hooks/useStories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { X, Plus } from "lucide-react";

const SUGGESTED_TAGS = [
  "Fantasia", "Romance", "Ação", "Aventura", "Mistério", "Drama",
  "Comédia", "Isekai", "Slice of Life", "Dark Fantasy", "Sci-Fi",
  "Sobrenatural", "Escolar", "Histórico", "Magia", "Guerra"
];

interface StoryEditDialogProps {
  story: Story;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updates: { title: string; tags: string[]; summary: string | null }) => void;
}

export function StoryEditDialog({ story, open, onOpenChange, onSave }: StoryEditDialogProps) {
  const [title, setTitle] = useState(story.title);
  const [tags, setTags] = useState<string[]>(story.tags || []);
  const [summary, setSummary] = useState(story.summary || "");
  const [newTag, setNewTag] = useState("");

  const handleAddTag = (tag: string) => {
    const trimmed = tag.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
    }
    setNewTag("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSave = () => {
    onSave({
      title: title.trim() || "História sem título",
      tags,
      summary: summary.trim() || null,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">Editar História</DialogTitle>
          <DialogDescription>
            Personalize sua história com título, tags e um resumo para manter a coerência narrativa.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Título</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nome da sua história"
              className="bg-background"
            />
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label>Tags / Gêneros</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="gap-1 pr-1 bg-primary/20 text-primary hover:bg-primary/30"
                >
                  {tag}
                  <button
                    onClick={() => handleRemoveTag(tag)}
                    className="ml-1 hover:text-destructive"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="Adicionar tag..."
                className="bg-background"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag(newTag);
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => handleAddTag(newTag)}
                disabled={!newTag.trim()}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1 mt-2">
              {SUGGESTED_TAGS.filter((t) => !tags.includes(t)).slice(0, 8).map((tag) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="cursor-pointer hover:bg-muted text-xs"
                  onClick={() => handleAddTag(tag)}
                >
                  + {tag}
                </Badge>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="space-y-2">
            <Label htmlFor="summary">
              Resumo / Contexto
              <span className="text-xs text-muted-foreground ml-2">
                (ajuda a IA a manter coerência)
              </span>
            </Label>
            <Textarea
              id="summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Descreva brevemente o enredo, protagonista, mundo, eventos importantes..."
              className="bg-background min-h-[120px] resize-none"
            />
            <p className="text-xs text-muted-foreground">
              Inclua: nome do protagonista, cenário principal, conflito central, personagens importantes.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            className="bg-gradient-to-r from-primary to-accent"
          >
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
