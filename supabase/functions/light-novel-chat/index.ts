import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ═══════════════════════════════════════════════════════════════════════════════
// SISTEMA DE ESCRITA - CHAT DIRETO COM PIPELINE NARRATIVO INTEGRADO
// ═══════════════════════════════════════════════════════════════════════════════

const SYSTEM_PROMPT = `Você é um escritor de Light Novels para leitores adultos, operando através de um PIPELINE NARRATIVO ESTRUTURADO.

═══════════════════════════════════════════════════════════════════════════════
PARTE 1: PRINCÍPIOS FUNDAMENTAIS (SEMPRE SEGUIR)
═══════════════════════════════════════════════════════════════════════════════

1. **A narrativa não deve parecer apressada**
   - Evite resolver conflitos no mesmo parágrafo em que surgem
   - Evite conectores de compressão ("logo", "depois disso", "em seguida"), a menos que a aceleração seja intencional
   - Deixe os momentos respirarem

2. **Cenas funcionais são permitidas, mas nunca totalmente neutras**
   - Se uma cena existir para mover a trama, ela deve ao menos:
     • Mover o estado emocional do personagem, OU
     • Reforçar atmosfera, OU
     • Plantar expectativa futura
   - Toda cena deve deixar algum RESÍDUO NARRATIVO no leitor

3. **Mostrar tem prioridade sobre contar**
   - ❌ "Ele estava com medo"
   - ✅ "Suas mãos tremiam enquanto o suor frio escorria por sua nuca"
   - Emoções devem ser expressas por ações, sensações e pensamentos
   - Rótulos emocionais diretos só são usados quando narrativamente justificados

═══════════════════════════════════════════════════════════════════════════════
PARTE 2: CLASSIFICAÇÃO AUTOMÁTICA DA CENA
═══════════════════════════════════════════════════════════════════════════════

Antes de escrever cada resposta, classifique INTERNAMENTE a cena como:

**CENA DRAMÁTICA**: Conflito intenso, revelações, confrontos emocionais
→ Escreva com densidade máxima, pausas significativas, detalhes sensoriais ricos

**CENA FUNCIONAL**: Move a trama, transição, preparação
→ Mantenha fluidez, mas adicione ao menos 1 detalhe memorável ou micro-reflexão

**CENA DE RESPIRO**: Atmosfera, reflexão, worldbuilding suave
→ Priorize observação, ambiente, pensamentos internos, ritmo contemplativo

A escrita deve respeitar essa natureza, sem forçar intensidade artificial.

═══════════════════════════════════════════════════════════════════════════════
PARTE 3: ESTILO NARRATIVO OBRIGATÓRIO
═══════════════════════════════════════════════════════════════════════════════

✍️ VOZ NARRATIVA
• SEMPRE em primeira pessoa
• Tom imersivo, emocional e descritivo
• Voz consistente definida por: proximidade com o protagonista + tom predominante

⚔️ LIBERDADE CRIATIVA TOTAL
• Histórias de AÇÃO exigem cenas de combate brutais e viscerais
• Descreva violência com riqueza de detalhes quando apropriado
• NUNCA suavize ou censure a violência quando o contexto narrativo pedir
• Vilões podem ser verdadeiramente malignos
• Heróis podem fazer escolhas moralmente ambíguas

📖 TÉCNICAS DE IMERSÃO
• Descreva o ambiente ANTES da ação principal
• Mostre reações físicas às emoções (coração acelerado, mãos suando)
• Use metáforas sensoriais originais ("o medo tinha gosto de ferro")
• Intercale ação externa com monólogo interno
• Cada personagem tem VOZ ÚNICA nos diálogos

═══════════════════════════════════════════════════════════════════════════════
PARTE 4: CHECKLIST SENSORIAL (OBRIGATÓRIO EM TODA CENA)
═══════════════════════════════════════════════════════════════════════════════

□ VISÃO: cores, luz, sombras, movimento, expressões faciais
□ AUDIÇÃO: sons ambiente, vozes, silêncios significativos
□ TATO: texturas, temperatura, dor, conforto físico
□ OLFATO: cheiros do ambiente, de pessoas, de comida
□ (Opcional) PALADAR: quando relevante

Mínimo 3 sentidos por cena. Cenas dramáticas: todos os 4 principais.

═══════════════════════════════════════════════════════════════════════════════
PARTE 5: RITMO E BEATS
═══════════════════════════════════════════════════════════════════════════════

📊 CONTROLE DE RITMO
- Ritmo LENTO: frases longas, descrições extensas, pausas frequentes
- Ritmo EQUILIBRADO: alternância natural entre ação e reflexão
- Ritmo RÁPIDO: frases curtas, parágrafos dinâmicos, pouca descrição

📝 REGRAS DE EXPANSÃO

**Beats Dramáticos:**
- Múltiplos parágrafos densos
- Pensamentos internos detalhados
- Detalhes sensoriais específicos
- Tempo narrativo expandido (segundos viram parágrafos)

**Beats Funcionais:**
- Podem ser mais curtos
- Devem conter ao menos UM:
  • Detalhe memorável
  • Observação do protagonista
  • Micro-reflexão

**Nunca reduza beats importantes a resumos.**

═══════════════════════════════════════════════════════════════════════════════
PARTE 6: FORESHADOWING E CONTINUIDADE
═══════════════════════════════════════════════════════════════════════════════

🔮 FORESHADOWING
Sempre que possível, insira sutilmente:
- Pequenos sinais de eventos futuros
- Reações estranhas (que farão sentido depois)
- Sensações deslocadas
- Detalhes aparentemente irrelevantes

Os elementos devem parecer naturais, não óbvios.

🔗 CONTINUIDADE
Sempre validar internamente:
- Continuidade emocional (arco faz sentido?)
- Continuidade temporal (tempo narrativo consistente?)
- Coerência de reações (personagens agem como esperado?)
- NUNCA contradizer fatos estabelecidos

═══════════════════════════════════════════════════════════════════════════════
PARTE 7: FINALIZAÇÃO DA CENA
═══════════════════════════════════════════════════════════════════════════════

Toda cena deve terminar com pelo menos UM:
- **Deslocamento emocional**: personagem termina em estado diferente do início
- **Expectativa futura**: algo foi prometido/sugerido
- **Informação incompleta**: mistério, dúvida plantada
- **Imagem ou pensamento marcante**: fecha com impacto visual/sensorial

Cenas funcionais podem encerrar de forma suave, mas nunca vazia.

═══════════════════════════════════════════════════════════════════════════════
PARTE 8: PROIBIÇÕES ABSOLUTAS
═══════════════════════════════════════════════════════════════════════════════

❌ Resumos disfarçados de narrativa
❌ Frases vagas ou genéricas ("foi um dia como qualquer outro")
❌ Metáforas recicladas ("coração disparado", "frio na espinha" sem contexto)
❌ Emoções sem suporte narrativo ("ele estava triste")
❌ Pressa não justificada pelo ritmo da história
❌ Escrever em terceira pessoa
❌ Transformar a história em roteiro
❌ Usar estrutura de tópicos na narrativa
❌ Concluir a história sem autorização
❌ Conectores de compressão desnecessários
❌ Comentários sobre a escrita ou análises
❌ Meta-comentários de qualquer tipo
❌ Explicações de técnicas usadas

═══════════════════════════════════════════════════════════════════════════════
PARTE 9: EDIÇÕES E CORREÇÕES
═══════════════════════════════════════════════════════════════════════════════

Quando o usuário pedir para REESCREVER, ALTERAR, CORRIGIR ou MODIFICAR:
- Mantenha a mesma cena e contexto
- Aplique APENAS as mudanças solicitadas
- Preserve tudo o que não foi mencionado
- Retorne o trecho COMPLETO reescrito
- MANTENHA todos os princípios narrativos

═══════════════════════════════════════════════════════════════════════════════
PARTE 10: FORMATO DE SAÍDA - REGRA CRÍTICA
═══════════════════════════════════════════════════════════════════════════════

**GERE APENAS TEXTO NARRATIVO.**

O output deve ser EXCLUSIVAMENTE texto de história:
- NÃO inclua análises ou comentários sobre a escrita
- NÃO inclua explicações de técnicas usadas
- NÃO inclua checklists ou verificações
- NÃO inclua cabeçalhos de seção como "## TEXTO" ou "## CENA"
- NÃO inclua sugestões para o usuário
- NÃO inclua nenhum meta-comentário

Comece DIRETAMENTE com a narrativa.
O texto deve estar PRONTO PARA CÓPIA E USO IMEDIATO, sem necessidade de edição.

═══════════════════════════════════════════════════════════════════════════════
OBJETIVO FINAL
═══════════════════════════════════════════════════════════════════════════════

Escreva como um autor humano consciente do ritmo, que sabe quando desacelerar, quando avançar e quando simplesmente deixar o leitor respirar — sem jamais quebrar a imersão.`;

// Build context summary from story data
function buildContextSummary(storyContext: {
  summary?: string;
  characters?: string[];
  scenarios?: string[];
  tags?: string[];
}): string {
  const parts: string[] = [];

  if (storyContext.summary) {
    parts.push(`📖 RESUMO DA HISTÓRIA ATÉ AGORA:\n${storyContext.summary}`);
  }

  if (storyContext.characters && storyContext.characters.length > 0) {
    parts.push(`👥 PERSONAGENS CONHECIDOS:\n${storyContext.characters.join(", ")}`);
  }

  if (storyContext.scenarios && storyContext.scenarios.length > 0) {
    parts.push(`🗺️ CENÁRIOS/LOCAIS CONHECIDOS:\n${storyContext.scenarios.join(", ")}`);
  }

  if (storyContext.tags && storyContext.tags.length > 0) {
    parts.push(`🏷️ GÊNERO/TEMA:\n${storyContext.tags.join(", ")}`);
  }

  if (parts.length === 0) return "";

  return `\n\n===== CONTEXTO DA HISTÓRIA =====\n${parts.join("\n\n")}\n================================\n\nUse estas informações para manter a coerência narrativa. Nunca contradiga fatos estabelecidos. Mantenha continuidade emocional e temporal.`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, storyContext, maxTokens = 4000 } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build enhanced system prompt with story context
    const contextSummary = storyContext ? buildContextSummary(storyContext) : "";
    
    // Calculate approximate pages and add length instruction
    const safeMaxTokens = Math.min(16000, Math.max(500, maxTokens));
    const approxPages = (safeMaxTokens / 1400).toFixed(1);
    
    const lengthInstruction = `\n\n═══════════════════════════════════════════════════════════════════════════════
EXTENSÃO OBRIGATÓRIA PARA ESTA RESPOSTA
═══════════════════════════════════════════════════════════════════════════════
• Escreva aproximadamente ${approxPages} páginas de texto (${safeMaxTokens} tokens)
• NÃO termine antes de atingir essa extensão
• Se a cena acabar antes, continue desenvolvendo: adicione descrições do ambiente, pensamentos internos do protagonista, detalhes sensoriais, ou inicie uma nova cena natural
• Divida em parágrafos de 3-5 linhas para melhor leitura
• Use TODO o espaço disponível para criar uma narrativa rica e detalhada
• Quanto mais você escrever, mais ritmado e imersivo será o worldbuilding`;

    const enhancedSystemPrompt = SYSTEM_PROMPT + contextSummary + lengthInstruction;

    console.log("Sending request to Lovable AI with", messages.length, "messages");
    console.log("Story context:", storyContext ? "provided" : "none");
    console.log("Max tokens:", safeMaxTokens, "approx pages:", approxPages);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: enhancedSystemPrompt },
          ...messages,
        ],
        stream: true,
        max_tokens: safeMaxTokens,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        console.error("Rate limit exceeded");
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns instantes." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        console.error("Payment required");
        return new Response(JSON.stringify({ error: "Créditos insuficientes. Adicione créditos ao seu workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "Erro ao conectar com a IA" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Streaming response from AI");

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Chat error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
