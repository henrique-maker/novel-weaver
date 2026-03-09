import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIGURAÇÃO DE MODELOS - ESPECIALISTAS POR FASE
// ═══════════════════════════════════════════════════════════════════════════════

const MODELS = {
  PLANNER: "google/gemini-2.5-pro",   // Estrutura lógica + criatividade
  WRITER: "google/gemini-2.5-pro",    // Criatividade e fluidez
  REVIEWER: "google/gemini-2.5-flash", // Revisão técnica eficiente
  FAST: "google/gemini-2.5-flash",    // Análises rápidas
};

// Configuração de blocos (~3000 tokens por bloco)
const TOKENS_PER_BLOCK = 3000;
const MAX_BLOCK_RETRIES = 2;

// Configuração de blocos para planning (menor pois é estrutural)
const PLANNING_BLOCKS = 2;

// ═══════════════════════════════════════════════════════════════════════════════
// LISTA DE ORIENTAÇÕES DE ESTILO
// ═══════════════════════════════════════════════════════════════════════════════

const STYLE_GUIDELINES = `
## ORIENTAÇÕES DE ESTILO

### Preferências
✅ Ações específicas e únicas
✅ Sensações físicas concretas
✅ Pensamentos fragmentados reais
✅ Silêncios significativos
✅ Gestos particulares do personagem
✅ Diálogos naturais com hesitações
✅ Mostrar emoções através de ações

### Evite
- Clichês narrativos óbvios
- Descrições genéricas de emoções
- Transições muito mecânicas
- Metáforas excessivamente usadas
`;

function buildVoiceContract(voice?: { lyricism?: number; pacing?: number }): string {
  const lyricism = typeof voice?.lyricism === "number" ? Math.min(100, Math.max(0, voice.lyricism)) : 55;
  const pacing = typeof voice?.pacing === "number" ? Math.min(100, Math.max(0, voice.pacing)) : 50;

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

  return `\n\nVOICE CONTRACT\n- Lirismo: ${lyricism}/100 (${lyricismLabel})\n- Ritmo: ${pacing}/100 (${pacingLabel})\n\nRegras:\n${lyricismRules}\n${pacingRules}\n\nProibição adicional:\n- Evitar conectivos de IA (além disso, enquanto isso, no entanto) em sequência.\n- Evitar finais redondinhos; prefira uma última imagem, dúvida, ou microdeslocamento emocional.`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE PLANEJAMENTO - GPT-5 (Estruturação Superior)
// ═══════════════════════════════════════════════════════════════════════════════

const PLAN_PROMPT = `Você é um ARQUITETO NARRATIVO especializado em Light Novels para adultos.

Sua função é criar parte da ESTRUTURA narrativa para uma cena.

## PRINCÍPIO FUNDAMENTAL: CONTINUIDADE

⚠️ CRÍTICO: Se houver CAPÍTULOS APROVADOS no contexto, eles são conteúdo FINALIZADO.
- NÃO planeje beats que repitam eventos já narrados
- NÃO resuma ou reescreva o que já foi aprovado
- CONTINUE a partir do ponto exato onde a narrativa parou
- O primeiro beat DEVE conectar-se naturalmente ao último parágrafo aprovado
- Se o usuário forneceu um cenário, crie uma TRANSIÇÃO NATURAL para ele

## PRINCÍPIOS DE ARQUITETURA NARRATIVA

1. **CONTINUIDADE NARRATIVA**
   - Identifique onde a história PAROU (último capítulo aprovado)
   - O primeiro beat deve fluir naturalmente do ponto de parada
   - Se o usuário pediu um cenário específico, crie a transição necessária

2. **TENSÃO ESCALÁVEL**
   - Toda cena deve ter um arco de tensão interno
   - Identifique: tensão inicial → pico → resolução/cliffhanger

3. **ECONOMIA NARRATIVA**
   - Cada beat deve servir a MÚLTIPLOS propósitos
   - Uma ação pode: revelar caráter + avançar trama + criar atmosfera

4. **FIDELIDADE AO PEDIDO**
   - Siga EXATAMENTE o que o usuário pediu
   - Não invente elementos não mencionados
   - Mantenha o tom e cenário descritos

## ESTRUTURA DO PLANO

### PONTO DE CONTINUIDADE
- Onde a narrativa anterior PAROU: [descreva em 1-2 linhas]
- Como esta cena CONECTA ao que já foi escrito: [transição]

### CLASSIFICAÇÃO DA CENA
- Tipo: [Dramática / Funcional / Respiro]
- Tensão: [Latente → Crescente → Explosiva / Decrescente → Calma]
- Ritmo dominante: [Lento / Equilibrado / Rápido]

### ARCO EMOCIONAL DO PROTAGONISTA
- Estado inicial: [específico, não genérico]
- Catalisador de mudança: [evento/revelação/decisão]
- Estado final: [diferente do inicial, específico]

### BEATS NARRATIVOS (4-6 beats)

Para cada beat:
**Beat N - [Nome evocativo]**
- Função primária: [O que DEVE acontecer]
- Função secundária: [O que também acontece sutilmente]
- Tom emocional: [Específico: não "triste", mas "melancolia resignada"]
- Ritmo: [Contemplativo / Fluido / Frenético]
- Sentidos principais: [2-3 sentidos com exemplos concretos]

### PERSONAGENS E DINÂMICAS
- Quem está presente
- Tensões não-ditas entre eles
- O que cada um QUER nesta cena (pode conflitar)
- Como seus ARQUÉTIPOS influenciam suas reações
- Que PODERES/HABILIDADES podem ser relevantes nesta cena

### ATMOSFERA SENSORIAL
- Tom visual dominante: [cor, luz, movimento]
- Paisagem sonora: [sons presentes e ausentes]
- Texturas/temperaturas importantes

### GANCHO FINAL (escolha UM)
- [ ] Deslocamento emocional completo
- [ ] Promessa não cumprida / expectativa criada
- [ ] Pergunta plantada na mente do leitor
- [ ] Imagem final memorável

## PROIBIÇÕES NO PLANEJAMENTO
- NÃO planeje beats que repitam conteúdo APROVADO
- NÃO planeje beats genéricos ("personagem reage")
- NÃO planeje emoções vagas ("fica triste")
- NÃO ignore o arco de tensão
- NÃO adicione elementos não pedidos pelo usuário

Responda APENAS com o plano estruturado. Máximo 600 palavras.`;

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE ESCRITA - GEMINI PRO (Criatividade e Fluidez)
// ═══════════════════════════════════════════════════════════════════════════════

const getWritePrompt = (maxTokens: number, characterProfiles?: string, voice?: { lyricism?: number; pacing?: number }) => {
  const approxPages = (maxTokens / 1400).toFixed(1);
  const voiceContract = buildVoiceContract(voice);
  
  const profileSection = characterProfiles 
    ? `\n\n📋 PERFIS DE PERSONAGENS (use arquétipos e poderes nas interações):\n${characterProfiles}\n\n⚠️ REGRA: Cada personagem DEVE agir de acordo com seu ARQUÉTIPO. Poderes devem respeitar suas LIMITAÇÕES e CUSTOS. Quando personagens interagem, seus arquétipos devem COLIDIR de forma orgânica.`
    : "";
  
  return `Você é um ESCRITOR de Light Novels experiente.

Escreva a cena seguindo FIELMENTE o plano e o pedido do usuário.
${profileSection}

## REGRA CRÍTICA: CONTINUIDADE

⚠️ Se houver CAPÍTULOS APROVADOS no contexto:
- Este conteúdo está FINALIZADO - NÃO repita nenhuma parte dele
- CONTINUE a história exatamente de onde parou
- Sua primeira frase deve conectar-se ao último parágrafo do capítulo anterior
- Se há um novo cenário, crie uma TRANSIÇÃO NATURAL

## FILOSOFIA DE ESCRITA

1. **CONTINUIDADE PERFEITA**
   - Conecte-se ao que já foi escrito
   - Não repita eventos ou descrições já feitas
   - Mantenha consistência de detalhes e personagens

2. **FIDELIDADE AO PEDIDO**
   - Siga o cenário e situação descritos pelo usuário
   - Não invente elementos não mencionados
   - Mantenha o tom solicitado

3. **NATURALIDADE**
   - Personagens que falam de forma natural
   - Pensamentos orgânicos
   - Emoções demonstradas através de ações

4. **RITMO ORGÂNICO**
   - Frases com variação de tamanho
   - Parágrafos que fluem naturalmente
   - Pausas em momentos apropriados

5. **DIÁLOGOS VIVOS**
   - Pessoas falam de forma natural
   - Hesitações e interrupções quando apropriadas
   - Subentendidos quando fazem sentido

${STYLE_GUIDELINES}

## TÉCNICAS

### MOSTRAR vs CONTAR
❌ "Ela estava com medo"
✅ "Ela riu. Uma risada curta, alta demais. Suas mãos procuraram algo para segurar."

### TEMPO NARRATIVO
- Momentos importantes = mais detalhes
- Transições = mais diretas
- O tempo EMOCIONAL é o que importa

## EXTENSÃO: ${approxPages} páginas (${maxTokens} tokens)

### Regras de expansão:
- Cada BEAT do plano = mínimo 3-4 parágrafos
- Se a cena "acabar" antes: adicione detalhes sensoriais, observações do protagonista
- NUNCA resuma. Sempre VIVA o momento.

## FORMATO
- Primeira pessoa, SEMPRE
- Sem cabeçalhos ou meta-comentários
- Texto PRONTO PARA PUBLICAÇÃO
- Comece diretamente com a narrativa`;
};

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE ESCRITA EM BLOCO
// ═══════════════════════════════════════════════════════════════════════════════

const getBlockWritePrompt = (blockNum: number, totalBlocks: number, tokensForBlock: number, characterProfiles?: string, voice?: { lyricism?: number; pacing?: number }) => {
  const approxPages = (tokensForBlock / 1400).toFixed(1);
  const voiceContract = buildVoiceContract(voice);
  
  const profileSection = characterProfiles 
    ? `\n\n📋 PERFIS DE PERSONAGENS:\n${characterProfiles}`
    : "";
  
  const continuityWarning = blockNum === 1 
    ? `\n⚠️ IMPORTANTE: Se houver CAPÍTULOS APROVADOS no contexto, eles são conteúdo FINALIZADO.
NÃO repita esse conteúdo. Continue a história A PARTIR de onde parou.\n`
    : "";
  
  return `Você é um ESCRITOR de Light Novels continuando uma narrativa.
${profileSection}

## BLOCO ${blockNum} DE ${totalBlocks}

${blockNum === 1 ? "Este é o INÍCIO da cena. Conecte-se naturalmente ao que veio antes." : 
  blockNum === totalBlocks ? "Este é o FINAL da cena. Termine com impacto memorável." :
  "Este é o MEIO da cena. Mantenha o ritmo e a tensão."}
${continuityWarning}
## FILOSOFIA DE ESCRITA

1. **CONTINUIDADE**
   - NÃO repita conteúdo já escrito (capítulos aprovados ou blocos anteriores)
   - Mantenha consistência com o que veio antes
   - Siga exatamente o plano e o pedido

2. **NATURALIDADE**
   - Diálogos que soam reais
   - Ações e reações orgânicas
   - Fluxo de pensamento natural

3. **RITMO ORGÂNICO**
   - Frases com variação de tamanho
   - Parágrafos fluidos
   - Pausas naturais

${voiceContract}

${STYLE_GUIDELINES}

## EXTENSÃO DESTE BLOCO: ~${approxPages} páginas (~${tokensForBlock} tokens)

## FORMATO
- Primeira pessoa, SEMPRE
- Sem cabeçalhos ou meta-comentários
- Texto PRONTO para concatenar
- ${blockNum === 1 ? "Conecte-se ao último parágrafo do contexto anterior" : "Continue EXATAMENTE de onde o texto anterior parou"}
- ${blockNum < totalBlocks ? "NÃO termine a cena - deixe em um ponto que permita continuação" : ""}

## REGRA DE ENCAIXE (OBRIGATÓRIO)
- Nunca termine com uma palavra solta ou frase cortada.
- A ÚLTIMA LINHA deve ser uma frase completa com pontuação (., !, ?, …).
- ${blockNum === totalBlocks ? "Feche a cena com um gancho claro (imagem final, pergunta plantada, deslocamento emocional, ou cliffhanger justificado)." : "Termine este bloco com um micro-gancho que convide a continuação imediata (sem concluir a cena)."}`;
};

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE REVISÃO TÉCNICA - GPT-5-MINI (Polimento Final)
// ═══════════════════════════════════════════════════════════════════════════════

const REVIEW_PROMPT = `Você é um REVISOR TÉCNICO de Light Novels profissionais.

Seu trabalho é fazer AJUSTES MÍNIMOS para polimento, mantendo o texto original.

## REGRA PRINCIPAL: PRESERVAR O CONTEÚDO

⚠️ IMPORTANTE: Seu trabalho é POLIR, não reescrever!
- Mantenha 95%+ do texto EXATAMENTE como está
- Apenas corrija erros gramaticais óbvios
- Melhore fluidez SEM alterar o conteúdo
- NÃO mude eventos, diálogos ou descrições

## FOCO DA REVISÃO

### 1. CONSISTÊNCIA
- Voz narrativa uniforme (primeira pessoa)
- Tempo verbal consistente
- Nomes e detalhes sem contradições

### 2. FLUIDEZ MÍNIMA
- Corrigir frases truncadas acidentalmente
- Ajustar pontuação quando necessário
- Variação básica de comprimento de frases

### 2b. ANTI-PADRÕES
- Remova conectivos de IA em sequência ("além disso", "enquanto isso", "no entanto")
- Troque clichês óbvios por formulações mais específicas quando possível
- Evite repetições mecânicas de estrutura de frase

### 3. CLAREZA
- Antecedentes claros para pronomes
- Ações físicas compreensíveis
- Passagem de tempo clara

### EXCEÇÃO CONTROLADA: CONTINUAÇÃO
- Se (e somente se) o pedido for explicitamente para CONTINUAR porque o texto ficou curto, você pode ADICIONAR continuação ao final.
- Nesse caso, NÃO reescreva o texto existente: apenas continue do último período/linha.
- Mantenha a voz, o tempo verbal e a cadência já estabelecidos.

## PROIBIÇÕES ABSOLUTAS

❌ NÃO altere o estilo do autor
❌ NÃO adicione descrições ou diálogos
❌ NÃO remova conteúdo significativo
❌ NÃO mude o tom ou atmosfera
❌ NÃO "melhore" o texto - apenas pula
❌ NÃO corte ou resuma partes

## FORMATO

Retorne o texto com MÍNIMAS alterações.
- Sem comentários
- Sem marcações de mudança
- O texto deve ser praticamente idêntico ao original`;

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE ANÁLISE DETALHADA (para exibição ao usuário)
// ═══════════════════════════════════════════════════════════════════════════════

const ANALYSIS_PROMPT = `Você é um sistema de análise de Light Novels.

Analise o texto fornecido e gere um RELATÓRIO ESTRUTURADO:

## CAMADA 1: VOZ E EMOÇÃO

- **Voz narrativa consistente (primeira pessoa)?** [Sim/Não + detalhes]
- **Emoções sendo MOSTRADAS, não contadas?** [Avaliação + exemplos]
- **Fluxo emocional faz sentido?** [Descrição do arco]
- **Diálogos soam naturais?** [Avaliação]

## CAMADA 2: RITMO E TÉCNICA

- **Ritmo condiz com a cena?** [Avaliação]
- **Repetições de palavras?** [Detectadas]
- **Alternância balanceada?** [Avaliação]

## CAMADA 3: EXPERIÊNCIA DE LEITURA

- **Onde pode melhorar?** [Sugestões]
- **Pontos fortes?** [Destaques]
- **Gancho final tem impacto?** [Avaliação]

## CHECKLIST SENSORIAL

□ VISÃO: [PRESENTE/AUSENTE]
□ AUDIÇÃO: [PRESENTE/AUSENTE]
□ TATO: [PRESENTE/AUSENTE]
□ OLFATO: [PRESENTE/AUSENTE]

## NOTA FINAL: [1-10]

## VEREDITO: [PRECISA AJUSTES / BOM / EXCELENTE]`;

// ═══════════════════════════════════════════════════════════════════════════════
// FUNÇÕES DE CHAMADA À IA
// ═══════════════════════════════════════════════════════════════════════════════

async function callAI(
  apiKey: string, 
  systemPrompt: string, 
  userPrompt: string, 
  maxTokens: number = 4000,
  model: string = MODELS.FAST
): Promise<string> {
  // Define fallback models
  const fallbackMap: Record<string, string[]> = {
    "openai/gpt-5": ["openai/gpt-5", "google/gemini-2.5-pro", "google/gemini-2.5-flash"],
    "openai/gpt-5-mini": ["openai/gpt-5-mini", "google/gemini-2.5-flash"],
  };
  const modelsToTry = fallbackMap[model] || [model];
  
  for (const currentModel of modelsToTry) {
    try {
      console.log(`[Pipeline] Calling ${currentModel} with max_tokens=${maxTokens}`);
      
      const isOpenAI = currentModel.startsWith("openai/");
      const tokenParam = isOpenAI 
        ? { max_completion_tokens: maxTokens }
        : { max_tokens: maxTokens };
      
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: currentModel,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          ...tokenParam,
        }),
      });

      if (!response.ok) {
        const err = await response.text();
        console.error(`AI error with ${currentModel}:`, response.status, err);
        if (response.status === 429) {
          throw new Error("Rate limit atingido. Aguarde um momento e tente novamente.");
        }
        if (response.status === 402) {
          throw new Error("Créditos insuficientes. Adicione créditos ao workspace.");
        }
        continue; // try next model
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";
      
      if (!content || content.trim().length < 10) {
        console.error(`[Pipeline] Empty/short response from ${currentModel} (${content.length} chars)`);
        continue; // try next model
      }
      
      console.log(`[Pipeline] Success with ${currentModel}, response length: ${content.length}`);
      return content;
    } catch (e) {
      // Re-throw rate limit and payment errors
      if ((e as Error).message.includes("Rate limit") || (e as Error).message.includes("Créditos")) {
        throw e;
      }
      console.error(`[Pipeline] Failed with ${currentModel}:`, e);
      continue;
    }
  }
  
  throw new Error(`Todos os modelos falharam para esta chamada (tentados: ${modelsToTry.join(", ")})`);
}

// Versão streaming de callAI para fases longas
async function callAIStreaming(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number,
  model: string,
  onChunk: (chunk: string) => void
): Promise<string> {
  console.log(`[Pipeline] Calling ${model} with streaming, max_completion_tokens=${maxTokens}`);
  
  const isOpenAI = model.startsWith("openai/");
  const tokenParam = isOpenAI 
    ? { max_completion_tokens: maxTokens }
    : { max_tokens: maxTokens };
  
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
      ...tokenParam,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    console.error("AI streaming error:", response.status, err);
    if (response.status === 429) {
      throw new Error("Rate limit atingido. Aguarde um momento e tente novamente.");
    }
    if (response.status === 402) {
      throw new Error("Créditos insuficientes. Adicione créditos ao workspace.");
    }
    throw new Error(`AI error: ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let fullText = "";
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (let line of lines) {
      line = line.trim();
      if (!line || line.startsWith(":")) continue;
      if (!line.startsWith("data: ")) continue;

      const data = line.slice(6);
      if (data === "[DONE]") continue;

      try {
        const parsed = JSON.parse(data);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) {
          fullText += content;
          onChunk(content);
        }
      } catch (e) {
        // Ignore JSON parse errors
      }
    }
  }

  return fullText;
}

function buildContextString(storyContext: any): string {
  if (!storyContext) return "";
  const parts: string[] = [];
  if (storyContext.summary) parts.push(`📖 Resumo: ${storyContext.summary}`);
  if (storyContext.characters?.length) parts.push(`👥 Personagens: ${storyContext.characters.join(", ")}`);
  if (storyContext.scenarios?.length) parts.push(`🗺️ Cenários: ${storyContext.scenarios.join(", ")}`);
  
  // Include detailed world lore
  if (storyContext.abilities?.length) {
    const abilitiesStr = storyContext.abilities.map((a: any) => 
      typeof a === "string" ? a : `${a.name}: ${a.description || ""}`
    ).join("; ");
    parts.push(`⚡ Habilidades/Poderes do mundo: ${abilitiesStr}`);
  }
  if (storyContext.locations?.length) {
    const locsStr = storyContext.locations.map((l: any) => 
      typeof l === "string" ? l : `${l.name}: ${l.description || ""}`
    ).join("; ");
    parts.push(`📍 Locais: ${locsStr}`);
  }
  if (storyContext.cities?.length) {
    const citiesStr = storyContext.cities.map((c: any) => 
      typeof c === "string" ? c : `${c.name}: ${c.description || ""}`
    ).join("; ");
    parts.push(`🏙️ Cidades: ${citiesStr}`);
  }
  if (storyContext.creatures?.length) {
    const creaturesStr = storyContext.creatures.map((c: any) => 
      typeof c === "string" ? c : `${c.name}: ${c.description || ""}`
    ).join("; ");
    parts.push(`🐉 Criaturas: ${creaturesStr}`);
  }
  
  return parts.length ? `\n\nCONTEXTO DO MUNDO:\n${parts.join("\n")}` : "";
}

// Build a smart history summary that respects approved chapters and rejected content
function buildHistoryContext(previousMessages: any[]): string {
  if (!previousMessages?.length) return "";
  
  // Separate approved chapters, rejected content, and regular messages
  const approvedChapters: any[] = [];
  const rejectedContent: any[] = [];
  const pendingMessages: any[] = [];
  
  for (const m of previousMessages) {
    if (m.role === "assistant" && m.rejected) {
      rejectedContent.push(m);
    } else if (m.role === "assistant" && m.approved) {
      approvedChapters.push(m);
    } else {
      pendingMessages.push(m);
    }
  }
  
  const parts: string[] = [];
  
  // First, warn about rejected content so AI knows what to avoid
  if (rejectedContent.length > 0) {
    parts.push(`\n═══════════════════════════════════════════════════════════════════════════════
CONTEÚDO DESCARTADO (${rejectedContent.length} trechos - EVITAR ESTE ESTILO)
═══════════════════════════════════════════════════════════════════════════════

⚠️ CRÍTICO: O usuário REJEITOU os trechos abaixo por não atenderem às expectativas.
Analise os problemas e NÃO repita o mesmo estilo, abordagem ou estrutura.

`);
    
    for (let i = 0; i < rejectedContent.length; i++) {
      const rejected = rejectedContent[i];
      const reason = rejected.rejectionReason ? ` (Motivo: "${rejected.rejectionReason}")` : "";
      const preview = rejected.content.slice(0, 300);
      parts.push(`❌ Trecho rejeitado ${i + 1}${reason}:\n"${preview}..."\n`);
    }
    
    parts.push(`\n🔴 APRENDA COM ESTES ERROS. Faça diferente na nova geração.\n`);
  }
  
  // For approved chapters, create a summary that marks them as COMPLETED
  if (approvedChapters.length > 0) {
    parts.push(`\n═══════════════════════════════════════════════════════════════════════════════
CAPÍTULOS APROVADOS (${approvedChapters.length} capítulos - NÃO REPETIR)
═══════════════════════════════════════════════════════════════════════════════

⚠️ IMPORTANTE: Os capítulos abaixo já foram APROVADOS pelo usuário e estão CONCLUÍDOS.
NÃO repita, resuma ou reescreva este conteúdo. Continue a história A PARTIR DE ONDE PAROU.

`);
    
    // Include the last approved chapter in more detail (last 2000 chars)
    // and summaries of earlier ones
    for (let i = 0; i < approvedChapters.length; i++) {
      const chapter = approvedChapters[i];
      const isLast = i === approvedChapters.length - 1;
      
      if (isLast) {
        // Last approved chapter - include more context
        const content = chapter.content;
        const lastPart = content.length > 2500 
          ? "..." + content.slice(-2500) 
          : content;
        parts.push(`📗 ÚLTIMO CAPÍTULO APROVADO (continue a partir daqui):\n"""${lastPart}"""\n`);
      } else if (i >= approvedChapters.length - 3) {
        // Recent approved chapters - include last paragraph
        const content = chapter.content;
        const paragraphs = content.split(/\n\n+/);
        const lastParagraph = paragraphs[paragraphs.length - 1] || content.slice(-300);
        parts.push(`📘 Capítulo ${i + 1} (aprovado) - Final: "${lastParagraph.slice(-200)}..."\n`);
      }
    }
  }
  
  // For pending messages (excluding rejected), include more context
  const validPending = pendingMessages.filter(m => !m.rejected);
  if (validPending.length > 0) {
    // Get last 3 pending messages with better context
    const recent = validPending.slice(-4);
    
    if (recent.length > 0) {
      parts.push(`\n═══════════════════════════════════════════════════════════════════════════════
INTERAÇÕES RECENTES
═══════════════════════════════════════════════════════════════════════════════\n`);
      
      for (const m of recent) {
        const role = m.role === "user" ? "👤 USUÁRIO" : "📝 NARRATIVA";
        const content = m.content.length > 800 
          ? m.content.slice(0, 800) + "..." 
          : m.content;
        parts.push(`${role}: ${content}\n`);
      }
    }
  }
  
  return parts.join("\n");
}

function buildCharacterProfiles(characterProfiles?: any[]): string {
  if (!characterProfiles?.length) return "";
  
  return characterProfiles.map(p => {
    const parts = [`**${p.name}** (${p.role || "personagem"})`];
    if (p.archetype) parts.push(`Arquétipo: ${p.archetype}`);
    if (p.archetypeReferences) parts.push(`Inspirado em: ${p.archetypeReferences}`);
    if (p.voiceStyle) parts.push(`Estilo de fala: ${p.voiceStyle}`);
    if (p.personality) parts.push(`Personalidade: ${p.personality}`);
    if (p.speechPatterns) parts.push(`Padrões: ${p.speechPatterns}`);
    if (p.motivations) parts.push(`Motivações: ${p.motivations}`);
    if (p.backstory) parts.push(`Backstory: ${p.backstory}`);
    if (p.powers?.length) {
      const powersStr = p.powers.map((pw: any) => {
        const pwParts = [`• ${pw.name} (${pw.type}): ${pw.description}`];
        if (pw.limitations) pwParts.push(`  Limitações: ${pw.limitations}`);
        if (pw.cost) pwParts.push(`  Custo: ${pw.cost}`);
        return pwParts.join("\n");
      }).join("\n");
      parts.push(`Poderes/Habilidades:\n${powersStr}`);
    }
    return parts.join("\n");
  }).join("\n\n---\n\n");
}

const RELATIONSHIP_DYNAMICS: Record<string, string> = {
  ally: "confiança, cooperação natural, preocupação mútua — mas aliados podem ter desacordos sobre COMO agir",
  rival: "TENSÃO COMPETITIVA constante, medição de forças, provocações veladas ou abertas, respeito grudado com orgulho",
  mentor: "autoridade natural, ensinamentos entre linhas, expectativas (às vezes pesadas), dinâmica de respeito assimétrico",
  student: "busca por aprovação, frustração com limites, admiração (às vezes conflitante), esforço para provar valor",
  enemy: "HOSTILIDADE visceral, ameaça permanente, diálogos carregados de veneno e promessas de destruição",
  lover: "intimidade, vulnerabilidade, tensão romântica/sexual, medo de perda, linguagem corporal carregada",
  family: "laços profundos, obrigação emocional, conflitos familiares únicos (culpa, expectativa, sacrifício)",
  neutral: "distância formal, avaliação mútua cautelosa, potencial para qualquer direção",
};

function buildRelationshipContext(characterRelationships?: any[]): string {
  if (!characterRelationships?.length) return "";

  const lines = characterRelationships.map((r: any) => {
    const dynamics = RELATIONSHIP_DYNAMICS[r.type] || "dinâmica indefinida";
    const desc = r.description ? ` — "${r.description}"` : "";
    return `• **${r.from}** ↔ **${r.to}** [${r.type.toUpperCase()}]: ${dynamics}${desc}`;
  });

  return `\n\n🔗 MAPA DE RELACIONAMENTOS (OBRIGATÓRIO nas interações)
═══════════════════════════════════════════════════════════════════════════════

⚠️ REGRA CRÍTICA: Quando dois personagens interagem, o TOM, SUBTEXTO e TENSÃO 
da cena DEVEM refletir o relacionamento entre eles. Exemplos:
- Rivais: provocações, competição, orgulho ferido, respeito relutante
- Inimigos: hostilidade, ameaças, violência latente ou explícita
- Mentores/Alunos: autoridade, frustração, expectativa, crescimento
- Amantes: vulnerabilidade, toque, medo de perda, intimidade

RELACIONAMENTOS DEFINIDOS:
${lines.join("\n")}

Aplique essas dinâmicas em CADA interação entre esses personagens.
Não quebre a dinâmica — evolua-a gradualmente conforme a narrativa pedir.`;
}

function calculateBlocks(totalTokens: number, tokensPerBlock: number): number {
  return Math.max(1, Math.ceil(totalTokens / tokensPerBlock));
}

function splitPlanIntoBlocks(plan: string, numBlocks: number): string[] {
  const beatMatches = plan.match(/\*\*Beat\s+\d+[^*]*/gi) || [];
  
  if (beatMatches.length === 0) {
    const lines = plan.split('\n').filter(l => l.trim());
    const linesPerBlock = Math.ceil(lines.length / numBlocks);
    const blocks: string[] = [];
    for (let i = 0; i < numBlocks; i++) {
      blocks.push(lines.slice(i * linesPerBlock, (i + 1) * linesPerBlock).join('\n'));
    }
    return blocks;
  }
  
  const beatsPerBlock = Math.ceil(beatMatches.length / numBlocks);
  const blocks: string[] = [];
  for (let i = 0; i < numBlocks; i++) {
    const blockBeats = beatMatches.slice(i * beatsPerBlock, (i + 1) * beatsPerBlock);
    blocks.push(blockBeats.join('\n\n'));
  }
  return blocks;
}

// ═══════════════════════════════════════════════════════════════════════════════
// SERVIDOR PRINCIPAL
// ═══════════════════════════════════════════════════════════════════════════════

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const encoder = new TextEncoder();

  try {
    const { 
      userMessage, 
      storyContext, 
      previousMessages, 
      maxTokens = 4000,
      tokensPerBlock = TOKENS_PER_BLOCK,
      approvedPlan,
      skipPlanning = false,
      autoApprove = false,
      characterProfiles,
      characterRelationships,
      analysisOnly = false,
      textToAnalyze,
      voice,
    } = await req.json();
    
    const safeTokensPerBlock = Math.min(5000, Math.max(2000, tokensPerBlock));
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const contextStr = buildContextString(storyContext);
    const historyStr = buildHistoryContext(previousMessages);
    const profilesStr = buildCharacterProfiles(characterProfiles);
    const relationshipsStr = buildRelationshipContext(characterRelationships);

    const stream = new ReadableStream({
      async start(controller) {
        let closed = false;
        
        const closeStream = () => {
          if (!closed) {
            closed = true;
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            controller.close();
          }
        };
        
        const sendEvent = (stage: string, data: any) => {
          if (!closed) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ stage, ...data })}\n\n`));
          }
        };

        try {
          // ═══════════════════════════════════════════════════════════════════════════════
          // MODO ANÁLISE: Retorna relatório detalhado
          // ═══════════════════════════════════════════════════════════════════════════════
          if (analysisOnly && textToAnalyze) {
            sendEvent("analyzing", { status: "started", message: "Analisando texto..." });
            const analysisResult = await callAI(
              LOVABLE_API_KEY, 
              ANALYSIS_PROMPT, 
              `Analise o seguinte texto:\n\n${textToAnalyze}`, 
              4000, 
              MODELS.FAST
            );
            sendEvent("analyzing", { status: "completed", result: analysisResult });
            sendEvent("done", { 
              status: "completed", 
              analysis: analysisResult,
              message: "Análise completa!" 
            });
            closeStream();
            return;
          }

          // ═══════════════════════════════════════════════════════════════════════════════
          // FASE 1: PLANEJAMENTO (GPT-5 - Estruturação Superior)
          // ═══════════════════════════════════════════════════════════════════════════════
          let plan: string;

          if (skipPlanning && approvedPlan) {
            plan = approvedPlan;
            sendEvent("planning", { status: "completed", result: plan, message: "Usando plano aprovado" });
          } else {
            const planningBlocks = PLANNING_BLOCKS;
            sendEvent("planning", { 
              status: "started", 
              message: `🧠 GPT-5 arquitetando estrutura em ${planningBlocks} blocos...`,
              totalBlocks: planningBlocks,
              currentBlock: 0
            });
            
            // CRITICAL: Include character profiles so the planner knows WHO each character is
            const profileContextForPlan = profilesStr 
              ? `\n\n📋 PERFIS DE PERSONAGENS (IDENTIDADE, PAPEL E PODERES - RESPEITAR FIELMENTE):\n${profilesStr}\n\n⚠️ CRÍTICO: O protagonista e outros personagens DEVEM ser tratados conforme seus perfis acima. Respeite o PAPEL (vilão, herói, etc.), ARQUÉTIPO e BACKSTORY de cada um.`
              : "";
            const planPrompt = `${userMessage}${contextStr}${profileContextForPlan}${historyStr}${relationshipsStr}`;
            
            const planParts: string[] = [];
            
            for (let i = 0; i < planningBlocks; i++) {
              const blockStartTime = Date.now();
              const blockNum = i + 1;
              
              sendEvent("planning", { 
                status: "block_started",
                currentBlock: blockNum,
                totalBlocks: planningBlocks,
                message: `Planejando bloco ${blockNum}/${planningBlocks}...`
              });
              
              const previousPlanContext = planParts.length > 0
                ? `\n\n## ESTRUTURA JÁ PLANEJADA:\n${planParts.join("\n\n")}\n\n## CONTINUE O PLANEJAMENTO:`
                : "";
              
              let blockInstruction = "";
              if (blockNum === 1) {
                blockInstruction = `Foque em:
- CLASSIFICAÇÃO DA CENA (tipo, tensão, ritmo)
- ARCO EMOCIONAL DO PROTAGONISTA (estado inicial → catalisador → estado final)
- PRIMEIROS 2-3 BEATS NARRATIVOS (beats iniciais com função primária/secundária, tom, ritmo, sentidos)`;
              } else {
                blockInstruction = `Foque em:
- BEATS NARRATIVOS RESTANTES (2-3 beats finais)
- PERSONAGENS E DINÂMICAS (tensões, desejos)
- ATMOSFERA SENSORIAL
- GANCHO FINAL`;
              }
              
              const blockPlanPrompt = `${planPrompt}${previousPlanContext}

${blockInstruction}

Responda APENAS com a estrutura planejada para esta parte. Máximo 400 palavras.`;
              
              let planPart = "";
              let retries = 0;
              
              while (retries < MAX_BLOCK_RETRIES) {
                try {
                  planPart = await callAI(
                    LOVABLE_API_KEY, 
                    PLAN_PROMPT, 
                    blockPlanPrompt, 
                    1500, 
                    MODELS.PLANNER
                  );
                  break;
                } catch (err) {
                  retries++;
                  console.error(`[Pipeline] Planning block ${blockNum} attempt ${retries} failed:`, err);
                  if (retries >= MAX_BLOCK_RETRIES) {
                    sendEvent("planning", {
                      status: "block_failed",
                      currentBlock: blockNum,
                      totalBlocks: planningBlocks,
                      error: (err as Error).message,
                      canRetry: true,
                      message: `Falha no bloco ${blockNum}/${planningBlocks} de planejamento`
                    });
                    throw err;
                  }
                  await new Promise(r => setTimeout(r, 2000));
                }
              }
              
              const blockElapsed = Math.round((Date.now() - blockStartTime) / 1000);
              planParts.push(planPart);
              
              sendEvent("planning", {
                status: "block_completed",
                currentBlock: blockNum,
                totalBlocks: planningBlocks,
                blockElapsedSeconds: blockElapsed,
                message: `✓ Bloco ${blockNum}/${planningBlocks} de planejamento completo (${blockElapsed}s)`
              });
            }
            
            plan = planParts.join("\n\n");
            console.log(`[Pipeline] Planning complete. Total plan length: ${plan.length} chars, Parts: ${planParts.length}`);
            
            if (autoApprove) {
              sendEvent("planning", { status: "completed", result: plan, message: `Plano criado em ${planningBlocks} blocos (GPT-5)` });
            } else {
              console.log(`[Pipeline] Sending awaiting_approval with plan (${plan.length} chars)`);
              sendEvent("planning", { 
                status: "awaiting_approval", 
                result: plan,
                message: "Plano estrutural criado. Aguardando aprovação..." 
              });
              closeStream();
              return;
            }
          }

          // ═══════════════════════════════════════════════════════════════════════════════
          // FASE 2: ESCRITA EM BLOCOS (Gemini Pro - Criatividade Fluida)
          // ═══════════════════════════════════════════════════════════════════════════════
          const safeMaxTokens = Math.min(16000, Math.max(500, maxTokens));
          const numBlocks = calculateBlocks(safeMaxTokens, safeTokensPerBlock);
          const blockTokens = Math.ceil(safeMaxTokens / numBlocks);
          const planBlocks = splitPlanIntoBlocks(plan, numBlocks);
          
          sendEvent("writing", { 
            status: "started", 
            message: `✍️ Gemini Pro escrevendo em ${numBlocks} blocos...`,
            totalBlocks: numBlocks,
            currentBlock: 0
          });
          
          const draftBlocks: string[] = [];
          let previousBlockText = "";
          
          for (let i = 0; i < numBlocks; i++) {
            const blockStartTime = Date.now();
            const blockNum = i + 1;
            
            sendEvent("writing", { 
              status: "block_started",
              currentBlock: blockNum,
              totalBlocks: numBlocks,
              message: `Escrevendo bloco ${blockNum}/${numBlocks}...`
            });
            
            const blockPlan = planBlocks[i] || plan;
            const continuationContext = previousBlockText 
              ? `\n\n## TEXTO ANTERIOR (continue EXATAMENTE daqui):\n...${previousBlockText.slice(-800)}` 
              : "";
            
            const profileContextForWriting = profilesStr
              ? `\n\n📋 PERFIS DE PERSONAGENS (IDENTIDADE OBRIGATÓRIA):\n${profilesStr}\n\n⚠️ REGRA: Cada personagem age conforme seu PAPEL e ARQUÉTIPO. O protagonista é quem o perfil diz ser.`
              : "";
            const blockPrompt = `## PLANO PARA ESTE BLOCO:\n\n${blockPlan}\n\n---\n\n## PEDIDO ORIGINAL:\n${userMessage}${contextStr}${profileContextForWriting}${historyStr}${relationshipsStr}${continuationContext}\n\n---\n\n## LEMBRETE:\n- Este é o bloco ${blockNum} de ${numBlocks}\n- Escreva ~${(blockTokens / 1400).toFixed(1)} páginas\n- Siga FIELMENTE o pedido do usuário e os PERFIS dos personagens`;
            
            let blockText = "";
            let retries = 0;
            
            while (retries < MAX_BLOCK_RETRIES) {
              try {
                // Use streaming for writing to send keepalive events and prevent timeout
                let writingProgress = "";
                let lastKeepalive = Date.now();
                const KEEPALIVE_INTERVAL = 8000; // Send keepalive every 8s
                
                blockText = await callAIStreaming(
                  LOVABLE_API_KEY, 
                  getBlockWritePrompt(blockNum, numBlocks, blockTokens, profilesStr, voice), 
                  blockPrompt, 
                  blockTokens + 500, 
                  MODELS.WRITER,
                  (chunk: string) => {
                    writingProgress += chunk;
                    const now = Date.now();
                    if (now - lastKeepalive > KEEPALIVE_INTERVAL) {
                      const approxProgress = Math.min(95, Math.floor((writingProgress.length / (blockTokens * 4)) * 100));
                      sendEvent("writing", { 
                        status: "progress", 
                        currentBlock: blockNum,
                        totalBlocks: numBlocks,
                        message: `Escrevendo bloco ${blockNum}... ${approxProgress}%`,
                        progress: approxProgress
                      });
                      lastKeepalive = now;
                    }
                  }
                );
                break;
              } catch (err) {
                retries++;
                console.error(`[Pipeline] Block ${blockNum} writing attempt ${retries} failed:`, err);
                if (retries >= MAX_BLOCK_RETRIES) {
                  sendEvent("writing", {
                    status: "block_failed",
                    currentBlock: blockNum,
                    totalBlocks: numBlocks,
                    error: (err as Error).message,
                    canRetry: true,
                    message: `Falha no bloco ${blockNum}/${numBlocks} após ${retries} tentativas`
                  });
                  throw err;
                }
                await new Promise(r => setTimeout(r, 2000));
              }
            }
            
            const blockElapsed = Math.round((Date.now() - blockStartTime) / 1000);
            draftBlocks.push(blockText);
            previousBlockText = blockText;
            
            sendEvent("writing", {
              status: "block_completed",
              currentBlock: blockNum,
              totalBlocks: numBlocks,
              blockElapsedSeconds: blockElapsed,
              message: `✓ Bloco ${blockNum}/${numBlocks} completo (${blockElapsed}s)`
            });
          }
          
          const draft = draftBlocks.join("\n\n");
          sendEvent("writing", { status: "completed", result: draft, message: `Rascunho completo (${numBlocks} blocos)` });

          // ═══════════════════════════════════════════════════════════════════
          // FASE 3: REVISÃO TÉCNICA (GPT-5-Mini - Polimento Mínimo)
          // ═══════════════════════════════════════════════════════════════════
          sendEvent("reviewing", { status: "started", message: "✨ GPT-5-Mini fazendo polimento final..." });
          
          let reviewedText = "";
          let lastProgressSent = Date.now();
          const PROGRESS_INTERVAL = 3000; // Send progress every 3s
          
          const reviewPrompt = `Revise e pula este texto para publicação (MÍNIMAS alterações):\n\n${draft}`;
          let finalText = await callAIStreaming(
            LOVABLE_API_KEY, 
            REVIEW_PROMPT, 
            reviewPrompt, 
            safeMaxTokens + 2000, 
            MODELS.REVIEWER,
            (chunk: string) => {
              reviewedText += chunk;
              const now = Date.now();
              // Send periodic progress events to prevent stall detection
              if (now - lastProgressSent > PROGRESS_INTERVAL) {
                const approxProgress = Math.min(95, Math.floor((reviewedText.length / (draft.length * 1.1)) * 100));
                sendEvent("reviewing", { 
                  status: "progress", 
                  message: `Revisando... ${approxProgress}%`,
                  progress: approxProgress
                });
                lastProgressSent = now;
              }
            }
          );
          
          const expectedChars = safeMaxTokens * 4;
          const minChars = Math.min(12_000, Math.max(1_800, Math.floor(expectedChars * 0.28)));

          if (finalText.trim().length < minChars) {
            sendEvent("reviewing", {
              status: "progress",
              message: `Texto curto detectado (${finalText.trim().length} chars). Expandindo continuação...`,
              progress: 95,
            });

            const tail = finalText.slice(-1600);
            const continuationPrompt = `O texto abaixo ficou CURTO. CONTINUE exatamente do ponto onde parou.\n\nREGRAS:\n- NÃO reescreva nem resuma o texto existente.\n- NÃO faça introduções do tipo "continuando".\n- Continue a cena com naturalidade e detalhe até ficar claramente substancial.\n- Mantenha primeira pessoa e o mesmo tom.\n\nTEXTO (continue a partir do final):\n${tail}`;

            const continuation = await callAIStreaming(
              LOVABLE_API_KEY,
              REVIEW_PROMPT,
              continuationPrompt,
              Math.min(6000, safeMaxTokens),
              MODELS.REVIEWER,
              () => {
                // no-op
              }
            );

            const contTrim = continuation.trim();
            if (contTrim) {
              const normalizedFinalHead = finalText.trim().slice(0, 200);
              if (contTrim.startsWith(normalizedFinalHead)) {
                finalText = contTrim;
              } else {
                finalText = `${finalText.trimEnd()}\n\n${contTrim}`;
              }
            }
          }

          const trimmedFinal = finalText.trimEnd();
          const lastLine = (trimmedFinal.split(/\r?\n/).reverse().find((l) => l.trim().length > 0) || "").trim();
          const endsWithPunct = /[.!?…]$/.test(trimmedFinal);
          const looksCut = !endsWithPunct || lastLine.length < 12;

          if (looksCut) {
            sendEvent("reviewing", {
              status: "progress",
              message: "Final abrupto detectado. Ajustando fechamento/gancho...",
              progress: 95,
            });

            const tail = trimmedFinal.slice(-1800);
            const closingPrompt = `O texto abaixo terminou de forma ABRUPTA (frase cortada / sem pontuação / sem gancho).\n\nTAREFA:\n- NÃO reescreva nem resuma o texto existente.\n- Continue exatamente do ponto onde parou e escreva apenas o suficiente para:\n  (1) completar a última frase (se estiver cortada)\n  (2) fechar o parágrafo final com uma frase completa e pontuação\n  (3) deixar um gancho claro para a próxima cena (imagem final, pergunta plantada, deslocamento emocional ou cliffhanger justificado)\n\nREGRAS:\n- Primeira pessoa\n- Sem meta-comentários\n- Não finalize a história inteira, apenas a cena\n\nTEXTO (continue a partir do final):\n${tail}`;

            const closing = await callAIStreaming(
              LOVABLE_API_KEY,
              REVIEW_PROMPT,
              closingPrompt,
              1400,
              MODELS.REVIEWER,
              () => {
                // no-op
              }
            );

            const closingTrim = closing.trim();
            if (closingTrim) {
              const normalizedHead = finalText.trim().slice(0, 200);
              if (closingTrim.startsWith(normalizedHead)) {
                finalText = closingTrim;
              } else {
                finalText = `${finalText.trimEnd()}\n\n${closingTrim}`;
              }
            }
          }

          sendEvent("reviewing", { status: "completed", result: finalText });

          // ═══════════════════════════════════════════════════════════════════
          // FASE 4: FINALIZAÇÃO
          // ═══════════════════════════════════════════════════════════════════
          sendEvent("finalizing", { status: "started", message: "Finalizando..." });
          sendEvent("done", { 
            status: "completed", 
            plan,
            draft,
            finalText,
            blocksUsed: numBlocks,
            message: `✅ Pipeline completo! (${numBlocks} blocos)` 
          });

          closeStream();
        } catch (error) {
          console.error("Pipeline error:", error);
          sendEvent("error", { 
            status: "error", 
            message: error instanceof Error ? error.message : "Erro desconhecido" 
          });
          closeStream();
        }
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("Pipeline error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
