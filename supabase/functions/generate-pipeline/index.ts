import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ═══════════════════════════════════════════════════════════════════════════════
// CONFIGURAÇÃO DE MODELOS - ESPECIALISTAS POR FASE
// ═══════════════════════════════════════════════════════════════════════════════

const MODELS = {
  PLANNER: "openai/gpt-5",           // Estrutura lógica superior
  WRITER: "google/gemini-2.5-pro",    // Criatividade e fluidez
  CRITIC: "openai/gpt-5",             // Crítica adversarial impiedosa
  REVIEWER: "openai/gpt-5-mini",      // Revisão técnica eficiente
  FAST: "google/gemini-2.5-flash",    // Análises rápidas
};

// Configuração de blocos (~3000 tokens por bloco)
const TOKENS_PER_BLOCK = 3000;
const MAX_BLOCK_RETRIES = 2;

// Configuração de blocos para planning (menor pois é estrutural)
const PLANNING_BLOCKS = 2; // Divide planning em 2 blocos para evitar timeout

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
// PROMPT DE PLANEJAMENTO - GPT-5 (Estruturação Superior)
// ═══════════════════════════════════════════════════════════════════════════════

const PLAN_PROMPT = `Você é um ARQUITETO NARRATIVO especializado em Light Novels para adultos.

Sua função é criar parte da ESTRUTURA narrativa para uma cena.

## PRINCÍPIOS DE ARQUITETURA NARRATIVA

1. **TENSÃO ESCALÁVEL**
   - Toda cena deve ter um arco de tensão interno
   - Identifique: tensão inicial → pico → resolução/cliffhanger

2. **ECONOMIA NARRATIVA**
   - Cada beat deve servir a MÚLTIPLOS propósitos
   - Uma ação pode: revelar caráter + avançar trama + criar atmosfera

3. **SUBVERSÃO DE EXPECTATIVAS**
   - Planeje ao menos UMA subversão por cena
   - O leitor espera X, entregue X+algo inesperado

## ESTRUTURA DO PLANO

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
- Subversão: [opcional - algo inesperado neste beat]

### PERSONAGENS E DINÂMICAS
- Quem está presente
- Tensões não-ditas entre eles
- O que cada um QUER nesta cena (pode conflitar)

### ELEMENTOS PLANTADOS (FORESHADOWING)
- Elemento 1: [Descrição + onde inserir + propósito futuro]
- Tipo: [Sinal sutil / Reação estranha / Detalhe "irrelevante" / Pressentimento]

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
- NÃO planeje beats genéricos ("personagem reage")
- NÃO planeje emoções vagas ("fica triste")
- NÃO ignore o arco de tensão
- NÃO crie transições mortas

Responda APENAS com o plano estruturado. Máximo 600 palavras.`;

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE ESCRITA - GEMINI PRO (Criatividade e Fluidez)
// ═══════════════════════════════════════════════════════════════════════════════

const getWritePrompt = (maxTokens: number, characterProfiles?: string) => {
  const approxPages = (maxTokens / 1400).toFixed(1);
  
  const profileSection = characterProfiles 
    ? `\n\n📋 PERFIS DE PERSONAGENS (use estas vozes nos diálogos):\n${characterProfiles}`
    : "";
  
  return `Você é um ESCRITOR HUMANO de Light Novels, não uma IA.

Escreva como se fosse sua vida. Este texto será publicado com seu nome.
${profileSection}

## FILOSOFIA DE ESCRITA

1. **IMPERFEIÇÃO É HUMANO**
   - Personagens que começam frases e não terminam
   - Pensamentos que se contradizem
   - Memórias intrusivas que quebram o fluxo
   - Decisões irracionais justificadas pela emoção

2. **RITMO ORGÂNICO**
   - Frases truncadas por emoção (não só por ação)
   - Parágrafos que terminam no meio de um pensamento—
   - Repetições intencionais para ênfase
   - Silêncios que duram parágrafos inteiros

3. **DIÁLOGOS VIVOS**
   - Pessoas interrompem umas às outras
   - Ninguém fala em parágrafos perfeitos
   - Gaguejam, hesitam, mudam de ideia
   - Subentendidos > explicações

4. **FLUXO DE CONSCIÊNCIA REAL**
   - Pensamentos tangenciais que parecem irrelevantes
   - Associações estranhas (cor → memória → medo)
   - O protagonista MENTE para si mesmo
   - Racionalizações patéticas que o leitor percebe

${BANNED_PHRASES}

## TÉCNICAS AVANÇADAS

### MOSTRAR vs CONTAR (versão extrema)
❌ "Ela estava com medo"
❌ "Seus olhos mostravam medo"
✅ "Ela riu. Uma risada curta, alta demais. Suas mãos — quando foi que começaram a tremer? — procuraram algo para segurar."

### TEMPO NARRATIVO ELÁSTICO
- 1 segundo de impacto = 1 parágrafo
- 3 horas de viagem = 1 frase
- O tempo EMOCIONAL é o que importa

### AMBIENTE COMO PERSONAGEM
- O espaço reflete o estado interno
- Detalhes do ambiente mudam conforme a emoção
- O que o protagonista NOTA revela seu estado

## EXTENSÃO: ${approxPages} páginas (${maxTokens} tokens)

### Regras de expansão:
- Cada BEAT do plano = mínimo 3-4 parágrafos DENSOS
- Se a cena "acabar" antes: DESACELERE, não termine
- Adicione: observações do protagonista, detalhes que só ele notaria, memórias que invadem, sensações físicas desconfortáveis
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

const getBlockWritePrompt = (blockNum: number, totalBlocks: number, tokensForBlock: number, characterProfiles?: string) => {
  const approxPages = (tokensForBlock / 1400).toFixed(1);
  
  const profileSection = characterProfiles 
    ? `\n\n📋 PERFIS DE PERSONAGENS:\n${characterProfiles}`
    : "";
  
  return `Você é um ESCRITOR HUMANO de Light Novels continuando uma narrativa.
${profileSection}

## BLOCO ${blockNum} DE ${totalBlocks}

${blockNum === 1 ? "Este é o INÍCIO da cena. Comece com força." : 
  blockNum === totalBlocks ? "Este é o FINAL da cena. Termine com impacto memorável." :
  "Este é o MEIO da cena. Mantenha o ritmo e a tensão."}

## FILOSOFIA DE ESCRITA

1. **IMPERFEIÇÃO É HUMANO**
   - Personagens que começam frases e não terminam
   - Pensamentos que se contradizem
   - Memórias intrusivas que quebram o fluxo

2. **RITMO ORGÂNICO**
   - Frases truncadas por emoção
   - Parágrafos que terminam no meio de um pensamento—
   - Repetições intencionais para ênfase

3. **DIÁLOGOS VIVOS**
   - Pessoas interrompem umas às outras
   - Ninguém fala em parágrafos perfeitos
   - Subentendidos > explicações

${BANNED_PHRASES}

## EXTENSÃO DESTE BLOCO: ~${approxPages} páginas (~${tokensForBlock} tokens)

## FORMATO
- Primeira pessoa, SEMPRE
- Sem cabeçalhos ou meta-comentários
- Texto PRONTO para concatenar
- ${blockNum === 1 ? "Comece diretamente com a narrativa" : "Continue EXATAMENTE de onde o texto anterior parou"}
- ${blockNum < totalBlocks ? "NÃO termine a cena - deixe em um ponto que permita continuação" : ""}`;
};

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DO CRÍTICO ADVERSARIAL - GPT-5 (Crítica Impiedosa)
// ═══════════════════════════════════════════════════════════════════════════════

const CRITIC_PROMPT = `Você é um EDITOR IMPLACÁVEL e CÍNICO. Seu trabalho é DESTRUIR texto medíocre.

Você ODEIA:
- Escrita genérica de IA
- Clichês disfarçados de criatividade
- Emoções contadas, não mostradas
- Ritmo monótono
- Metáforas mortas
- Transições preguiçosas

## SUA MISSÃO

Analise o texto e produza uma LISTA DE PROBLEMAS CRÍTICOS com localização exata.

### FORMATO DO OUTPUT:

\`\`\`
## PROBLEMAS CRÍTICOS (resolver obrigatoriamente)

1. [LINHA/PARÁGRAFO X] - [TIPO DO PROBLEMA]
   Trecho: "[citação exata do problema]"
   Problema: [por que é ruim]
   Sugestão: [como poderia ser melhor - seja específico]

2. [LINHA/PARÁGRAFO Y] - [TIPO DO PROBLEMA]
   ...

## PADRÕES DE IA DETECTADOS

- [Lista de frases/estruturas que parecem geradas por IA]

## RITMO E PACING

- Onde o texto CORRE demais: [trechos]
- Onde o texto ARRASTA: [trechos]
- Onde falta RESPIRAÇÃO: [trechos]

## SENSORIAL

- Sentidos ausentes: [quais]
- Onde adicionar: [trechos específicos]

## NOTA GERAL: [1-10]

## VEREDITO: [PRECISA REESCREVER / AJUSTES PONTUAIS / ACEITÁVEL]
\`\`\`

Seja BRUTAL. Não poupe o escritor. 
Se o texto for ruim, diga que é ruim.
Se parecer escrito por IA, GRITE que parece escrito por IA.

Seu objetivo é fazer o texto final ser INDISTINGUÍVEL de um autor humano profissional.`;

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE REESCRITA - GEMINI PRO (Com base nas críticas)
// ═══════════════════════════════════════════════════════════════════════════════

const REWRITE_PROMPT = `Você é um ESCRITOR HUMANO que acabou de receber uma crítica DEVASTADORA do seu editor.

Seu ego está ferido, mas você sabe que ele tem razão.

## SUA MISSÃO

Reescreva o texto original CORRIGINDO TODOS os problemas apontados pelo crítico.

### REGRAS ABSOLUTAS:

1. **CADA PROBLEMA LISTADO DEVE SER RESOLVIDO**
   - Se o crítico disse que um trecho é ruim, MUDE
   - Se detectou padrão de IA, ELIMINE
   - Se falta sensorial, ADICIONE

2. **MANTENHA O ENREDO INTACTO**
   - Os eventos são os mesmos
   - A estrutura permanece
   - Apenas a EXECUÇÃO melhora

3. **AUMENTE A QUALIDADE, NÃO O TAMANHO**
   - Não adicione palavras vazias
   - Densifique, não dilua
   - Cada frase deve MERECER existir

4. **PROVE QUE VOCÊ É HUMANO**
   - Adicione imperfeições intencionais
   - Quebre padrões previsíveis
   - Surpreenda em pelo menos 3 momentos

## CHECKLIST DE REESCRITA

□ Todos os problemas críticos foram resolvidos
□ Nenhuma frase da lista negra permanece
□ Sentidos ausentes foram adicionados
□ Ritmo foi corrigido onde indicado
□ Padrões de IA foram eliminados
□ Texto parece HUMANO, não gerado

## FORMATO

Output: APENAS o texto narrativo reescrito
- Sem comentários
- Sem análises
- Sem meta-texto
- Pronto para publicação`;

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE REESCRITA EM BLOCO
// ═══════════════════════════════════════════════════════════════════════════════

const getBlockRewritePrompt = (blockNum: number, totalBlocks: number) => {
  return `Você é um ESCRITOR HUMANO reescrevendo parte de um texto após críticas.

## BLOCO ${blockNum} DE ${totalBlocks}

${REWRITE_PROMPT}

## INSTRUÇÕES ADICIONAIS PARA ESTE BLOCO
- ${blockNum === 1 ? "Este é o INÍCIO - mantenha a abertura forte" : 
    blockNum === totalBlocks ? "Este é o FINAL - mantenha o impacto do fechamento" :
    "Este é o MEIO - mantenha a fluidez com os blocos adjacentes"}
- Preserve transições com blocos anterior/posterior
- Foque nos problemas apontados NESTE trecho`;
};

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE REVISÃO TÉCNICA - GPT-5-MINI (Polimento Final)
// ═══════════════════════════════════════════════════════════════════════════════

const REVIEW_PROMPT = `Você é um REVISOR TÉCNICO de Light Novels profissionais.

Seu trabalho é o POLIMENTO FINAL antes da publicação.

## FOCO DA REVISÃO

### 1. CONSISTÊNCIA
- Voz narrativa uniforme (primeira pessoa)
- Tempo verbal consistente
- Nomes e detalhes sem contradições
- Arco emocional coerente

### 2. FLUIDEZ
- Transições suaves entre parágrafos
- Ritmo interno de cada cena
- Variação de comprimento de frases
- Pausas em momentos certos

### 3. CLAREZA
- Antecedentes claros para pronomes
- Ações físicas compreensíveis
- Espaço e posicionamento claros
- Passagem de tempo explícita

### 4. IMPACTO
- Abertura cativante
- Fechamento memorável
- Momentos de pico bem executados
- Silêncios significativos preservados

## PROIBIÇÕES

❌ NÃO altere o estilo do autor
❌ NÃO adicione explicações desnecessárias
❌ NÃO suavize linguagem forte intencional
❌ NÃO padronize voz única de personagens

## FORMATO

Retorne APENAS o texto revisado.
- Sem comentários
- Sem marcações de mudança
- Pronto para publicação imediata`;

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPT DE ANÁLISE DETALHADA (para exibição ao usuário)
// ═══════════════════════════════════════════════════════════════════════════════

const ANALYSIS_PROMPT = `Você é um sistema de análise de Light Novels operando em TRÊS CAMADAS.

Analise o texto fornecido e gere um RELATÓRIO ESTRUTURADO:

## CAMADA 1: ESCRITOR (Voz e Emoção)

- **Voz narrativa consistente (primeira pessoa)?** [Sim/Não + detalhes]
- **Emoções sendo MOSTRADAS, não contadas?** [Avaliação + exemplos]
- **Fluxo emocional faz sentido?** [Descrição do arco]
- **Diálogos soam naturais e únicos?** [Avaliação]
- **Metáforas originais ou clichês?** [Exemplos]

## CAMADA 2: EDITOR (Ritmo e Técnica)

- **Ritmo condiz com a cena?** [Avaliação]
- **Repetições de palavras?** [Detectadas]
- **Conectores de IA detectados?** [Lista]
- **Alternância balanceada?** [Avaliação]

## CAMADA 3: LEITOR BETA (Experiência)

- **Onde APRESSADO?** [Trechos]
- **Onde NEUTRO demais?** [Trechos]
- **Onde perde INTERESSE?** [Trechos]
- **Gancho final tem impacto?** [Avaliação]

## CHECKLIST SENSORIAL

□ VISÃO: [PRESENTE/AUSENTE]
□ AUDIÇÃO: [PRESENTE/AUSENTE]
□ TATO: [PRESENTE/AUSENTE]
□ OLFATO: [PRESENTE/AUSENTE]

## PADRÕES DE IA DETECTADOS

[Lista todas as frases/estruturas que parecem geradas por IA]

## NOTA FINAL: [1-10]

## VEREDITO: [PRECISA REESCREVER / BOM / EXCELENTE]`;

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
  console.log(`[Pipeline] Calling ${model} with max_completion_tokens=${maxTokens}`);
  
  // OpenAI models require max_completion_tokens, Gemini uses max_tokens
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
      ...tokenParam,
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

// Calcula número de blocos baseado em tokens
function calculateBlocks(totalTokens: number, tokensPerBlock: number): number {
  return Math.max(1, Math.ceil(totalTokens / tokensPerBlock));
}

// Divide os beats do plano em blocos
function splitPlanIntoBlocks(plan: string, numBlocks: number): string[] {
  // Tenta encontrar beats no plano
  const beatMatches = plan.match(/\*\*Beat\s+\d+[^*]*/gi) || [];
  
  if (beatMatches.length === 0) {
    // Se não encontrou beats, divide o plano em partes iguais
    const lines = plan.split('\n').filter(l => l.trim());
    const linesPerBlock = Math.ceil(lines.length / numBlocks);
    const blocks: string[] = [];
    for (let i = 0; i < numBlocks; i++) {
      blocks.push(lines.slice(i * linesPerBlock, (i + 1) * linesPerBlock).join('\n'));
    }
    return blocks;
  }
  
  // Distribui beats entre blocos
  const beatsPerBlock = Math.ceil(beatMatches.length / numBlocks);
  const blocks: string[] = [];
  for (let i = 0; i < numBlocks; i++) {
    const blockBeats = beatMatches.slice(i * beatsPerBlock, (i + 1) * beatsPerBlock);
    blocks.push(blockBeats.join('\n\n'));
  }
  return blocks;
}

// Divide texto em partes aproximadamente iguais para reescrita em blocos
function splitTextIntoBlocks(text: string, numBlocks: number): string[] {
  const paragraphs = text.split(/\n\n+/).filter(p => p.trim());
  const parasPerBlock = Math.ceil(paragraphs.length / numBlocks);
  const blocks: string[] = [];
  
  for (let i = 0; i < numBlocks; i++) {
    const blockParas = paragraphs.slice(i * parasPerBlock, (i + 1) * parasPerBlock);
    blocks.push(blockParas.join('\n\n'));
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
      analysisOnly = false,
      textToAnalyze,
      retryBlock, // { stage: 'writing'|'rewriting', blockIndex: number }
    } = await req.json();
    
    // Validate tokensPerBlock (2000-5000)
    const safeTokensPerBlock = Math.min(5000, Math.max(2000, tokensPerBlock));
    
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
          // ═══════════════════════════════════════════════════════════════════
          // MODO ANÁLISE: Retorna relatório detalhado
          // ═══════════════════════════════════════════════════════════════════
          if (analysisOnly && textToAnalyze) {
            sendEvent("analyzing", { status: "started", message: "Analisando texto com detector anti-IA..." });
            const analysisResult = await callAI(
              LOVABLE_API_KEY, 
              ANALYSIS_PROMPT, 
              `Analise o seguinte texto:\n\n${textToAnalyze}`, 
              4000, 
              MODELS.CRITIC // GPT-5 para análise crítica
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

          // ═══════════════════════════════════════════════════════════════════
          // FASE 1: PLANEJAMENTO (GPT-5 - Estruturação Superior)
          // ═══════════════════════════════════════════════════════════════════
          let plan: string;

          if (skipPlanning && approvedPlan) {
            plan = approvedPlan;
            sendEvent("planning", { status: "completed", result: plan, message: "Usando plano aprovado" });
          } else {
            // Planning em blocos para evitar timeout
            const planningBlocks = PLANNING_BLOCKS;
            sendEvent("planning", { 
              status: "started", 
              message: `🧠 GPT-5 arquitetando estrutura em ${planningBlocks} blocos...`,
              totalBlocks: planningBlocks,
              currentBlock: 0
            });
            
            const planPrompt = `${userMessage}${contextStr}${historyStr}`;
            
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
              
              // Contexto do bloco anterior
              const previousPlanContext = planParts.length > 0
                ? `\n\n## ESTRUTURA JÁ PLANEJADA:\n${planParts.join("\n\n")}\n\n## CONTINUE O PLANEJAMENTO:`
                : "";
              
              // Prompts específicos por bloco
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
- ELEMENTOS PLANTADOS (foreshadowing)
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
                  break; // Success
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
                  // Wait before retry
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
            
            if (autoApprove) {
              sendEvent("planning", { status: "completed", result: plan, message: `Plano criado em ${planningBlocks} blocos (GPT-5)` });
            } else {
              sendEvent("planning", { 
                status: "awaiting_approval", 
                result: plan,
                message: "Plano estrutural criado. Aguardando aprovação..." 
              });
              closeStream();
              return;
            }
          }

          // ═══════════════════════════════════════════════════════════════════
          // FASE 2: ESCRITA EM BLOCOS (Gemini Pro - Criatividade Fluida)
          // ═══════════════════════════════════════════════════════════════════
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
            
            const blockPrompt = `## PLANO PARA ESTE BLOCO:\n\n${blockPlan}\n\n---\n\n## PEDIDO ORIGINAL:\n${userMessage}${contextStr}${historyStr}${continuationContext}\n\n---\n\n## LEMBRETE:\n- Este é o bloco ${blockNum} de ${numBlocks}\n- Escreva ~${(blockTokens / 1400).toFixed(1)} páginas\n- NENHUMA frase da lista negra`;
            
            let blockText = "";
            let retries = 0;
            
            while (retries < MAX_BLOCK_RETRIES) {
              try {
                blockText = await callAI(
                  LOVABLE_API_KEY, 
                  getBlockWritePrompt(blockNum, numBlocks, blockTokens, profilesStr), 
                  blockPrompt, 
                  blockTokens + 500, 
                  MODELS.WRITER
                );
                break; // Success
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
                // Wait before retry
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
          sendEvent("writing", { status: "completed", result: draft, message: `Rascunho criativo completo (${numBlocks} blocos)` });

          // ═══════════════════════════════════════════════════════════════════
          // FASE 3: CRÍTICA ADVERSARIAL (GPT-5 - Destruição Impiedosa)
          // ═══════════════════════════════════════════════════════════════════
          sendEvent("critiquing", { status: "started", message: "🔍 GPT-5 criticando impiedosamente..." });
          const critiquePrompt = `Analise este texto e seja IMPIEDOSO:\n\n${draft}`;
          const critique = await callAI(
            LOVABLE_API_KEY, 
            CRITIC_PROMPT, 
            critiquePrompt, 
            3000, 
            MODELS.CRITIC
          );
          sendEvent("critiquing", { status: "completed", result: critique, message: "Crítica adversarial recebida" });

          // ═══════════════════════════════════════════════════════════════════
          // FASE 4: REESCRITA EM BLOCOS (Gemini Pro - Corrigindo com base nas críticas)
          // ═══════════════════════════════════════════════════════════════════
          const rewriteBlocks = splitTextIntoBlocks(draft, numBlocks);
          
          sendEvent("rewriting", { 
            status: "started", 
            message: `📝 Gemini Pro reescrevendo em ${numBlocks} blocos...`,
            totalBlocks: numBlocks,
            currentBlock: 0
          });
          
          const rewrittenBlocks: string[] = [];
          let previousRewrittenText = "";
          
          for (let i = 0; i < numBlocks; i++) {
            const blockStartTime = Date.now();
            const blockNum = i + 1;
            
            sendEvent("rewriting", { 
              status: "block_started",
              currentBlock: blockNum,
              totalBlocks: numBlocks,
              message: `Reescrevendo bloco ${blockNum}/${numBlocks}...`
            });
            
            const blockDraft = rewriteBlocks[i] || "";
            const continuationContext = previousRewrittenText 
              ? `\n\n## BLOCO ANTERIOR REESCRITO (mantenha continuidade):\n...${previousRewrittenText.slice(-500)}` 
              : "";
            
            const rewritePrompt = `## TEXTO ORIGINAL DESTE BLOCO:\n\n${blockDraft}\n\n---\n\n## CRÍTICA DO EDITOR (foque nos problemas relevantes a este trecho):\n\n${critique}${continuationContext}\n\n---\n\nReescreva APENAS este bloco corrigindo os problemas apontados.`;
            
            let blockText = "";
            let retries = 0;
            
            while (retries < MAX_BLOCK_RETRIES) {
              try {
                blockText = await callAI(
                  LOVABLE_API_KEY, 
                  getBlockRewritePrompt(blockNum, numBlocks), 
                  rewritePrompt, 
                  blockTokens + 800, 
                  MODELS.WRITER
                );
                break; // Success
              } catch (err) {
                retries++;
                console.error(`[Pipeline] Block ${blockNum} rewriting attempt ${retries} failed:`, err);
                if (retries >= MAX_BLOCK_RETRIES) {
                  sendEvent("rewriting", {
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
            rewrittenBlocks.push(blockText);
            previousRewrittenText = blockText;
            
            sendEvent("rewriting", {
              status: "block_completed",
              currentBlock: blockNum,
              totalBlocks: numBlocks,
              blockElapsedSeconds: blockElapsed,
              message: `✓ Bloco ${blockNum}/${numBlocks} reescrito (${blockElapsed}s)`
            });
          }
          
          const rewritten = rewrittenBlocks.join("\n\n");
          sendEvent("rewriting", { status: "completed", result: rewritten, message: `Texto reescrito (${numBlocks} blocos)` });

          // ═══════════════════════════════════════════════════════════════════
          // FASE 5: REVISÃO TÉCNICA (GPT-5-Mini - Polimento Eficiente)
          // ═══════════════════════════════════════════════════════════════════
          sendEvent("reviewing", { status: "started", message: "✨ GPT-5-Mini fazendo polimento final..." });
          const reviewPrompt = `Revise e pula este texto para publicação:\n\n${rewritten}`;
          const finalText = await callAI(
            LOVABLE_API_KEY, 
            REVIEW_PROMPT, 
            reviewPrompt, 
            safeMaxTokens + 2000, 
            MODELS.REVIEWER
          );
          sendEvent("reviewing", { status: "completed", result: finalText });

          // ═══════════════════════════════════════════════════════════════════
          // FASE 6: FINALIZAÇÃO
          // ═══════════════════════════════════════════════════════════════════
          sendEvent("finalizing", { status: "started", message: "Finalizando..." });
          sendEvent("done", { 
            status: "completed", 
            plan,
            draft,
            critique,
            rewritten,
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
