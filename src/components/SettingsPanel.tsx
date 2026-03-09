import { TypingSpeed, DisplayMode } from "@/hooks/useSettings";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface SettingsPanelProps {
  typingSpeed: TypingSpeed;
  maxTokens: number;
  displayMode: DisplayMode;
  autoApprovePlan: boolean;
  tokensPerBlock: number;
  lyricism: number;
  pacing: number;
  onTypingSpeedChange: (speed: TypingSpeed) => void;
  onMaxTokensChange: (tokens: number) => void;
  onDisplayModeChange: (mode: DisplayMode) => void;
  onAutoApprovePlanChange: (auto: boolean) => void;
  onTokensPerBlockChange: (tokens: number) => void;
  onLyricismChange: (value: number) => void;
  onPacingChange: (value: number) => void;
}

const speeds: { value: TypingSpeed; label: string }[] = [
  { value: "slow", label: "Lento" },
  { value: "normal", label: "Normal" },
  { value: "fast", label: "Rápido" },
];

export function SettingsPanel({
  typingSpeed,
  maxTokens,
  displayMode,
  autoApprovePlan,
  tokensPerBlock,
  lyricism,
  pacing,
  onTypingSpeedChange,
  onMaxTokensChange,
  onDisplayModeChange,
  onAutoApprovePlanChange,
  onTokensPerBlockChange,
  onLyricismChange,
  onPacingChange,
}: SettingsPanelProps) {
  const approxPages = (maxTokens / 1400).toFixed(1);
  const estimatedBlocks = Math.max(1, Math.ceil(maxTokens / tokensPerBlock));

  return (
    <div className="space-y-6 p-4 bg-card/50 rounded-lg border border-border">
      {/* Display Mode */}
      <div className="space-y-3">
        <Label className="text-sm font-medium text-foreground">
          Modo de exibição
        </Label>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm">Exibir texto completo</p>
            <p className="text-xs text-muted-foreground">
              {displayMode === "buffered" 
                ? "Texto aparece apenas quando pronto (recomendado)" 
                : "Texto aparece enquanto é gerado"}
            </p>
          </div>
          <Switch
            checked={displayMode === "buffered"}
            onCheckedChange={(checked) => onDisplayModeChange(checked ? "buffered" : "streaming")}
          />
        </div>
      </div>

      {/* Auto-approve Plan */}
      <div className="space-y-3">
        <Label className="text-sm font-medium text-foreground">
          Pipeline automático
        </Label>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm">Pular prévia do plano</p>
            <p className="text-xs text-muted-foreground">
              {autoApprovePlan 
                ? "Plano é aprovado automaticamente" 
                : "Você revisa e pode editar o plano antes de escrever"}
            </p>
          </div>
          <Switch
            checked={autoApprovePlan}
            onCheckedChange={onAutoApprovePlanChange}
          />
        </div>
      </div>

      {/* Typing Speed - Only relevant if streaming */}
      {displayMode === "streaming" && (
        <div className="space-y-3">
          <Label className="text-sm font-medium text-foreground">
            Velocidade de digitação
          </Label>
          <div className="flex gap-2">
            {speeds.map((s) => (
              <Button
                key={s.value}
                variant={typingSpeed === s.value ? "default" : "outline"}
                size="sm"
                onClick={() => onTypingSpeedChange(s.value)}
                className={cn(
                  "flex-1",
                  typingSpeed === s.value && "bg-primary text-primary-foreground"
                )}
              >
                {s.label}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {typingSpeed === "slow" && "Mais estável, ideal para celular"}
            {typingSpeed === "normal" && "Equilíbrio entre fluidez e estabilidade"}
            {typingSpeed === "fast" && "Mais rápido, pode oscilar em dispositivos fracos"}
          </p>
        </div>
      )}

      {/* Max Tokens */}
      <div className="space-y-3">
        <Label className="text-sm font-medium text-foreground">
          Tamanho máximo por resposta
        </Label>
        <Slider
          value={[maxTokens]}
          min={500}
          max={12000}
          step={500}
          onValueChange={([v]) => onMaxTokensChange(v)}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>~{approxPages} páginas</span>
          <span>{maxTokens} tokens</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Valores maiores = textos mais longos e detalhados
        </p>
      </div>

      {/* Tokens per Block */}
      <div className="space-y-3">
        <Label className="text-sm font-medium text-foreground">
          Tamanho do bloco (Pipeline)
        </Label>
        <Slider
          value={[tokensPerBlock]}
          min={2000}
          max={5000}
          step={500}
          onValueChange={([v]) => onTokensPerBlockChange(v)}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>~{estimatedBlocks} bloco{estimatedBlocks > 1 ? "s" : ""}</span>
          <span>{tokensPerBlock} tokens/bloco</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Blocos menores = mais estável, blocos maiores = menos divisões
        </p>
      </div>

      <div className="space-y-3">
        <Label className="text-sm font-medium text-foreground">
          Lirismo
        </Label>
        <Slider
          value={[lyricism]}
          min={0}
          max={100}
          step={5}
          onValueChange={([v]) => onLyricismChange(v)}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Seco</span>
          <span>{lyricism}</span>
          <span>Poético</span>
        </div>
      </div>

      <div className="space-y-3">
        <Label className="text-sm font-medium text-foreground">
          Ritmo
        </Label>
        <Slider
          value={[pacing]}
          min={0}
          max={100}
          step={5}
          onValueChange={([v]) => onPacingChange(v)}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Contemplativo</span>
          <span>{pacing}</span>
          <span>Rápido</span>
        </div>
      </div>
    </div>
  );
}
