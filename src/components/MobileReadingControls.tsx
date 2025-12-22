import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { ReadingTheme } from "@/hooks/useMobileSettings";
import { Minus, Plus, Sun, Moon, BookOpen, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileReadingControlsProps {
  fontSize: number;
  readingTheme: ReadingTheme;
  onFontSizeChange: (size: number) => void;
  onThemeChange: (theme: ReadingTheme) => void;
  onClose: () => void;
}

const themes: { id: ReadingTheme; label: string; icon: typeof Sun; colors: string }[] = [
  { id: 'default', label: 'Padrão', icon: BookOpen, colors: 'bg-background text-foreground' },
  { id: 'sepia', label: 'Sépia', icon: Sun, colors: 'bg-amber-50 text-amber-900' },
  { id: 'night', label: 'Noturno', icon: Moon, colors: 'bg-slate-950 text-slate-200' },
];

export function MobileReadingControls({
  fontSize,
  readingTheme,
  onFontSizeChange,
  onThemeChange,
  onClose,
}: MobileReadingControlsProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-4 bg-card/95 backdrop-blur-lg border-t border-border animate-slide-up shadow-2xl">
      <div className="max-w-md mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Controles de Leitura</h3>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Font Size */}
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Tamanho da Fonte</Label>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={() => onFontSizeChange(fontSize - 1)}
              disabled={fontSize <= 12}
            >
              <Minus className="w-3 h-3" />
            </Button>
            <Slider
              value={[fontSize]}
              onValueChange={([value]) => onFontSizeChange(value)}
              min={12}
              max={24}
              step={1}
              className="flex-1"
            />
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={() => onFontSizeChange(fontSize + 1)}
              disabled={fontSize >= 24}
            >
              <Plus className="w-3 h-3" />
            </Button>
            <span className="text-sm text-muted-foreground w-8 text-center">{fontSize}</span>
          </div>
        </div>

        {/* Theme */}
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Tema de Leitura</Label>
          <div className="flex gap-2">
            {themes.map((theme) => (
              <button
                key={theme.id}
                onClick={() => onThemeChange(theme.id)}
                className={cn(
                  "flex-1 flex flex-col items-center gap-1 p-3 rounded-xl border transition-all",
                  readingTheme === theme.id
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-muted-foreground"
                )}
              >
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", theme.colors)}>
                  <theme.icon className="w-4 h-4" />
                </div>
                <span className="text-xs">{theme.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
