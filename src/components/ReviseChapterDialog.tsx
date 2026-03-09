import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
import { Loader2, Wand2, Copy, Check, FileSearch, FileText } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchEdgeFunction, sseJsonStream } from "@/utils/edge";

interface ReviseChapterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialText?: string;
  storyContext?: { characters?: string[]; locations?: string[] };
  voice?: { lyricism: number; pacing: number };
  onAccept?: (revisedText: string) => void;
}

type RevisionMode = "light_polish" | "grammar_only" | "anti_ai";

export function ReviseChapterDialog({
  open,
  onOpenChange,
  initialText = "",
  storyContext,
  voice,
  onAccept,
}: ReviseChapterDialogProps) {
  const [inputText, setInputText] = useState(initialText);
  const [revisedText, setRevisedText] = useState("");
  const [analysisText, setAnalysisText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"revised" | "analysis">("revised");
  const [mode, setMode] = useState<RevisionMode>("light_polish");
  const abortRef = useRef<AbortController | null>(null);

  const streamResponse = async (analysisOnly: boolean) => {
    const setResult = analysisOnly ? setAnalysisText : setRevisedText;
    const setLoading = analysisOnly ? setIsAnalyzing : setIsLoading;

    setLoading(true);
    setResult("");
    if (analysisOnly) setActiveTab("analysis");

    abortRef.current = new AbortController();

    try {
      const resp = await fetchEdgeFunction("revise-chapter", {
        body: {
          chapterText: inputText,
          storyContext,
          analysisOnly,
          mode,
          voice,
        },
        signal: abortRef.current.signal,
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        throw new Error(data.error || "Erro ao processar");
      }

      let result = "";
      for await (const parsed of sseJsonStream<any>(resp)) {
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) {
          result += content;
          setResult(result);
        }
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        console.error(e);
        toast({ variant: "destructive", title: "Erro", description: (e as Error).message });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRevise = () => {
    if (!inputText.trim() || inputText.length < 100) {
      toast({ variant: "destructive", title: "Erro", description: "Mínimo de 100 caracteres." });
      return;
    }
    streamResponse(false);
  };

  const handleAnalyze = () => {
    if (!inputText.trim() || inputText.length < 100) {
      toast({ variant: "destructive", title: "Erro", description: "Mínimo de 100 caracteres." });
      return;
    }
    streamResponse(true);
  };

  const handleCopy = async () => {
    const textToCopy = activeTab === "analysis" ? analysisText : revisedText;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAccept = () => {
    onAccept?.(revisedText);
    onOpenChange(false);
  };

  const handleClose = () => {
    abortRef.current?.abort();
    onOpenChange(false);
  };

  const currentOutput = activeTab === "analysis" ? analysisText : revisedText;
  const isProcessing = isLoading || isAnalyzing;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-card border-border max-w-5xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-primary" />
            Revisar Capítulo
          </DialogTitle>
          <DialogDescription>
            Cole o capítulo que deseja revisar. Use "Revisar" para texto limpo ou "Analisar" para ver o relatório detalhado.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 grid grid-cols-2 gap-4 min-h-0 overflow-hidden">
          {/* Input */}
          <div className="flex flex-col min-h-0">
            <label className="text-sm font-medium mb-2">Texto Original</label>

            <div className="mb-2">
              <label className="text-xs text-muted-foreground">Modo de revisão</label>
              <Select value={mode} onValueChange={(v) => setMode(v as RevisionMode)} disabled={isProcessing}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light_polish">Polimento leve (recomendado)</SelectItem>
                  <SelectItem value="anti_ai">Reduzir cheiro de IA</SelectItem>
                  <SelectItem value="grammar_only">Só gramática</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Cole aqui o capítulo para revisar..."
              className="flex-1 min-h-[300px] bg-background resize-none"
              disabled={isProcessing}
            />
            <p className="text-xs text-muted-foreground mt-1">{inputText.length} caracteres</p>
          </div>

          {/* Output with Tabs */}
          <div className="flex flex-col min-h-0">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "revised" | "analysis")} className="flex flex-col flex-1 min-h-0">
              <div className="flex items-center justify-between mb-2">
                <TabsList className="grid grid-cols-2 w-[240px]">
                  <TabsTrigger value="revised" className="flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    Revisado
                  </TabsTrigger>
                  <TabsTrigger value="analysis" className="flex items-center gap-1">
                    <FileSearch className="w-3 h-3" />
                    Análise
                  </TabsTrigger>
                </TabsList>
                {currentOutput && (
                  <Button variant="ghost" size="sm" onClick={handleCopy}>
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                )}
              </div>

              <TabsContent value="revised" className="flex-1 min-h-0 mt-0">
                <ScrollArea className="h-[300px] border rounded-md bg-muted/30 p-3">
                  {isLoading && !revisedText ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Revisando com 3 camadas...
                    </div>
                  ) : revisedText ? (
                    <p className="whitespace-pre-wrap text-sm">{revisedText}</p>
                  ) : (
                    <p className="text-muted-foreground text-sm">
                      O texto revisado aparecerá aqui. Clique em "Revisar" para gerar texto limpo pronto para uso.
                    </p>
                  )}
                </ScrollArea>
              </TabsContent>

              <TabsContent value="analysis" className="flex-1 min-h-0 mt-0">
                <ScrollArea className="h-[300px] border rounded-md bg-muted/30 p-3">
                  {isAnalyzing && !analysisText ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analisando texto...
                    </div>
                  ) : analysisText ? (
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <pre className="whitespace-pre-wrap text-sm font-sans">{analysisText}</pre>
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">
                      O relatório de análise aparecerá aqui. Clique em "Analisar" para ver o diagnóstico das 3 camadas.
                    </p>
                  )}
                </ScrollArea>
              </TabsContent>
            </Tabs>
            <p className="text-xs text-muted-foreground mt-1">{currentOutput.length} caracteres</p>
          </div>
        </div>

        <DialogFooter className="mt-4 flex-wrap gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isProcessing}>
            Cancelar
          </Button>
          <Button 
            variant="secondary" 
            onClick={handleAnalyze} 
            disabled={isProcessing || inputText.length < 100}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analisando...
              </>
            ) : (
              <>
                <FileSearch className="w-4 h-4 mr-2" />
                Analisar
              </>
            )}
          </Button>
          <Button onClick={handleRevise} disabled={isProcessing || inputText.length < 100}>
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Revisando...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 mr-2" />
                Revisar
              </>
            )}
          </Button>
          {revisedText && !isProcessing && onAccept && (
            <Button onClick={handleAccept} className="bg-primary">
              Usar Revisão
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
