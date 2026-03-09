import { useState, useRef, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Globe,
  Send,
  Loader2,
  Users,
  MapPin,
  Building2,
  Swords,
  Bug,
  ScrollText,
  Route,
  Sparkles,
  X,
  ChevronDown,
  ChevronRight,
  FileText,
  Upload,
  Check,
  Paperclip,
  File,
} from "lucide-react";
import { useWorldDirector, WorldArtifact, WorldBuildingState, ExistingWorldContext, WizardStep, WizardOutputLevel } from "@/hooks/useWorldDirector";
import { CharacterProfile } from "@/components/CharacterProfilesDialog";
import { StoryContextData } from "@/components/StoryContextSection";
import { cn } from "@/lib/utils";
import { extractFileText, isValidUploadFile } from "@/utils/extractFileText";
import { toast } from "@/hooks/use-toast";

interface WorldDirectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingContext?: ExistingWorldContext;
  onComplete: (data: {
    title: string;
    protagonist: CharacterProfile;
    worldContext: StoryContextData;
    worldDescription: string;
    tags: string[];
  }) => void;
  onExpandComplete?: (data: {
    worldContext: StoryContextData;
    summary: string;
    tags: string[];
  }) => void;
}

const ARTIFACT_SECTIONS: {
  key: keyof WorldBuildingState;
  label: string;
  icon: typeof Users;
  color: string;
}[] = [
  { key: "characters", label: "Personagens", icon: Users, color: "text-blue-400" },
  { key: "locations", label: "Locais", icon: MapPin, color: "text-green-400" },
  { key: "cities", label: "Cidades", icon: Building2, color: "text-amber-400" },
  { key: "abilities", label: "Habilidades", icon: Swords, color: "text-red-400" },
  { key: "creatures", label: "Criaturas", icon: Bug, color: "text-purple-400" },
  { key: "rules", label: "Regras do Mundo", icon: ScrollText, color: "text-cyan-400" },
  { key: "arcs", label: "Arcos Narrativos", icon: Route, color: "text-orange-400" },
];

const QUICK_PROMPTS = [
  { label: "Criar mundo do zero", prompt: "Quero criar um mundo completamente novo para minha light novel. Me guie desde o início." },
  { label: "Analisar referência", prompt: "Quero analisar uma obra de referência para me inspirar. Vou colar o texto a seguir." },
  { label: "Sistema de poder", prompt: "Quero começar definindo o sistema de poder/magia do meu mundo. Me ajude a criar algo único." },
  { label: "Mundo político", prompt: "Quero um mundo com intrigas políticas complexas entre reinos e facções. Me ajude a estruturar." },
];

const EXPAND_QUICK_PROMPTS = [
  { label: "Aprofundar personagens", prompt: "Quero aprofundar os personagens existentes — motivações ocultas, conflitos internos e arcos de desenvolvimento." },
  { label: "Expandir geografia", prompt: "Quero expandir a geografia do mundo — novos locais, regiões inexploradas e suas conexões." },
  { label: "Adicionar facções", prompt: "Quero criar facções e organizações que interagem com os elementos existentes do mundo." },
  { label: "Regras e mistérios", prompt: "Quero definir regras profundas do mundo e mistérios que conectem os elementos existentes." },
];

export function WorldDirectorDialog({
  open,
  onOpenChange,
  existingContext,
  onComplete,
  onExpandComplete,
}: WorldDirectorDialogProps) {
  const director = useWorldDirector();
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"chat" | "wizard">("chat");
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(["characters"]));
  const [pendingFile, setPendingFile] = useState<{ file: File; text: string } | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize with existing context when opening for an existing story
  useEffect(() => {
    if (open && existingContext && !hasInitialized) {
      director.initWithContext(existingContext);
      setHasInitialized(true);
    }
    if (!open) {
      setHasInitialized(false);
    }
  }, [open, existingContext, hasInitialized]);

  useEffect(() => {
    director.setWizardEnabled(mode === "wizard");
  }, [mode, director]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [director.messages.length, director.streamingContent]);

  const handleSend = () => {
    if (!input.trim() && !pendingFile) return;
    if (director.isLoading) return;
    
    let fullMessage = input.trim();
    if (pendingFile) {
      const fileHeader = `\n\n---\n📄 **Arquivo anexado: ${pendingFile.file.name}** (${(pendingFile.file.size / 1024).toFixed(0)}KB)\n\n${pendingFile.text}\n---\n`;
      fullMessage = fullMessage ? `${fullMessage}\n${fileHeader}` : `Analise este arquivo de referência:\n${fileHeader}`;
    }
    
    if (mode === "wizard") {
      director.sendWizardStep(fullMessage);
    } else {
      director.sendMessage(fullMessage);
    }
    setInput("");
    setPendingFile(null);
  };

  const stepsForOutput = (output: WizardOutputLevel): WizardStep[] => {
    if (output === "world_bible") return ["reference", "naming", "world_bible"];
    if (output === "world_plus") return ["reference", "naming", "world_bible", "protagonist", "cast", "premise"];
    return ["reference", "naming", "world_bible", "protagonist", "cast", "premise", "outline"];
  };

  const buildWizardAutoPrompt = (step: WizardStep) => {
    const stepData = (director.wizardState.data[step] as Record<string, unknown> | undefined) ?? {};
    const fields = (stepData.fields as Record<string, unknown> | undefined) ?? {};
    const questions = Array.isArray(fields.questions) ? (fields.questions as unknown[]) : [];
    const answered = questions
      .map((q) => {
        const r = q as Record<string, unknown>;
        const id = typeof r.id === "string" ? r.id : "";
        const question = typeof r.question === "string" ? r.question : "";
        const answer = typeof r.answer === "string" ? r.answer : "";
        if (!answer.trim()) return null;
        return { id, question, answer };
      })
      .filter(Boolean);

    const ref = (director.wizardState.data.reference as Record<string, unknown> | undefined) ?? {};
    const refFields = (ref.fields as Record<string, unknown> | undefined) ?? {};
    const acervo = typeof refFields.acervo === "string" ? refFields.acervo.trim() : "";

    const selectedPath = (refFields.selectedPath as Record<string, unknown> | undefined) ?? null;
    const selectedPathBlock = selectedPath
      ? `\n\nCAMINHO CANONIZADO (obrigatório seguir):\n${JSON.stringify(selectedPath, null, 2)}`
      : "";

    const base = `Você está no modo STEPS. Etapa atual: ${step}.\n\nUse o wizardState acumulado para continuar com coerência e ORIGINALIDADE.\n`;
    const acervoBlock = acervo ? `\n\nACERVO (para análise profunda, sem copiar nomes/termos):\n${acervo}` : "";
    const answersBlock = answered.length
      ? `\n\nRespostas do usuário (campos já preenchidos; trate como requisitos):\n${JSON.stringify(answered, null, 2)}`
      : "\n\nO usuário não respondeu campos ainda; seja proativo e ofereça boas opções e perguntas com sugestões.";
    const instruction = `\n\nTarefas:\n- Gere/refine o conteúdo desta etapa\n- Se existir um CAMINHO CANONIZADO, siga-o como norte do mundo (tema/estética/sistema/conflito)\n- Se precisar perguntar algo, coloque em fields.questions e dê opções em options.suggestions\n- Não copie nomes/termos do acervo\n- Mantenha a resposta autônoma (síntese + caminhos + perguntas quando aplicável)`;

    return `${base}${acervoBlock}${selectedPathBlock}${answersBlock}${instruction}`;
  };

  const canAdvanceWizard = () => {
    const current = director.wizardState.step;
    return director.wizardState.approved[current] === true;
  };

  const advanceWizard = () => {
    const flow = stepsForOutput(director.wizardState.outputLevel);
    const idx = flow.indexOf(director.wizardState.step);
    if (idx < 0) return;
    const next = flow[idx + 1];
    if (!next) return;
    director.setWizardStep(next);
    director.sendWizardStep(buildWizardAutoPrompt(next));
  };

  const currentWizardData = (() => {
    const d = director.wizardState.data[director.wizardState.step] as Record<string, unknown> | undefined;
    const fields = (d?.fields ?? {}) as Record<string, unknown>;
    const options = (d?.options ?? {}) as Record<string, unknown>;
    return { fields, options };
  })();

  const referencePaths = (() => {
    if (director.wizardState.step !== "reference") return [] as Array<Record<string, unknown>>;
    const f = currentWizardData.fields;
    const v = f.originalWorldPaths;
    if (!Array.isArray(v)) return [];
    return v.filter((x) => x && typeof x === "object") as Array<Record<string, unknown>>;
  })();

  const selectedReferencePathIndex = (() => {
    if (director.wizardState.step !== "reference") return -1;
    const step = director.wizardState.step;
    const current = (director.wizardState.data[step] as Record<string, unknown> | undefined) ?? {};
    const currentFields = (current.fields as Record<string, unknown> | undefined) ?? {};
    const selected = currentFields.selectedPath as Record<string, unknown> | undefined;
    if (!selected) return -1;
    const selectedName = typeof selected.name === "string" ? (selected.name as string) : "";
    if (!selectedName) return -1;
    const idx = referencePaths.findIndex((p) => (typeof p.name === "string" ? (p.name as string) : "") === selectedName);
    return idx;
  })();

  const selectReferencePath = (path: Record<string, unknown>) => {
    const step = "reference";
    const current = (director.wizardState.data[step] as Record<string, unknown> | undefined) ?? {};
    const currentFields = (current.fields as Record<string, unknown> | undefined) ?? {};
    director.updateWizardData({
      [step]: {
        ...current,
        fields: { ...currentFields, selectedPath: path },
        options: current.options,
        title: current.title,
      },
    });
  };

  const wizardQuestions = (() => {
    const q = currentWizardData.fields.questions;
    return Array.isArray(q) ? (q as Array<{ id?: string; question?: string; answer?: string }>) : [];
  })();

  const wizardSuggestions = (() => {
    const s = currentWizardData.options.suggestions;
    if (!s || typeof s !== "object") return {} as Record<string, string[]>;
    const rec = s as Record<string, unknown>;
    const out: Record<string, string[]> = {};
    for (const k of Object.keys(rec)) {
      const v = rec[k];
      if (Array.isArray(v) && v.every((x) => typeof x === "string")) out[k] = v as string[];
    }
    return out;
  })();

  const updateQuestionAnswer = (idx: number, answer: string) => {
    const step = director.wizardState.step;
    const current = (director.wizardState.data[step] as Record<string, unknown> | undefined) ?? {};
    const currentFields = (current.fields as Record<string, unknown> | undefined) ?? {};
    const questions = Array.isArray(currentFields.questions) ? ([...currentFields.questions] as unknown[]) : [];
    const prevQ = (questions[idx] as Record<string, unknown> | undefined) ?? {};
    const nextQ = { ...prevQ, answer };
    questions[idx] = nextQ;
    director.updateWizardData({
      [step]: {
        ...current,
        fields: { ...currentFields, questions },
        options: current.options,
        title: current.title,
      },
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!isValidUploadFile(file)) {
      toast({ variant: "destructive", title: "Formato inválido", description: "Use arquivos PDF, TXT ou MD." });
      return;
    }
    
    if (file.size > 10 * 1024 * 1024) {
      toast({ variant: "destructive", title: "Arquivo muito grande", description: "O limite é 10MB." });
      return;
    }
    
    setIsReadingFile(true);
    try {
      const text = await extractFileText(file);
      if (!text.trim()) {
        toast({ variant: "destructive", title: "Arquivo vazio", description: "Não foi possível extrair texto do arquivo." });
        return;
      }
      // Truncate very large files
      const maxChars = 80000;
      const truncated = text.length > maxChars ? text.slice(0, maxChars) + "\n\n[...texto truncado...]" : text;
      setPendingFile({ file, text: truncated });
      toast({ title: "Arquivo carregado", description: `${file.name} pronto para enviar.` });
    } catch (err) {
      console.error("File read error:", err);
      toast({ variant: "destructive", title: "Erro ao ler arquivo", description: "Não foi possível processar o arquivo." });
    } finally {
      setIsReadingFile(false);
      // Reset input so same file can be selected again
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const processDroppedFile = async (file: File) => {
    if (!isValidUploadFile(file)) {
      toast({ variant: "destructive", title: "Formato inválido", description: "Use arquivos PDF, TXT ou MD." });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ variant: "destructive", title: "Arquivo muito grande", description: "O limite é 10MB." });
      return;
    }
    setIsReadingFile(true);
    try {
      const text = await extractFileText(file);
      if (!text.trim()) {
        toast({ variant: "destructive", title: "Arquivo vazio", description: "Não foi possível extrair texto do arquivo." });
        return;
      }
      const maxChars = 80000;
      const truncated = text.length > maxChars ? text.slice(0, maxChars) + "\n\n[...texto truncado...]" : text;
      setPendingFile({ file, text: truncated });
      toast({ title: "Arquivo carregado", description: `${file.name} pronto para enviar.` });
    } catch (err) {
      console.error("File read error:", err);
      toast({ variant: "destructive", title: "Erro ao ler arquivo", description: "Não foi possível processar o arquivo." });
    } finally {
      setIsReadingFile(false);
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    if (e.dataTransfer.types.includes("Files")) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;
    const file = e.dataTransfer.files?.[0];
    if (file) processDroppedFile(file);
  };

  const toggleSection = (key: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleFinalize = () => {
    const exported = director.exportToStory();
    
    // In expand mode, use onExpandComplete to update existing story
    if (director.isExpandMode && onExpandComplete) {
      onExpandComplete({
        worldContext: exported.worldContext,
        summary: exported.summary,
        tags: exported.tags,
      });
      director.reset();
      return;
    }
    
    // New story mode
    if (!exported.protagonist) {
      onComplete({
        title: exported.title,
        protagonist: {
          id: crypto.randomUUID(),
          name: "Protagonista",
          role: "protagonist",
          voiceStyle: "",
          personality: "",
          speechPatterns: "",
          archetype: "",
          archetypeReferences: "",
          backstory: "",
          motivations: "",
          powers: [],
        },
        worldContext: exported.worldContext,
        worldDescription: exported.summary,
        tags: exported.tags,
      });
    } else {
      onComplete({
        title: exported.title,
        protagonist: exported.protagonist,
        worldContext: exported.worldContext,
        worldDescription: exported.summary,
        tags: exported.tags,
      });
    }
    director.reset();
  };

  const totalArtifacts =
    director.worldState.characters.length +
    director.worldState.locations.length +
    director.worldState.cities.length +
    director.worldState.abilities.length +
    director.worldState.creatures.length +
    director.worldState.rules.length +
    director.worldState.arcs.length;

  const handleClose = (v: boolean) => {
    if (!v) director.reset();
    onOpenChange(v);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-[95vw] w-[1200px] max-h-[90vh] h-[85vh] flex flex-col bg-card border-border p-0 gap-0">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/30">
              <Globe className="w-5 h-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="font-serif text-lg">
                {director.isExpandMode ? "Expandir Mundo" : "Diretor de Mundo"}
              </DialogTitle>
              <p className="text-xs text-muted-foreground">
                {director.isExpandMode
                  ? `Expandindo "${existingContext?.storyTitle}" com a Arquiteta de Mundos`
                  : "Construa a espinha dorsal da sua novel com a Arquiteta de Mundos"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Tabs value={mode} onValueChange={(v) => setMode(v as "chat" | "wizard")}>
              <TabsList>
                <TabsTrigger value="chat">Conversa</TabsTrigger>
                <TabsTrigger value="wizard">Steps</TabsTrigger>
              </TabsList>
            </Tabs>
            {totalArtifacts > 0 && (
              <Badge variant="secondary" className="gap-1">
                <Sparkles className="w-3 h-3" />
                {totalArtifacts} elementos
              </Badge>
            )}
            {totalArtifacts > 0 && (
              <Button
                onClick={handleFinalize}
                className="gap-2"
                size="sm"
              >
                <Check className="w-4 h-4" />
                {director.isExpandMode ? "Aplicar Expansão" : "Finalizar Mundo"}
              </Button>
            )}
          </div>
        </div>

        {/* Main content: Chat + Panel */}
        <div className="flex flex-1 overflow-hidden">
          <div
            className="flex-1 flex flex-col border-r border-border min-w-0 relative"
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            {/* Drop overlay */}
            {isDragging && (
              <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm border-2 border-dashed border-primary rounded-lg m-2 pointer-events-none">
                <div className="flex flex-col items-center gap-2 text-primary">
                  <Upload className="w-10 h-10" />
                  <p className="text-sm font-medium">Solte o arquivo aqui</p>
                  <p className="text-xs text-muted-foreground">PDF, TXT ou MD (máx. 10MB)</p>
                </div>
              </div>
            )}
            <ScrollArea className="flex-1 p-4">
              {mode === "wizard" && (
                <div className="mb-4 p-3 rounded-lg border border-border bg-muted/20 space-y-3">
                  <div className="flex flex-wrap gap-2 items-center">
                    <Select
                      value={director.wizardState.outputLevel}
                      onValueChange={(v) => director.setWizardOutput(v as WizardOutputLevel, director.wizardState.outlineChapters)}
                    >
                      <SelectTrigger className="w-[220px]">
                        <SelectValue placeholder="Nível de saída" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="world_bible">Só World Bible</SelectItem>
                        <SelectItem value="world_plus">World + Elenco + Premissa</SelectItem>
                        <SelectItem value="outline">Tudo + Outline</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Capítulos:</span>
                      <Input
                        type="number"
                        value={director.wizardState.outlineChapters}
                        min={1}
                        max={50}
                        className="w-[90px] h-9"
                        onChange={(e) => director.setWizardOutput(director.wizardState.outputLevel, Number(e.target.value))}
                        disabled={director.wizardState.outputLevel !== "outline"}
                      />
                    </div>
                    <Badge variant="outline" className="text-xs">
                      Etapa: {director.wizardState.step}
                    </Badge>
                  </div>

                  {director.wizardState.step === "reference" && (
                    <div className="space-y-2">
                      <div className="text-xs text-muted-foreground">
                        Cole seu acervo aqui (opcional). Se você já enviou antes, pode deixar em branco.
                      </div>
                      <Textarea
                        value={(() => {
                          const step = director.wizardState.step;
                          const current = (director.wizardState.data[step] as Record<string, unknown> | undefined) ?? {};
                          const currentFields = (current.fields as Record<string, unknown> | undefined) ?? {};
                          return typeof currentFields.acervo === "string" ? (currentFields.acervo as string) : "";
                        })()}
                        onChange={(e) => {
                          const step = director.wizardState.step;
                          const current = (director.wizardState.data[step] as Record<string, unknown> | undefined) ?? {};
                          const currentFields = (current.fields as Record<string, unknown> | undefined) ?? {};
                          director.updateWizardData({
                            [step]: {
                              ...current,
                              fields: { ...currentFields, acervo: e.target.value },
                              options: current.options,
                              title: current.title,
                            },
                          });
                        }}
                        placeholder="Cole aqui sua pesquisa profunda / referência (pode ser grande)"
                        rows={4}
                        className="text-sm"
                      />
                    </div>
                  )}

                  {director.wizardState.step === "reference" && referencePaths.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs text-muted-foreground">
                        Escolha 1 dos 3 caminhos originais para canonizar (isso vai guiar todas as próximas etapas).
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {referencePaths.map((p, idx) => {
                          const name = typeof p.name === "string" ? (p.name as string) : `Caminho ${idx + 1}`;
                          const pitch = typeof p.pitch === "string" ? (p.pitch as string) : "";
                          const isSelected = idx === selectedReferencePathIndex;
                          return (
                            <button
                              key={`${name}-${idx}`}
                              type="button"
                              className={cn(
                                "p-3 rounded-lg border text-left transition-colors",
                                isSelected ? "border-primary bg-primary/10" : "border-border bg-background/60 hover:bg-muted/40"
                              )}
                              onClick={() => selectReferencePath(p)}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="text-sm font-semibold truncate">{name}</div>
                                {isSelected && (
                                  <Badge variant="secondary" className="text-xs">Canon</Badge>
                                )}
                              </div>
                              {pitch && (
                                <div className="text-xs text-muted-foreground mt-1 line-clamp-3">
                                  {pitch}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => director.sendWizardStep(buildWizardAutoPrompt(director.wizardState.step))}
                      disabled={director.isLoading}
                    >
                      Gerar/Atualizar etapa
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => director.sendWizardStep(`Regere esta etapa (${director.wizardState.step}) com novas opções e sugestões, mantendo coerência com o wizardState e sem copiar do acervo.`)}
                      disabled={director.isLoading}
                    >
                      Regenerar
                    </Button>
                  </div>

                  {wizardQuestions.length > 0 ? (
                    <div className="space-y-3">
                      {wizardQuestions.map((q, idx) => {
                        const qid = typeof q.id === "string" ? q.id : `q${idx + 1}`;
                        const questionText = typeof q.question === "string" ? q.question : "Pergunta";
                        const answer = typeof q.answer === "string" ? q.answer : "";
                        const suggestions = wizardSuggestions[qid] ?? [];
                        return (
                          <div key={qid} className="p-3 rounded-lg bg-background/60 border border-border space-y-2">
                            <div className="text-sm font-medium">{questionText}</div>
                            <Textarea
                              value={answer}
                              onChange={(e) => updateQuestionAnswer(idx, e.target.value)}
                              rows={2}
                              className="text-sm"
                              placeholder="Digite sua resposta ou clique em uma sugestão abaixo"
                            />
                            {suggestions.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {suggestions.map((sug, i) => (
                                  <Button
                                    key={i}
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => {
                                      const next = answer ? `${answer}\n${sug}` : sug;
                                      updateQuestionAnswer(idx, next);
                                    }}
                                  >
                                    {sug}
                                  </Button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      <div className="text-xs text-muted-foreground">
                        Dica: responda com as sugestões e clique em "Gerar/Atualizar etapa".
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2">
                      <Textarea
                        value={typeof currentWizardData.fields.worldBible === "string" ? (currentWizardData.fields.worldBible as string) : (typeof currentWizardData.fields.referenceDigest === "string" ? (currentWizardData.fields.referenceDigest as string) : "")}
                        onChange={(e) => {
                          const step = director.wizardState.step;
                          const current = (director.wizardState.data[step] as Record<string, unknown> | undefined) ?? {};
                          const currentFields = (current.fields as Record<string, unknown> | undefined) ?? {};
                          const patchFields = step === "world_bible" ? { ...currentFields, worldBible: e.target.value } : { ...currentFields, referenceDigest: e.target.value };
                          director.updateWizardData({
                            [step]: {
                              ...current,
                              fields: patchFields,
                              options: current.options,
                              title: current.title,
                            },
                          });
                        }}
                        placeholder="Conteúdo estruturado desta etapa aparecerá aqui para você editar/aprovar."
                        rows={6}
                        className="text-sm"
                      />
                      <Textarea
                        value={JSON.stringify(currentWizardData.options, null, 2)}
                        onChange={(e) => {
                          try {
                            const parsed = JSON.parse(e.target.value);
                            const step = director.wizardState.step;
                            const current = (director.wizardState.data[step] as Record<string, unknown> | undefined) ?? {};
                            director.updateWizardData({
                              [step]: {
                                ...current,
                                options: parsed,
                                fields: current.fields,
                                title: current.title,
                              },
                            });
                          } catch {
                          }
                        }}
                        placeholder="Opções (ex.: 20 nomes) em JSON para você escolher/editar."
                        rows={6}
                        className="font-mono text-xs"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        director.approveWizardStep(director.wizardState.step);
                      }}
                      disabled={director.wizardState.approved[director.wizardState.step] === true}
                    >
                      {director.wizardState.approved[director.wizardState.step] ? "Aprovado" : "Aprovar etapa"}
                    </Button>
                    <Button
                      size="sm"
                      onClick={advanceWizard}
                      disabled={!canAdvanceWizard() || director.isLoading}
                    >
                      Próxima etapa
                    </Button>
                  </div>
                </div>
              )}
              {director.messages.length === 0 && !director.isLoading ? (
                <div className="flex flex-col items-center justify-center h-full gap-6 py-8">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                    <Globe className="w-8 h-8 text-primary" />
                  </div>
                  <div className="text-center max-w-md">
                    <h3 className="font-serif text-lg font-semibold mb-2">
                      Bem-vindo ao Diretor de Mundo
                    </h3>
                    <p className="text-sm text-muted-foreground mb-6">
                      Converse com a Arquiteta de Mundos para construir toda a fundação da sua novel: 
                      sistema de poder, geografia, personagens, arcos narrativos e mais.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 w-full max-w-lg">
                    {(existingContext ? EXPAND_QUICK_PROMPTS : QUICK_PROMPTS).map((qp, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setInput(qp.prompt);
                          textareaRef.current?.focus();
                        }}
                        className="p-3 rounded-lg bg-muted/50 border border-border hover:border-primary/40 hover:bg-muted transition-all text-left text-sm text-foreground/80"
                      >
                        {qp.label}
                      </button>
                    ))}
                  </div>
                  {mode === "wizard" && (
                    <Button
                      onClick={() => {
                        director.setWizardStep("reference");
                        director.sendWizardStep(
                          "Vou colar um ACERVO GRANDE de deep research. Trate isso como base para SÍNTESE PROFUNDA: decomponha em pilares + mapa do sistema + dinâmica social + tema. Depois proponha 3 caminhos totalmente ORIGINAIS inspirados apenas no DNA (sem copiar). CRÍTICO: não cite título da obra nem nomes/termos únicos do material — use sempre 'obra de referência'. Só no final faça no máximo 3 perguntas cirúrgicas."
                        );
                      }}
                      className="gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      Iniciar Steps
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {director.messages.map((msg, i) => (
                    <div
                      key={i}
                      className={cn(
                        "flex",
                        msg.role === "user" ? "justify-end" : "justify-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap",
                          msg.role === "user"
                            ? "bg-primary/15 text-foreground"
                            : "bg-muted/50 text-foreground border border-border"
                        )}
                      >
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {director.isLoading && director.streamingContent && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap bg-muted/50 text-foreground border border-border">
                        {director.streamingContent.replace(/```artifact:[\s\S]*?```/g, "⚙️ [criando elemento...]")}
                      </div>
                    </div>
                  )}
                  {director.isLoading && !director.streamingContent && (
                    <div className="flex justify-start">
                      <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-muted/50 border border-border text-sm text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Arquiteta pensando...
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
              )}
            </ScrollArea>

            {/* Input */}
            <div className="p-4 border-t border-border">
              {/* Pending file indicator */}
              {pendingFile && (
                <div className="flex items-center gap-2 mb-2 px-3 py-2 rounded-lg bg-primary/10 border border-primary/20 text-sm">
                  <File className="w-4 h-4 text-primary shrink-0" />
                  <span className="truncate flex-1 text-foreground/80">{pendingFile.file.name}</span>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {(pendingFile.text.length / 1000).toFixed(0)}k chars
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 shrink-0"
                    onClick={() => setPendingFile(null)}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              )}
              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.text,.csv"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={director.isLoading || isReadingFile}
                  title="Anexar arquivo PDF ou TXT"
                >
                  {isReadingFile ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Paperclip className="w-4 h-4" />
                  )}
                </Button>
                <Textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={mode === "wizard" ? "Responda a etapa atual ou cole o acervo/referências..." : "Descreva sua visão, cole uma referência, ou anexe um arquivo..."}
                  className="flex-1 min-h-[44px] max-h-[120px] resize-none"
                  rows={1}
                />
                <Button
                  onClick={handleSend}
                  disabled={(!input.trim() && !pendingFile) || director.isLoading}
                  size="icon"
                  className="h-11 w-11 shrink-0"
                >
                  {director.isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Building panel side */}
          <div className="w-[360px] flex flex-col bg-background/50 shrink-0">
            <div className="px-4 py-3 border-b border-border">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Mundo em Construção
              </h3>
            </div>
            <ScrollArea className="flex-1 p-3">
              {totalArtifacts === 0 && !director.worldState.summary ? (
                <div className="flex flex-col items-center justify-center h-48 text-center px-4">
                  <Globe className="w-10 h-10 text-muted-foreground/30 mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Os elementos do mundo aparecerão aqui conforme você conversa com a Arquiteta.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Summary */}
                  {director.worldState.summary && (
                    <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-4 h-4 text-primary" />
                        <span className="text-xs font-semibold text-primary">Visão do Mundo</span>
                      </div>
                      <p className="text-xs text-foreground/80 line-clamp-4">
                        {director.worldState.summary}
                      </p>
                    </div>
                  )}

                  {/* Tags */}
                  {director.worldState.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 px-1">
                      {director.worldState.tags.map((tag, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Artifact sections */}
                  {ARTIFACT_SECTIONS.map(section => {
                    const items = director.worldState[section.key] as WorldArtifact[];
                    if (!Array.isArray(items) || items.length === 0) return null;

                    return (
                      <Collapsible
                        key={section.key}
                        open={expandedSections.has(section.key)}
                        onOpenChange={() => toggleSection(section.key)}
                      >
                        <CollapsibleTrigger className="flex items-center justify-between w-full px-3 py-2 rounded-lg hover:bg-muted/50 transition-colors">
                          <div className="flex items-center gap-2">
                            <section.icon className={cn("w-4 h-4", section.color)} />
                            <span className="text-sm font-medium">{section.label}</span>
                            <Badge variant="outline" className="text-xs h-5 px-1.5">
                              {items.length}
                            </Badge>
                          </div>
                          {expandedSections.has(section.key) ? (
                            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                          )}
                        </CollapsibleTrigger>
                        <CollapsibleContent className="space-y-1 px-1 pt-1">
                          {items.map((artifact) => (
                            <div
                              key={artifact.id}
                              className="group relative p-2.5 rounded-lg bg-muted/30 border border-border/50 hover:border-border transition-colors"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-medium truncate">
                                    {(() => {
                                      const d = artifact.data as Record<string, unknown>;
                                      return typeof d.name === "string" ? d.name : "Sem nome";
                                    })()}
                                  </p>
                                  <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                    {(() => {
                                      const d = artifact.data as Record<string, unknown>;
                                      const desc = typeof d.description === "string" ? d.description : "";
                                      const text = typeof d.text === "string" ? d.text : "";
                                      return desc || text;
                                    })()}
                                  </p>
                                  {artifact.type === "arc" && (() => {
                                    const d = artifact.data as Record<string, unknown>;
                                    const phase = d.phase;
                                    if (typeof phase !== "string") return null;
                                    return (
                                    <Badge variant="outline" className="text-xs mt-1">
                                      {phase === "beginning" ? "Início" : phase === "middle" ? "Meio" : "Fim"}
                                    </Badge>
                                    );
                                  })()}
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                  onClick={() => director.removeArtifact(artifact.type, artifact.id)}
                                >
                                  <X className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </CollapsibleContent>
                      </Collapsible>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
