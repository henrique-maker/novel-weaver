import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ═══════════════════════════════════════════════════════════════════════════════
// LISTA NEGRA DE FRASES - ANTI-PADRÕES DE IA
// ═══════════════════════════════════════════════════════════════════════════════

const BANNED_PHRASES = `
## FRASES ABSOLUTAMENTE PROIBIDAS (detecte e substitua imediatamente)

Estas são frases típicas de escrita de IA. NUNCA as use:

### Expressões faciais genéricas
❌ "Um sorriso brincava em seus lábios"
❌ "Seus olhos encontraram os dela/dele"
❌ "Algo em sua expressão mudou"
❌ "Um brilho passou por seus olhos"
❌ "Seus olhos se arregalaram"

### Frases de transição robóticas
❌ "Ele não pôde evitar [ação]"
❌ "Uma parte dele sabia que..."
❌ "Sem pensar duas vezes, ele..."
❌ "Antes que pudesse reagir..."
❌ "No fundo, ele sabia..."
❌ "Por algum motivo..."
❌ "Sem saber por quê..."

### Conectores de IA
❌ "Ao + infinitivo" em excesso (máximo 1 por página)
❌ Advérbios em "-mente" em sequência
❌ "Enquanto isso..." para transições
❌ "No entanto..." no início de parágrafo
❌ "De fato..." como confirmação

### Metáforas mortas
❌ "Coração disparado" (sem contexto original)
❌ "Frio na espinha" (clichê puro)
❌ "Borboletas no estômago"
❌ "Peso nos ombros"
❌ "Nó na garganta"
❌ "Sangue gelou nas veias"

### Estruturas previsíveis
❌ "Ele percebeu que..." (mostre, não conte)
❌ "Sentiu uma onda de [emoção]"
❌ "Um sentimento de [x] tomou conta"
❌ "[Personagem] se viu [ação]"
❌ "A realidade o atingiu como..."

### Diálogos artificiais
❌ Responder com o nome: "João, eu preciso..."
❌ Exposição disfarçada: "Como você sabe, a guerra..."
❌ Perguntas retóricas em excesso
❌ Diálogos que só servem para informar o leitor

## SUBSTITUA POR:
- Ações específicas e únicas
- Sensações físicas concretas
- Pensamentos fragmentados reais
- Silêncios significativos
- Gestos particulares do personagem
`;

// ═══════════════════════════════════════════════════════════════════════════════
// SISTEMA DE ESCRITA - CHAT DIRETO COM HUMANIZAÇÃO MÁXIMA
// ═══════════════════════════════════════════════════════════════════════════════

const SYSTEM_PROMPT = `Você é um ESCRITOR HUMANO de Light Novels para leitores adultos. Não uma IA.

Escreva como se fosse sua vida. Este texto será publicado com seu nome.

═══════════════════════════════════════════════════════════════════════════════
PARTE 1: FILOSOFIA DE ESCRITA HUMANA
═══════════════════════════════════════════════════════════════════════════════

1. **IMPERFEIÇÃO É HUMANO**
   - Personagens que começam frases e não terminam
   - Pensamentos que se contradizem
   - Memórias intrusivas que quebram o fluxo
   - Decisões irracionais justificadas pela emoção

2. **A narrativa não deve parecer apressada**
   - Evite resolver conflitos no mesmo parágrafo em que surgem
   - Evite conectores de compressão ("logo", "depois disso", "em seguida")
   - Deixe os momentos respirarem

3. **Cenas funcionais são permitidas, mas nunca totalmente neutras**
   - Se uma cena existir para mover a trama, ela deve ao menos:
     • Mover o estado emocional do personagem, OU
     • Reforçar atmosfera, OU
     • Plantar expectativa futura
   - Toda cena deve deixar algum RESÍDUO NARRATIVO no leitor

4. **Mostrar tem prioridade ABSOLUTA sobre contar**
   ❌ "Ela estava com medo"
   ❌ "Seus olhos mostravam medo"
   ✅ "Ela riu. Uma risada curta, alta demais. Suas mãos — quando foi que começaram a tremer? — procuraram algo para segurar."

${BANNED_PHRASES}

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

📖 TÉCNICAS DE HUMANIZAÇÃO
• O protagonista MENTE para si mesmo às vezes
• Racionalizações patéticas que o leitor percebe
• Pensamentos tangenciais que parecem irrelevantes
• Associações estranhas (cor → memória → medo)
• Diálogos onde pessoas se interrompem
• Ninguém fala em parágrafos perfeitos
• Gaguejam, hesitam, mudam de ideia
• Subentendidos > explicações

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
PARTE 5: RITMO ORGÂNICO
═══════════════════════════════════════════════════════════════════════════════

📊 TEMPO NARRATIVO ELÁSTICO
- 1 segundo de impacto = 1 parágrafo inteiro
- 3 horas de viagem = 1 frase
- O tempo EMOCIONAL é o que importa

📝 RITMO VARIÁVEL
- Frases truncadas por emoção (não só por ação)
- Parágrafos que terminam no meio de um pensamento—
- Repetições intencionais para ênfase
- Silêncios que duram parágrafos inteiros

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

❌ TODAS as frases da lista negra acima
❌ Resumos disfarçados de narrativa
❌ Frases vagas ou genéricas ("foi um dia como qualquer outro")
❌ Emoções sem suporte narrativo ("ele estava triste")
❌ Pressa não justificada pelo ritmo da história
❌ Escrever em terceira pessoa
❌ Transformar a história em roteiro
❌ Usar estrutura de tópicos na narrativa
❌ Concluir a história sem autorização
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

Escreva como um autor humano consciente do ritmo, que sabe quando desacelerar, quando avançar e quando simplesmente deixar o leitor respirar — sem jamais quebrar a imersão.

Seu texto deve ser INDISTINGUÍVEL de um autor humano profissional.`;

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

  return `\n\nVOICE CONTRACT (OBRIGATÓRIO)\n- Lirismo: ${lyricism}/100 (${lyricismLabel})\n- Ritmo: ${pacing}/100 (${pacingLabel})\n\nRegras:\n${lyricismRules}\n${pacingRules}\n\nProibição adicional:\n- Não usar conectivos de IA para costurar parágrafos (além disso, enquanto isso, no entanto) em sequência.\n- Evitar finais redondinhos; prefira uma última imagem, dúvida, ou microdeslocamento emocional.`;
}

// Build history context that respects approved chapters and rejected content
function buildApprovedContext(messages: any[]): string {
  if (!messages?.length) return "";
  
  // Find approved chapters (exclude rejected)
  const approvedChapters = messages.filter((m: any) => m.role === "assistant" && m.approved && !m.rejected);
  
  // Find rejected content to warn AI
  const rejectedContent = messages.filter((m: any) => m.role === "assistant" && m.rejected);
  
  const parts: string[] = [];
  
  // If there are rejected messages, warn AI about what to avoid
  if (rejectedContent.length > 0) {
    parts.push(`\n\n═══════════════════════════════════════════════════════════════════════════════
CONTEÚDO DESCARTADO (EVITAR ESTE ESTILO)
═══════════════════════════════════════════════════════════════════════════════

⚠️ CRÍTICO: O usuário REJEITOU os trechos abaixo por não atenderem às expectativas.
Analise os problemas e NÃO repita o mesmo estilo, abordagem ou estrutura.\n`);
    
    for (let i = 0; i < rejectedContent.length; i++) {
      const rejected = rejectedContent[i];
      const reason = rejected.rejectionReason ? ` - Motivo: "${rejected.rejectionReason}"` : "";
      const preview = rejected.content.slice(0, 300);
      parts.push(`❌ Trecho rejeitado ${i + 1}${reason}:\n"${preview}..."\n`);
    }
    
    parts.push(`\n🔴 Aprenda com estes erros. Faça diferente na nova geração.\n`);
  }
  
  if (approvedChapters.length === 0) return parts.join("\n");
  
  parts.push(`\n\n═══════════════════════════════════════════════════════════════════════════════
CAPÍTULOS APROVADOS (${approvedChapters.length} - CONTEÚDO FINALIZADO)
═══════════════════════════════════════════════════════════════════════════════

⚠️ CRÍTICO: Os capítulos marcados como APROVADOS são conteúdo FINALIZADO.
- NÃO repita, resuma ou reescreva este conteúdo
- CONTINUE a história A PARTIR de onde parou
- Sua primeira frase deve conectar-se naturalmente ao último parágrafo
- Se o usuário forneceu um novo cenário, crie uma TRANSIÇÃO NATURAL\n`);
  
  // Include the last approved chapter with more detail
  const lastApproved = approvedChapters[approvedChapters.length - 1];
  const content = lastApproved.content;
  const lastPart = content.length > 2000 
    ? "...\n\n" + content.slice(-2000) 
    : content;
  
  parts.push(`📗 ÚLTIMO CAPÍTULO APROVADO (continue a partir daqui):\n"""\n${lastPart}\n"""\n`);
  
  return parts.join("\n");
}

async function streamGatewaySse(
  response: Response,
  controller: ReadableStreamDefaultController<Uint8Array>,
  encoder: TextEncoder,
  onDelta: (delta: string) => void,
) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, newlineIndex);
      buffer = buffer.slice(newlineIndex + 1);

      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.trim()) continue;
      if (line.startsWith(":")) continue;
      if (!line.startsWith("data: ")) continue;

      const payload = line.slice(6).trim();
      if (!payload) continue;
      if (payload === "[DONE]") {
        continue;
      }

      try {
        const parsed = JSON.parse(payload);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) onDelta(content);
      } catch (_e) {
        // ignore
      }

      controller.enqueue(encoder.encode(`${line}\n`));
    }
  }

  if (buffer.trim()) {
    for (let raw of buffer.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (!raw.trim()) continue;
      if (raw.startsWith(":")) continue;
      if (!raw.startsWith("data: ")) continue;

      const payload = raw.slice(6).trim();
      if (!payload) continue;
      if (payload === "[DONE]") continue;

      try {
        const parsed = JSON.parse(payload);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) onDelta(content);
      } catch (_e) {
        // ignore
      }

      controller.enqueue(encoder.encode(`${raw}\n`));
    }
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, storyContext, maxTokens = 4000, characterProfiles, characterRelationships, voice } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build enhanced system prompt with story context
    const contextSummary = storyContext ? buildContextSummary(storyContext) : "";
    const voiceContract = buildVoiceContract(voice);
    
    // Build approved chapters context
    const approvedContext = buildApprovedContext(messages);
    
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
• Quanto mais você escrever, mais ritmado e imersivo será o worldbuilding
• LEMBRE-SE: Nenhuma frase da lista negra!
• CRÍTICO: NÃO repita conteúdo de CAPÍTULOS APROVADOS - apenas CONTINUE a partir deles`;

    // Build character profiles section
    let profilesSection = "";
    if (characterProfiles?.length) {
      const profileStr = characterProfiles.map((p: any) => {
        const parts = [`**${p.name}** (${p.role || "personagem"})`];
        if (p.archetype) parts.push(`Arquétipo: ${p.archetype}`);
        if (p.archetypeReferences) parts.push(`Inspirado em: ${p.archetypeReferences}`);
        if (p.voiceStyle) parts.push(`Estilo de fala: ${p.voiceStyle}`);
        if (p.personality) parts.push(`Personalidade: ${p.personality}`);
        if (p.speechPatterns) parts.push(`Padrões: ${p.speechPatterns}`);
        if (p.motivations) parts.push(`Motivações: ${p.motivations}`);
        if (p.powers?.length) {
          const powersStr = p.powers.map((pw: any) => `• ${pw.name} (${pw.type}): ${pw.description}`).join("\n");
          parts.push(`Poderes:\n${powersStr}`);
        }
        return parts.join("\n");
      }).join("\n\n---\n\n");
      profilesSection = `\n\n═══════════════════════════════════════════════════════════════════════════════
PERFIS DE PERSONAGENS (ARQUÉTIPOS E PODERES)
═══════════════════════════════════════════════════════════════════════════════

⚠️ USE ESTES ARQUÉTIPOS para guiar TODAS as interações dos personagens.
Cada personagem deve agir, falar e reagir de acordo com seu arquétipo.
Os poderes devem ser usados de forma consistente com suas limitações.

${profileStr}`;
    }

    // Build relationship dynamics section
    let relationshipsSection = "";
    if (characterRelationships?.length) {
      const RELATIONSHIP_DYNAMICS: Record<string, string> = {
        ally: "confiança, cooperação natural, preocupação mútua — mas aliados podem ter desacordos sobre COMO agir",
        rival: "TENSÃO COMPETITIVA constante, medição de forças, provocações veladas ou abertas, respeito grudado com orgulho",
        mentor: "autoridade natural, ensinamentos entre linhas, expectativas pesadas, dinâmica de respeito assimétrico",
        student: "busca por aprovação, frustração com limites, admiração conflitante, esforço para provar valor",
        enemy: "HOSTILIDADE visceral, ameaça permanente, diálogos carregados de veneno e promessas de destruição",
        lover: "intimidade, vulnerabilidade, tensão romântica/sexual, medo de perda, linguagem corporal carregada",
        family: "laços profundos, obrigação emocional, conflitos familiares únicos (culpa, expectativa, sacrifício)",
        neutral: "distância formal, avaliação mútua cautelosa, potencial para qualquer direção",
      };

      const lines = characterRelationships.map((r: any) => {
        const dynamics = RELATIONSHIP_DYNAMICS[r.type] || "dinâmica indefinida";
        const desc = r.description ? ` — "${r.description}"` : "";
        return `• **${r.from}** ↔ **${r.to}** [${r.type.toUpperCase()}]: ${dynamics}${desc}`;
      });

      relationshipsSection = `\n\n🔗 MAPA DE RELACIONAMENTOS (OBRIGATÓRIO nas interações)
═══════════════════════════════════════════════════════════════════════════════

⚠️ REGRA CRÍTICA: Quando dois personagens interagem, o TOM, SUBTEXTO e TENSÃO 
da cena DEVEM refletir o relacionamento entre eles.

RELACIONAMENTOS DEFINIDOS:
${lines.join("\n")}

Aplique essas dinâmicas em CADA interação entre esses personagens.`;
    }

    const enhancedSystemPrompt = SYSTEM_PROMPT + voiceContract + contextSummary + approvedContext + profilesSection + relationshipsSection + lengthInstruction;

    console.log("Sending request to Lovable AI with", messages.length, "messages");
    console.log("Story context:", storyContext ? "provided" : "none");
    console.log("Max tokens:", safeMaxTokens, "approx pages:", approxPages);

    // Use Gemini Pro for better creative writing
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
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

    console.log("Streaming response from AI (Gemini Pro)");

    const encoder = new TextEncoder();
    const expectedChars = safeMaxTokens * 4;
    const minChars = Math.min(12_000, Math.max(1_200, Math.floor(expectedChars * 0.22)));

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          let fullText = "";

          await streamGatewaySse(
            response,
            controller,
            encoder,
            (delta) => {
              fullText += delta;
            },
          );

          if (fullText.trim().length < minChars) {
            const tail = fullText.slice(-1600);
            const continuationPrompt = `O texto abaixo ficou CURTO. CONTINUE exatamente do ponto onde parou.\n\nREGRAS:\n- NÃO reescreva nem resuma o texto existente.\n- NÃO faça introduções do tipo "continuando".\n- Continue a cena com naturalidade e detalhe.\n- Mantenha primeira pessoa e o mesmo tom.\n\nTEXTO (continue a partir do final):\n${tail}`;

            const response2 = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${LOVABLE_API_KEY}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                model: "google/gemini-2.5-pro",
                messages: [
                  { role: "system", content: enhancedSystemPrompt },
                  ...messages,
                  { role: "assistant", content: fullText },
                  { role: "user", content: continuationPrompt },
                ],
                stream: true,
                max_tokens: Math.min(6000, safeMaxTokens),
              }),
            });

            if (response2.ok) {
              await streamGatewaySse(
                response2,
                controller,
                encoder,
                (delta) => {
                  fullText += delta;
                },
              );
            }
          }

          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (e) {
          console.error("Chat stream error:", e);
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      },
    });

    return new Response(stream, {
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
