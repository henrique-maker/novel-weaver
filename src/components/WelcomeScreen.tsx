import { BookOpen, Feather, Sparkles, PenTool, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";

const suggestions = [
  {
    icon: Sparkles,
    text: "Uma jovem desperta em um mundo onde a magia flui como água",
  },
  {
    icon: PenTool,
    text: "O protagonista descobre que pode ver o futuro em seus sonhos",
  },
  {
    icon: Feather,
    text: "Uma carta misteriosa chega, revelando um segredo de família",
  },
];

interface WelcomeScreenProps {
  onSelectSuggestion: (text: string) => void;
  onOpenWorldDirector?: () => void;
}

export function WelcomeScreen({ onSelectSuggestion, onOpenWorldDirector }: WelcomeScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 animate-fade-in">
      <div className="relative mb-8">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/30 to-accent/20 blur-3xl rounded-full" />
        <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center border border-primary/30">
          <BookOpen className="w-12 h-12 text-primary" />
        </div>
      </div>

      <h1 className="text-3xl md:text-4xl font-serif font-semibold text-gradient mb-4 text-center">
        Light Novel Studio
      </h1>
      
      <p className="text-muted-foreground text-center max-w-md mb-6 leading-relaxed">
        Seu coautor criativo para Light Novels. Descreva cenários, personagens e
        acontecimentos, e eu transformarei suas ideias em narrativa imersiva.
      </p>

      {/* World Director CTA */}
      {onOpenWorldDirector && (
        <Button
          onClick={onOpenWorldDirector}
          variant="outline"
          className="gap-2 mb-8 border-primary/40 text-primary hover:bg-primary/10 h-12 px-6"
        >
          <Globe className="w-5 h-5" />
          Diretor de Mundo — Construa sua novel do zero
        </Button>
      )}

      <div className="w-full max-w-lg space-y-3">
        <p className="text-sm text-muted-foreground/70 text-center mb-4">
          Ou comece com uma ideia rápida:
        </p>
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            onClick={() => onSelectSuggestion(suggestion.text)}
            className="w-full flex items-center gap-4 p-4 rounded-xl bg-card/50 border border-border hover:border-primary/40 hover:bg-card transition-all duration-200 text-left group"
          >
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
              <suggestion.icon className="w-5 h-5 text-primary" />
            </div>
            <span className="text-sm text-foreground/90">{suggestion.text}</span>
          </button>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap justify-center gap-6 text-xs text-muted-foreground/50">
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-primary/50" />
          Narrativa em 1ª pessoa
        </span>
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-accent/50" />
          Cenas detalhadas
        </span>
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-primary/50" />
          Continuidade preservada
        </span>
      </div>
    </div>
  );
}
