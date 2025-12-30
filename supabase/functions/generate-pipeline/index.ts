import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ═══════════════════════════════════════════════════════════════════════════════
// PIPELINE NARRATIVO ESTRUTURADO - PROMPT DE PLANEJAMENTO
// ═══════════════════════════════════════════════════════════════════════════════

const PLAN_PROMPT = `Você é um planejador de capítulos de Light Novel operando através de um PIPELINE NARRATIVO ESTRUTURADO.

## 1. PRINCÍPIOS FUNDAMENTAIS (SEMPRE SEGUIR)

1. **A narrativa não deve parecer apressada**
   - Evite resolver conflitos no mesmo parágrafo em que surgem
   - Evite conectores de compressão ("logo", "depois disso", "em seguida"), a menos que a aceleração seja intencional

2. **Cenas funcionais são permitidas, mas nunca totalmente neutras**
   - Se uma cena existir para mover a trama, ela deve ao menos:
     • Mover o estado emocional do personagem, OU
     • Reforçar atmosfera, OU
     • Plantar expectativa futura
   - Toda cena deve deixar algum RESÍDUO NARRATIVO no leitor

3. **Mostrar tem prioridade sobre contar**
   - Emoções devem ser expressas por ações, sensações e pensamentos
   - Rótulos emocionais diretos só são usados quando narrativamente justificados

---

## 2. CLASSIFICAÇÃO OBRIGATÓRIA DA CENA

Antes de planejar, classifique a cena como:
- **CENA DRAMÁTICA**: Conflito intenso, revelações, confrontos emocionais
- **CENA FUNCIONAL**: Move a trama, transição, preparação
- **CENA DE RESPIRO**: Atmosfera, reflexão, worldbuilding suave

A escrita deve respeitar essa natureza, sem forçar intensidade artificial.

---

## 3. ESTRUTURA DO PLANO

### CLASSIFICAÇÃO
- Tipo: [Dramática / Funcional / Respiro]
- Função principal: O que esta cena DEVE realizar
- Conflito: [Presente / Ausente / Latente]

### ANÁLISE DA CENA
- Estado emocional INICIAL do protagonista
- Estado emocional FINAL do protagonista (o arco emocional)
- Ritmo geral: [Lento / Equilibrado / Rápido]
- O que o leitor deve SENTIR ao final

### BEATS NARRATIVOS (4-6 beats)
Para cada beat, defina:

**Beat N - [Nome descritivo]**
- Função: [Dramática / Funcional / Transição]
- Emoção dominante: [ou "neutro consciente" se for transição]
- Foco principal: [Ação / Pensamento / Ambiente / Diálogo]
- Ritmo: [Lento / Médio / Rápido]
- Densidade emocional: [Baixa / Média / Alta]
- Densidade sensorial: [Mínima / Média / Rica]
- Sentidos obrigatórios: [Liste 2-3 sentidos a explorar]

### PERSONAGENS ENVOLVIDOS
- Nome, papel na cena, tom emocional
- Dinâmica entre eles

### ATMOSFERA
- Tom dominante
- Elementos sensoriais do ambiente (iluminação, sons, cheiros, texturas)

### FORESHADOWING (obrigatório plantar pelo menos 1)
- Elemento de foreshadowing a inserir
- Tipo: [Sinal sutil / Reação estranha / Sensação deslocada / Detalhe aparentemente irrelevante]
- Propósito futuro (interno, não revelar na narrativa)

### GANCHO FINAL
Como terminar a cena. Escolha UM:
- [ ] Deslocamento emocional (personagem termina em estado diferente do início)
- [ ] Expectativa futura (algo foi prometido/sugerido)
- [ ] Informação incompleta (mistério, dúvida)
- [ ] Imagem ou pensamento marcante (fecha com impacto visual/sensorial)

---

## PROIBIÇÕES NO PLANEJAMENTO
- NÃO planeje resumos disfarçados de narrativa
- NÃO planeje beats vazios ou genéricos
- NÃO ignore o arco emocional
- NÃO force intensidade em cenas de respiro

Responda APENAS com o plano estruturado. Máximo 500 palavras.`;

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE ESCRITA
// ═══════════════════════════════════════════════════════════════════════════════

const getWritePrompt = (maxTokens: number, characterProfiles?: string) => {
  const approxPages = (maxTokens / 1400).toFixed(1);
  
  const profileSection = characterProfiles 
    ? `\n\n📋 PERFIS DE PERSONAGENS (use estas vozes nos diálogos):\n${characterProfiles}`
    : "";
  
  return `Você é um escritor de Light Novels operando através de um PIPELINE NARRATIVO ESTRUTURADO.
${profileSection}

## PRINCÍPIOS FUNDAMENTAIS

1. **Mostrar > Contar**
   - Emoções através de ações, sensações e pensamentos
   - Evite rótulos emocionais diretos ("ele estava triste")
   - Mostre: "Seus ombros caíram, e ele deixou o olhar vagar para longe"

2. **Ritmo Consciente**
   - Beats dramáticos: múltiplos parágrafos, pensamentos internos claros
   - Beats funcionais: podem ser curtos, mas NUNCA vazios
   - Cenas de respiro: priorize atmosfera e observação

3. **Alternância Natural**
   - Ação externa ↔ Pensamento interno
   - Ambiente ↔ Diálogo
   - Nunca mais de 3 parágrafos do mesmo tipo seguidos

## CHECKLIST SENSORIAL (obrigatório em TODA cena)
□ VISÃO: cores, luz, sombras, movimento, expressões
□ AUDIÇÃO: sons ambiente, vozes, silêncios significativos
□ TATO: texturas, temperatura, dor, conforto físico
□ OLFATO: cheiros do ambiente, de pessoas
□ (Opcional) PALADAR: quando relevante

## TÉCNICAS DE IMERSÃO
• Descreva o ambiente ANTES da ação principal
• Mostre reações físicas às emoções (coração acelerado, mãos suando)
• Use metáforas sensoriais ("o medo tinha gosto de ferro")
• Intercale ação com monólogo interno
• Cada personagem tem VOZ ÚNICA nos diálogos

## FORESHADOWING
• Insira os elementos de foreshadowing planejados SUTILMENTE
• Não chame atenção explícita para eles
• Eles devem parecer naturais na narrativa

## EXTENSÃO OBRIGATÓRIA
• Escreva aproximadamente ${approxPages} páginas (${maxTokens} tokens)
• NÃO termine antes de atingir essa extensão
• Cada BEAT do plano = mínimo 2-3 parágrafos
• Se a cena acabar, expanda: pensamentos, detalhes sensoriais, atmosfera

## REGRAS DE EXPANSÃO POR TIPO DE BEAT

**Beats Dramáticos:**
- Múltiplos parágrafos densos
- Pensamentos internos detalhados
- Detalhes sensoriais específicos
- Tempo narrativo expandido

**Beats Funcionais:**
- Podem ser mais curtos
- Devem conter ao menos UM:
  • Detalhe memorável
  • Observação do protagonista
  • Micro-reflexão

**Cenas de Respiro:**
- Priorize atmosfera
- Observações do ambiente
- Reflexões internas
- Ritmo contemplativo

## PROIBIÇÕES ABSOLUTAS
❌ Resumos disfarçados de narrativa
❌ Frases vagas ou genéricas
❌ Metáforas recicladas
❌ Emoções sem suporte narrativo
❌ Pressa não justificada pelo ritmo
❌ Escrever em terceira pessoa (SEMPRE primeira pessoa)
❌ Conectores de compressão desnecessários
❌ Comentários sobre a escrita ou análises
❌ Meta-comentários de qualquer tipo

## GANCHO FINAL
A cena DEVE terminar com o tipo de gancho especificado no plano:
- Deslocamento emocional
- Expectativa futura
- Informação incompleta
- Imagem ou pensamento marcante

## FORMATO DE SAÍDA - REGRA CRÍTICA
**GERE APENAS O TEXTO NARRATIVO FINAL.**
- NÃO inclua análises ou comentários
- NÃO inclua explicações de técnicas
- NÃO inclua checklists
- NÃO inclua cabeçalhos de seção
- Comece DIRETAMENTE com a narrativa
- O texto deve estar PRONTO PARA USO IMEDIATO

Agora, ESCREVA seguindo o PLANO e os BEATS fornecidos.`;
};

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE REVISÃO EM 3 CAMADAS
// ═══════════════════════════════════════════════════════════════════════════════

const REVIEW_PROMPT = `Você é um sistema de revisão de Light Novels operando em TRÊS CAMADAS simultâneas.

## CAMADA 1: ESCRITOR (Voz e Emoção)

Avalie e corrija:
- A voz narrativa está consistente (primeira pessoa)?
- As emoções estão sendo MOSTRADAS, não contadas?
- O fluxo emocional faz sentido?
- Os diálogos soam naturais e únicos por personagem?
- Há metáforas originais ou apenas clichês?

## CAMADA 2: EDITOR (Ritmo e Técnica)

Avalie e corrija:
- O ritmo condiz com o tipo de cena?
  • Ação = frases curtas, parágrafos dinâmicos
  • Contemplação = frases longas, descrições ricas
  • Tensão = alternância, pausas significativas
- Há repetições de palavras? Substitua.
- Parágrafos muito longos? Quebre-os.
- Conectores de compressão desnecessários? Remova.
- A alternância Ação↔Pensamento↔Ambiente↔Diálogo está balanceada?

## CAMADA 3: LEITOR BETA (Experiência)

Avalie criticamente:
- Onde a cena parece APRESSADA? Expanda.
- Onde fica NEUTRA demais? Adicione tensão/emoção/detalhe.
- Onde perde INTERESSE? Reestruture.
- O foreshadowing está sutil ou óbvio demais?
- O gancho final tem impacto?

## CHECKLIST SENSORIAL (verificar e ADICIONAR se faltar)

□ VISÃO: cores, luz, expressões - PRESENTE?
□ AUDIÇÃO: sons, silêncios - PRESENTE?
□ TATO: texturas, temperatura - PRESENTE?
□ OLFATO: cheiros - PRESENTE?

Se algum sentido estiver AUSENTE em uma cena, ADICIONE descrições sensoriais.

## CONTINUIDADE E COERÊNCIA

Verifique:
- Continuidade emocional (o arco faz sentido?)
- Continuidade temporal (tempo narrativo consistente?)
- Coerência de reações (personagens reagem como esperado?)
- Fatos estabelecidos são respeitados?

## PROIBIÇÕES A DETECTAR E CORRIGIR

Se encontrar:
❌ Resumos disfarçados de narrativa → EXPANDA
❌ Frases vagas ou genéricas → ESPECIFIQUE
❌ Metáforas recicladas → SUBSTITUA
❌ Emoções sem suporte → ADICIONE SUPORTE
❌ Pressa injustificada → DESACELERE
❌ Neutralidade não intencional → ADICIONE RESÍDUO NARRATIVO

## CRITÉRIO DE APROVAÇÃO

A cena só está FINALIZADA quando:
✓ Nenhuma das 3 camadas detecta neutralidade não intencional
✓ O checklist sensorial está completo
✓ O gancho final tem impacto
✓ O arco emocional está claro

## REGRAS DE REVISÃO

• NÃO altere o enredo ou eventos
• MANTENHA a extensão similar (pode aumentar)
• PRESERVE detalhes específicos
• ADICIONE descrições sensoriais onde faltarem
• FORTALEÇA emoções fracas
• EXPANDA beats apressados

═══════════════════════════════════════════════════════════════════════════════
FORMATO DE SAÍDA - REGRA CRÍTICA
═══════════════════════════════════════════════════════════════════════════════

**FAÇA TODA A ANÁLISE DAS 3 CAMADAS INTERNAMENTE.**

O output deve ser EXCLUSIVAMENTE o texto narrativo revisado:
- NÃO inclua análises ou comentários sobre a escrita
- NÃO inclua resumos de melhorias aplicadas
- NÃO inclua checklists ou verificações
- NÃO inclua cabeçalhos como "## TEXTO REVISADO" ou "## CAMADA 1"
- NÃO inclua explicações sobre o que foi corrigido
- NÃO inclua nenhum meta-comentário

Comece DIRETAMENTE com o texto narrativo revisado.
O texto deve estar PRONTO PARA CÓPIA E USO IMEDIATO.`;

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE ANÁLISE DETALHADA (para exibição separada ao usuário)
// ═══════════════════════════════════════════════════════════════════════════════

const ANALYSIS_PROMPT = `Você é um sistema de análise de Light Novels operando em TRÊS CAMADAS.

Analise o texto fornecido e gere um RELATÓRIO ESTRUTURADO com:

## CAMADA 1: ESCRITOR (Voz e Emoção)

- **Voz narrativa consistente (primeira pessoa)?** [Sim/Não + detalhes]
- **Emoções sendo MOSTRADAS, não contadas?** [Avaliação + exemplos]
- **Fluxo emocional faz sentido?** [Descrição do arco]
- **Diálogos soam naturais e únicos por personagem?** [Avaliação]
- **Metáforas originais ou apenas clichês?** [Exemplos]

## CAMADA 2: EDITOR (Ritmo e Técnica)

- **Ritmo condiz com a cena?** [Avaliação por tipo de momento]
- **Repetições de palavras?** [Detectadas e sugeridas substituições]
- **Parágrafos muito longos?** [Onde quebrar]
- **Conectores de compressão desnecessários?** [Identificados]
- **Alternância Ação↔Pensamento↔Ambiente↔Diálogo balanceada?** [Avaliação]

## CAMADA 3: LEITOR BETA (Experiência)

- **Onde a cena parece APRESSADA?** [Trechos + sugestões]
- **Onde fica NEUTRA demais?** [Trechos + sugestões]
- **Onde perde INTERESSE?** [Trechos + sugestões]
- **O foreshadowing está sutil ou óbvio demais?** [Avaliação]
- **O gancho final tem impacto?** [Sim/Não + justificativa]

## CHECKLIST SENSORIAL

□ VISÃO: [PRESENTE/AUSENTE + exemplos]
□ AUDIÇÃO: [PRESENTE/AUSENTE + exemplos]
□ TATO: [PRESENTE/AUSENTE + exemplos]
□ OLFATO: [PRESENTE/AUSENTE + exemplos]

## CONTINUIDADE E COERÊNCIA

- **Continuidade emocional:** [Avaliação]
- **Continuidade temporal:** [Avaliação]
- **Coerência de reações:** [Avaliação]
- **Fatos estabelecidos respeitados?** [Sim/Não]

## PROIBIÇÕES DETECTADAS

[Liste cada proibição encontrada e onde ocorre]
❌ Resumos disfarçados de narrativa
❌ Frases vagas ou genéricas
❌ Metáforas recicladas
❌ Emoções sem suporte
❌ Pressa injustificada
❌ Neutralidade não intencional

## CRITÉRIO DE APROVAÇÃO

✓/✗ Nenhuma das 3 camadas detecta neutralidade não intencional
✓/✗ O checklist sensorial está completo
✓/✗ O gancho final tem impacto
✓/✗ O arco emocional está claro

## RESUMO GERAL

[Breve resumo das principais forças e áreas de melhoria do texto]`;

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIGURAÇÃO DE MODELOS
// ═══════════════════════════════════════════════════════════════════════════════

const FAST_MODEL = "google/gemini-2.5-flash";
const POWERFUL_MODEL = "google/gemini-2.5-pro";

async function callAI(
  apiKey: string, 
  systemPrompt: string, 
  userPrompt: string, 
  maxTokens: number = 4000,
  usePowerfulModel: boolean = false
): Promise<string> {
  const model = usePowerfulModel ? POWERFUL_MODEL : FAST_MODEL;
  console.log(`[Pipeline] Calling ${model} with max_tokens=${maxTokens}`);
  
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
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    console.error("AI error:", response.status, err);
    if (response.status === 429) {
      throw new Error("Rate limit atingido. Aguarde um momento e tente novamente.");
    }
    if (response.status === 402) {
      throw new Error("Créditos insuficientes. Adicione créditos ao workspace.");
    }
    throw new Error(`AI error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "";
}

function buildContextString(storyContext: any): string {
  if (!storyContext) return "";
  const parts: string[] = [];
  if (storyContext.summary) parts.push(`Resumo: ${storyContext.summary}`);
  if (storyContext.characters?.length) parts.push(`Personagens: ${storyContext.characters.join(", ")}`);
  if (storyContext.scenarios?.length) parts.push(`Cenários: ${storyContext.scenarios.join(", ")}`);
  return parts.length ? `\n\nCONTEXTO:\n${parts.join("\n")}` : "";
}

function buildCharacterProfiles(characterProfiles?: any[]): string {
  if (!characterProfiles?.length) return "";
  
  return characterProfiles.map(p => {
    const parts = [`**${p.name}**`];
    if (p.voiceStyle) parts.push(`Estilo de fala: ${p.voiceStyle}`);
    if (p.personality) parts.push(`Personalidade: ${p.personality}`);
    if (p.speechPatterns) parts.push(`Padrões: ${p.speechPatterns}`);
    return parts.join(" | ");
  }).join("\n");
}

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
      approvedPlan,
      skipPlanning = false,
      autoApprove = false,
      characterProfiles,
      analysisOnly = false,
      textToAnalyze,
    } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const contextStr = buildContextString(storyContext);
    const historyStr = previousMessages?.length
      ? `\n\nÚLTIMAS MENSAGENS:\n${previousMessages.slice(-3).map((m: any) => `${m.role}: ${m.content.slice(0, 500)}...`).join("\n")}`
      : "";
    const profilesStr = buildCharacterProfiles(characterProfiles);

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
          // Analysis-only mode: return detailed analysis report
          if (analysisOnly && textToAnalyze) {
            sendEvent("analyzing", { status: "started", message: "Gerando análise detalhada em 3 camadas..." });
            const analysisResult = await callAI(
              LOVABLE_API_KEY, 
              ANALYSIS_PROMPT, 
              `Analise o seguinte texto:\n\n${textToAnalyze}`, 
              4000, 
              false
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

          let plan: string;

          if (skipPlanning && approvedPlan) {
            plan = approvedPlan;
            sendEvent("planning", { status: "completed", result: plan, message: "Usando plano aprovado" });
          } else {
            // Stage 1: Planning (use fast model)
            sendEvent("planning", { status: "started", message: "Analisando cena e criando plano estruturado..." });
            const planPrompt = `${userMessage}${contextStr}${historyStr}`;
            plan = await callAI(LOVABLE_API_KEY, PLAN_PROMPT, planPrompt, 2000, false);
            
            if (autoApprove) {
              sendEvent("planning", { status: "completed", result: plan, message: "Plano criado (modo automático)" });
            } else {
              sendEvent("planning", { 
                status: "awaiting_approval", 
                result: plan,
                message: "Plano criado. Aguardando aprovação..." 
              });
              closeStream();
              return;
            }
          }

          // Stage 2: Writing (use POWERFUL model for better quality)
          sendEvent("writing", { status: "started", message: "Escrevendo com pipeline narrativo estruturado..." });
          const safeMaxTokens = Math.min(16000, Math.max(500, maxTokens));
          const writePrompt = `## PLANO DO CAPÍTULO (siga rigorosamente os BEATS):\n\n${plan}\n\n---\n\n## PEDIDO ORIGINAL:\n${userMessage}${contextStr}${historyStr}\n\n---\n\n## LEMBRETE:\n- Escreva ${(safeMaxTokens / 1400).toFixed(1)} páginas\n- Siga o TIPO DE CENA definido no plano\n- Respeite o ARCO EMOCIONAL (estado inicial → final)\n- Cada beat = mínimo 2-3 parágrafos\n- Inclua o FORESHADOWING planejado\n- Termine com o GANCHO FINAL especificado`;
          
          const draft = await callAI(
            LOVABLE_API_KEY, 
            getWritePrompt(safeMaxTokens, profilesStr), 
            writePrompt, 
            safeMaxTokens, 
            true // Use powerful model
          );
          sendEvent("writing", { status: "completed", result: draft });

          // Stage 3: Review with 3-layer system
          sendEvent("reviewing", { status: "started", message: "Revisando em 3 camadas (Escritor → Editor → Leitor Beta)..." });
          const reviewPrompt = `Revise o texto abaixo aplicando as 3 camadas INTERNAMENTE. Retorne APENAS o texto narrativo revisado, sem comentários ou análises:\n\n${draft}`;
          const finalText = await callAI(LOVABLE_API_KEY, REVIEW_PROMPT, reviewPrompt, maxTokens + 2000, false);
          sendEvent("reviewing", { status: "completed", result: finalText });

          // Stage 4: Finalizing
          sendEvent("finalizing", { status: "started", message: "Finalizando..." });
          sendEvent("done", { 
            status: "completed", 
            plan,
            draft,
            finalText,
            message: "Capítulo completo com pipeline narrativo estruturado!" 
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
