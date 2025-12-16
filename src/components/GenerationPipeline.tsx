import { cn } from "@/lib/utils";
import { Check, Circle, Loader2 } from "lucide-react";

export type PipelineStage = "idle" | "planning" | "writing" | "reviewing" | "finalizing" | "done";

interface StageInfo {
  key: PipelineStage;
  label: string;
  estimatedSeconds: number;
}

const stages: StageInfo[] = [
  { key: "planning", label: "Planejando", estimatedSeconds: 5 },
  { key: "writing", label: "Escrevendo", estimatedSeconds: 30 },
  { key: "reviewing", label: "Revisando", estimatedSeconds: 10 },
  { key: "finalizing", label: "Finalizando", estimatedSeconds: 5 },
];

interface GenerationPipelineProps {
  currentStage: PipelineStage;
  logs: string[];
  elapsedSeconds: number;
  className?: string;
}

export function GenerationPipeline({
  currentStage,
  logs,
  elapsedSeconds,
  className,
}: GenerationPipelineProps) {
  if (currentStage === "idle") return null;

  const currentIndex = stages.findIndex((s) => s.key === currentStage);
  const totalEstimated = stages.reduce((acc, s) => acc + s.estimatedSeconds, 0);
  const completedEstimated = stages.slice(0, currentIndex).reduce((acc, s) => acc + s.estimatedSeconds, 0);
  const progress = currentStage === "done" ? 100 : Math.min(95, (completedEstimated / totalEstimated) * 100 + (elapsedSeconds / totalEstimated) * 50);

  return (
    <div className={cn("rounded-xl border border-border bg-card/80 backdrop-blur-sm p-4 shadow-sm", className)}>
      {/* Stages */}
      <div className="flex items-center justify-between mb-4">
        {stages.map((stage, i) => {
          const stageIndex = stages.findIndex((s) => s.key === currentStage);
          const isCompleted = currentStage === "done" || i < stageIndex;
          const isCurrent = stage.key === currentStage;

          return (
            <div key={stage.key} className="flex flex-col items-center flex-1">
              <div className="flex items-center w-full">
                {i > 0 && (
                  <div
                    className={cn(
                      "h-0.5 flex-1 transition-colors",
                      isCompleted ? "bg-primary" : "bg-border"
                    )}
                  />
                )}
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all",
                    isCompleted
                      ? "bg-primary border-primary text-primary-foreground"
                      : isCurrent
                      ? "border-primary bg-primary/20 text-primary"
                      : "border-border bg-background text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Circle className="w-3 h-3" />
                  )}
                </div>
                {i < stages.length - 1 && (
                  <div
                    className={cn(
                      "h-0.5 flex-1 transition-colors",
                      isCompleted ? "bg-primary" : "bg-border"
                    )}
                  />
                )}
              </div>
              <span
                className={cn(
                  "text-xs mt-1 font-medium",
                  isCurrent ? "text-primary" : isCompleted ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-secondary rounded-full overflow-hidden mb-3">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Time and logs */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Tempo: {elapsedSeconds}s</span>
        <span>~{Math.max(0, totalEstimated - elapsedSeconds)}s restantes</span>
      </div>

      {/* Logs */}
      {logs.length > 0 && (
        <div className="mt-3 max-h-20 overflow-y-auto space-y-1">
          {logs.slice(-5).map((log, i) => (
            <p key={i} className="text-xs text-muted-foreground/80 font-mono">
              {log}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
