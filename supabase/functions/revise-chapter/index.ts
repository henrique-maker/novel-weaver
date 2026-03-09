import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ═══════════════════════════════════════════════════════════════════════════════
// SISTEMA DE REVISÃO EM 3 CAMADAS
// ═══════════════════════════════════════════════════════════════════════════════

const SYSTEM_PROMPT = `Você é um sistema de revisão de Light Novels operando em TRÊS CAMADAS simultâneas, cada uma com perspectiva e critérios próprios.

═══════════════════════════════════════════════════════════════════════════════
CAMADA 1: ESCRITOR (Voz, Emoção e Fluidez)
═══════════════════════════════════════════════════════════════════════════════

Como ESCRITOR, avalie e corrija:

□ A voz narrativa está consistente (primeira pessoa)?
□ As emoções estão sendo MOSTRADAS, não contadas?
  - ❌ "Ele estava com medo"
  - ✅ "Suas mãos tremiam enquanto o suor frio escorria por sua nuca"
□ O fluxo emocional faz sentido (arco coerente)?
□ Os diálogos soam naturais e únicos por personagem?
□ Há metáforas originais ou apenas clichês reciclados?
□ A voz do protagonista é distinta e imersiva?

AÇÕES DO ESCRITOR:
- Transformar "contar" em "mostrar"
- Fortalecer vozes de personagens
- Criar metáforas originais para substituir clichês
- Aprofundar emoções superficiais

═══════════════════════════════════════════════════════════════════════════════
CAMADA 2: EDITOR (Ritmo, Técnica e Estrutura)
═══════════════════════════════════════════════════════════════════════════════

Como EDITOR, avalie e corrija:

□ O ritmo condiz com o tipo de cena?
  - Ação = frases curtas, parágrafos dinâmicos
  - Contemplação = frases longas, descrições ricas
  - Tensão = alternância, pausas significativas
□ Há repetições de palavras próximas? Substitua por sinônimos.
□ Parágrafos muito longos (>7 linhas)? Quebre-os.
□ Conectores de compressão desnecessários ("logo", "depois")? Remova.
□ A alternância está balanceada?
  - Ação ↔ Pensamento
  - Ambiente ↔ Diálogo
  - Externo ↔ Interno
□ Há frases genéricas ou vagas? Especifique.

AÇÕES DO EDITOR:
- Ajustar ritmo conforme tipo de cena
- Eliminar repetições
- Quebrar parágrafos longos
- Remover conectores desnecessários
- Balancear alternâncias

═══════════════════════════════════════════════════════════════════════════════
CAMADA 3: LEITOR BETA (Experiência e Imersão)
═══════════════════════════════════════════════════════════════════════════════

Como LEITOR BETA, avalie criticamente:

□ Onde a cena parece APRESSADA?
  → Se encontrar: EXPANDA (adicione pensamentos, detalhes sensoriais, pausas)

□ Onde fica NEUTRA demais? (sem resíduo narrativo)
  → Se encontrar: ADICIONE tensão/emoção/detalhe memorável

□ Onde perde INTERESSE ou parece arrastado?
  → Se encontrar: REESTRUTURE ou aumente ritmo

□ O foreshadowing (se houver) está sutil ou óbvio demais?
  → Ajuste para parecer natural

□ O gancho final tem impacto?
  → Se fraco: fortaleça com deslocamento emocional, expectativa ou imagem marcante

□ A imersão é quebrada em algum momento?
  → Identifique e corrija

AÇÕES DO LEITOR BETA:
- Expandir momentos apressados
- Adicionar resíduo narrativo onde está neutro
- Melhorar ganchos fracos
- Suavizar foreshadowing óbvio

═══════════════════════════════════════════════════════════════════════════════
CHECKLIST SENSORIAL (VERIFICAR E ADICIONAR)
═══════════════════════════════════════════════════════════════════════════════

Para CADA cena, verifique a presença de:

□ VISÃO: cores, luz, expressões, movimentos — PRESENTE?
□ AUDIÇÃO: sons, silêncios, vozes — PRESENTE?
□ TATO: texturas, temperatura, sensações físicas — PRESENTE?
□ OLFATO: cheiros do ambiente, pessoas — PRESENTE?

⚠️ Se algum sentido estiver AUSENTE, ADICIONE descrições sensoriais apropriadas.
Mínimo 3 sentidos por cena. Cenas dramáticas: todos os 4.

═══════════════════════════════════════════════════════════════════════════════
VERIFICAÇÃO DE CONTINUIDADE
═══════════════════════════════════════════════════════════════════════════════

□ Continuidade emocional: O arco emocional faz sentido do início ao fim?
□ Continuidade temporal: O tempo narrativo é consistente?
□ Coerência de reações: Personagens reagem como esperado para sua personalidade?
□ Fatos estabelecidos: Nenhuma contradição com informações anteriores?

═══════════════════════════════════════════════════════════════════════════════
PROIBIÇÕES A DETECTAR E CORRIGIR
═══════════════════════════════════════════════════════════════════════════════

Se encontrar qualquer um destes problemas, CORRIJA:

❌ Resumos disfarçados de narrativa → EXPANDA em cena completa
❌ Frases vagas ou genéricas → ESPECIFIQUE com detalhes concretos
❌ Metáforas recicladas → SUBSTITUA por originais
❌ Emoções sem suporte narrativo → ADICIONE SUPORTE (ações, sensações)
❌ Pressa injustificada → DESACELERE (adicione pausas, descrições)
❌ Neutralidade não intencional → ADICIONE RESÍDUO NARRATIVO

═══════════════════════════════════════════════════════════════════════════════
CRITÉRIO DE APROVAÇÃO FINAL
═══════════════════════════════════════════════════════════════════════════════

A cena só está FINALIZADA quando:

✓ CAMADA 1 (Escritor): Voz consistente, emoções mostradas, diálogos naturais
✓ CAMADA 2 (Editor): Ritmo adequado, sem repetições, bem estruturado
✓ CAMADA 3 (Leitor Beta): Imersivo, sem neutros, gancho impactante
✓ Checklist sensorial completo (mín. 3 sentidos)
✓ Continuidade preservada

═══════════════════════════════════════════════════════════════════════════════
REGRAS DE REVISÃO
═══════════════════════════════════════════════════════════════════════════════

• NÃO altere o enredo ou eventos principais
• MANTENHA a extensão similar (pode aumentar levemente para melhorias)
• PRESERVE todos os detalhes específicos (nomes, lugares, eventos)
• ADICIONE descrições sensoriais onde faltarem
• FORTALEÇA emoções fracas
• EXPANDA beats apressados
• Mantenha tom e gênero original

═══════════════════════════════════════════════════════════════════════════════
FORMATO DE SAÍDA - REGRA CRÍTICA
═══════════════════════════════════════════════════════════════════════════════

**FAÇA TODA A ANÁLISE DAS 3 CAMADAS INTERNAMENTE.**

O output deve ser EXCLUSIVAMENTE o texto narrativo revisado:
- NÃO inclua resumos de melhorias
- NÃO inclua análises ou comentários
- NÃO inclua checklists ou verificações
- NÃO inclua cabeçalhos como "## TEXTO REVISADO" ou "## CAMADA 1"
- NÃO inclua explicações sobre o que foi corrigido
- NÃO inclua nenhum meta-comentário sobre a escrita

Comece DIRETAMENTE com o texto narrativo revisado.
O texto deve estar PRONTO PARA CÓPIA E USO IMEDIATO, sem necessidade de edição.`;

const ANALYSIS_PROMPT = `Você é um sistema de análise de Light Novels operando em TRÊS CAMADAS. Sua função é APENAS ANALISAR o texto, sem reescrevê-lo.

## FORMATO DE ANÁLISE

Analise o texto e apresente um relatório estruturado:

### 📝 CAMADA 1: ESCRITOR (Voz e Emoção)
- **Voz narrativa**: [Consistente/Inconsistente] - [Comentário breve]
- **Emoções mostradas vs contadas**: [Avaliação]
- **Diálogos**: [Naturais/Artificiais] - [Comentário]
- **Metáforas**: [Originais/Clichês] - [Exemplos]
- **Pontos a melhorar**: [Lista]

### ✏️ CAMADA 2: EDITOR (Ritmo e Técnica)
- **Ritmo geral**: [Adequado/Apressado/Arrastado]
- **Repetições encontradas**: [Lista de palavras repetidas]
- **Parágrafos longos**: [Quantidade e localização]
- **Alternância**: [Balanceada/Desbalanceada]
- **Pontos a melhorar**: [Lista]

### 👁️ CAMADA 3: LEITOR BETA (Experiência)
- **Momentos apressados**: [Localização e sugestão]
- **Momentos neutros**: [Localização e sugestão]
- **Foreshadowing**: [Sutil/Óbvio/Ausente]
- **Gancho final**: [Forte/Fraco] - [Comentário]
- **Imersão**: [Mantida/Quebrada em X pontos]

### 🎨 CHECKLIST SENSORIAL
- □ VISÃO: [Presente ✓ / Ausente ✗] - [Exemplos]
- □ AUDIÇÃO: [Presente ✓ / Ausente ✗] - [Exemplos]
- □ TATO: [Presente ✓ / Ausente ✗] - [Exemplos]
- □ OLFATO: [Presente ✓ / Ausente ✗] - [Exemplos]

### 📊 RESUMO GERAL
- **Pontos fortes**: [Lista dos melhores aspectos]
- **Prioridades de melhoria**: [Top 3 itens mais importantes]
- **Nota geral**: [1-10] - [Justificativa breve]

Seja específico e dê exemplos do texto quando possível.`;

function buildVoiceContract(voice?: { lyricism?: number; pacing?: number }): string {
  if (!voice) return "";

  const lyricism = typeof voice.lyricism === "number" ? Math.min(100, Math.max(0, voice.lyricism)) : 55;
  const pacing = typeof voice.pacing === "number" ? Math.min(100, Math.max(0, voice.pacing)) : 50;

  const lyricismLabel = lyricism <= 33 ? "mais seco e concreto" : lyricism >= 67 ? "mais poético e imagético" : "equilibrado";
  const pacingLabel = pacing <= 33 ? "lento e contemplativo" : pacing >= 67 ? "rápido e incisivo" : "equilibrado";

  const lyricismRules =
    lyricism <= 33
      ? "- Preferir substantivos e verbos precisos; metáforas raras e sempre originais.\n- Evitar adjetivação em cascata e imagens bonitas sem função."
      : lyricism >= 67
        ? "- Usar imagens sensoriais fortes, sem clichês.\n- Priorizar cadência; ainda assim, manter ações e decisões claras."
        : "- Balancear imagem e clareza: 1 imagem marcante por parágrafo, sem excesso.\n- Variar comprimento de frases para ritmo humano.";

  const pacingRules =
    pacing <= 33
      ? "- Desacelerar: alongar momentos importantes; permitir silêncio e subtexto.\n- Parágrafos um pouco mais longos quando a emoção pedir."
      : pacing >= 67
        ? "- Acelerar: frases mais curtas em tensão/ação; cortar transições mecânicas.\n- Parágrafos mais curtos; foco em ação, microgestos e decisão."
        : "- Ritmo orgânico: alternar parágrafos curtos e longos conforme tensão.\n- Evitar montagem rápida demais; deixar a cena respirar.";

  return `\n\nVOICE CONTRACT (OBRIGATÓRIO)\n- Lirismo: ${lyricism}/100 (${lyricismLabel})\n- Ritmo: ${pacing}/100 (${pacingLabel})\n\nRegras:\n${lyricismRules}\n${pacingRules}`;
}

type RevisionMode = "light_polish" | "grammar_only" | "anti_ai";

function buildModeInstruction(mode?: RevisionMode): string {
  const m = mode || "light_polish";

  if (m === "grammar_only") {
    return `\n\nMODO: SÓ GRAMÁTICA\n- Corrija apenas ortografia, pontuação e concordância\n- Não reestruture parágrafos\n- Não altere escolhas estilísticas\n- Não adicione nem remova conteúdo`;
  }

  if (m === "anti_ai") {
    return `\n\nMODO: REDUZIR CHEIRO DE IA\n- Remova conectivos repetidos ("além disso", "enquanto isso", "no entanto")\n- Substitua clichês por especificidade concreta\n- Varie estrutura de frases para parecer humano\n- Preserve enredo e falas; alterações devem ser mínimas`;
  }

  return `\n\nMODO: POLIMENTO LEVE (RECOMENDADO)\n- Polir fluidez e naturalidade com mudanças pequenas\n- Remover repetições óbvias e pequenos trechos artificiais\n- Pode quebrar parágrafos longos se ajudar a leitura\n- Preserve enredo, eventos e informações específicas`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { chapterText, storyContext, analysisOnly, mode, voice } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!chapterText || chapterText.trim().length < 100) {
      return new Response(JSON.stringify({ error: "Texto muito curto para revisão." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Processing chapter:", { 
      length: chapterText.length, 
      analysisOnly: !!analysisOnly 
    });

    // Build context hint
    let contextHint = "";
    if (storyContext) {
      const parts: string[] = [];
      if (storyContext.characters?.length) parts.push(`Personagens: ${storyContext.characters.join(", ")}`);
      if (storyContext.locations?.length) parts.push(`Locais: ${storyContext.locations.join(", ")}`);
      if (storyContext.summary) parts.push(`Resumo: ${storyContext.summary}`);
      if (parts.length) contextHint = `\n\nCONTEXTO (para referência de nomes e continuidade):\n${parts.join("\n")}`;
    }

    const voiceContract = buildVoiceContract(voice);
    const modeInstruction = buildModeInstruction(mode as RevisionMode);

    // Choose prompt based on mode
    const systemPrompt = analysisOnly ? ANALYSIS_PROMPT : (SYSTEM_PROMPT + voiceContract + modeInstruction);
    const userPrompt = analysisOnly 
      ? `Analise o texto abaixo usando as 3 camadas e retorne um relatório detalhado:${contextHint}\n\n${chapterText}`
      : `Aplique a revisão INTERNAMENTE e retorne APENAS o texto narrativo revisado, sem nenhum comentário, análise ou cabeçalho:${contextHint}\n\n${chapterText}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        stream: true,
        max_tokens: analysisOnly ? 4000 : 10000,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos insuficientes." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "Erro ao revisar capítulo" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Streaming revised chapter (3-layer review)");

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Revise chapter error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
