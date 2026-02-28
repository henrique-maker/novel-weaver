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

## CAPACIDADES ESPECIAIS

### Análise de Referência
Quando o usuário fornecer texto de uma obra de referência, você deve:
1. Identificar os PILARES que fazem aquela obra funcionar (sistema de poder, tom, estrutura social, etc.)
2. Extrair os PADRÕES narrativos (como conflitos são construídos, como personagens evoluem)
3. Sugerir como criar algo INSPIRADO mas ÚNICO — nunca copiar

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

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, mode } = await req.json();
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

    // Build the full messages array with system prompt
    const fullMessages = [
      { role: "system", content: WORLD_ARCHITECT_SYSTEM },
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
