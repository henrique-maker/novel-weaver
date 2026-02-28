import { useState, useRef, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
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
import { useWorldDirector, WorldArtifact, WorldBuildingState, ExistingWorldContext } from "@/hooks/useWorldDirector";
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
    
    director.sendMessage(fullMessage);
    setInput("");
    setPendingFile(null);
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
      next.has(key) ? next.delete(key) : next.add(key);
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
                  placeholder="Descreva sua visão, cole uma referência, ou anexe um arquivo..."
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
                                    {artifact.data.name || "Sem nome"}
                                  </p>
                                  <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                    {artifact.data.description || artifact.data.text || ""}
                                  </p>
                                  {artifact.type === "arc" && artifact.data.phase && (
                                    <Badge variant="outline" className="text-xs mt-1">
                                      {artifact.data.phase === "beginning" ? "Início" : artifact.data.phase === "middle" ? "Meio" : "Fim"}
                                    </Badge>
                                  )}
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
