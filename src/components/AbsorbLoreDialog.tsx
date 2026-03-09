import { useState, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { 
  Loader2, Sparkles, Plus, Trash2, ChevronRight, BookOpen, RefreshCw,
  Scroll, Swords, HelpCircle, Lightbulb, Clock, CheckCircle2, XCircle, AlertCircle
} from "lucide-react";
import { StoryContextData, ContextItem } from "@/components/StoryContextSection";
import { Message } from "@/hooks/useChat";

interface AbsorbLoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAbsorb: (context: StoryContextData, summary: string, tags: string[]) => void;
  storyMessages?: Message[];
  existingContext?: StoryContextData;
}

interface LorePart {
  id: string;
  text: string;
  processed: boolean;
  result?: Partial<StoryContextData>;
}

interface MitoFundador {
  nome?: string;
  titulo?: string;
  narrativa?: string;
  narrativa_publica?: string;
  verdade_oculta?: string;
}

interface ConflitoLatente {
  nome: string;
  descricao?: string;
  tensao?: string;
  potencial_explosivo: string;
}

interface Misterio {
  nome?: string;
  questao?: string;
  manifestacao?: string;
  teorias?: string;
  pistas_disponiveis?: string[];
  importancia_narrativa?: string;
}

interface GanchoNarrativo {
  elemento?: string;
  descricao?: string;
  pergunta?: string;
  potencial?: string;
  conexoes?: string[];
}

interface CreativeWorldData {
  mitos_fundadores: MitoFundador[];
  conflitos_latentes: ConflitoLatente[];
  misterios: Misterio[];
  era_ou_contexto: string;
  atmosfera?: string;
  summary?: string;
  tags?: string[];
  ganchos_narrativos: GanchoNarrativo[];
}

interface StageProgress {
  stage: string;
  stageName: string;
  status: "pending" | "running" | "completed" | "error";
  error?: string;
}

const ABSORB_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/absorb-lore`;

const STAGES_ORDER = [
  { id: "fundacao", name: "Fundação do Mundo", icon: "🌍" },
  { id: "mitos", name: "Mitos e Origens", icon: "📜" },
  { id: "conflitos", name: "Conflitos e Tensões", icon: "⚔️" },
  { id: "misterios", name: "Mistérios e Ganchos", icon: "❓" },
  { id: "personagens", name: "Personagens", icon: "👤" },
  { id: "locais", name: "Locais e Cenários", icon: "🏰" },
  { id: "cidades", name: "Cidades e Reinos", icon: "🏙️" },
  { id: "habilidades", name: "Habilidades e Magia", icon: "✨" },
  { id: "criaturas", name: "Criaturas e Raças", icon: "🐉" },
];

const mergeByName = (base: ContextItem[], incoming: ContextItem[]): ContextItem[] => {
  const map = new Map<string, ContextItem>();
  for (const item of base) map.set(item.name.trim().toLowerCase(), item);
  for (const item of incoming) {
    const key = item.name.trim().toLowerCase();
    if (!key) continue;
    const prev = map.get(key);
    map.set(key, prev ? { ...prev, description: prev.description || item.description } : item);
  }
  return Array.from(map.values());
};

export function AbsorbLoreDialog({ open, onOpenChange, onAbsorb, storyMessages = [], existingContext }: AbsorbLoreDialogProps) {
  const [parts, setParts] = useState<LorePart[]>([{ id: crypto.randomUUID(), text: "", processed: false }]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPartIndex, setCurrentPartIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mergedContext, setMergedContext] = useState<StoryContextData | null>(null);
  const [mergedSummary, setMergedSummary] = useState("");
  const [mergedTags, setMergedTags] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<string>("manual");
  const [rereadProgress, setRereadProgress] = useState(0);
  
  // Streaming progress state
  const [stageProgress, setStageProgress] = useState<StageProgress[]>([]);
  const [overallProgress, setOverallProgress] = useState(0);
  const [currentStageName, setCurrentStageName] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // New creative world data
  const [creativeWorld, setCreativeWorld] = useState<CreativeWorldData | null>(null);

  const addPart = () => {
    setParts([...parts, { id: crypto.randomUUID(), text: "", processed: false }]);
  };

  const removePart = (id: string) => {
    if (parts.length <= 1) return;
    setParts(parts.filter((p) => p.id !== id));
  };

  const updatePartText = (id: string, text: string) => {
    setParts(parts.map((p) => (p.id === id ? { ...p, text, processed: false } : p)));
  };

  // Initialize stage progress
  const initStageProgress = () => {
    setStageProgress(STAGES_ORDER.map(s => ({
      stage: s.id,
      stageName: s.name,
      status: "pending",
    })));
  };

  // Process lore with streaming SSE
  const processLoreStreaming = async (loreText: string): Promise<void> => {
    abortControllerRef.current = new AbortController();
    
    const response = await fetch(ABSORB_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({ loreText, streaming: true }),
      signal: abortControllerRef.current.signal,
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "Erro ao processar lore");
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No reader available");

    const decoder = new TextDecoder();
    let buffer = "";
    
    const accumulated: StoryContextData = {
      characters: [],
      locations: [],
      cities: [],
      abilities: [],
      creatures: [],
    };
    
    const accumulatedCreative: CreativeWorldData = {
      mitos_fundadores: [],
      conflitos_latentes: [],
      misterios: [],
      era_ou_contexto: "",
      ganchos_narrativos: [],
    };
    
    const summaries: string[] = [];
    const allTags: string[] = [];

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        
        try {
          const data = JSON.parse(line.slice(6));
          
          switch (data.type) {
            case "stage_start":
              setCurrentStageName(data.stageName);
              setOverallProgress(data.progress);
              setStageProgress(prev => prev.map(s => 
                s.stage === data.stage 
                  ? { ...s, status: "running" }
                  : s
              ));
              break;
              
            case "stage_complete":
              setOverallProgress(data.progress);
              setStageProgress(prev => prev.map(s => 
                s.stage === data.stage 
                  ? { ...s, status: "completed" }
                  : s
              ));
              
              // Merge stage results into accumulated data
              if (data.result) {
                const r = data.result;
                
                // Context items
                if (r.personagens) {
                  accumulated.characters = mergeByName(accumulated.characters, r.personagens);
                }
                if (r.locais) {
                  accumulated.locations = mergeByName(accumulated.locations, r.locais);
                }
                if (r.cidades) {
                  accumulated.cities = mergeByName(accumulated.cities, r.cidades);
                }
                if (r.habilidades) {
                  accumulated.abilities = mergeByName(accumulated.abilities, r.habilidades);
                }
                if (r.criaturas) {
                  accumulated.creatures = mergeByName(accumulated.creatures, r.criaturas);
                }
                
                // Creative world data
                if (r.mitos_fundadores) {
                  accumulatedCreative.mitos_fundadores.push(...r.mitos_fundadores);
                }
                if (r.conflitos_latentes) {
                  accumulatedCreative.conflitos_latentes.push(...r.conflitos_latentes);
                }
                if (r.misterios) {
                  accumulatedCreative.misterios.push(...r.misterios);
                }
                if (r.ganchos_narrativos) {
                  accumulatedCreative.ganchos_narrativos.push(...r.ganchos_narrativos);
                }
                if (r.era_ou_contexto) {
                  accumulatedCreative.era_ou_contexto = r.era_ou_contexto;
                }
                if (r.atmosfera) {
                  accumulatedCreative.atmosfera = r.atmosfera;
                }
                if (r.summary) {
                  summaries.push(r.summary);
                }
                if (r.tags) {
                  allTags.push(...r.tags);
                }
              }
              break;
              
            case "stage_error":
              setStageProgress(prev => prev.map(s => 
                s.stage === data.stage 
                  ? { ...s, status: "error", error: data.error }
                  : s
              ));
              break;
              
            case "error":
              throw new Error(data.error);
              
            case "complete":
              setOverallProgress(100);
              setCurrentStageName(null);
              
              // Set final results
              setMergedContext(accumulated);
              setMergedSummary(summaries.join("\n\n"));
              setMergedTags([...new Set(allTags)]);
              setCreativeWorld(accumulatedCreative);
              break;
          }
        } catch (e) {
          if (e instanceof Error && e.message !== "Unexpected end of JSON input") {
            console.warn("SSE parse error:", e);
          }
        }
      }
    }
  };

  const handleAbsorbAll = async () => {
    const validParts = parts.filter((p) => p.text.trim().length >= 50);
    if (validParts.length === 0) {
      setError("Adicione pelo menos uma parte com 50+ caracteres.");
      return;
    }

    setIsLoading(true);
    setError(null);
    initStageProgress();

    // Combine all parts into single text
    const combinedText = validParts.map(p => p.text).join("\n\n---\n\n");

    try {
      await processLoreStreaming(combinedText);
      
      // Mark all parts as processed
      setParts(prev => prev.map(p => 
        validParts.find(vp => vp.id === p.id) 
          ? { ...p, processed: true }
          : p
      ));
    } catch (e) {
      console.error("Absorb error:", e);
      setError(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setIsLoading(false);
      setCurrentStageName(null);
    }
  };

  // Re-read all story messages and extract context
  const handleRereadStory = async () => {
    if (storyMessages.length === 0) {
      setError("Nenhuma mensagem na história para reler.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setRereadProgress(0);

    // Combine all messages into chunks (to avoid token limits)
    const allContent = storyMessages
      .map((m) => `[${m.role === "user" ? "Usuário" : "Narrador"}]: ${m.content}`)
      .join("\n\n---\n\n");

    // Split into chunks of ~6000 chars
    const chunkSize = 6000;
    const chunks: string[] = [];
    for (let i = 0; i < allContent.length; i += chunkSize) {
      chunks.push(allContent.slice(i, i + chunkSize));
    }

    // Start with existing context if available
    let accumulated: StoryContextData = existingContext ? { ...existingContext } : {
      characters: [],
      locations: [],
      cities: [],
      abilities: [],
      creatures: [],
    };
    const summaries: string[] = [];
    const allTags: string[] = [];
    
    const accumulatedCreative: CreativeWorldData = {
      mitos_fundadores: [],
      conflitos_latentes: [],
      misterios: [],
      era_ou_contexto: "",
      ganchos_narrativos: [],
    };

    try {
      for (let i = 0; i < chunks.length; i++) {
        setRereadProgress(Math.round(((i + 1) / chunks.length) * 100));

        const resp = await fetch(ABSORB_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ loreText: chunks[i] }),
        });

        if (!resp.ok) {
          const data = await resp.json().catch(() => ({}));
          throw new Error(data.error || `Erro ao processar parte ${i + 1}`);
        }

        const result = await resp.json();

        // Merge results - update existing entries with new info
        accumulated = {
          characters: mergeByName(accumulated.characters, (result.personagens || []) as ContextItem[]),
          locations: mergeByName(accumulated.locations, (result.locais || []) as ContextItem[]),
          cities: mergeByName(accumulated.cities, (result.cidades || []) as ContextItem[]),
          abilities: mergeByName(accumulated.abilities, (result.habilidades || []) as ContextItem[]),
          creatures: mergeByName(accumulated.creatures, (result.criaturas || []) as ContextItem[]),
        };
        
        // Merge creative world data
        if (result.mitos_fundadores) {
          accumulatedCreative.mitos_fundadores.push(...result.mitos_fundadores);
        }
        if (result.conflitos_latentes) {
          accumulatedCreative.conflitos_latentes.push(...result.conflitos_latentes);
        }
        if (result.misterios) {
          accumulatedCreative.misterios.push(...result.misterios);
        }
        if (result.era_ou_contexto) {
          accumulatedCreative.era_ou_contexto = result.era_ou_contexto;
        }
        if (result.ganchos_narrativos) {
          accumulatedCreative.ganchos_narrativos.push(...result.ganchos_narrativos);
        }

        if (result.summary) summaries.push(result.summary);
        if (result.tags) allTags.push(...result.tags);
      }

      const uniqueTags = [...new Set(allTags)];
      const combinedSummary = summaries.join("\n\n");

      setMergedContext(accumulated);
      setMergedSummary(combinedSummary);
      setMergedTags(uniqueTags);
      setCreativeWorld(accumulatedCreative);
    } catch (e) {
      console.error("Reread error:", e);
      setError(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setIsLoading(false);
      setRereadProgress(0);
    }
  };

  const handleConfirm = () => {
    if (mergedContext) {
      onAbsorb(mergedContext, mergedSummary, mergedTags);
      // Reset state
      setParts([{ id: crypto.randomUUID(), text: "", processed: false }]);
      setMergedContext(null);
      setMergedSummary("");
      setMergedTags([]);
      setCreativeWorld(null);
      setActiveTab("manual");
      onOpenChange(false);
    }
  };

  const totalChars = parts.reduce((acc, p) => acc + p.text.length, 0);
  const processedCount = parts.filter((p) => p.processed).length;
  const storyCharsTotal = storyMessages.reduce((acc, m) => acc + m.content.length, 0);
  
  const hasCreativeData = creativeWorld && (
    creativeWorld.mitos_fundadores.length > 0 ||
    creativeWorld.conflitos_latentes.length > 0 ||
    creativeWorld.misterios.length > 0 ||
    creativeWorld.ganchos_narrativos.length > 0
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border max-w-3xl h-[85vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Absorver Lore
          </DialogTitle>
          <DialogDescription>
            Cole o contexto do seu mundo ou releia toda a história para criar worldbuilding rico e detalhado.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <TabsList className={`grid w-full flex-shrink-0 ${hasCreativeData ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <TabsTrigger value="manual" className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Adicionar Texto</span>
              <span className="sm:hidden">Texto</span>
            </TabsTrigger>
            <TabsTrigger value="reread" className="flex items-center gap-2" disabled={storyMessages.length === 0}>
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Reler História ({storyMessages.length})</span>
              <span className="sm:hidden">Reler</span>
            </TabsTrigger>
            {hasCreativeData && (
              <TabsTrigger value="world" className="flex items-center gap-2">
                <Scroll className="w-4 h-4" />
                <span className="hidden sm:inline">Visualizar Mundo</span>
                <span className="sm:hidden">Mundo</span>
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="manual" className="flex-1 flex flex-col space-y-3 mt-4 min-h-0 overflow-hidden">
            {/* Stage Progress Display - Show during loading OR after completion until results are dismissed */}
            {(isLoading || (stageProgress.length > 0 && overallProgress === 100 && mergedContext)) && stageProgress.length > 0 && (
              <div className="p-3 rounded-lg bg-muted/50 border space-y-3 flex-shrink-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {overallProgress === 100 ? "Mundo construído!" : "Construindo mundo..."}
                  </span>
                  <span className="text-xs text-muted-foreground">{overallProgress}%</span>
                </div>
                <Progress value={overallProgress} className="h-2" />
                
                {/* Grid responsivo: 2 colunas no mobile, 3 no tablet+ */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2">
                  {stageProgress.map((stage) => {
                    const stageInfo = STAGES_ORDER.find(s => s.id === stage.stage);
                    return (
                      <div 
                        key={stage.stage}
                        className={`text-xs p-1.5 sm:p-2 rounded flex items-center gap-1 sm:gap-1.5 ${
                          stage.status === "running" 
                            ? "bg-primary/20 text-primary animate-pulse" 
                            : stage.status === "completed"
                            ? "bg-green-500/10 text-green-600"
                            : stage.status === "error"
                            ? "bg-destructive/10 text-destructive"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {stage.status === "running" && <Loader2 className="w-3 h-3 animate-spin flex-shrink-0" />}
                        {stage.status === "completed" && <CheckCircle2 className="w-3 h-3 flex-shrink-0" />}
                        {stage.status === "error" && <XCircle className="w-3 h-3 flex-shrink-0" />}
                        {stage.status === "pending" && <span className="w-3 h-3 text-center flex-shrink-0 text-[10px]">{stageInfo?.icon}</span>}
                        <span className="truncate text-[10px] sm:text-xs">{stageInfo?.name || stage.stageName}</span>
                      </div>
                    );
                  })}
                </div>
                
                {currentStageName && (
                  <p className="text-xs text-center text-muted-foreground">
                    Processando: {currentStageName}
                  </p>
                )}
              </div>
            )}
            
            {/* Input area - hide only during loading, show after completion */}
            {!isLoading && !mergedContext && (
              <ScrollArea className="flex-1 min-h-0">
                <div className="space-y-4 p-1 pr-4">
                  {parts.map((part, index) => (
                    <div key={part.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant={part.processed ? "default" : "secondary"} className="text-xs">
                            Parte {index + 1}
                          </Badge>
                          {part.processed && <span className="text-xs text-green-500">✓ Processada</span>}
                        </div>
                        {parts.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => removePart(part.id)}
                            disabled={isLoading}
                          >
                            <Trash2 className="w-3 h-3 text-destructive" />
                          </Button>
                        )}
                      </div>
                      <Textarea
                        value={part.text}
                        onChange={(e) => updatePartText(part.id, e.target.value)}
                        placeholder={`Cole aqui a parte ${index + 1} do seu worldbuilding...`}
                        className="min-h-[150px] bg-background resize-none"
                        disabled={isLoading}
                      />
                      <p className="text-xs text-muted-foreground">{part.text.length} caracteres</p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}

            {!isLoading && !mergedContext && (
              <Button variant="outline" onClick={addPart} disabled={isLoading} className="flex-shrink-0">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Parte
              </Button>
            )}

            {!mergedContext && (
              <div className="flex items-center justify-between text-xs text-muted-foreground py-2 border-t flex-shrink-0">
                <span>{parts.length} parte(s) • {totalChars} caracteres total</span>
                {processedCount > 0 && <span>{processedCount}/{parts.length} processadas</span>}
              </div>
            )}
          </TabsContent>

          <TabsContent value="reread" className="flex-1 flex flex-col space-y-3 mt-4">
            <div className="p-4 rounded-lg bg-muted/50 border space-y-3">
              <div className="flex items-center gap-3">
                <RefreshCw className="w-8 h-8 text-primary" />
                <div>
                  <h4 className="font-medium">Reler Toda a História</h4>
                  <p className="text-sm text-muted-foreground">
                    Processa todas as {storyMessages.length} mensagens ({Math.round(storyCharsTotal / 1000)}k caracteres) 
                    para extrair e atualizar o contexto automaticamente.
                  </p>
                </div>
              </div>

              {existingContext && (
                <div className="text-xs text-muted-foreground">
                  Contexto atual: {existingContext.characters.length} personagens, {existingContext.creatures.length} criaturas, {existingContext.locations.length} locais
                </div>
              )}

              {isLoading && rereadProgress > 0 && (
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div 
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${rereadProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground text-center">
                    Processando... {rereadProgress}%
                  </p>
                </div>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              ⚡ Isso irá mesclar novas informações com o contexto existente, atualizando descrições e adicionando novos elementos.
            </p>
          </TabsContent>

          {/* Creative World Visualization Tab */}
          <TabsContent value="world" className="flex-1 flex flex-col mt-4 min-h-0 overflow-hidden">
            <ScrollArea className="flex-1 min-h-0">
              <div className="space-y-4 pr-4">
                {/* Era/Context */}
                {creativeWorld?.era_ou_contexto && (
                  <div className="p-4 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="w-5 h-5 text-primary" />
                      <h3 className="font-serif font-semibold text-foreground">Era & Contexto</h3>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {creativeWorld.era_ou_contexto}
                    </p>
                  </div>
                )}

                {/* Founding Myths */}
                {creativeWorld?.mitos_fundadores && creativeWorld.mitos_fundadores.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 px-1">
                      <Scroll className="w-5 h-5 text-amber-500" />
                      <h3 className="font-serif font-semibold text-foreground">Mitos Fundadores</h3>
                      <Badge variant="secondary" className="text-xs">{creativeWorld.mitos_fundadores.length}</Badge>
                    </div>
                    <Accordion type="multiple" className="space-y-2">
                      {creativeWorld.mitos_fundadores.map((mito, i) => (
                        <AccordionItem 
                          key={i} 
                          value={`mito-${i}`}
                          className="border rounded-lg bg-card/50 px-4"
                        >
                          <AccordionTrigger className="hover:no-underline py-3">
                            <span className="font-medium text-sm text-left">{mito.titulo || mito.nome || "Mito sem nome"}</span>
                          </AccordionTrigger>
                          <AccordionContent className="space-y-3 pb-4">
                            {(mito.narrativa_publica || mito.narrativa) && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Narrativa Pública</p>
                                <p className="text-sm text-foreground/90">{mito.narrativa_publica || mito.narrativa}</p>
                              </div>
                            )}
                            {mito.verdade_oculta && (
                              <div className="p-3 rounded bg-destructive/10 border border-destructive/20">
                                <p className="text-xs font-medium text-destructive mb-1 flex items-center gap-1">
                                  <HelpCircle className="w-3 h-3" />
                                  Verdade Oculta
                                </p>
                                <p className="text-sm text-foreground/90">{mito.verdade_oculta}</p>
                              </div>
                            )}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </div>
                )}

                {/* Latent Conflicts */}
                {creativeWorld?.conflitos_latentes && creativeWorld.conflitos_latentes.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 px-1">
                      <Swords className="w-5 h-5 text-red-500" />
                      <h3 className="font-serif font-semibold text-foreground">Conflitos Latentes</h3>
                      <Badge variant="secondary" className="text-xs">{creativeWorld.conflitos_latentes.length}</Badge>
                    </div>
                    <Accordion type="multiple" className="space-y-2">
                      {creativeWorld.conflitos_latentes.map((conflito, i) => (
                        <AccordionItem 
                          key={i} 
                          value={`conflito-${i}`}
                          className="border rounded-lg bg-card/50 px-4"
                        >
                          <AccordionTrigger className="hover:no-underline py-3">
                            <span className="font-medium text-sm text-left">{conflito.nome}</span>
                          </AccordionTrigger>
                          <AccordionContent className="space-y-3 pb-4">
                            <div>
                              <p className="text-xs font-medium text-muted-foreground mb-1">Tensão Atual</p>
                              <p className="text-sm text-foreground/90">{conflito.tensao}</p>
                            </div>
                            <div className="p-3 rounded bg-orange-500/10 border border-orange-500/20">
                              <p className="text-xs font-medium text-orange-500 mb-1">⚡ Potencial Explosivo</p>
                              <p className="text-sm text-foreground/90">{conflito.potencial_explosivo}</p>
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </div>
                )}

                {/* Mysteries */}
                {creativeWorld?.misterios && creativeWorld.misterios.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 px-1">
                      <HelpCircle className="w-5 h-5 text-purple-500" />
                      <h3 className="font-serif font-semibold text-foreground">Mistérios</h3>
                      <Badge variant="secondary" className="text-xs">{creativeWorld.misterios.length}</Badge>
                    </div>
                    <Accordion type="multiple" className="space-y-2">
                      {creativeWorld.misterios.map((misterio, i) => (
                        <AccordionItem 
                          key={i} 
                          value={`misterio-${i}`}
                          className="border rounded-lg bg-card/50 px-4"
                        >
                          <AccordionTrigger className="hover:no-underline py-3">
                            <span className="font-medium text-sm text-left">{misterio.questao}</span>
                          </AccordionTrigger>
                          <AccordionContent className="space-y-3 pb-4">
                            {misterio.pistas_disponiveis && misterio.pistas_disponiveis.length > 0 && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Pistas Disponíveis</p>
                                <ul className="space-y-1">
                                  {misterio.pistas_disponiveis.map((pista, j) => (
                                    <li key={j} className="text-sm text-foreground/90 flex items-start gap-2">
                                      <span className="text-primary mt-1">•</span>
                                      <span>{pista}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {misterio.manifestacao && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Manifestação</p>
                                <p className="text-sm text-foreground/90">{misterio.manifestacao}</p>
                              </div>
                            )}
                            {misterio.teorias && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Teorias</p>
                                <p className="text-sm text-foreground/90">{misterio.teorias}</p>
                              </div>
                            )}
                            {misterio.importancia_narrativa && (
                              <div className="p-3 rounded bg-purple-500/10 border border-purple-500/20">
                                <p className="text-xs font-medium text-purple-500 mb-1">Importância Narrativa</p>
                                <p className="text-sm text-foreground/90">{misterio.importancia_narrativa}</p>
                              </div>
                            )}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </div>
                )}

                {/* Narrative Hooks */}
                {creativeWorld?.ganchos_narrativos && creativeWorld.ganchos_narrativos.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 px-1">
                      <Lightbulb className="w-5 h-5 text-yellow-500" />
                      <h3 className="font-serif font-semibold text-foreground">Ganchos Narrativos</h3>
                      <Badge variant="secondary" className="text-xs">{creativeWorld.ganchos_narrativos.length}</Badge>
                    </div>
                    <Accordion type="multiple" className="space-y-2">
                      {creativeWorld.ganchos_narrativos.map((gancho, i) => (
                        <AccordionItem 
                          key={i} 
                          value={`gancho-${i}`}
                          className="border rounded-lg bg-card/50 px-4"
                        >
                          <AccordionTrigger className="hover:no-underline py-3">
                            <span className="font-medium text-sm text-left line-clamp-1">{gancho.descricao}</span>
                          </AccordionTrigger>
                          <AccordionContent className="space-y-3 pb-4">
                            <p className="text-sm text-foreground/90">{gancho.descricao}</p>
                            {gancho.conexoes && gancho.conexoes.length > 0 && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Conexões</p>
                                <div className="flex flex-wrap gap-1">
                                  {gancho.conexoes.map((conexao, j) => (
                                    <Badge key={j} variant="outline" className="text-xs">
                                      {conexao}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </div>
                )}

                {!hasCreativeData && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Scroll className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>Nenhum dado criativo gerado ainda.</p>
                    <p className="text-sm">Processe texto para ver mitos, conflitos e mistérios.</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>

        {/* Merged results preview */}
        {mergedContext && activeTab !== "world" && (
          <div className="p-3 rounded-lg bg-muted/50 border space-y-2">
            <h4 className="text-sm font-medium">Resultado Mesclado:</h4>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="secondary">{mergedContext.characters.length} personagens</Badge>
              <Badge variant="secondary">{mergedContext.locations.length} locais</Badge>
              <Badge variant="secondary">{mergedContext.cities.length} cidades</Badge>
              <Badge variant="secondary">{mergedContext.abilities.length} habilidades</Badge>
              <Badge variant="secondary">{mergedContext.creatures.length} criaturas</Badge>
            </div>
            {hasCreativeData && (
              <Button 
                variant="link" 
                size="sm" 
                className="text-xs text-primary p-0 h-auto"
                onClick={() => setActiveTab("world")}
              >
                Ver {creativeWorld?.mitos_fundadores.length || 0} mitos, {creativeWorld?.conflitos_latentes.length || 0} conflitos e {creativeWorld?.misterios.length || 0} mistérios →
              </Button>
            )}
            {mergedTags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {mergedTags.slice(0, 8).map((tag, i) => (
                  <Badge key={i} className="text-xs bg-primary/20 text-primary">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>

          {!mergedContext ? (
            activeTab === "manual" ? (
              <Button
                onClick={handleAbsorbAll}
                disabled={isLoading || totalChars < 50}
                className="bg-gradient-to-r from-primary to-accent"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processando {currentPartIndex !== null ? `(${currentPartIndex + 1}/${parts.filter(p => p.text.length >= 50).length})` : "..."}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Processar Todas as Partes
                  </>
                )}
              </Button>
            ) : activeTab === "reread" ? (
              <Button
                onClick={handleRereadStory}
                disabled={isLoading || storyMessages.length === 0}
                className="bg-gradient-to-r from-primary to-accent"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Relendo... {rereadProgress}%
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Reler e Atualizar Contexto
                  </>
                )}
              </Button>
            ) : null
          ) : (
            <Button onClick={handleConfirm} className="bg-primary">
              <ChevronRight className="w-4 h-4 mr-2" />
              Confirmar e Usar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
