import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText, Copy, Check, Loader2, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface PipelineAnalysisDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  textToAnalyze: string;
  onAnalyze: () => Promise<void>;
  analysisResult: string;
  isAnalyzing: boolean;
}

export function PipelineAnalysisDialog({
  open,
  onOpenChange,
  textToAnalyze,
  onAnalyze,
  analysisResult,
  isAnalyzing,
}: PipelineAnalysisDialogProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(analysisResult);
      setCopied(true);
      toast({ title: "Análise copiada!" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ variant: "destructive", title: "Erro ao copiar" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Análise de 3 Camadas
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          <div className="py-4">
            {!analysisResult && !isAnalyzing && (
              <div className="text-center py-8 space-y-4">
                <p className="text-muted-foreground">
                  Clique em "Analisar" para ver o relatório detalhado de análise do texto gerado.
                </p>
                <p className="text-sm text-muted-foreground">
                  A análise inclui verificação de voz narrativa, ritmo, checklist sensorial e muito mais.
                </p>
                <Button onClick={onAnalyze} className="gap-2">
                  <FileText className="w-4 h-4" />
                  Gerar Análise
                </Button>
              </div>
            )}

            {isAnalyzing && (
              <div className="flex flex-col items-center justify-center py-12 gap-4">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-muted-foreground">Analisando em 3 camadas...</p>
              </div>
            )}

            {analysisResult && !isAnalyzing && (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <pre className="whitespace-pre-wrap text-sm font-sans bg-muted/50 p-4 rounded-lg">
                  {analysisResult}
                </pre>
              </div>
            )}
          </div>
        </ScrollArea>

        {analysisResult && !isAnalyzing && (
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="gap-1">
              <X className="w-4 h-4" />
              Fechar
            </Button>
            <Button onClick={handleCopy} className="gap-1">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copiado!" : "Copiar Análise"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
