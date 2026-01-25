import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { 
  Sparkles, 
  Zap, 
  Wind, 
  Heart, 
  Target, 
  Clock, 
  Eye,
  Ear,
  Hand,
  Flower2,
  Users,
  MapPin,
  AlertTriangle,
  Anchor
} from "lucide-react";

interface ParsedPlan {
  classificacao?: {
    tipo?: string;
    funcao?: string;
    conflito?: string;
  };
  analise?: {
    emocaoInicial?: string;
    emocaoFinal?: string;
    ritmo?: string;
    sentimentoLeitor?: string;
  };
  beats: Array<{
    numero: number;
    nome: string;
    funcao?: string;
    emocao?: string;
    foco?: string;
    ritmo?: string;
    densidadeEmocional?: string;
    densidadeSensorial?: string;
    sentidos?: string[];
  }>;
  personagens: string[];
  atmosfera?: string;
  foreshadowing?: string;
  ganchoFinal?: string;
  rawContent: string;
}

function parsePlan(planText: string): ParsedPlan {
  const result: ParsedPlan = {
    beats: [],
    personagens: [],
    rawContent: planText,
  };

  // Parse classificação
  const tipoMatch = planText.match(/Tipo:\s*\[?\s*(Dramática|Funcional|Respiro)/i);
  const funcaoMatch = planText.match(/Função principal:\s*(.+?)(?:\n|$)/i);
  const conflitoMatch = planText.match(/Conflito:\s*\[?\s*(Presente|Ausente|Latente)/i);
  
  if (tipoMatch || funcaoMatch || conflitoMatch) {
    result.classificacao = {
      tipo: tipoMatch?.[1],
      funcao: funcaoMatch?.[1]?.trim(),
      conflito: conflitoMatch?.[1],
    };
  }

  // Parse análise emocional
  const emocaoInicialMatch = planText.match(/Estado emocional INICIAL[^:]*:\s*(.+?)(?:\n|$)/i);
  const emocaoFinalMatch = planText.match(/Estado emocional FINAL[^:]*:\s*(.+?)(?:\n|$)/i);
  const ritmoGeralMatch = planText.match(/Ritmo(?:\s+geral)?:\s*\[?\s*(Lento|Equilibrado|Rápido)/i);
  const sentimentoMatch = planText.match(/(?:O que o )?leitor deve (?:SENTIR|sentir)[^:]*:\s*(.+?)(?:\n|$)/i);
  
  if (emocaoInicialMatch || emocaoFinalMatch || ritmoGeralMatch) {
    result.analise = {
      emocaoInicial: emocaoInicialMatch?.[1]?.trim(),
      emocaoFinal: emocaoFinalMatch?.[1]?.trim(),
      ritmo: ritmoGeralMatch?.[1],
      sentimentoLeitor: sentimentoMatch?.[1]?.trim(),
    };
  }

  // Parse beats
  const beatRegex = /\*\*Beat\s*(\d+)\s*[-–]\s*(.+?)\*\*\s*([\s\S]*?)(?=\*\*Beat|\#\#\#|\*\*PERSONAGENS|\*\*ATMOSFERA|\*\*FORESHADOWING|\*\*GANCHO|$)/gi;
  let beatMatch;
  while ((beatMatch = beatRegex.exec(planText)) !== null) {
    const beatContent = beatMatch[3];
    const beat: ParsedPlan["beats"][0] = {
      numero: parseInt(beatMatch[1]),
      nome: beatMatch[2].trim(),
    };

    const funcaoMatch = beatContent.match(/Função:\s*\[?\s*(\w+)/i);
    const emocaoMatch = beatContent.match(/Emoção(?:\s+dominante)?:\s*(.+?)(?:\n|$)/i);
    const focoMatch = beatContent.match(/Foco(?:\s+principal)?:\s*\[?\s*(\w+)/i);
    const ritmoMatch = beatContent.match(/Ritmo:\s*\[?\s*(Lento|Médio|Rápido)/i);
    const densidadeEmocionalMatch = beatContent.match(/Densidade emocional:\s*\[?\s*(Baixa|Média|Alta)/i);
    const densidadeSensorialMatch = beatContent.match(/Densidade sensorial:\s*\[?\s*(Mínima|Média|Rica)/i);
    const sentidosMatch = beatContent.match(/Sentidos(?:\s+obrigatórios)?:\s*(.+?)(?:\n|$)/i);

    if (funcaoMatch) beat.funcao = funcaoMatch[1];
    if (emocaoMatch) beat.emocao = emocaoMatch[1].trim();
    if (focoMatch) beat.foco = focoMatch[1];
    if (ritmoMatch) beat.ritmo = ritmoMatch[1];
    if (densidadeEmocionalMatch) beat.densidadeEmocional = densidadeEmocionalMatch[1];
    if (densidadeSensorialMatch) beat.densidadeSensorial = densidadeSensorialMatch[1];
    if (sentidosMatch) {
      beat.sentidos = sentidosMatch[1].split(/[,\/]/).map(s => s.trim()).filter(Boolean);
    }

    result.beats.push(beat);
  }

  // Parse personagens
  const personagensSection = planText.match(/PERSONAGENS[^]*?(?=###|\*\*ATMOSFERA|\*\*FORESHADOWING|$)/i);
  if (personagensSection) {
    const names = personagensSection[0].match(/[-•]\s*\*?\*?([^,\n*]+)/g);
    if (names) {
      result.personagens = names.map(n => n.replace(/[-•*\s]/g, '').trim()).filter(Boolean);
    }
  }

  // Parse atmosfera
  const atmosferaMatch = planText.match(/ATMOSFERA[\s\S]*?Tom(?:\s+dominante)?:\s*(.+?)(?:\n|$)/i);
  if (atmosferaMatch) result.atmosfera = atmosferaMatch[1].trim();

  // Parse foreshadowing
  const foreshadowingSection = planText.match(/FORESHADOWING[\s\S]*?(?=###|\*\*GANCHO|$)/i);
  if (foreshadowingSection) {
    const elementoMatch = foreshadowingSection[0].match(/Elemento[^:]*:\s*(.+?)(?:\n|$)/i);
    if (elementoMatch) result.foreshadowing = elementoMatch[1].trim();
  }

  // Parse gancho final
  const ganchoMatch = planText.match(/GANCHO FINAL[\s\S]*?\[\s*[xX]\s*\]\s*(.+?)(?:\n|$)/i);
  if (ganchoMatch) {
    result.ganchoFinal = ganchoMatch[1].trim();
  } else {
    const ganchoAlt = planText.match(/GANCHO FINAL[\s\S]*?(?:Deslocamento|Expectativa|Informação|Imagem)[^:]*:?\s*(.+?)(?:\n|$)/i);
    if (ganchoAlt) result.ganchoFinal = ganchoAlt[0].split('\n').slice(1).join(' ').trim();
  }

  return result;
}

function getSceneTypeBadge(tipo?: string) {
  if (!tipo) return null;
  
  const config = {
    "Dramática": { icon: Zap, color: "bg-red-500/20 text-red-600 border-red-500/30" },
    "Funcional": { icon: Target, color: "bg-blue-500/20 text-blue-600 border-blue-500/30" },
    "Respiro": { icon: Wind, color: "bg-green-500/20 text-green-600 border-green-500/30" },
  }[tipo] || { icon: Sparkles, color: "bg-primary/20 text-primary border-primary/30" };

  const Icon = config.icon;
  
  return (
    <Badge variant="outline" className={cn("gap-1 text-xs font-medium", config.color)}>
      <Icon className="w-3 h-3" />
      Cena {tipo}
    </Badge>
  );
}

function getRitmoBadge(ritmo?: string) {
  if (!ritmo) return null;
  
  const config = {
    "Lento": { color: "bg-purple-500/20 text-purple-600 border-purple-500/30" },
    "Equilibrado": { color: "bg-amber-500/20 text-amber-600 border-amber-500/30" },
    "Médio": { color: "bg-amber-500/20 text-amber-600 border-amber-500/30" },
    "Rápido": { color: "bg-orange-500/20 text-orange-600 border-orange-500/30" },
  }[ritmo] || { color: "bg-muted text-muted-foreground" };
  
  return (
    <Badge variant="outline" className={cn("gap-1 text-xs", config.color)}>
      <Clock className="w-3 h-3" />
      {ritmo}
    </Badge>
  );
}

function getDensidadeBadge(densidade?: string, tipo: "emocional" | "sensorial" = "emocional") {
  if (!densidade) return null;
  
  const colorMap = {
    "Baixa": "bg-slate-500/20 text-slate-600 border-slate-500/30",
    "Mínima": "bg-slate-500/20 text-slate-600 border-slate-500/30",
    "Média": "bg-yellow-500/20 text-yellow-600 border-yellow-500/30",
    "Alta": "bg-rose-500/20 text-rose-600 border-rose-500/30",
    "Rica": "bg-rose-500/20 text-rose-600 border-rose-500/30",
  };
  
  const Icon = tipo === "emocional" ? Heart : Eye;
  
  return (
    <Badge variant="outline" className={cn("gap-1 text-xs", colorMap[densidade] || "bg-muted")}>
      <Icon className="w-3 h-3" />
      {densidade}
    </Badge>
  );
}

function getSentidoIcon(sentido: string) {
  const lower = sentido.toLowerCase();
  if (lower.includes("vis")) return Eye;
  if (lower.includes("aud") || lower.includes("som")) return Ear;
  if (lower.includes("tat") || lower.includes("toque")) return Hand;
  if (lower.includes("olf") || lower.includes("cheir")) return Flower2;
  return Eye;
}

interface PlanVisualizerProps {
  plan: string;
  showRaw?: boolean;
}

export function PlanVisualizer({ plan, showRaw = false }: PlanVisualizerProps) {
  // Handle empty or whitespace-only plan
  if (!plan || plan.trim().length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Sparkles className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p className="font-medium">Plano ainda não gerado</p>
        <p className="text-sm">O plano narrativo aparecerá aqui quando estiver pronto.</p>
      </div>
    );
  }

  const parsed = parsePlan(plan);
  
  // If parsing didn't find structured content, show raw
  const hasStructuredContent = parsed.classificacao || parsed.analise || parsed.beats.length > 0;
  
  if (!hasStructuredContent || showRaw) {
    return (
      <div className="whitespace-pre-wrap text-sm leading-relaxed bg-muted/50 rounded-lg p-4 border">
        {plan}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Classificação e Análise */}
      {(parsed.classificacao || parsed.analise) && (
        <div className="bg-muted/30 rounded-lg p-4 border space-y-3">
          {/* Badges de classificação */}
          <div className="flex flex-wrap gap-2">
            {getSceneTypeBadge(parsed.classificacao?.tipo)}
            {getRitmoBadge(parsed.analise?.ritmo)}
            {parsed.classificacao?.conflito && (
              <Badge variant="outline" className={cn(
                "gap-1 text-xs",
                parsed.classificacao.conflito === "Presente" 
                  ? "bg-red-500/10 text-red-600 border-red-500/20"
                  : parsed.classificacao.conflito === "Latente"
                  ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                  : "bg-slate-500/10 text-slate-600 border-slate-500/20"
              )}>
                <AlertTriangle className="w-3 h-3" />
                Conflito {parsed.classificacao.conflito}
              </Badge>
            )}
          </div>

          {/* Função principal */}
          {parsed.classificacao?.funcao && (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Função:</span> {parsed.classificacao.funcao}
            </p>
          )}

          {/* Arco emocional */}
          {(parsed.analise?.emocaoInicial || parsed.analise?.emocaoFinal) && (
            <div className="flex items-center gap-2 text-sm">
              <Heart className="w-4 h-4 text-rose-500" />
              <span className="text-muted-foreground">Arco:</span>
              <span className="text-foreground">{parsed.analise?.emocaoInicial || "?"}</span>
              <span className="text-muted-foreground">→</span>
              <span className="text-foreground font-medium">{parsed.analise?.emocaoFinal || "?"}</span>
            </div>
          )}

          {/* O que o leitor deve sentir */}
          {parsed.analise?.sentimentoLeitor && (
            <p className="text-xs text-muted-foreground italic">
              🎯 Objetivo: {parsed.analise.sentimentoLeitor}
            </p>
          )}
        </div>
      )}

      {/* Beats */}
      {parsed.beats.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-3 h-3" />
            Beats Narrativos ({parsed.beats.length})
          </h4>
          <div className="space-y-2">
            {parsed.beats.map((beat) => (
              <div 
                key={beat.numero} 
                className={cn(
                  "rounded-lg border p-3 text-sm",
                  beat.funcao === "Dramática" ? "bg-red-500/5 border-red-500/20" :
                  beat.funcao === "Funcional" ? "bg-blue-500/5 border-blue-500/20" :
                  "bg-muted/30"
                )}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="bg-primary/20 text-primary text-xs font-bold px-2 py-0.5 rounded">
                      {beat.numero}
                    </span>
                    <span className="font-medium">{beat.nome}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {getRitmoBadge(beat.ritmo)}
                    {getDensidadeBadge(beat.densidadeEmocional, "emocional")}
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {beat.foco && (
                    <span className="bg-muted px-2 py-0.5 rounded">
                      Foco: {beat.foco}
                    </span>
                  )}
                  {beat.emocao && (
                    <span className="bg-rose-500/10 text-rose-600 px-2 py-0.5 rounded">
                      {beat.emocao}
                    </span>
                  )}
                </div>

                {/* Sentidos */}
                {beat.sentidos && beat.sentidos.length > 0 && (
                  <div className="flex items-center gap-1 mt-2">
                    {beat.sentidos.map((sentido, i) => {
                      const Icon = getSentidoIcon(sentido);
                      return (
                        <span 
                          key={i} 
                          className="inline-flex items-center gap-1 text-xs bg-cyan-500/10 text-cyan-600 px-2 py-0.5 rounded"
                        >
                          <Icon className="w-3 h-3" />
                          {sentido}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Personagens */}
      {parsed.personagens.length > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <Users className="w-4 h-4 text-muted-foreground" />
          <span className="text-muted-foreground">Personagens:</span>
          <div className="flex flex-wrap gap-1">
            {parsed.personagens.slice(0, 5).map((p, i) => (
              <Badge key={i} variant="secondary" className="text-xs">
                {p}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Atmosfera */}
      {parsed.atmosfera && (
        <div className="flex items-center gap-2 text-sm">
          <MapPin className="w-4 h-4 text-muted-foreground" />
          <span className="text-muted-foreground">Atmosfera:</span>
          <span>{parsed.atmosfera}</span>
        </div>
      )}

      {/* Foreshadowing */}
      {parsed.foreshadowing && (
        <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-3 text-sm">
          <div className="flex items-center gap-2 text-purple-600 font-medium mb-1">
            <Sparkles className="w-4 h-4" />
            Foreshadowing
          </div>
          <p className="text-muted-foreground text-xs">{parsed.foreshadowing}</p>
        </div>
      )}

      {/* Gancho Final */}
      {parsed.ganchoFinal && (
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3 text-sm">
          <div className="flex items-center gap-2 text-amber-600 font-medium mb-1">
            <Anchor className="w-4 h-4" />
            Gancho Final
          </div>
          <p className="text-muted-foreground text-xs">{parsed.ganchoFinal}</p>
        </div>
      )}
    </div>
  );
}
