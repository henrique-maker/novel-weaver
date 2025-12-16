import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface GenerationStatusBarProps {
  active: boolean;
  progress: number; // 0-100
  label?: string;
  details?: string;
  className?: string;
}

export function GenerationStatusBar({
  active,
  progress,
  label = "Gerando…",
  details,
  className,
}: GenerationStatusBarProps) {
  if (!active) return null;

  return (
    <section
      aria-label="Status de geração"
      className={cn(
        "rounded-xl border border-border bg-card/70 backdrop-blur-sm px-4 py-3 shadow-sm",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{label}</p>
          {details ? (
            <p className="text-xs text-muted-foreground truncate">{details}</p>
          ) : null}
        </div>
        <div className="text-xs tabular-nums text-muted-foreground">{Math.round(progress)}%</div>
      </div>
      <div className="mt-2">
        <Progress value={progress} className="h-2" />
      </div>
    </section>
  );
}
