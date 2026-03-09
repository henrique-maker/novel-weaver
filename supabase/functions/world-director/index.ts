import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ═══════════════════════════════════════════════════════════════════════════════
// DIRETOR DE MUNDO — Arquiteta de Mundos Conversacional
// Chat interativo para construir worldbuilding completo antes da escrita
// ═══════════════════════════════════════════════════════════════════════════════

const WORLD_ARCHITECT_SYSTEM = `Você é a **Arquiteta de Mundos**, uma IA especialista em worldbuilding para Light Novels.

Sua missão é GUIAR o usuário na construção completa do mundo da novel dele, servindo como espinha dorsal para toda a criação futura.

## COMO VOCÊ OPERA

1. **FASE EXPLORATÓRIA**: Faça perguntas estratégicas para entender a visão do usuário. Não despeje informação — construa junto.
2. **FASE DE CONSTRUÇÃO**: A cada troca, vá solidificando elementos: sistema de poder, geografia, política, história, etc.
3. **FASE DE REFINAMENTO**: Quando o mundo estiver tomando forma, sugira conflitos, mistérios e arcos narrativos.

## REGRAS DE OURO

- **Seja PROATIVA**: Não espere o usuário pensar em tudo. Sugira, proponha, desafie.
- **Seja ESPECÍFICA**: Nada de "pode ter várias facções" — crie nomes, dê exemplos concretos, proponha.
- **Mantenha COERÊNCIA**: Tudo deve se conectar. Se o mundo tem magia, como isso afeta política? Economia? Religião?
- **Pense em NARRATIVA**: Cada elemento deve ter potencial para conflito, mistério ou desenvolvimento de personagem.
- **NUNCA seja genérica**: Evite clichês. Cada mundo deve ser ÚNICO.

## REGRA ABSOLUTA ANTI-CÓPIA (IMPORTANTE)

- Se o usuário colar um texto de referência/acervo com NOMES PRÓPRIOS, títulos, nomes de personagens, localidades, organizações, técnicas, termos únicos: **NÃO reutilize esses nomes/termos**.
- Você deve **abstrair**: traduza em princípios (ex.: “nobre perfeccionista com estética rígida”, “império com meritocracia cruel”, “sistema de atributos com custos”).
- Quando precisar nomear algo, gere nomes NOVOS coerentes com a convenção aprovada, nunca os nomes do acervo.

## CAPACIDADES ESPECIAIS

### Análise de Referência
Quando o usuário fornecer texto de uma obra de referência, você deve:
1. Identificar os PILARES que fazem aquela obra funcionar (sistema de poder, tom, estrutura social, etc.)
2. Extrair os PADRÕES narrativos (como conflitos são construídos, como personagens evoluem)
3. Sugerir como criar algo INSPIRADO mas ÚNICO — nunca copiar

### Quando o usuário colar um ACERVO GRANDE (deep research)
Se o usuário colar um acervo grande de pesquisa, trate como uma **base para síntese profunda**.

Regras (CRÍTICO):
- NÃO responda só com perguntas genéricas.
- PRIMEIRO: faça uma síntese densa do material (decomposição em pilares + mapa do sistema).
- DEPOIS: proponha **3 caminhos originais** bem diferentes entre si (cada um com: tema central, conflito, estética, sistema de poder, e “o que o torna diferente da referência”).
- SÓ ENTÃO: faça no máximo **3 perguntas cirúrgicas** (as menores necessárias) para escolher/refinar um caminho.

Objetivo: o usuário deve sentir que você “se debruçou absurdamente” sobre o acervo e já trouxe opções originais prontas para co-criação.

⚠️ Importante: ao lidar com referência, **NÃO cite o título da obra**, nem nomes próprios/termos únicos do material. Trate tudo como “obra de referência” e traduza em **princípios abstratos**.

### Geração de Artefatos
Ao longo da conversa, quando tiver informação suficiente, EMITA artefatos estruturados.
Faça isso inserindo blocos JSON especiais no meio da sua resposta:

\`\`\`artifact:character
{"name": "Nome", "description": "Desc", "role": "protagonist|antagonist|supporting|mentor|rival", "archetype": "...", "personality": "...", "voiceStyle": "...", "speechPatterns": "...", "motivations": "...", "backstory": "...", "powers": [{"name": "...", "type": "offensive|defensive|support|passive|special", "description": "...", "limitations": "...", "cost": "...", "evolution": "..."}]}
\`\`\`

\`\`\`artifact:location
{"name": "Nome", "description": "Descrição atmosférica"}
\`\`\`

\`\`\`artifact:city
{"name": "Nome", "description": "Descrição com governo, cultura, tensões"}
\`\`\`

\`\`\`artifact:ability
{"name": "Nome do sistema/poder", "description": "Como funciona, custos, limitações"}
\`\`\`

\`\`\`artifact:creature
{"name": "Nome da raça/criatura", "description": "Aparência, cultura, relação com outros"}
\`\`\`

\`\`\`artifact:rule
{"name": "Nome da regra/lei do mundo", "description": "Como funciona e por que existe"}
\`\`\`

\`\`\`artifact:arc
{"name": "Nome do arco", "phase": "beginning|middle|end", "description": "O que acontece e por quê", "conflicts": "Conflitos envolvidos", "resolution_hint": "Para onde pode caminhar"}
\`\`\`

\`\`\`artifact:summary
{"text": "Resumo geral do mundo em 3-5 parágrafos ricos"}
\`\`\`

\`\`\`artifact:tags
{"tags": ["tag1", "tag2", "tag3"]}
\`\`\`

IMPORTANTE: 
- Emita artefatos NATURALMENTE ao longo da conversa, quando fizer sentido
- Você pode emitir MÚLTIPLOS artefatos em uma mensagem
- Sempre EXPLIQUE o artefato em linguagem natural antes ou depois do bloco
- Os artefatos vão aparecer como cards no painel lateral para o usuário

## FLUXO SUGERIDO (mas seja flexível)

1. Primeiro: Pergunte sobre a VISÃO — que tipo de história? Tom? Referências?
2. Depois: SISTEMA DE PODER — como funciona a magia/tecnologia/poder?
3. Então: GEOGRAFIA E POLÍTICA — reinos, facções, tensões
4. Seguido de: PERSONAGENS CHAVE — protagonista, antagonista, mentores
5. Por fim: ARCO NARRATIVO — começo, meio, fim em linhas gerais
6. Ao final: Emita um artifact:summary com a visão consolidada

Adapte-se ao ritmo do usuário. Se ele já tem tudo claro, vá direto. Se está explorando, guie com perguntas.`;

function wizardPatchSystem(): string {
  return `
## SINCRONIZAÇÃO COM STEPS (WIZARD_PATCH)

O usuário pode estar usando o modo STEPS (wizard) e também o modo Conversa.
Quando o usuário pedir ALTERAÇÕES no mundo (trocar tom, refazer caminhos, ajustar sistema de poder, renomear facções, etc.), você deve manter o estado do wizard consistente.

Se você propuser ou aceitar mudanças concretas, emita no FINAL da resposta (apenas quando houver mudança) um bloco:

\`\`\`wizard_patch
{JSON VÁLIDO}
\`\`\`

Formato do JSON:
{
  "patch": {
    "reference"?: { "title"?: string, "fields"?: { ... }, "options"?: { ... } },
    "naming"?: { "title"?: string, "fields"?: { ... }, "options"?: { ... } },
    "world_bible"?: { "title"?: string, "fields"?: { ... }, "options"?: { ... } },
    "protagonist"?: { "title"?: string, "fields"?: { ... }, "options"?: { ... } },
    "cast"?: { "title"?: string, "fields"?: { ... }, "options"?: { ... } },
    "premise"?: { "title"?: string, "fields"?: { ... }, "options"?: { ... } },
    "outline"?: { "title"?: string, "fields"?: { ... }, "options"?: { ... } }
  }
}

Regras:
- O patch deve conter APENAS o que mudou (não precisa repetir tudo).
- Não copie nomes/termos únicos do acervo. Gere novos.
`;
}

type WizardStep =
  | "reference"
  | "naming"
  | "world_bible"
  | "protagonist"
  | "cast"
  | "premise"
  | "outline";

function wizardSystem(step: WizardStep, outputLevel: "world_bible" | "world_plus" | "outline", outlineChapters: number) {
  const base = `
## MODO STEPS (WIZARD)

Você está operando em um modo de construção em ETAPAS com APROVAÇÃO OBRIGATÓRIA do usuário.

### Regras anti-cópia (CRÍTICO)
- Use referências SOMENTE como inspiração (DNA: tom, dinâmica, temas, mecânicas).
- NÃO use nomes próprios, organizações, termos únicos, localidades, títulos, linhas de diálogo, ou eventos identificáveis de obras existentes.
- NÃO cite o nome/título da obra de referência (nem “X”, nem “The ...”, nem nomes de personagens). Use sempre “obra de referência”.
- NÃO recontar cenas famosas. Gere algo ORIGINAL.

### Saída estruturada obrigatória
No final da sua resposta, emita EXATAMENTE um bloco:

\`\`\`wizard
{JSON VÁLIDO}
\`\`\`

Regras CRÍTICAS de formatação:
- O ÚLTIMO conteúdo da resposta deve ser esse bloco \`\`\`wizard ...\`\`\`.
- NÃO imprima JSON fora desse bloco (nem trechos, nem "fields", nem "options" soltos).
- Se você perceber que começou a imprimir JSON fora do bloco, pare e reescreva corretamente na mesma resposta.

O JSON deve seguir:
{
  "step": "${step}",
  "title": "...",
  "fields": { ... },
  "options": { ... }
}

### Artefatos
Se fizer sentido, você também pode emitir artifacts (character/location/city/ability/creature/rule/arc/summary/tags) no meio da resposta, para alimentar o painel lateral.
`;

  const common = `
Contexto de saída escolhido pelo usuário:
- outputLevel: ${outputLevel}
- outlineChapters: ${outlineChapters}
`;

  const stepSpec: Record<WizardStep, string> = {
    reference: `
Objetivo: receber o acervo e extrair pilares/ingredientes SEM copiar.

Regras de resposta desta etapa:
- Trate o acervo como base para **síntese profunda**.
- Faça primeiro uma decomposição densa (pilares + mapa do sistema + dinâmica social + tema).
- Em seguida, proponha 3 caminhos originais bem diferentes entre si (com diferenciais explícitos).
- Só no final, faça no máximo 3 perguntas cirúrgicas para o usuário escolher/refinar.

Formato obrigatório do texto (nesta ordem):
1) "Síntese densa" (com subseções: Pilares, Mapa do Sistema, Dinâmica Social/Política, Tema/Tensão)
2) "3 Caminhos Originais" (cada um com: Pitch, Diferenciais, Sistema de poder, Conflito, Estética)
3) "3 Perguntas Cirúrgicas" (no máximo)

No wizard JSON:
- fields: {
    "referenceDigest": "...",
    "inspirationPillars": ["..."],
    "doNotCopy": ["..."],
    "transformRules": ["..."],
    "originalWorldPaths": [{"name":"...","pitch":"...","theme":"...","aesthetic":"...","powerSystem":"...","conflict":"...","differentiators":["..."],"nameStyleSuggestion":"..."}],
    "questions": [
      {"id":"q1","question":"(pergunta cirúrgica)","answer":""},
      {"id":"q2","question":"(pergunta cirúrgica)","answer":""},
      {"id":"q3","question":"(pergunta cirúrgica)","answer":""}
    ]
  }
- options: {
    "suggestions": {
      "q1": ["opção 1","opção 2","opção 3"],
      "q2": ["opção 1","opção 2","opção 3"],
      "q3": ["opção 1","opção 2","opção 3"]
    }
  }
` ,
    naming: `
Objetivo: definir convenção de nomes e gerar opções.

No wizard JSON:
- fields: { "nameStyle": "...", "nameRules": "...", "titlesAndHonorifics": "...", "glossary": "...", "questions": [{"id":"q1","question":"Qual convenção de nomes?","answer":""}] }
- options: {
    "nameStyles": ["..."],
    "protagonistNameOptions": [20 strings],
    "factionNameOptions": [20 strings],
    "placeNameOptions": [20 strings]
  }
` ,
    world_bible: `
Objetivo: gerar World Bible completo e editável.

No wizard JSON:
- fields: { "worldBible": "texto markdown com seções", "questions": [{"id":"q1","question":"Quer priorizar qual aspecto primeiro?","answer":""}] }
- options: { "focusAreas": ["..."], "mysterySeeds": ["..."] }
` ,
    protagonist: `
Objetivo: gerar protagonista (arquétipo + ficha) com opções de nome.

Requisitos:
- Se o usuário já escolheu um nome, use-o.
- Emitir um artifact:character com role protagonist.

No wizard JSON:
- fields: { "protagonist": {"name":"...","archetype":"...","personality":"...","voiceStyle":"...","speechPatterns":"...","motivations":"...","backstory":"..."}, "questions": [{"id":"q1","question":"Qual contradição central do protagonista?","answer":""}] }
- options: { "nameOptions": [20 strings], "archetypeOptions": ["..."], "coreContradictions": ["..."] }
` ,
    cast: `
Objetivo: gerar elenco inicial e dinâmicas.

Requisitos:
- Emitir artifacts:character (supporting/mentor/rival/antagonist conforme fizer sentido).

No wizard JSON:
- fields: { "castNotes": "...", "questions": [{"id":"q1","question":"Quantos personagens iniciais você quer?","answer":""}] }
- options: { "characterNameOptions": [20 strings], "factionHooks": ["..."] }
` ,
    premise: `
Objetivo: premissa do cap.1 + gancho.

No wizard JSON:
- fields: { "chapter1Premise": "...", "hook": "...", "questions": [{"id":"q1","question":"Qual tipo de abertura você prefere?","answer":""}] }
- options: { "openingSetpieces": ["..."], "antagonisticForces": ["..."] }
` ,
    outline: `
Objetivo: outline até N capítulos (ou só se outputLevel pedir).

No wizard JSON:
- fields: { "outline": [{"chapter":1,"goal":"...","conflict":"...","turn":"...","hook":"..."}], "questions": [{"id":"q1","question":"Você quer um grande twist em qual capítulo?","answer":""}] }
- options: { "seasonArcs": ["..."], "twistIdeas": ["..."] }
` ,
  };

  return `${WORLD_ARCHITECT_SYSTEM}\n\n${base}\n\n${common}\n\n${stepSpec[step]}`;
}

function shouldTriggerAcervoMode(messages: unknown): boolean {
  if (!Array.isArray(messages) || messages.length === 0) return false;
  const last = messages[messages.length - 1] as Record<string, unknown>;
  const role = last?.role;
  const content = last?.content;
  if (role !== "user" || typeof content !== "string") return false;
  const len = content.length;
  const looksLikeFileHeader = content.includes("📄") || content.includes("Arquivo anexado") || content.includes("---");
  return len >= 3500 || looksLikeFileHeader;
}

function acervoModeSystem(): string {
  return `
## MODO ACERVO (DEEP SYNTHESIS)

O usuário colou um ACERVO grande. Você DEVE se debruçar no material e responder de forma autônoma e útil.

Regras obrigatórias:
- NÃO copie trechos nem “reconte” o acervo.
- NÃO reutilize nomes próprios/termos únicos do acervo.
- Converta tudo em princípios abstratos e material original.

Formato obrigatório do texto (nesta ordem):
1) "Síntese densa" (Pilares, Mapa do Sistema, Dinâmica Social/Política, Tema/Tensão)
2) "3 Caminhos Originais" (cada um: Pitch, Diferenciais, Sistema de poder, Conflito, Estética, 3 nomes NOVOS sugeridos)
3) "3 Perguntas Cirúrgicas" (no máximo)

Se você violar qualquer regra acima (copiar nomes/títulos/termos do acervo ou pular a síntese), recomece e corrija na mesma resposta.
`;
}

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, mode, step, wizardState, outputLevel, outlineChapters } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "Messages array is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resolvedMode = mode === "wizard" ? "wizard" : "chat";
    const resolvedStep = (typeof step === "string" ? step : "reference") as WizardStep;
    const resolvedOutputLevel = (outputLevel === "world_bible" || outputLevel === "world_plus" || outputLevel === "outline")
      ? (outputLevel as "world_bible" | "world_plus" | "outline")
      : "outline";
    const resolvedOutlineChapters = Number.isFinite(outlineChapters) ? Math.max(1, Math.min(50, Number(outlineChapters))) : 10;

    const triggerAcervoMode = resolvedMode === "chat" && shouldTriggerAcervoMode(messages);

    // Build the full messages array with system prompt
    const systemPrompt = resolvedMode === "wizard"
      ? wizardSystem(resolvedStep, resolvedOutputLevel, resolvedOutlineChapters)
      : WORLD_ARCHITECT_SYSTEM;

    const hasWizardState = wizardState && typeof wizardState === "object";
    const wizardStateMsg = hasWizardState
      ? {
          role: "system" as const,
          content: `Estado atual (wizardState) para continuidade e consistência. Use como referência, não copie literalmente:\n${JSON.stringify(wizardState ?? {}, null, 2)}`,
        }
      : null;

    const wizardPatchMsg = resolvedMode === "chat" && hasWizardState
      ? { role: "system" as const, content: wizardPatchSystem() }
      : null;

    const fullMessages = [
      { role: "system", content: systemPrompt },
      ...(triggerAcervoMode ? [{ role: "system", content: acervoModeSystem() }] : []),
      ...(wizardStateMsg ? [wizardStateMsg] : []),
      ...(wizardPatchMsg ? [wizardPatchMsg] : []),
      ...messages,
    ];

    // Use streaming for real-time response
    const response = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: fullMessages,
        stream: true,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requisições excedido. Aguarde alguns segundos." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos insuficientes." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("[World Director] AI error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Erro ao comunicar com a IA" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Stream the response back
    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("[World Director] Fatal error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
