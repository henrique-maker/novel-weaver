import { useState, useCallback } from "react";
import { format } from "date-fns";
import { SCENE_TEMPLATES, type SceneTemplate } from "@/components/SceneTemplates";
import type { CustomTemplate } from "@/hooks/useCustomTemplates";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Loader2,
  Sparkles,
  Wand2,
  ChevronRight,
  ChevronLeft,
  Lightbulb,
  Clapperboard,
  Layers,
  Pencil,
  Play,
  Eye,
  Ear,
  Hand,
  Wind,
  Zap,
  Heart,
  RefreshCw,
  Trash2,
  Plus,
  GripVertical,
  Save,
  FolderOpen,
  Clock,
  Bookmark,
  Star,
  Swords,
  Shield,
  Crown,
  Skull,
  Flame,
  Moon,
  Sun,
  Mountain,
  Compass,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { StoryContext } from "@/hooks/useChat";
import { CharacterProfile } from "@/components/CharacterProfilesDialog";
import { StoryContextData } from "@/components/StoryContextSection";
import type { SavedSkeleton } from "@/hooks/useSavedSkeletons";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface SceneSuggestion {
  title: string;
  description: string;
  type: "dramatic" | "functional" | "breather";
  tension: "low" | "medium" | "high" | "explosive";
  characters: string[];
  hooks: string[];
  emotionalArc: string;
}

export interface SceneBeat {
  name: string;
  primaryFunction: string;
  secondaryFunction: string;
  emotionalTone: string;
  rhythm: "contemplative" | "fluid" | "frenetic";
  senses: string[];
  approximateParagraphs: number;
  dialogueNotes?: string;
}

export interface SceneSkeleton {
  sceneTitle: string;
  classification: {
    type: string;
    tension: string;
    rhythm: string;
    emotionalDensity: string;
  };
  continuityPoint: string;
  emotionalArc: {
    initialState: string;
    catalyst: string;
    finalState: string;
  };
  beats: SceneBeat[];
  characterDynamics: {
    character: string;
    want: string;
    tension: string;
    archetypeInfluence: string;
  }[];
  atmosphere: {
    visualTone: string;
    soundscape: string;
    textures: string;
  };
  foreshadowing: string[];
  finalHook: {
    type: string;
    description: string;
  };
  estimatedLength: string;
}

interface SceneDirectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storyContext?: StoryContext;
  rawContext?: StoryContextData;
  characterProfiles?: CharacterProfile[];
  characterRelationships?: any[];
  lastChapterSnippet?: string;
  onStartGeneration: (skeleton: SceneSkeleton, customPrompt: string) => void;
  savedSkeletons?: SavedSkeleton[];
  onSaveSkeleton?: (title: string, skeleton: SceneSkeleton, sceneConfig?: any) => void;
  onDeleteSkeleton?: (id: string) => void;
  customTemplates?: CustomTemplate[];
  onSaveCustomTemplate?: (template: Omit<CustomTemplate, "id" | "created_at" | "updated_at">) => void;
  onDeleteCustomTemplate?: (id: string) => void;
}

const STEPS = [
  { label: "Sugestões", icon: Lightbulb, description: "IA sugere próximas cenas" },
  { label: "Configurar", icon: Clapperboard, description: "Configure a cena" },
  { label: "Esqueleto", icon: Layers, description: "Revise e edite o esqueleto" },
  { label: "Gerar", icon: Play, description: "Inicie a geração" },
];

const TYPE_LABELS: Record<string, string> = {
  dramatic: "Dramática",
  functional: "Funcional",
  breather: "Respiro",
};

const TENSION_LABELS: Record<string, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  explosive: "Explosiva",
};

const TYPE_COLORS: Record<string, string> = {
  dramatic: "bg-red-500/20 text-red-300 border-red-500/30",
  functional: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  breather: "bg-green-500/20 text-green-300 border-green-500/30",
};

const TENSION_COLORS: Record<string, string> = {
  low: "bg-emerald-500/20 text-emerald-300",
  medium: "bg-yellow-500/20 text-yellow-300",
  high: "bg-orange-500/20 text-orange-300",
  explosive: "bg-red-500/20 text-red-300",
};

const RHYTHM_ICONS: Record<string, React.ReactNode> = {
  contemplative: <Eye className="w-3 h-3" />,
  fluid: <Wind className="w-3 h-3" />,
  frenetic: <Zap className="w-3 h-3" />,
};

const SENSE_ICONS: Record<string, React.ReactNode> = {
  visão: <Eye className="w-3 h-3" />,
  audição: <Ear className="w-3 h-3" />,
  tato: <Hand className="w-3 h-3" />,
  olfato: <Wind className="w-3 h-3" />,
};

const TEMPLATE_ICON_OPTIONS: { key: string; icon: LucideIcon; label: string }[] = [
  { key: "Star", icon: Star, label: "Estrela" },
  { key: "Swords", icon: Swords, label: "Espadas" },
  { key: "Shield", icon: Shield, label: "Escudo" },
  { key: "Crown", icon: Crown, label: "Coroa" },
  { key: "Skull", icon: Skull, label: "Crânio" },
  { key: "Heart", icon: Heart, label: "Coração" },
  { key: "Flame", icon: Flame, label: "Chama" },
  { key: "Zap", icon: Zap, label: "Raio" },
  { key: "Eye", icon: Eye, label: "Olho" },
  { key: "Moon", icon: Moon, label: "Lua" },
  { key: "Sun", icon: Sun, label: "Sol" },
  { key: "Mountain", icon: Mountain, label: "Montanha" },
  { key: "Compass", icon: Compass, label: "Bússola" },
  { key: "Sparkles", icon: Sparkles, label: "Brilho" },
  { key: "Trophy", icon: Trophy, label: "Troféu" },
  { key: "Lightbulb", icon: Lightbulb, label: "Ideia" },
];

const TEMPLATE_ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  TEMPLATE_ICON_OPTIONS.map((o) => [o.key, o.icon])
);

const TEMPLATE_COLOR_OPTIONS = [
  { key: "text-primary bg-primary/10 border-primary/30", label: "Dourado" },
  { key: "text-red-400 bg-red-400/10 border-red-400/30", label: "Vermelho" },
  { key: "text-blue-400 bg-blue-400/10 border-blue-400/30", label: "Azul" },
  { key: "text-purple-400 bg-purple-400/10 border-purple-400/30", label: "Roxo" },
  { key: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30", label: "Verde" },
  { key: "text-pink-400 bg-pink-400/10 border-pink-400/30", label: "Rosa" },
  { key: "text-cyan-400 bg-cyan-400/10 border-cyan-400/30", label: "Ciano" },
  { key: "text-amber-400 bg-amber-400/10 border-amber-400/30", label: "Âmbar" },
];

const DIRECTOR_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scene-director`;

export function SceneDirectorDialog({
  open,
  onOpenChange,
  storyContext,
  rawContext,
  characterProfiles,
  characterRelationships,
  lastChapterSnippet,
  onStartGeneration,
  savedSkeletons = [],
  onSaveSkeleton,
  onDeleteSkeleton,
  customTemplates = [],
  onSaveCustomTemplate,
  onDeleteCustomTemplate,
}: SceneDirectorDialogProps) {
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [saveTitle, setSaveTitle] = useState("");
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateDesc, setTemplateDesc] = useState("");
  const [templateIcon, setTemplateIcon] = useState("Star");
  const [templateColor, setTemplateColor] = useState("text-primary bg-primary/10 border-primary/30");

  // Step 0: Suggestions
  const [suggestions, setSuggestions] = useState<SceneSuggestion[]>([]);
  const [selectedSuggestion, setSelectedSuggestion] = useState<number | null>(null);

  // Step 1: Scene Config
  const [sceneTitle, setSceneTitle] = useState("");
  const [sceneType, setSceneType] = useState("dramatic");
  const [sceneTension, setSceneTension] = useState("medium");
  const [sceneCharacters, setSceneCharacters] = useState<string[]>([]);
  const [sceneConflict, setSceneConflict] = useState("");
  const [sceneEmotionalTone, setSceneEmotionalTone] = useState("");
  const [sceneNotes, setSceneNotes] = useState("");

  // Step 2: Skeleton
  const [skeleton, setSkeleton] = useState<SceneSkeleton | null>(null);
  const [editingBeatIndex, setEditingBeatIndex] = useState<number | null>(null);

  // Step 3: Final prompt
  const [additionalNotes, setAdditionalNotes] = useState("");

  // Available character names
  const availableCharacters = [
    ...(characterProfiles || []).map((p) => p.name),
    ...(rawContext?.characters || []).map((c) => c.name),
  ].filter((n, i, a) => a.indexOf(n) === i);

  const buildRequestBody = useCallback(
    (action: string, extra?: any) => ({
      action,
      storyContext: {
        summary: storyContext?.summary,
        characters: rawContext?.characters || [],
        locations: rawContext?.locations || [],
        abilities: rawContext?.abilities || [],
        creatures: rawContext?.creatures || [],
      },
      lastChapterSnippet: lastChapterSnippet?.slice(-2000) || "",
      characterProfiles: characterProfiles || [],
      characterRelationships: characterRelationships || [],
      ...extra,
    }),
    [storyContext, rawContext, lastChapterSnippet, characterProfiles, characterRelationships]
  );

  // ═══════════════════════════════════════════════════════════════
  // ACTIONS
  // ═══════════════════════════════════════════════════════════════

  const fetchSuggestions = useCallback(async () => {
    setIsLoading(true);
    try {
      const resp = await fetch(DIRECTOR_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify(buildRequestBody("suggest")),
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        throw new Error(data.error || `HTTP ${resp.status}`);
      }

      const data = await resp.json();
      setSuggestions(data.suggestions || []);
      if (!data.suggestions?.length) {
        toast({ title: "Nenhuma sugestão gerada", description: "Tente adicionar mais contexto à história." });
      }
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "Erro ao buscar sugestões", description: (e as Error).message });
    } finally {
      setIsLoading(false);
    }
  }, [buildRequestBody]);

  const generateSkeleton = useCallback(async () => {
    setIsLoading(true);
    try {
      const resp = await fetch(DIRECTOR_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify(
          buildRequestBody("generate_skeleton", {
            sceneConfig: {
              title: sceneTitle,
              type: sceneType,
              tension: sceneTension,
              characters: sceneCharacters,
              conflict: sceneConflict,
              emotionalTone: sceneEmotionalTone,
              notes: sceneNotes,
            },
          })
        ),
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        throw new Error(data.error || `HTTP ${resp.status}`);
      }

      const data = await resp.json();
      if (data.error) throw new Error(data.error);
      setSkeleton(data as SceneSkeleton);
      setStep(2);
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "Erro ao gerar esqueleto", description: (e as Error).message });
    } finally {
      setIsLoading(false);
    }
  }, [buildRequestBody, sceneTitle, sceneType, sceneTension, sceneCharacters, sceneConflict, sceneEmotionalTone, sceneNotes]);

  const handleSelectSuggestion = (index: number) => {
    setSelectedSuggestion(index);
    const s = suggestions[index];
    setSceneTitle(s.title);
    setSceneType(s.type);
    setSceneTension(s.tension);
    setSceneCharacters(s.characters);
    setSceneConflict(s.description);
    setSceneEmotionalTone(s.emotionalArc);
    setSceneNotes(s.hooks.join("; "));
  };

  const handleStartGeneration = () => {
    if (!skeleton) return;

    // Convert skeleton to structured plan text for the pipeline
    const planText = skeletonToPlanText(skeleton);
    onStartGeneration(skeleton, additionalNotes ? `${planText}\n\n## NOTAS ADICIONAIS\n${additionalNotes}` : planText);
    handleReset();
    onOpenChange(false);
  };

  const handleReset = () => {
    setStep(0);
    setSuggestions([]);
    setSelectedSuggestion(null);
    setSceneTitle("");
    setSceneType("dramatic");
    setSceneTension("medium");
    setSceneCharacters([]);
    setSceneConflict("");
    setSceneEmotionalTone("");
    setSceneNotes("");
    setSkeleton(null);
    setEditingBeatIndex(null);
    setAdditionalNotes("");
    setShowSaved(false);
    setSaveTitle("");
    setShowSaveTemplate(false);
    setTemplateName("");
    setTemplateDesc("");
    setTemplateIcon("Star");
    setTemplateColor("text-primary bg-primary/10 border-primary/30");
  };

  const handleSaveSkeleton = () => {
    if (!skeleton || !onSaveSkeleton) return;
    const title = saveTitle.trim() || skeleton.sceneTitle || "Esqueleto sem título";
    onSaveSkeleton(title, skeleton, {
      title: sceneTitle,
      type: sceneType,
      tension: sceneTension,
      characters: sceneCharacters,
      conflict: sceneConflict,
      emotionalTone: sceneEmotionalTone,
    });
    setSaveTitle("");
  };

  const handleSaveAsTemplate = () => {
    if (!onSaveCustomTemplate) return;
    const name = templateName.trim();
    if (!name) {
      toast({ variant: "destructive", title: "Nome obrigatório", description: "Dê um nome ao template." });
      return;
    }
    onSaveCustomTemplate({
      name,
      description: templateDesc.trim(),
      icon: templateIcon,
      color: templateColor,
      config: {
        title: sceneTitle,
        type: sceneType as CustomTemplate["config"]["type"],
        tension: sceneTension as CustomTemplate["config"]["tension"],
        conflict: sceneConflict,
        emotionalTone: sceneEmotionalTone,
        notes: sceneNotes,
      },
    });
    setShowSaveTemplate(false);
    setTemplateName("");
    setTemplateDesc("");
    setTemplateIcon("Star");
    setTemplateColor("text-primary bg-primary/10 border-primary/30");
  };

  const handleLoadSkeleton = (saved: SavedSkeleton) => {
    setSkeleton(saved.skeleton);
    if (saved.scene_config) {
      setSceneTitle(saved.scene_config.title || saved.skeleton.sceneTitle || "");
      setSceneType(saved.scene_config.type || "dramatic");
      setSceneTension(saved.scene_config.tension || "medium");
      setSceneCharacters(saved.scene_config.characters || []);
      setSceneConflict(saved.scene_config.conflict || "");
      setSceneEmotionalTone(saved.scene_config.emotionalTone || "");
    } else {
      setSceneTitle(saved.skeleton.sceneTitle || "");
    }
    setShowSaved(false);
    setStep(2);
    toast({ title: "Esqueleto carregado", description: `"${saved.title}" pronto para edição.` });
  };

  const toggleCharacter = (name: string) => {
    setSceneCharacters((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    );
  };

  // Beat editing
  const updateBeat = (index: number, field: keyof SceneBeat, value: any) => {
    if (!skeleton) return;
    const newBeats = [...skeleton.beats];
    newBeats[index] = { ...newBeats[index], [field]: value };
    setSkeleton({ ...skeleton, beats: newBeats });
  };

  const removeBeat = (index: number) => {
    if (!skeleton) return;
    setSkeleton({ ...skeleton, beats: skeleton.beats.filter((_, i) => i !== index) });
    setEditingBeatIndex(null);
  };

  const addBeat = () => {
    if (!skeleton) return;
    const newBeat: SceneBeat = {
      name: "Novo Beat",
      primaryFunction: "",
      secondaryFunction: "",
      emotionalTone: "",
      rhythm: "fluid",
      senses: [],
      approximateParagraphs: 3,
    };
    setSkeleton({ ...skeleton, beats: [...skeleton.beats, newBeat] });
    setEditingBeatIndex(skeleton.beats.length);
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleReset(); onOpenChange(v); }}>
      <DialogContent className="max-w-3xl max-h-[90vh] h-[90vh] sm:h-auto flex flex-col bg-card border-border overflow-hidden">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-primary" />
            Diretor de Cena — {STEPS[step].label}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">{STEPS[step].description}</p>
        </DialogHeader>

        {/* Step indicators */}
        <div className="flex items-center gap-1.5 px-1">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center gap-1.5 flex-1">
              <button
                onClick={() => {
                  if (i < step) setStep(i);
                  if (i === 2 && !skeleton) return;
                }}
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-all",
                  i === step
                    ? "bg-primary text-primary-foreground"
                    : i < step
                    ? "bg-primary/20 text-primary cursor-pointer"
                    : "bg-muted text-muted-foreground"
                )}
              >
                <s.icon className="w-3 h-3" />
                <span className="hidden sm:inline">{s.label}</span>
              </button>
              {i < STEPS.length - 1 && (
                <div className={cn("flex-1 h-px", i < step ? "bg-primary/40" : "bg-border")} />
              )}
            </div>
          ))}
        </div>

        <ScrollArea className="flex-1 min-h-0 pr-4">
          {/* ═════════ STEP 0: Auto-Suggestions ═════════ */}
          {step === 0 && (
            <div className="space-y-4 py-2">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  A IA analisa o contexto e sugere próximas cenas possíveis.
                </p>
                <Button
                  onClick={fetchSuggestions}
                  disabled={isLoading}
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                >
                  {isLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {suggestions.length ? "Regenerar" : "Gerar Sugestões"}
                </Button>
              </div>

              {isLoading && suggestions.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">Analisando contexto e gerando sugestões...</p>
                </div>
              )}

              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => handleSelectSuggestion(i)}
                  className={cn(
                    "w-full text-left p-4 rounded-lg border transition-all",
                    selectedSuggestion === i
                      ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                      : "border-border bg-muted/30 hover:border-primary/40"
                  )}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h4 className="font-semibold text-sm">{s.title}</h4>
                    <div className="flex gap-1.5 shrink-0">
                      <Badge variant="outline" className={cn("text-[10px]", TYPE_COLORS[s.type])}>
                        {TYPE_LABELS[s.type] || s.type}
                      </Badge>
                      <Badge variant="outline" className={cn("text-[10px]", TENSION_COLORS[s.tension])}>
                        {TENSION_LABELS[s.tension] || s.tension}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{s.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {s.characters.map((c) => (
                      <Badge key={c} variant="secondary" className="text-[10px]">
                        {c}
                      </Badge>
                    ))}
                  </div>
                  {s.hooks.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {s.hooks.map((h, hi) => (
                        <span key={hi} className="text-[10px] text-primary/70 italic">
                          🔗 {h}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1">
                    <Heart className="w-3 h-3" /> {s.emotionalArc}
                  </p>
                </button>
              ))}

              {suggestions.length === 0 && !isLoading && (
                <div className="text-center py-4 text-muted-foreground">
                  <Lightbulb className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Clique em "Gerar Sugestões" ou escolha um template abaixo.</p>
                </div>
              )}

              {/* ── Templates de Cena ── */}
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  📋 Templates de Cena
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SCENE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => {
                        setSceneTitle(tpl.config.title);
                        setSceneType(tpl.config.type);
                        setSceneTension(tpl.config.tension);
                        setSceneConflict(tpl.config.conflict);
                        setSceneEmotionalTone(tpl.config.emotionalTone);
                        setSceneNotes(tpl.config.notes);
                        setStep(1);
                        toast({ title: `Template "${tpl.name}" aplicado`, description: "Ajuste os campos conforme necessário." });
                      }}
                      className={cn(
                        "flex flex-col items-center gap-1.5 p-3 rounded-lg border transition-all text-center hover:scale-[1.02]",
                        "border-border bg-muted/20 hover:border-primary/40 hover:bg-primary/5"
                      )}
                    >
                      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center border", tpl.color)}>
                        <tpl.icon className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-medium">{tpl.name}</span>
                      <span className="text-[10px] text-muted-foreground leading-tight line-clamp-2">{tpl.description}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* ── Templates Personalizados ── */}
              {customTemplates.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    ⭐ Meus Templates
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {customTemplates.map((ct) => (
                      <div key={ct.id} className="relative group">
                        <button
                          onClick={() => {
                            setSceneTitle(ct.config.title);
                            setSceneType(ct.config.type);
                            setSceneTension(ct.config.tension);
                            setSceneConflict(ct.config.conflict);
                            setSceneEmotionalTone(ct.config.emotionalTone);
                            setSceneNotes(ct.config.notes);
                            setStep(1);
                            toast({ title: `Template "${ct.name}" aplicado`, description: "Ajuste os campos conforme necessário." });
                          }}
                          className={cn(
                            "flex flex-col items-center gap-1.5 p-3 rounded-lg border transition-all text-center hover:scale-[1.02] w-full",
                            "border-primary/20 bg-primary/5 hover:border-primary/40 hover:bg-primary/10"
                          )}
                        >
                          <div className={cn("w-8 h-8 rounded-full flex items-center justify-center border", ct.color || "border-primary/30 bg-primary/10")}>
                            {(() => {
                              const IconComp = TEMPLATE_ICON_MAP[ct.icon] || Star;
                              return <IconComp className="w-4 h-4" />;
                            })()}
                          </div>
                          <span className="text-xs font-medium">{ct.name}</span>
                          {ct.description && (
                            <span className="text-[10px] text-muted-foreground leading-tight line-clamp-2">{ct.description}</span>
                          )}
                        </button>
                        {onDeleteCustomTemplate && (
                          <button
                            onClick={(e) => { e.stopPropagation(); onDeleteCustomTemplate(ct.id); }}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ═════════ STEP 1: Scene Configuration ═════════ */}
          {step === 1 && (
            <div className="space-y-4 py-2">
              <div>
                <Label className="text-xs">Título / Ideia da Cena</Label>
                <Input
                  value={sceneTitle}
                  onChange={(e) => setSceneTitle(e.target.value)}
                  placeholder="Ex: O confronto no salão do conselho"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Tipo de Cena</Label>
                  <Select value={sceneType} onValueChange={setSceneType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dramatic">🔥 Dramática</SelectItem>
                      <SelectItem value="functional">⚙️ Funcional</SelectItem>
                      <SelectItem value="breather">🌿 Respiro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Nível de Tensão</Label>
                  <Select value={sceneTension} onValueChange={setSceneTension}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">🟢 Baixa</SelectItem>
                      <SelectItem value="medium">🟡 Média</SelectItem>
                      <SelectItem value="high">🟠 Alta</SelectItem>
                      <SelectItem value="explosive">🔴 Explosiva</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {availableCharacters.length > 0 && (
                <div>
                  <Label className="text-xs">Personagens na Cena</Label>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {availableCharacters.map((name) => (
                      <Badge
                        key={name}
                        variant={sceneCharacters.includes(name) ? "default" : "outline"}
                        className="cursor-pointer text-xs"
                        onClick={() => toggleCharacter(name)}
                      >
                        {name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <Label className="text-xs">Conflito Central</Label>
                <Textarea
                  value={sceneConflict}
                  onChange={(e) => setSceneConflict(e.target.value)}
                  placeholder="O que está em jogo? Qual é a tensão principal?"
                  rows={3}
                />
              </div>

              <div>
                <Label className="text-xs">Tom Emocional</Label>
                <Input
                  value={sceneEmotionalTone}
                  onChange={(e) => setSceneEmotionalTone(e.target.value)}
                  placeholder="Ex: melancolia resignada → determinação silenciosa"
                />
              </div>

              <div>
                <Label className="text-xs">Notas Adicionais</Label>
                <Textarea
                  value={sceneNotes}
                  onChange={(e) => setSceneNotes(e.target.value)}
                  placeholder="Foreshadowing, ganchos, referências, ou qualquer detalhe importante..."
                  rows={2}
                />
              </div>

              {/* Save as custom template */}
              {onSaveCustomTemplate && (
                <div className="border-t border-border pt-3">
                  {!showSaveTemplate ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowSaveTemplate(true)}
                      className="gap-1.5 text-xs w-full"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      Salvar como Template Reutilizável
                    </Button>
                  ) : (
                    <div className="space-y-2 p-3 rounded-lg border border-primary/20 bg-primary/5">
                      <p className="text-xs font-medium text-primary flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5" />
                        Salvar Configuração como Template
                      </p>
                      <Input
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        placeholder="Nome do template (ex: Meu Confronto Épico)"
                        className="h-8 text-xs"
                        onKeyDown={(e) => e.key === "Enter" && handleSaveAsTemplate()}
                      />
                      <Input
                        value={templateDesc}
                        onChange={(e) => setTemplateDesc(e.target.value)}
                        placeholder="Descrição curta (opcional)"
                        className="h-8 text-xs"
                      />
                      {/* Icon picker */}
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-1.5">Ícone</p>
                        <div className="flex flex-wrap gap-1">
                          {TEMPLATE_ICON_OPTIONS.map((opt) => {
                            const IconComp = opt.icon;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => setTemplateIcon(opt.key)}
                                title={opt.label}
                                className={cn(
                                  "w-7 h-7 rounded-md flex items-center justify-center border transition-all",
                                  templateIcon === opt.key
                                    ? "border-primary bg-primary/20 text-primary"
                                    : "border-border bg-muted/30 text-muted-foreground hover:border-primary/40"
                                )}
                              >
                                <IconComp className="w-3.5 h-3.5" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      {/* Color picker */}
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-1.5">Cor</p>
                        <div className="flex flex-wrap gap-1.5">
                          {TEMPLATE_COLOR_OPTIONS.map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => setTemplateColor(opt.key)}
                              title={opt.label}
                              className={cn(
                                "w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all",
                                opt.key,
                                templateColor === opt.key
                                  ? "ring-2 ring-primary ring-offset-1 ring-offset-background scale-110"
                                  : "opacity-60 hover:opacity-100"
                              )}
                            >
                              {(() => {
                                const IconComp = TEMPLATE_ICON_MAP[templateIcon] || Star;
                                return <IconComp className="w-3 h-3" />;
                              })()}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setShowSaveTemplate(false)} className="text-xs flex-1">
                          Cancelar
                        </Button>
                        <Button size="sm" onClick={handleSaveAsTemplate} className="text-xs flex-1 gap-1">
                          <Save className="w-3 h-3" />
                          Salvar Template
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ═════════ STEP 2: Skeleton Preview & Edit ═════════ */}
          {step === 2 && skeleton && (
            <div className="space-y-4 py-2">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-sm">{skeleton.sceneTitle}</h3>
                  <div className="flex gap-1.5 mt-1">
                    <Badge variant="outline" className={cn("text-[10px]", TYPE_COLORS[skeleton.classification.type] || "")}>
                      {TYPE_LABELS[skeleton.classification.type] || skeleton.classification.type}
                    </Badge>
                    <Badge variant="outline" className={cn("text-[10px]", TENSION_COLORS[skeleton.classification.tension] || "")}>
                      {TENSION_LABELS[skeleton.classification.tension] || skeleton.classification.tension}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {skeleton.estimatedLength}
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {onSaveSkeleton && (
                    <Button variant="ghost" size="sm" onClick={() => setShowSaved(!showSaved)} className="gap-1 text-xs">
                      <FolderOpen className="w-3 h-3" />
                      {savedSkeletons.length > 0 ? `Salvos (${savedSkeletons.length})` : "Salvos"}
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={generateSkeleton} disabled={isLoading} className="gap-1 text-xs">
                    <RefreshCw className={cn("w-3 h-3", isLoading && "animate-spin")} />
                    Regenerar
                  </Button>
                </div>
              </div>

              {/* Save skeleton bar */}
              {onSaveSkeleton && (
                <div className="flex items-center gap-2">
                  <Input
                    value={saveTitle}
                    onChange={(e) => setSaveTitle(e.target.value)}
                    placeholder={skeleton.sceneTitle || "Nome do esqueleto..."}
                    className="h-7 text-xs flex-1"
                    onKeyDown={(e) => e.key === "Enter" && handleSaveSkeleton()}
                  />
                  <Button variant="outline" size="sm" onClick={handleSaveSkeleton} className="gap-1 text-xs h-7 shrink-0">
                    <Save className="w-3 h-3" />
                    Salvar
                  </Button>
                </div>
              )}

              {/* Saved skeletons list */}
              {showSaved && savedSkeletons.length > 0 && (
                <div className="border border-border rounded-lg p-2 space-y-1.5 bg-muted/20">
                  <h5 className="text-[10px] font-semibold text-muted-foreground uppercase">Esqueletos Salvos</h5>
                  {savedSkeletons.map((saved) => (
                    <div
                      key={saved.id}
                      className="flex items-center justify-between p-2 rounded-md border border-border hover:border-primary/30 bg-background transition-all"
                    >
                      <button
                        onClick={() => handleLoadSkeleton(saved)}
                        className="flex-1 text-left"
                      >
                        <span className="text-xs font-medium">{saved.title}</span>
                        <span className="text-[10px] text-muted-foreground ml-2 flex items-center gap-1 inline-flex">
                          <Clock className="w-2.5 h-2.5" />
                          {format(new Date(saved.created_at), "dd/MM HH:mm")}
                        </span>
                      </button>
                      {onDeleteSkeleton && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 text-destructive shrink-0"
                          onClick={() => onDeleteSkeleton(saved.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Continuity */}
              {skeleton.continuityPoint && (
                <div className="text-xs p-2.5 rounded-lg bg-muted/50 border border-border">
                  <span className="font-semibold text-primary">📌 Continuidade:</span>{" "}
                  {skeleton.continuityPoint}
                </div>
              )}

              {/* Emotional Arc */}
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                <h4 className="text-xs font-semibold text-primary mb-2 flex items-center gap-1">
                  <Heart className="w-3 h-3" /> Arco Emocional
                </h4>
                <div className="flex items-center gap-2 text-xs">
                  <span className="bg-muted px-2 py-0.5 rounded">{skeleton.emotionalArc.initialState}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className="text-primary/80 italic">{skeleton.emotionalArc.catalyst}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className="bg-primary/20 text-primary px-2 py-0.5 rounded">{skeleton.emotionalArc.finalState}</span>
                </div>
              </div>

              {/* Beats */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold flex items-center gap-1">
                    <Layers className="w-3 h-3" /> Beats Narrativos ({skeleton.beats.length})
                  </h4>
                  <Button variant="ghost" size="sm" onClick={addBeat} className="text-xs gap-1 h-6">
                    <Plus className="w-3 h-3" /> Beat
                  </Button>
                </div>

                <div className="space-y-2">
                  {skeleton.beats.map((beat, i) => (
                    <div
                      key={i}
                      className={cn(
                        "border rounded-lg p-3 transition-all",
                        editingBeatIndex === i
                          ? "border-primary bg-primary/5"
                          : "border-border bg-muted/20 hover:border-primary/30"
                      )}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <GripVertical className="w-3 h-3 text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground">Beat {i + 1}</span>
                          {editingBeatIndex !== i ? (
                            <span className="text-xs font-semibold">{beat.name}</span>
                          ) : (
                            <Input
                              value={beat.name}
                              onChange={(e) => updateBeat(i, "name", e.target.value)}
                              className="h-6 text-xs w-40"
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <Badge variant="secondary" className="text-[10px] gap-0.5">
                            {RHYTHM_ICONS[beat.rhythm]} {beat.rhythm}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5"
                            onClick={() => setEditingBeatIndex(editingBeatIndex === i ? null : i)}
                          >
                            <Pencil className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5 text-destructive"
                            onClick={() => removeBeat(i)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      {editingBeatIndex === i ? (
                        <div className="space-y-2 mt-2">
                          <div>
                            <Label className="text-[10px]">Função Primária</Label>
                            <Textarea
                              value={beat.primaryFunction}
                              onChange={(e) => updateBeat(i, "primaryFunction", e.target.value)}
                              rows={2}
                              className="text-xs"
                            />
                          </div>
                          <div>
                            <Label className="text-[10px]">Função Secundária</Label>
                            <Input
                              value={beat.secondaryFunction}
                              onChange={(e) => updateBeat(i, "secondaryFunction", e.target.value)}
                              className="h-7 text-xs"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <Label className="text-[10px]">Tom Emocional</Label>
                              <Input
                                value={beat.emotionalTone}
                                onChange={(e) => updateBeat(i, "emotionalTone", e.target.value)}
                                className="h-7 text-xs"
                              />
                            </div>
                            <div>
                              <Label className="text-[10px]">Ritmo</Label>
                              <Select value={beat.rhythm} onValueChange={(v) => updateBeat(i, "rhythm", v)}>
                                <SelectTrigger className="h-7 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="contemplative">Contemplativo</SelectItem>
                                  <SelectItem value="fluid">Fluido</SelectItem>
                                  <SelectItem value="frenetic">Frenético</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <div>
                            <Label className="text-[10px]">Notas de Diálogo</Label>
                            <Input
                              value={beat.dialogueNotes || ""}
                              onChange={(e) => updateBeat(i, "dialogueNotes", e.target.value)}
                              className="h-7 text-xs"
                              placeholder="Notas sobre diálogos neste beat"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">{beat.primaryFunction}</p>
                          {beat.emotionalTone && (
                            <p className="text-[10px] italic text-primary/70">♫ {beat.emotionalTone}</p>
                          )}
                          {beat.senses.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {beat.senses.map((s, si) => (
                                <span key={si} className="text-[10px] bg-muted px-1.5 py-0.5 rounded">
                                  {s}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Atmosphere */}
              {skeleton.atmosphere && (
                <div className="p-3 rounded-lg bg-muted/30 border border-border space-y-1.5">
                  <h4 className="text-xs font-semibold">🌙 Atmosfera</h4>
                  <p className="text-[10px]">
                    <span className="text-primary/70">Visual:</span> {skeleton.atmosphere.visualTone}
                  </p>
                  <p className="text-[10px]">
                    <span className="text-primary/70">Sons:</span> {skeleton.atmosphere.soundscape}
                  </p>
                  <p className="text-[10px]">
                    <span className="text-primary/70">Texturas:</span> {skeleton.atmosphere.textures}
                  </p>
                </div>
              )}

              {/* Foreshadowing */}
              {skeleton.foreshadowing?.length > 0 && (
                <div className="p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/20">
                  <h4 className="text-xs font-semibold text-yellow-400 mb-1">🔮 Foreshadowing</h4>
                  <ul className="space-y-0.5">
                    {skeleton.foreshadowing.map((f, i) => (
                      <li key={i} className="text-[10px] text-muted-foreground">• {f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Final Hook */}
              {skeleton.finalHook && (
                <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/20">
                  <h4 className="text-xs font-semibold text-red-400 mb-1">🎣 Gancho Final</h4>
                  <p className="text-[10px] text-muted-foreground">{skeleton.finalHook.description}</p>
                  <Badge variant="outline" className="text-[10px] mt-1">
                    {skeleton.finalHook.type.replace(/_/g, " ")}
                  </Badge>
                </div>
              )}
            </div>
          )}

          {/* ═════════ STEP 3: Generate ═════════ */}
          {step === 3 && (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <Play className="w-4 h-4 text-primary" />
                  Pronto para gerar
                </h4>
                <p className="text-xs text-muted-foreground mb-3">
                  O esqueleto será usado como plano estruturado para o pipeline de geração
                  (Planejamento → Escrita → Revisão).
                </p>

                {skeleton && (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Cena:</span>
                      <span className="font-medium">{skeleton.sceneTitle}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Beats:</span>
                      <span>{skeleton.beats.length} beats narrativos</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Extensão:</span>
                      <span>{skeleton.estimatedLength}</span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <Label className="text-xs">Notas adicionais para a IA (opcional)</Label>
                <Textarea
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="Instruções extras: tom específico, coisas a evitar, detalhes a incluir..."
                  rows={3}
                />
              </div>
            </div>
          )}
        </ScrollArea>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={step === 0}
            className="gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            Voltar
          </Button>

          <div className="flex items-center gap-2">
            {step === 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep(1)}
                className="gap-1"
              >
                Pular para configuração
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}

            {step === 0 && selectedSuggestion !== null && (
              <Button
                size="sm"
                onClick={() => setStep(1)}
                className="gap-1"
              >
                Usar esta sugestão
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}

            {step === 1 && (
              <Button
                size="sm"
                onClick={generateSkeleton}
                disabled={isLoading || !sceneTitle.trim()}
                className="gap-1"
              >
                {isLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                Gerar Esqueleto
              </Button>
            )}

            {step === 2 && (
              <Button size="sm" onClick={() => setStep(3)} className="gap-1">
                Revisar & Gerar
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}

            {step === 3 && (
              <Button
                size="sm"
                onClick={handleStartGeneration}
                disabled={!skeleton}
                className="gap-1 bg-primary"
              >
                <Play className="w-3.5 h-3.5" />
                Iniciar Geração
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════
// HELPER: Convert skeleton to plan text for the pipeline
// ═══════════════════════════════════════════════════════════════

function skeletonToPlanText(skeleton: SceneSkeleton): string {
  const lines: string[] = [];

  lines.push(`### CLASSIFICAÇÃO DA CENA`);
  lines.push(`- Tipo: ${skeleton.classification.type}`);
  lines.push(`- Tensão: ${skeleton.classification.tension}`);
  lines.push(`- Ritmo dominante: ${skeleton.classification.rhythm}`);
  lines.push(`- Densidade emocional: ${skeleton.classification.emotionalDensity}`);
  lines.push("");

  if (skeleton.continuityPoint) {
    lines.push(`### PONTO DE CONTINUIDADE`);
    lines.push(skeleton.continuityPoint);
    lines.push("");
  }

  lines.push(`### ARCO EMOCIONAL DO PROTAGONISTA`);
  lines.push(`- Estado inicial: ${skeleton.emotionalArc.initialState}`);
  lines.push(`- Catalisador: ${skeleton.emotionalArc.catalyst}`);
  lines.push(`- Estado final: ${skeleton.emotionalArc.finalState}`);
  lines.push("");

  lines.push(`### BEATS NARRATIVOS (${skeleton.beats.length} beats)`);
  skeleton.beats.forEach((b, i) => {
    lines.push("");
    lines.push(`**Beat ${i + 1} - ${b.name}**`);
    lines.push(`- Função primária: ${b.primaryFunction}`);
    if (b.secondaryFunction) lines.push(`- Função secundária: ${b.secondaryFunction}`);
    lines.push(`- Tom emocional: ${b.emotionalTone}`);
    lines.push(`- Ritmo: ${b.rhythm}`);
    if (b.senses.length) lines.push(`- Sentidos: ${b.senses.join(", ")}`);
    if (b.dialogueNotes) lines.push(`- Diálogos: ${b.dialogueNotes}`);
    lines.push(`- ~${b.approximateParagraphs} parágrafos`);
  });
  lines.push("");

  if (skeleton.characterDynamics?.length) {
    lines.push(`### PERSONAGENS E DINÂMICAS`);
    skeleton.characterDynamics.forEach((d) => {
      lines.push(`- ${d.character}: quer ${d.want} | tensão: ${d.tension}`);
    });
    lines.push("");
  }

  lines.push(`### ATMOSFERA SENSORIAL`);
  lines.push(`- Visual: ${skeleton.atmosphere.visualTone}`);
  lines.push(`- Sons: ${skeleton.atmosphere.soundscape}`);
  lines.push(`- Texturas: ${skeleton.atmosphere.textures}`);
  lines.push("");

  if (skeleton.foreshadowing?.length) {
    lines.push(`### FORESHADOWING`);
    skeleton.foreshadowing.forEach((f) => lines.push(`- ${f}`));
    lines.push("");
  }

  if (skeleton.finalHook) {
    lines.push(`### GANCHO FINAL`);
    lines.push(`- Tipo: ${skeleton.finalHook.type}`);
    lines.push(`- ${skeleton.finalHook.description}`);
  }

  return lines.join("\n");
}
