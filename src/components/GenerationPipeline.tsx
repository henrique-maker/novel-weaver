import { cn } from "@/lib/utils";
import { Check, Circle, Loader2, Brain, PenTool, Search, RefreshCw, Sparkles, Target, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BlockProgress } from "@/hooks/useGenerationPipeline";

export type PipelineStage = "idle" | "planning" | "writing" | "critiquing" | "rewriting" | "reviewing" | "finalizing" | "done";

interface StageInfo {
  key: PipelineStage;
  label: string;
  model: string;
  estimatedSeconds: number;
  icon: React.ElementType;
}

const stages: StageInfo[] = [
  { key: "planning", label: "Arquitetando", model: "GPT-5", estimatedSeconds: 8, icon: Brain },
  { key: "writing", label: "Escrevendo", model: "Gemini Pro", estimatedSeconds: 35, icon: PenTool },
  { key: "critiquing", label: "Criticando", model: "GPT-5", estimatedSeconds: 12, icon: Search },
  { key: "rewriting", label: "Reescrevendo", model: "Gemini Pro", estimatedSeconds: 30, icon: RefreshCw },
  { key: "reviewing", label: "Polindo", model: "GPT-5-Mini", estimatedSeconds: 15, icon: Sparkles },
  { key: "finalizing", label: "Finalizando", model: "", estimatedSeconds: 2, icon: Target },
];

interface GenerationPipelineProps {
  currentStage: PipelineStage;
  logs: string[];
  elapsedSeconds: number;
  className?: string;
  blockProgress?: BlockProgress | null;
  onRetryBlock?: () => void;
  onCancel?: () => void;
}

export function GenerationPipeline({
  currentStage,
  logs,
  elapsedSeconds,
  className,
  blockProgress,
  onRetryBlock,
  onCancel,
}: GenerationPipelineProps) {
  if (currentStage === "idle") return null;

  const currentIndex = stages.findIndex((s) => s.key === currentStage);
  const totalEstimated = stages.reduce((acc, s) => acc + s.estimatedSeconds, 0);
  const completedEstimated = stages.slice(0, currentIndex).reduce((acc, s) => acc + s.estimatedSeconds, 0);
  const progress = currentStage === "done" ? 100 : Math.min(95, (completedEstimated / totalEstimated) * 100 + (elapsedSeconds / totalEstimated) * 30);

  const currentStageInfo = stages.find(s => s.key === currentStage);
  const showBlockProgress = blockProgress && blockProgress.totalBlocks > 1 && 
    (currentStage === "planning" || currentStage === "writing" || currentStage === "rewriting");

  return (
    <div className={cn("rounded-xl border border-border bg-card/80 backdrop-blur-sm p-4 shadow-sm", className)}>
      {/* Current stage highlight */}
      {currentStageInfo && currentStage !== "done" && (
        <div className="flex items-center gap-3 mb-4 p-3 rounded-lg bg-primary/10 border border-primary/20">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm">{currentStageInfo.label}</span>
              {currentStageInfo.model && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary font-mono">
                  {currentStageInfo.model}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {currentStage === "planning" && "Estruturando arco narrativo e beats..."}
              {currentStage === "writing" && "Criando texto com voz humana..."}
              {currentStage === "critiquing" && "Analisando padrões de IA e clichês..."}
              {currentStage === "rewriting" && "Corrigindo com base nas críticas..."}
              {currentStage === "reviewing" && "Polimento técnico final..."}
              {currentStage === "finalizing" && "Preparando resultado..."}
            </p>
          </div>
          
          {/* Cancel button (icon) */}
          {onCancel && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={onCancel}
              title="Cancelar"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      )}

      {/* Always-visible actions (better discoverability on mobile) */}
      {onCancel && currentStage !== "done" && (
        <div className="mb-4 flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onCancel}
            className="h-8"
          >
            <X className="w-3.5 h-3.5 mr-2" />
            Cancelar
          </Button>
        </div>
      )}

      {/* Block progress indicator */}
      {showBlockProgress && (
        <div className="mb-4 p-3 rounded-lg bg-secondary/30 border border-border/50">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">
                Bloco {blockProgress.currentBlock}/{blockProgress.totalBlocks}
              </span>
              {blockProgress.status === "running" && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
              )}
              {blockProgress.status === "completed" && (
                <Check className="w-3.5 h-3.5 text-green-500" />
              )}
              {blockProgress.status === "stalled" && (
                <span className="text-xs text-amber-500 font-medium">Travado</span>
              )}
              {blockProgress.status === "failed" && (
                <span className="text-xs text-destructive">Falhou</span>
              )}
            </div>
            {blockProgress.blockElapsedSeconds !== undefined && (
              <span className="text-xs text-muted-foreground font-mono">
                {blockProgress.blockElapsedSeconds}s
              </span>
            )}
          </div>
          
          {/* Block progress bar */}
          <div className="h-1.5 bg-secondary/50 rounded-full overflow-hidden mb-2">
            <div
              className={cn(
                "h-full transition-all duration-300",
                blockProgress.status === "failed" 
                  ? "bg-destructive" 
                  : "bg-gradient-to-r from-primary/70 to-primary"
              )}
              style={{ 
                width: `${((blockProgress.currentBlock - (blockProgress.status === "running" ? 0.5 : 0)) / blockProgress.totalBlocks) * 100}%` 
              }}
            />
          </div>
          
          {/* Block indicators */}
          <div className="flex gap-1">
            {Array.from({ length: blockProgress.totalBlocks }).map((_, i) => {
              const blockNum = i + 1;
              const isCompleted = blockNum < blockProgress.currentBlock || 
                (blockNum === blockProgress.currentBlock && blockProgress.status === "completed");
              const isCurrent = blockNum === blockProgress.currentBlock;
              const isFailed = isCurrent && blockProgress.status === "failed";
              
              return (
                <div
                  key={i}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors",
                    isCompleted ? "bg-primary" :
                    isFailed ? "bg-destructive" :
                    isCurrent ? "bg-primary/50" :
                    "bg-border/50"
                  )}
                />
              );
            })}
          </div>
          
          {/* Retry button for failed or stalled block */}
          {(blockProgress.status === "failed" || blockProgress.status === "stalled") && onRetryBlock && (
            <div className="mt-3 flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={onRetryBlock}
                className="h-7 text-xs"
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                Repetir bloco {blockProgress.currentBlock}
              </Button>
              {blockProgress.stallReason && (
                <span className="text-xs text-amber-600 truncate">
                  {blockProgress.stallReason}
                </span>
              )}
              {blockProgress.error && !blockProgress.stallReason && (
                <span className="text-xs text-destructive truncate">
                  {blockProgress.error}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Compact stages */}
      <div className="flex items-center gap-1 mb-4">
        {stages.map((stage, i) => {
          const stageIndex = stages.findIndex((s) => s.key === currentStage);
          const isCompleted = currentStage === "done" || i < stageIndex;
          const isCurrent = stage.key === currentStage;
          const StageIcon = stage.icon;

          return (
            <div key={stage.key} className="flex items-center flex-1">
              <div
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center border transition-all",
                  isCompleted
                    ? "bg-primary border-primary text-primary-foreground"
                    : isCurrent
                    ? "border-primary bg-primary/20 text-primary"
                    : "border-border/50 bg-background/50 text-muted-foreground/50"
                )}
                title={`${stage.label} (${stage.model})`}
              >
                {isCompleted ? (
                  <Check className="w-3.5 h-3.5" />
                ) : isCurrent ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <StageIcon className="w-3 h-3" />
                )}
              </div>
              {i < stages.length - 1 && (
                <div
                  className={cn(
                    "h-0.5 flex-1 mx-1 transition-colors rounded",
                    isCompleted ? "bg-primary" : "bg-border/30"
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-secondary/50 rounded-full overflow-hidden mb-3">
        <div
          className="h-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Time */}
      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
        <span className="font-mono">{elapsedSeconds}s</span>
        <span className="text-muted-foreground/70">~{Math.max(0, totalEstimated - elapsedSeconds)}s restantes</span>
      </div>

      {/* Logs */}
      {logs.length > 0 && (
        <div className="mt-2 max-h-16 overflow-y-auto space-y-0.5 border-t border-border/50 pt-2">
          {logs.slice(-4).map((log, i) => (
            <p key={i} className="text-[10px] text-muted-foreground/70 font-mono leading-tight">
              {log}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
