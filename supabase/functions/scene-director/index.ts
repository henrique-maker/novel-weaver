import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-2.5-flash";

async function callAI(apiKey: string, system: string, user: string, maxTokens = 4000): Promise<string> {
  const resp = await fetch(AI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      max_tokens: maxTokens,
    }),
  });

  if (!resp.ok) {
    const err = await resp.text();
    if (resp.status === 429) throw new Error("Rate limit atingido. Aguarde e tente novamente.");
    if (resp.status === 402) throw new Error("Créditos insuficientes.");
    throw new Error(`AI error: ${resp.status} - ${err}`);
  }

  const data = await resp.json();
  return data.choices?.[0]?.message?.content || "";
}

// ═══════════════════════════════════════════════════════════════
// PROMPT: AUTO-SUGESTÃO DE CENAS
// ═══════════════════════════════════════════════════════════════

const SUGGEST_SYSTEM = `Você é um DIRETOR NARRATIVO especializado em Light Novels.

Sua função é analisar o contexto atual da história e sugerir as PRÓXIMAS CENAS POSSÍVEIS.

## REGRAS
1. Analise o último capítulo, arcos abertos, foreshadowing e tensões não resolvidas
2. Sugira 3 cenas que seriam progressões LÓGICAS e IMPACTANTES
3. Cada sugestão deve ter um tom diferente (ex: uma de tensão, uma de desenvolvimento, uma de revelação)
4. Considere os personagens presentes e suas dinâmicas
5. Priorize arcos não resolvidos e ganchos pendentes

## FORMATO DE SAÍDA (JSON estrito)
Retorne APENAS um JSON válido no formato:
{
  "suggestions": [
    {
      "title": "Título evocativo da cena (max 6 palavras)",
      "description": "Descrição em 2-3 frases do que acontece",
      "type": "dramatic|functional|breather",
      "tension": "low|medium|high|explosive",
      "characters": ["Nome1", "Nome2"],
      "hooks": ["Foreshadowing ou arco que esta cena explora"],
      "emotionalArc": "Estado inicial → Estado final do protagonista"
    }
  ]
}`;

// ═══════════════════════════════════════════════════════════════
// PROMPT: GERAÇÃO DE ESQUELETO NARRATIVO
// ═══════════════════════════════════════════════════════════════

const SKELETON_SYSTEM = `Você é um ARQUITETO NARRATIVO que cria esqueletos detalhados para cenas de Light Novel.

## SUA FUNÇÃO
Receber uma descrição de cena (com tipo, personagens, conflito e tom) e gerar um ESQUELETO NARRATIVO completo e editável.

## ESTRUTURA DO ESQUELETO (JSON estrito)
Retorne APENAS um JSON válido:
{
  "sceneTitle": "Título da cena",
  "classification": {
    "type": "dramatic|functional|breather",
    "tension": "low|medium|high|explosive",
    "rhythm": "slow|balanced|fast",
    "emotionalDensity": "light|moderate|intense"
  },
  "continuityPoint": "Onde a narrativa anterior parou e como esta cena conecta",
  "emotionalArc": {
    "initialState": "Estado emocional específico do protagonista no início",
    "catalyst": "O que provoca a mudança emocional",
    "finalState": "Estado emocional no final (diferente do inicial)"
  },
  "beats": [
    {
      "name": "Nome evocativo do beat",
      "primaryFunction": "O que DEVE acontecer",
      "secondaryFunction": "O que também acontece sutilmente",
      "emotionalTone": "Tom emocional específico (não genérico)",
      "rhythm": "contemplative|fluid|frenetic",
      "senses": ["Sentido 1: exemplo concreto", "Sentido 2: exemplo concreto"],
      "approximateParagraphs": 3,
      "dialogueNotes": "Notas sobre diálogos neste beat (opcional)"
    }
  ],
  "characterDynamics": [
    {
      "character": "Nome",
      "want": "O que este personagem QUER nesta cena",
      "tension": "Tensão não-dita com outros personagens",
      "archetypeInfluence": "Como o arquétipo influencia suas reações"
    }
  ],
  "atmosphere": {
    "visualTone": "Tom visual dominante (cor, luz, movimento)",
    "soundscape": "Paisagem sonora (sons presentes e ausentes)",
    "textures": "Texturas e temperaturas importantes"
  },
  "foreshadowing": ["Elemento sutil 1 plantado para o futuro", "Elemento 2"],
  "finalHook": {
    "type": "emotional_displacement|unmet_promise|planted_question|striking_image",
    "description": "Descrição do gancho final"
  },
  "estimatedLength": "Estimativa em páginas (ex: 3-4 páginas)"
}`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) throw new Error("LOVABLE_API_KEY not configured");

    const body = await req.json();
    const { action, storyContext, lastChapterSnippet, characterProfiles, characterRelationships, sceneConfig } = body;

    // Build context string
    const contextParts: string[] = [];
    
    if (storyContext?.summary) contextParts.push(`## Resumo\n${storyContext.summary}`);
    
    if (storyContext?.characters?.length) {
      contextParts.push(`## Personagens\n${storyContext.characters.map((c: any) => typeof c === "string" ? c : `${c.name}: ${c.description || ""}`).join("\n")}`);
    }
    
    if (storyContext?.locations?.length) {
      contextParts.push(`## Locais\n${storyContext.locations.map((l: any) => typeof l === "string" ? l : `${l.name}: ${l.description || ""}`).join("\n")}`);
    }

    if (storyContext?.abilities?.length) {
      contextParts.push(`## Habilidades\n${storyContext.abilities.map((a: any) => typeof a === "string" ? a : `${a.name}: ${a.description || ""}`).join("\n")}`);
    }

    if (storyContext?.creatures?.length) {
      contextParts.push(`## Criaturas\n${storyContext.creatures.map((c: any) => typeof c === "string" ? c : `${c.name}: ${c.description || ""}`).join("\n")}`);
    }

    if (characterProfiles?.length) {
      const profileStr = characterProfiles.map((p: any) => 
        `- ${p.name} (${p.role}): ${p.archetype || ""} | Personalidade: ${p.personality || ""} | Poderes: ${(p.powers || []).map((pw: any) => pw.name).join(", ") || "nenhum"}`
      ).join("\n");
      contextParts.push(`## Perfis de Personagens\n${profileStr}`);
    }

    if (characterRelationships?.length) {
      const relStr = characterRelationships.map((r: any) =>
        `- ${r.character1} ↔ ${r.character2}: ${r.type} (${r.description || ""})`
      ).join("\n");
      contextParts.push(`## Relacionamentos\n${relStr}`);
    }

    const fullContext = contextParts.join("\n\n");

    if (action === "suggest") {
      // AUTO-SUGGEST: Analyze context and suggest next scenes
      const userPrompt = `## CONTEXTO DA HISTÓRIA
${fullContext}

## ÚLTIMO TRECHO (para continuidade)
${lastChapterSnippet || "Início da história - sem capítulos anteriores."}

Analise o contexto e sugira 3 próximas cenas possíveis. Retorne APENAS JSON válido.`;

      const result = await callAI(apiKey, SUGGEST_SYSTEM, userPrompt, 2000);
      
      // Parse JSON from response
      let parsed;
      try {
        const jsonMatch = result.match(/\{[\s\S]*\}/);
        parsed = JSON.parse(jsonMatch?.[0] || result);
      } catch {
        parsed = { suggestions: [], raw: result };
      }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "generate_skeleton") {
      // GENERATE SKELETON: Create detailed narrative skeleton from scene config
      const userPrompt = `## CONTEXTO DA HISTÓRIA
${fullContext}

## ÚLTIMO TRECHO (para continuidade)
${lastChapterSnippet || "Início da história."}

## CONFIGURAÇÃO DA CENA
- Título/Ideia: ${sceneConfig.title || sceneConfig.description || ""}
- Tipo: ${sceneConfig.type || "dramatic"}
- Tensão: ${sceneConfig.tension || "medium"}
- Personagens envolvidos: ${(sceneConfig.characters || []).join(", ") || "protagonista"}
- Conflito central: ${sceneConfig.conflict || "a definir"}
- Tom emocional: ${sceneConfig.emotionalTone || "intenso"}
- Notas adicionais: ${sceneConfig.notes || "nenhuma"}

Gere o esqueleto narrativo completo. Retorne APENAS JSON válido.`;

      const result = await callAI(apiKey, SKELETON_SYSTEM, userPrompt, 3000);
      
      let parsed;
      try {
        const jsonMatch = result.match(/\{[\s\S]*\}/);
        parsed = JSON.parse(jsonMatch?.[0] || result);
      } catch {
        parsed = { error: "Falha ao parsear esqueleto", raw: result };
      }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else {
      return new Response(JSON.stringify({ error: "Ação inválida. Use 'suggest' ou 'generate_skeleton'." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

  } catch (e) {
    console.error("Scene director error:", e);
    const status = (e as Error).message.includes("Rate limit") ? 429 
                 : (e as Error).message.includes("Créditos") ? 402 : 500;
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
