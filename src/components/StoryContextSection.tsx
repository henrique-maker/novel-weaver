import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  User,
  MapPin,
  Globe,
  Zap,
  Skull,
  ChevronDown,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ContextItem {
  name: string;
  description: string;
}

export interface StoryContextData {
  characters: ContextItem[];
  locations: ContextItem[];
  cities: ContextItem[];
  abilities: ContextItem[];
  creatures: ContextItem[];
}

interface StoryContextSectionProps {
  context: StoryContextData;
  onChange: (context: StoryContextData) => void;
  collapsed?: boolean;
}

type SectionKey = keyof StoryContextData;

const sections: {
  key: SectionKey;
  label: string;
  icon: React.ElementType;
  color: string;
}[] = [
  { key: "characters", label: "Personagens", icon: User, color: "text-primary" },
  { key: "locations", label: "Cenários/Locais", icon: MapPin, color: "text-accent" },
  { key: "cities", label: "Cidades/Continentes", icon: Globe, color: "text-blue-400" },
  { key: "abilities", label: "Habilidades/Poderes", icon: Zap, color: "text-yellow-400" },
  { key: "creatures", label: "Monstros/Animais", icon: Skull, color: "text-red-400" },
];

export function StoryContextSection({
  context,
  onChange,
  collapsed = false,
}: StoryContextSectionProps) {
  const [expandedSections, setExpandedSections] = useState<SectionKey[]>(["characters"]);
  const [editingItem, setEditingItem] = useState<{
    section: SectionKey;
    index: number;
    item: ContextItem;
  } | null>(null);
  const [addingTo, setAddingTo] = useState<SectionKey | null>(null);
  const [newItem, setNewItem] = useState<ContextItem>({ name: "", description: "" });
  const [viewAllSection, setViewAllSection] = useState<SectionKey | null>(null);

  const PREVIEW_LIMIT = 5; // Show only first 5 items in collapsed view

  const toggleSection = (key: SectionKey) => {
    setExpandedSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleAddItem = (section: SectionKey) => {
    if (!newItem.name.trim()) return;
    onChange({
      ...context,
      [section]: [...context[section], { ...newItem }],
    });
    setNewItem({ name: "", description: "" });
    setAddingTo(null);
  };

  const handleUpdateItem = () => {
    if (!editingItem) return;
    const updated = [...context[editingItem.section]];
    updated[editingItem.index] = editingItem.item;
    onChange({ ...context, [editingItem.section]: updated });
    setEditingItem(null);
  };

  const handleDeleteItem = (section: SectionKey, index: number) => {
    const updated = context[section].filter((_, i) => i !== index);
    onChange({ ...context, [section]: updated });
  };

  if (collapsed) return null;

  return (
    <div className="space-y-2">
      {sections.map((section) => {
        const items = context[section.key];
        const isExpanded = expandedSections.includes(section.key);

        return (
          <Collapsible key={section.key} open={isExpanded}>
            <CollapsibleTrigger
              onClick={() => toggleSection(section.key)}
              className="flex items-center gap-2 w-full px-2 py-1.5 text-sm text-sidebar-foreground hover:bg-muted/50 rounded"
            >
              <section.icon className={cn("w-4 h-4", section.color)} />
              <span className="font-medium flex-1 text-left">{section.label}</span>
              <span className="text-xs text-muted-foreground">{items.length}</span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 transition-transform",
                  isExpanded && "rotate-180"
                )}
              />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-1 px-2 py-1">
                {items.length === 0 ? (
                  <p className="text-xs text-muted-foreground/60 py-1">
                    Nenhum item ainda
                  </p>
                ) : (
                  <>
                    {items.slice(0, PREVIEW_LIMIT).map((item, i) => (
                      <div
                        key={i}
                        className="group flex items-center gap-2 text-xs py-1 px-2 rounded bg-muted/50 text-muted-foreground cursor-pointer hover:bg-muted"
                        onClick={() =>
                          setEditingItem({ section: section.key, index: i, item })
                        }
                      >
                        <span className="flex-1 truncate">{item.name}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 opacity-0 group-hover:opacity-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteItem(section.key, i);
                          }}
                        >
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                    {items.length > PREVIEW_LIMIT && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-xs text-primary hover:text-primary"
                        onClick={() => setViewAllSection(section.key)}
                      >
                        Ver todos ({items.length} itens)
                      </Button>
                    )}
                  </>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="w-full mt-1 text-xs"
                onClick={() => setAddingTo(section.key)}
              >
                <Plus className="w-3 h-3 mr-1" />
                Adicionar
              </Button>
            </CollapsibleContent>
          </Collapsible>
        );
      })}

      {/* Add Item Dialog */}
      <Dialog open={!!addingTo} onOpenChange={(open) => !open && setAddingTo(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-serif">
              Adicionar {sections.find((s) => s.key === addingTo)?.label}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Nome"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
            />
            <Textarea
              placeholder="Descrição breve..."
              value={newItem.description}
              onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
              rows={3}
            />
            <Button
              onClick={() => addingTo && handleAddItem(addingTo)}
              disabled={!newItem.name.trim()}
              className="w-full"
            >
              Adicionar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Item Dialog */}
      <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-serif">
              {editingItem?.item.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Nome"
              value={editingItem?.item.name || ""}
              onChange={(e) =>
                editingItem &&
                setEditingItem({
                  ...editingItem,
                  item: { ...editingItem.item, name: e.target.value },
                })
              }
            />
            <Textarea
              placeholder="Descrição breve..."
              value={editingItem?.item.description || ""}
              onChange={(e) =>
                editingItem &&
                setEditingItem({
                  ...editingItem,
                  item: { ...editingItem.item, description: e.target.value },
                })
              }
              rows={4}
            />
            <Button onClick={handleUpdateItem} className="w-full">
              Salvar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* View All Dialog */}
      <Dialog open={!!viewAllSection} onOpenChange={(open) => !open && setViewAllSection(null)}>
        <DialogContent className="bg-card border-border max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="font-serif flex items-center gap-2">
              {viewAllSection && (
                <>
                  {(() => {
                    const sec = sections.find((s) => s.key === viewAllSection);
                    if (!sec) return null;
                    const Icon = sec.icon;
                    return <Icon className={cn("w-5 h-5", sec.color)} />;
                  })()}
                  {sections.find((s) => s.key === viewAllSection)?.label}
                  <span className="text-sm font-normal text-muted-foreground">
                    ({viewAllSection ? context[viewAllSection].length : 0} itens)
                  </span>
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-2">
              {viewAllSection &&
                context[viewAllSection].map((item, i) => (
                  <div
                    key={i}
                    className="group flex items-center gap-2 text-sm py-2 px-3 rounded bg-muted/50 text-foreground cursor-pointer hover:bg-muted"
                    onClick={() => {
                      setEditingItem({ section: viewAllSection, index: i, item });
                      setViewAllSection(null);
                    }}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.name}</p>
                      {item.description && (
                        <p className="text-xs text-muted-foreground truncate">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 opacity-0 group-hover:opacity-100 shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteItem(viewAllSection, i);
                      }}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))}
            </div>
          </ScrollArea>
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-2"
            onClick={() => {
              if (viewAllSection) {
                setAddingTo(viewAllSection);
                setViewAllSection(null);
              }
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Adicionar novo
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
