import { useState, useRef, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Network, GripHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CharacterRelationship {
  from: string;
  to: string;
  type: "ally" | "rival" | "mentor" | "student" | "enemy" | "lover" | "family" | "neutral";
  description: string;
}

interface RelationshipGraphDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  relationships: CharacterRelationship[];
  characterNames: string[];
  onChange: (relationships: CharacterRelationship[]) => void;
}

const RELATIONSHIP_TYPES: Record<string, { label: string; color: string; emoji: string }> = {
  ally: { label: "Aliado", color: "#22c55e", emoji: "🤝" },
  rival: { label: "Rival", color: "#f59e0b", emoji: "⚔️" },
  mentor: { label: "Mentor", color: "#3b82f6", emoji: "📘" },
  student: { label: "Aprendiz", color: "#8b5cf6", emoji: "📖" },
  enemy: { label: "Inimigo", color: "#ef4444", emoji: "💀" },
  lover: { label: "Amante", color: "#ec4899", emoji: "❤️" },
  family: { label: "Família", color: "#06b6d4", emoji: "👨‍👩‍👧" },
  neutral: { label: "Neutro", color: "#6b7280", emoji: "➖" },
};

interface NodePosition {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function RelationshipGraphDialog({
  open,
  onOpenChange,
  relationships,
  characterNames,
  onChange,
}: RelationshipGraphDialogProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [nodePositions, setNodePositions] = useState<Record<string, NodePosition>>({});
  const [dragging, setDragging] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRel, setNewRel] = useState<CharacterRelationship>({
    from: "",
    to: "",
    type: "ally",
    description: "",
  });
  const animFrameRef = useRef<number>(0);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  // Get unique character names from relationships + profiles
  const allNames = useCallback(() => {
    const names = new Set<string>(characterNames);
    relationships.forEach((r) => {
      names.add(r.from);
      names.add(r.to);
    });
    return Array.from(names);
  }, [characterNames, relationships]);

  // Initialize node positions in a circle
  useEffect(() => {
    if (!open) return;
    const names = allNames();
    const W = 560;
    const H = 400;
    const cx = W / 2;
    const cy = H / 2;
    const radius = Math.min(cx, cy) - 60;

    const positions: Record<string, NodePosition> = {};
    names.forEach((name, i) => {
      const angle = (2 * Math.PI * i) / names.length - Math.PI / 2;
      // Keep existing position if available
      if (nodePositions[name]) {
        positions[name] = { ...nodePositions[name], vx: 0, vy: 0 };
      } else {
        positions[name] = {
          x: cx + radius * Math.cos(angle),
          y: cy + radius * Math.sin(angle),
          vx: 0,
          vy: 0,
        };
      }
    });
    setNodePositions(positions);
  }, [open, allNames]);

  // Force simulation
  useEffect(() => {
    if (!open || dragging) return;

    const names = allNames();
    if (names.length < 2) return;

    let running = true;
    let positions = { ...nodePositions };
    let iterations = 0;
    const MAX_ITERATIONS = 120;
    const W = 560;
    const H = 400;

    const simulate = () => {
      if (!running || iterations > MAX_ITERATIONS) return;
      iterations++;

      const next = { ...positions };

      // Repulsion between all nodes
      for (let i = 0; i < names.length; i++) {
        for (let j = i + 1; j < names.length; j++) {
          const a = next[names[i]];
          const b = next[names[j]];
          if (!a || !b) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.max(30, Math.sqrt(dx * dx + dy * dy));
          const force = 2000 / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          a.vx -= fx;
          a.vy -= fy;
          b.vx += fx;
          b.vy += fy;
        }
      }

      // Attraction along edges
      relationships.forEach((rel) => {
        const a = next[rel.from];
        const b = next[rel.to];
        if (!a || !b) return;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const idealDist = 150;
        const force = (dist - idealDist) * 0.005;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        a.vx += fx;
        a.vy += fy;
        b.vx -= fx;
        b.vy -= fy;
      });

      // Center gravity
      names.forEach((name) => {
        const n = next[name];
        if (!n) return;
        n.vx += (W / 2 - n.x) * 0.002;
        n.vy += (H / 2 - n.y) * 0.002;
        // Damping
        n.vx *= 0.85;
        n.vy *= 0.85;
        // Apply
        n.x += n.vx;
        n.y += n.vy;
        // Bounds
        n.x = Math.max(40, Math.min(W - 40, n.x));
        n.y = Math.max(30, Math.min(H - 30, n.y));
      });

      positions = next;
      setNodePositions({ ...next });

      if (running) animFrameRef.current = requestAnimationFrame(simulate);
    };

    animFrameRef.current = requestAnimationFrame(simulate);
    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [open, relationships, allNames, dragging]);

  const handleMouseDown = (name: string, e: React.MouseEvent) => {
    e.preventDefault();
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const pos = nodePositions[name];
    if (!pos) return;
    dragOffsetRef.current = {
      x: e.clientX - rect.left - pos.x,
      y: e.clientY - rect.top - pos.y,
    };
    setDragging(name);
  };

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragging) return;
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const x = Math.max(40, Math.min(520, e.clientX - rect.left - dragOffsetRef.current.x));
      const y = Math.max(30, Math.min(370, e.clientY - rect.top - dragOffsetRef.current.y));
      setNodePositions((prev) => ({
        ...prev,
        [dragging]: { ...prev[dragging], x, y, vx: 0, vy: 0 },
      }));
    },
    [dragging]
  );

  const handleMouseUp = useCallback(() => {
    setDragging(null);
  }, []);

  const addRelationship = () => {
    if (!newRel.from || !newRel.to || newRel.from === newRel.to) return;
    // Check duplicate
    const exists = relationships.some(
      (r) => (r.from === newRel.from && r.to === newRel.to) || (r.from === newRel.to && r.to === newRel.from)
    );
    if (exists) return;
    onChange([...relationships, { ...newRel }]);
    setNewRel({ from: "", to: "", type: "ally", description: "" });
    setShowAddForm(false);
  };

  const removeRelationship = (index: number) => {
    onChange(relationships.filter((_, i) => i !== index));
  };

  const names = allNames();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-serif">
            <Network className="w-5 h-5 text-primary" />
            Mapa de Relacionamentos
          </DialogTitle>
        </DialogHeader>

        {/* Graph */}
        <div className="rounded-xl border border-border bg-background/50 overflow-hidden relative">
          {names.length < 2 ? (
            <div className="flex flex-col items-center justify-center h-[400px] text-muted-foreground">
              <Network className="w-12 h-12 mb-3 opacity-30" />
              <p className="text-sm">Adicione pelo menos 2 personagens e um relacionamento.</p>
              <p className="text-xs mt-1">Use os perfis de personagens ou adicione abaixo.</p>
            </div>
          ) : (
            <svg
              ref={svgRef}
              width="100%"
              height="400"
              viewBox="0 0 560 400"
              className="cursor-grab active:cursor-grabbing"
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              {/* Glow defs */}
              <defs>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Edges */}
              {relationships.map((rel, i) => {
                const from = nodePositions[rel.from];
                const to = nodePositions[rel.to];
                if (!from || !to) return null;
                const typeInfo = RELATIONSHIP_TYPES[rel.type] || RELATIONSHIP_TYPES.neutral;
                const mx = (from.x + to.x) / 2;
                const my = (from.y + to.y) / 2;

                return (
                  <g key={`edge-${i}`}>
                    <line
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke={typeInfo.color}
                      strokeWidth={2.5}
                      strokeOpacity={0.6}
                      strokeDasharray={rel.type === "enemy" ? "6 3" : rel.type === "neutral" ? "3 3" : undefined}
                    />
                    {/* Relationship label */}
                    <text
                      x={mx}
                      y={my - 8}
                      textAnchor="middle"
                      fontSize="10"
                      fill={typeInfo.color}
                      fontWeight="500"
                    >
                      {typeInfo.emoji} {typeInfo.label}
                    </text>
                    {rel.description && (
                      <text
                        x={mx}
                        y={my + 6}
                        textAnchor="middle"
                        fontSize="8"
                        fill="hsl(30, 15%, 55%)"
                      >
                        {rel.description.slice(0, 30)}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Nodes */}
              {names.map((name) => {
                const pos = nodePositions[name];
                if (!pos) return null;
                const isDragging = dragging === name;
                // Count connections
                const connectionCount = relationships.filter(
                  (r) => r.from === name || r.to === name
                ).length;
                const radius = Math.max(24, 20 + connectionCount * 3);

                return (
                  <g
                    key={name}
                    onMouseDown={(e) => handleMouseDown(name, e)}
                    className="cursor-grab active:cursor-grabbing"
                    filter={isDragging ? "url(#glow)" : undefined}
                  >
                    {/* Shadow */}
                    <circle
                      cx={pos.x}
                      cy={pos.y + 2}
                      r={radius}
                      fill="rgba(0,0,0,0.3)"
                    />
                    {/* Node circle */}
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={radius}
                      fill={isDragging ? "hsl(38, 92%, 50%)" : "hsl(20, 12%, 16%)"}
                      stroke={isDragging ? "hsl(38, 92%, 60%)" : "hsl(38, 92%, 50%)"}
                      strokeWidth={isDragging ? 3 : 2}
                    />
                    {/* Name */}
                    <text
                      x={pos.x}
                      y={pos.y + 1}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={name.length > 8 ? "9" : "11"}
                      fontWeight="600"
                      fill={isDragging ? "hsl(20, 14%, 8%)" : "hsl(40, 30%, 92%)"}
                    >
                      {name.length > 12 ? name.slice(0, 10) + "…" : name}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}

          {/* Legend */}
          <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
            {Object.entries(RELATIONSHIP_TYPES).map(([key, info]) => {
              const hasType = relationships.some((r) => r.type === key);
              if (!hasType) return null;
              return (
                <span
                  key={key}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium"
                  style={{ backgroundColor: `${info.color}20`, color: info.color }}
                >
                  {info.emoji} {info.label}
                </span>
              );
            })}
          </div>
        </div>

        {/* Relationship List + Add */}
        <ScrollArea className="max-h-[200px]">
          <div className="space-y-2">
            {relationships.map((rel, i) => {
              const typeInfo = RELATIONSHIP_TYPES[rel.type] || RELATIONSHIP_TYPES.neutral;
              return (
                <div
                  key={i}
                  className="flex items-center gap-2 text-sm px-3 py-2 rounded-lg bg-muted/30 group"
                >
                  <span className="font-medium">{rel.from}</span>
                  <Badge
                    variant="outline"
                    className="text-xs"
                    style={{ borderColor: typeInfo.color, color: typeInfo.color }}
                  >
                    {typeInfo.emoji} {typeInfo.label}
                  </Badge>
                  <span className="font-medium">{rel.to}</span>
                  {rel.description && (
                    <span className="text-xs text-muted-foreground truncate flex-1">
                      — {rel.description}
                    </span>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive"
                    onClick={() => removeRelationship(i)}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              );
            })}

            {/* Add form */}
            {showAddForm ? (
              <div className="border border-primary/20 rounded-lg p-3 space-y-2 bg-primary/5">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label className="text-xs">De</Label>
                    <Select value={newRel.from} onValueChange={(v) => setNewRel({ ...newRel, from: v })}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Personagem" />
                      </SelectTrigger>
                      <SelectContent>
                        {names.map((n) => (
                          <SelectItem key={n} value={n}>{n}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Tipo</Label>
                    <Select value={newRel.type} onValueChange={(v) => setNewRel({ ...newRel, type: v as CharacterRelationship["type"] })}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(RELATIONSHIP_TYPES).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v.emoji} {v.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Para</Label>
                    <Select value={newRel.to} onValueChange={(v) => setNewRel({ ...newRel, to: v })}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Personagem" />
                      </SelectTrigger>
                      <SelectContent>
                        {names.filter((n) => n !== newRel.from).map((n) => (
                          <SelectItem key={n} value={n}>{n}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Input
                  value={newRel.description}
                  onChange={(e) => setNewRel({ ...newRel, description: e.target.value })}
                  placeholder="Descrição breve do relacionamento (opcional)"
                  className="h-8 text-xs"
                />
                <div className="flex gap-2 justify-end">
                  <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setShowAddForm(false)}>
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    className="text-xs h-7"
                    onClick={addRelationship}
                    disabled={!newRel.from || !newRel.to || newRel.from === newRel.to}
                  >
                    Adicionar
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs"
                onClick={() => setShowAddForm(true)}
              >
                <Plus className="w-3 h-3 mr-1" />
                Adicionar Relacionamento
              </Button>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
