import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ═══════════════════════════════════════════════════════════════════════════════
// SISTEMA DE CONSTRUÇÃO CRIATIVA DE LORE - WORLDBUILDING GENERATOR
// Versão 2.0: Processamento em Etapas (Chunked)
// ═══════════════════════════════════════════════════════════════════════════════

const PHILOSOPHY_CONTEXT = `Você é um MESTRE WORLDBUILDER especializado em criar mundos ricos para Light Novels.

Sua missão é EXPANDIR, ENRIQUECER e CRIAR elementos do mundo baseado nas sementes fornecidas.

FILOSOFIA DE CRIAÇÃO:
1. **EXPANDIR**: Transformar menções vagas em elementos detalhados
2. **NOMEAR**: Criar nomes evocativos e memoráveis
3. **CONECTAR**: Estabelecer relações entre elementos
4. **MITIFICAR**: Adicionar lendas, origens, mistérios
5. **PROFUNDAR**: Dar camadas de significado

REGRAS:
- NÃO seja genérico — cada elemento deve ser ÚNICO
- Nomes devem soar autênticos (evite clichês como "Shadowland")
- Descrições ricas mas concisas (2-3 frases)
- Se o input for vago, seja MAIS criativo`;

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPTS ESPECÍFICOS POR ETAPA
// ═══════════════════════════════════════════════════════════════════════════════

const STAGE_PROMPTS: Record<string, string> = {
  fundacao: `${PHILOSOPHY_CONTEXT}

ETAPA 1: FUNDAÇÃO DO MUNDO

Analise o texto e crie a BASE do mundo:

Responda APENAS com JSON válido:
{
  "atmosfera": "Tom e sensação dominante (ex: sombrio e melancólico, épico e grandioso)",
  "era_ou_contexto": "Período histórico/tecnológico (ex: era medieval com magia, futuro distópico)",
  "summary": "Visão geral do mundo em 3-4 frases ricas",
  "tags": ["gênero", "tom", "temas principais - máximo 5 tags"]
}`,

  mitos: `${PHILOSOPHY_CONTEXT}

ETAPA 2: MITOS E ORIGENS

Com base no texto, crie MITOS FUNDADORES do mundo. Cada mito deve ter:
- Uma versão pública (o que o povo conta)
- Uma verdade oculta (o que realmente aconteceu)

Responda APENAS com JSON válido:
{
  "mitos_fundadores": [
    {
      "nome": "Nome do mito",
      "narrativa": "A lenda contada pelo povo (2-3 frases)",
      "verdade_oculta": "O que realmente aconteceu ou pode ter acontecido"
    }
  ]
}

Crie 2-4 mitos se houver material suficiente, ou array vazio se não fizer sentido.`,

  conflitos: `${PHILOSOPHY_CONTEXT}

ETAPA 3: CONFLITOS E TENSÕES

Identifique ou crie CONFLITOS LATENTES no mundo - tensões políticas, religiosas, raciais ou pessoais que podem explodir.

Responda APENAS com JSON válido:
{
  "conflitos_latentes": [
    {
      "nome": "Nome do conflito",
      "descricao": "Natureza e partes envolvidas (2-3 frases)",
      "potencial_explosivo": "O que pode desencadear uma crise"
    }
  ]
}

Crie 2-4 conflitos se houver material, ou array vazio se não aplicável.`,

  misterios: `${PHILOSOPHY_CONTEXT}

ETAPA 4: MISTÉRIOS E GANCHOS NARRATIVOS

Crie MISTÉRIOS inexplicados e GANCHOS NARRATIVOS - elementos que pedem para ser explorados.

Responda APENAS com JSON válido:
{
  "misterios": [
    {
      "nome": "Nome do mistério",
      "manifestacao": "Como se manifesta no mundo",
      "teorias": "Especulações populares sobre o que pode ser"
    }
  ],
  "ganchos_narrativos": [
    {
      "elemento": "O que chama atenção",
      "pergunta": "A dúvida que cria",
      "potencial": "Onde pode levar na história"
    }
  ]
}`,

  personagens: `${PHILOSOPHY_CONTEXT}

ETAPA 5: PERSONAGENS

Extraia ou crie PERSONAGENS mencionados/implícitos. Para cada um:
- Crie nome evocativo que reflita cultura/origem
- Adicione traço marcante
- Sugira um segredo ou conflito interno

Responda APENAS com JSON válido:
{
  "personagens": [
    {
      "name": "Nome criativo",
      "epiteto": "Título ou apelido (pode ser vazio)",
      "description": "Descrição física, personalidade e papel (2-3 frases)",
      "segredo": "Algo que esconde ou conflito interno",
      "conexoes": "Relação com outros elementos do mundo",
      "role": "funcional|decorativo|foreshadowing"
    }
  ]
}

Crie personagens se mencionados ou implícitos, array vazio caso contrário.`,

  locais: `${PHILOSOPHY_CONTEXT}

ETAPA 6: LOCAIS E CENÁRIOS

Extraia ou crie LOCAIS específicos (tavernas, florestas, ruínas, etc). Para cada um:
- Nome evocativo que capture a atmosfera
- História ou lenda associada
- Detalhes sensoriais únicos

Responda APENAS com JSON válido:
{
  "locais": [
    {
      "name": "Nome evocativo (ex: Taverna do Último Suspiro)",
      "description": "Descrição atmosférica com detalhes sensoriais",
      "historia": "Lenda ou evento marcante do local",
      "segredo": "Algo oculto no local",
      "role": "funcional|decorativo|foreshadowing"
    }
  ]
}`,

  cidades: `${PHILOSOPHY_CONTEXT}

ETAPA 7: CIDADES E REINOS

Extraia ou crie CIDADES, REINOS ou REGIÕES. Para cada um:
- Nome + epíteto memorável
- Sistema político/social único
- Tensão ou conflito atual

Responda APENAS com JSON válido:
{
  "cidades": [
    {
      "name": "Nome + epíteto (ex: Valdris, a Cidade das Mil Torres)",
      "description": "Característica distintiva visual e cultural",
      "governo": "Sistema político ou estrutura de poder",
      "tensao": "Conflito interno atual",
      "segredo": "Algo que poucos sabem",
      "role": "funcional|decorativo|foreshadowing"
    }
  ]
}`,

  habilidades: `${PHILOSOPHY_CONTEXT}

ETAPA 8: HABILIDADES E MAGIA

Extraia ou crie HABILIDADES, PODERES ou SISTEMAS DE MAGIA. Para cada um:
- Nome evocativo + origem mitológica
- Custo ou limitação interessante
- Implicações sociais

Responda APENAS com JSON válido:
{
  "habilidades": [
    {
      "name": "Nome evocativo",
      "description": "O que faz e como se manifesta visualmente",
      "origem": "De onde vem esse poder (mito ou verdade)",
      "custo": "Preço ou limitação para usar",
      "proibicao": "É aceito socialmente? Quem pode usar?",
      "role": "funcional|decorativo|foreshadowing"
    }
  ]
}`,

  criaturas: `${PHILOSOPHY_CONTEXT}

ETAPA 9: CRIATURAS E RAÇAS

Extraia ou crie CRIATURAS, RAÇAS ou ESPÉCIES. Inclui monstros, raças inteligentes (elfos, anões), animais mágicos, etc.

Responda APENAS com JSON válido:
{
  "criaturas": [
    {
      "name": "Nome da raça/criatura",
      "description": "Aparência e comportamento distintivos",
      "cultura": "Costumes únicos (se inteligente)",
      "mito_origem": "Como surgiram segundo lendas",
      "relacoes": "Como interagem com humanos e outras raças",
      "role": "funcional|decorativo|foreshadowing"
    }
  ]
}`,
};

const STAGES_ORDER = [
  "fundacao",
  "mitos", 
  "conflitos",
  "misterios",
  "personagens",
  "locais",
  "cidades",
  "habilidades",
  "criaturas",
];

const STAGE_NAMES: Record<string, string> = {
  fundacao: "Fundação do Mundo",
  mitos: "Mitos e Origens",
  conflitos: "Conflitos e Tensões",
  misterios: "Mistérios e Ganchos",
  personagens: "Personagens",
  locais: "Locais e Cenários",
  cidades: "Cidades e Reinos",
  habilidades: "Habilidades e Magia",
  criaturas: "Criaturas e Raças",
};

async function processStage(
  stage: string, 
  loreText: string, 
  apiKey: string
): Promise<Record<string, unknown>> {
  const prompt = STAGE_PROMPTS[stage];
  if (!prompt) {
    throw new Error(`Unknown stage: ${stage}`);
  }

  console.log(`[Absorb Lore] Processing stage: ${stage}`);

  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: prompt },
        { role: "user", content: `Analise este worldbuilding e crie conteúdo para esta etapa:\n\n${loreText.slice(0, 10000)}` },
      ],
      max_tokens: 2000,
    }),
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("RATE_LIMIT");
    }
    if (response.status === 402) {
      throw new Error("CREDITS_EXHAUSTED");
    }
    const errorText = await response.text();
    console.error(`[Absorb Lore] Stage ${stage} error:`, response.status, errorText);
    throw new Error(`Stage ${stage} failed`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "";

  // Parse JSON from response
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.warn(`[Absorb Lore] No JSON found in stage ${stage}, returning empty`);
    return {};
  }

  try {
    let jsonStr = jsonMatch[0];
    // Attempt to repair truncated JSON
    if (!jsonStr.endsWith("}")) {
      const openBrackets = (jsonStr.match(/\[/g) || []).length;
      const closeBrackets = (jsonStr.match(/\]/g) || []).length;
      const openBraces = (jsonStr.match(/\{/g) || []).length;
      const closeBraces = (jsonStr.match(/\}/g) || []).length;
      
      if (jsonStr.match(/"[^"]*$/)) {
        jsonStr += '"';
      }
      jsonStr += "]".repeat(Math.max(0, openBrackets - closeBrackets));
      jsonStr += "}".repeat(Math.max(0, openBraces - closeBraces));
    }
    
    return JSON.parse(jsonStr);
  } catch (e) {
    console.warn(`[Absorb Lore] Failed to parse JSON in stage ${stage}:`, e);
    return {};
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { loreText, streaming = true } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!loreText || loreText.trim().length < 50) {
      return new Response(JSON.stringify({ error: "Texto muito curto. Forneça mais detalhes sobre o mundo." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("[Absorb Lore] Starting chunked processing, text length:", loreText.length);

    // If streaming is enabled, use SSE to report progress
    if (streaming) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const send = (data: Record<string, unknown>) => {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
          };

          const accumulated: Record<string, unknown> = {};
          let hasError = false;

          for (let i = 0; i < STAGES_ORDER.length; i++) {
            const stage = STAGES_ORDER[i];
            const stageName = STAGE_NAMES[stage];

            send({ 
              type: "stage_start", 
              stage, 
              stageName,
              progress: Math.round((i / STAGES_ORDER.length) * 100),
              currentStage: i + 1,
              totalStages: STAGES_ORDER.length,
            });

            try {
              const stageResult = await processStage(stage, loreText, LOVABLE_API_KEY);
              
              // Merge results
              Object.assign(accumulated, stageResult);

              send({ 
                type: "stage_complete", 
                stage, 
                stageName,
                result: stageResult,
                progress: Math.round(((i + 1) / STAGES_ORDER.length) * 100),
              });

              // Small delay between stages to avoid rate limiting
              if (i < STAGES_ORDER.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 300));
              }
            } catch (e) {
              const errorMsg = e instanceof Error ? e.message : "Unknown error";
              
              if (errorMsg === "RATE_LIMIT") {
                send({ 
                  type: "error", 
                  stage,
                  error: "Limite de requisições excedido. Aguarde alguns segundos e tente novamente.",
                  recoverable: true,
                });
                hasError = true;
                break;
              }
              
              if (errorMsg === "CREDITS_EXHAUSTED") {
                send({ 
                  type: "error", 
                  stage,
                  error: "Créditos insuficientes.",
                  recoverable: false,
                });
                hasError = true;
                break;
              }

              // For other errors, log and continue with next stage
              console.error(`[Absorb Lore] Stage ${stage} failed:`, errorMsg);
              send({ 
                type: "stage_error", 
                stage, 
                stageName,
                error: `Erro na etapa ${stageName}`,
              });
            }
          }

          if (!hasError) {
            send({ 
              type: "complete", 
              result: accumulated,
              progress: 100,
            });
          }

          controller.close();
        },
      });

      return new Response(stream, {
        headers: { 
          ...corsHeaders, 
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
        },
      });
    }

    // Non-streaming mode: process all stages and return final result
    const accumulated: Record<string, unknown> = {};

    for (const stage of STAGES_ORDER) {
      try {
        const stageResult = await processStage(stage, loreText, LOVABLE_API_KEY);
        Object.assign(accumulated, stageResult);
      } catch (e) {
        const errorMsg = e instanceof Error ? e.message : "Unknown error";
        
        if (errorMsg === "RATE_LIMIT") {
          return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns instantes." }), {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        
        if (errorMsg === "CREDITS_EXHAUSTED") {
          return new Response(JSON.stringify({ error: "Créditos insuficientes." }), {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        console.error(`[Absorb Lore] Stage ${stage} failed, continuing:`, errorMsg);
      }
    }

    console.log("[Absorb Lore] Completed all stages");

    return new Response(JSON.stringify(accumulated), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("[Absorb Lore] Fatal error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
