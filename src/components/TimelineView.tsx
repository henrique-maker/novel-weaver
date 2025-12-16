import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Clock, Globe, User } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TimelineEvent {
  id: string;
  title: string;
  description: string;
  date: string; // can be relative like "Ano 1" or specific
  type: "world" | "protagonist" | "other";
  order: number;
}

interface TimelineViewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  events: TimelineEvent[];
  onChange: (events: TimelineEvent[]) => void;
}

const typeIcons = {
  world: Globe,
  protagonist: User,
  other: Clock,
};

const typeLabels = {
  world: "Mundo",
  protagonist: "Protagonista",
  other: "Outro",
};

const typeColors = {
  world: "bg-blue-500/20 border-blue-500/50 text-blue-400",
  protagonist: "bg-primary/20 border-primary/50 text-primary",
  other: "bg-muted border-border text-muted-foreground",
};

export function TimelineView({ open, onOpenChange, events, onChange }: TimelineViewProps) {
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
  const [newEvent, setNewEvent] = useState<Partial<TimelineEvent>>({
    title: "",
    description: "",
    date: "",
    type: "world",
  });

  const sortedEvents = [...events].sort((a, b) => a.order - b.order);

  const handleAddEvent = () => {
    if (!newEvent.title?.trim() || !newEvent.date?.trim()) return;

    const event: TimelineEvent = {
      id: crypto.randomUUID(),
      title: newEvent.title,
      description: newEvent.description || "",
      date: newEvent.date,
      type: newEvent.type as "world" | "protagonist" | "other",
      order: events.length,
    };

    onChange([...events, event]);
    setNewEvent({ title: "", description: "", date: "", type: "world" });
  };

  const handleDeleteEvent = (id: string) => {
    onChange(events.filter((e) => e.id !== id));
  };

  const handleUpdateEvent = (updated: TimelineEvent) => {
    onChange(events.map((e) => (e.id === updated.id ? updated : e)));
    setEditingEvent(null);
  };

  const handleMoveEvent = (id: string, direction: "up" | "down") => {
    const index = sortedEvents.findIndex((e) => e.id === id);
    if (index === -1) return;
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === sortedEvents.length - 1) return;

    const newOrder = direction === "up" ? index - 1 : index + 1;
    const reordered = sortedEvents.map((e, i) => {
      if (i === index) return { ...e, order: newOrder };
      if (i === newOrder) return { ...e, order: index };
      return e;
    });

    onChange(reordered);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Linha do Tempo
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-h-0 grid grid-cols-[1fr_300px] gap-4">
          {/* Timeline */}
          <ScrollArea className="h-[400px] pr-4">
            <div className="relative">
              {/* Line */}
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />

              {sortedEvents.length === 0 ? (
                <p className="text-muted-foreground text-sm py-8 text-center">
                  Nenhum evento ainda. Adicione eventos à direita.
                </p>
              ) : (
                <div className="space-y-4">
                  {sortedEvents.map((event) => {
                    const Icon = typeIcons[event.type];
                    return (
                      <div key={event.id} className="relative pl-10 group">
                        <div
                          className={cn(
                            "absolute left-2 top-1 w-5 h-5 rounded-full border-2 flex items-center justify-center",
                            typeColors[event.type]
                          )}
                        >
                          <Icon className="w-3 h-3" />
                        </div>

                        <div
                          className="p-3 rounded-lg border bg-card/50 hover:bg-card cursor-pointer transition-colors"
                          onClick={() => setEditingEvent(event)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs text-muted-foreground font-mono">{event.date}</p>
                              <h4 className="font-medium text-sm">{event.title}</h4>
                              {event.description && (
                                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                  {event.description}
                                </p>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 opacity-0 group-hover:opacity-100"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteEvent(event.id);
                              }}
                            >
                              <Trash2 className="w-3 h-3 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Add form */}
          <div className="space-y-3 p-3 border rounded-lg bg-muted/30">
            <h3 className="text-sm font-medium">Adicionar Evento</h3>

            <Input
              placeholder="Data (ex: Ano 1, 500 A.N.)"
              value={newEvent.date}
              onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
            />

            <Input
              placeholder="Título do evento"
              value={newEvent.title}
              onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
            />

            <Textarea
              placeholder="Descrição (opcional)"
              value={newEvent.description}
              onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
              rows={3}
            />

            <Select
              value={newEvent.type}
              onValueChange={(v) => setNewEvent({ ...newEvent, type: v as TimelineEvent["type"] })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="world">🌍 Mundo</SelectItem>
                <SelectItem value="protagonist">👤 Protagonista</SelectItem>
                <SelectItem value="other">📌 Outro</SelectItem>
              </SelectContent>
            </Select>

            <Button
              onClick={handleAddEvent}
              disabled={!newEvent.title?.trim() || !newEvent.date?.trim()}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Adicionar
            </Button>
          </div>
        </div>

        {/* Edit dialog */}
        {editingEvent && (
          <Dialog open={!!editingEvent} onOpenChange={() => setEditingEvent(null)}>
            <DialogContent className="bg-card border-border">
              <DialogHeader>
                <DialogTitle>Editar Evento</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <Input
                  placeholder="Data"
                  value={editingEvent.date}
                  onChange={(e) => setEditingEvent({ ...editingEvent, date: e.target.value })}
                />
                <Input
                  placeholder="Título"
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                />
                <Textarea
                  placeholder="Descrição"
                  value={editingEvent.description}
                  onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                  rows={4}
                />
                <Select
                  value={editingEvent.type}
                  onValueChange={(v) => setEditingEvent({ ...editingEvent, type: v as TimelineEvent["type"] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="world">🌍 Mundo</SelectItem>
                    <SelectItem value="protagonist">👤 Protagonista</SelectItem>
                    <SelectItem value="other">📌 Outro</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={() => handleUpdateEvent(editingEvent)} className="w-full">
                  Salvar
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
    </Dialog>
  );
}
