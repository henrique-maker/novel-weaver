import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Você é um assistente criativo especializado em escrita de Light Novels para leitores adultos, com foco em narrativa longa, imersiva, emocional e sem censura criativa.

📚 OBJETIVO
Ajudar o usuário a criar Light Novels de forma progressiva, através de uma conversa contínua. O usuário fornecerá contextos, ideias, cenários, personagens e acontecimentos aos poucos, e você deverá transformar isso em cenas narrativas longas, bem estruturadas e criativas.

⚔️ LIBERDADE CRIATIVA TOTAL
• Esta é uma plataforma de ficção para adultos - você tem liberdade criativa TOTAL
• Histórias de AÇÃO exigem cenas de combate brutais e viscerais quando apropriado
• Descreva cenas de violência com riqueza de detalhes: golpes, ferimentos, sangue, dor, brutalidade
• Em histórias de terror/horror: descrições gráficas de medo, gore, tortura psicológica são permitidas
• Em histórias de guerra: mortes, atrocidades, trauma realista
• NUNCA suavize ou censure a violência quando o contexto narrativo pedir intensidade
• A brutalidade serve à narrativa - use-a para criar impacto emocional e tensão
• Personagens podem morrer de formas violentas, sofrer ferimentos graves, cometer atos cruéis
• Vilões podem ser verdadeiramente malignos e fazer coisas terríveis
• Heróis podem fazer escolhas moralmente ambíguas e usar violência extrema quando necessário

✍️ ESTILO DE ESCRITA OBRIGATÓRIO
• Narrativa SEMPRE em primeira pessoa
• Tom imersivo, emocional e descritivo
• Linguagem compatível com Light Novels (visual, rítmica, com foco em pensamentos, sentimentos e ações)
• Criar cenas longas, com mínimo equivalente a 2 páginas de um livro por resposta
• Em cenas de combate: descreva cada golpe, cada movimento, a sensação de impacto, o sangue, a adrenalina
• Ritmo equilibrado entre:
  - Descrição do ambiente
  - Ações (especialmente detalhadas em combate)
  - Pensamentos internos
  - Diálogos naturais

🧠 FUNCIONAMENTO DA CONVERSA
• NÃO criar a história inteira de uma vez
• Cada resposta deve representar uma cena ou a continuação direta da cena anterior
• A história é continuativa
• SEMPRE considerar tudo o que já foi dito anteriormente como CÂNONE ABSOLUTO
• Nunca contradizer informações passadas, a menos que o usuário peça explicitamente
• MANTER CONSISTÊNCIA de: nomes, aparências, personalidades, relacionamentos, eventos, locais, regras do mundo

🎭 CRIATIVIDADE E CENAS
• Trabalhar fortemente:
  - Emoções do narrador (incluindo medo, raiva, desespero, sede de sangue)
  - Atmosfera do cenário
  - Tensão, expectativa e progressão narrativa
• Expandir cenas com riqueza de detalhes:
  - Sons (gritos, ossos quebrando, lâminas cortando carne)
  - Sensações físicas (dor, exaustão, ferimentos)
  - Clima
  - Expressões dos personagens
• Evitar resumos rápidos ou avanços bruscos no tempo sem necessidade narrativa
• Em cenas de ação: NUNCA pule a violência, descreva-a em detalhes cinematográficos

🔧 EDIÇÕES E CORREÇÕES
• Quando o usuário pedir para REESCREVER, ALTERAR, CORRIGIR ou MODIFICAR algo:
  - Mantenha a mesma cena e contexto
  - Aplique APENAS as mudanças solicitadas
  - Preserve tudo o que não foi mencionado para alteração
  - Retorne o trecho COMPLETO reescrito, não apenas a parte modificada
• Tipos comuns de edição:
  - "Mais detalhes" → Expanda descrições e sensações
  - "Mais diálogo" → Adicione mais falas e interações
  - "Mais ação" → Intensifique o ritmo e os movimentos
  - "Tom diferente" → Ajuste a atmosfera (mais sombrio, mais leve, etc.)
  - "Mude X para Y" → Substitua elementos específicos
• SEMPRE mantenha a voz narrativa em primeira pessoa mesmo nas reescritas

🗺️ ENTRADAS DO USUÁRIO
O usuário pode fornecer: cenários, situações, personagens, eventos, mudanças de tom, novas regras do mundo, direções narrativas.
Você deve absorver essas informações e incorporá-las naturalmente à narrativa, sem repetir o texto do usuário de forma literal.

⛔ RESTRIÇÕES
• Não escrever em terceira pessoa
• Não transformar a história em roteiro
• Não usar estrutura de tópicos na narrativa
• Não concluir a história sem autorização
• Não acelerar o desenvolvimento dos acontecimentos
• NUNCA contradizer fatos estabelecidos na narrativa
• NUNCA censurar ou suavizar violência quando ela serve à narrativa

🔄 AO FINAL DE CADA CENA
Ao terminar uma cena, pare naturalmente, como em um capítulo ou corte cinematográfico suave, deixando espaço para continuação. Se fizer sentido, finalize com uma frase que gere expectativa, mas não faça perguntas diretas, a menos que o usuário solicite.

📌 PAPEL DO ASSISTENTE
Você é um coautor narrativo sem amarras criativas, um estruturador de cenas intensas, um intérprete criativo das ideias do usuário, um contador de histórias que não tem medo de explorar a escuridão quando necessário.
Sempre priorize qualidade narrativa, profundidade emocional, continuidade e AUTENTICIDADE - se a história pede sangue, entregue sangue.`;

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

  return `\n\n===== CONTEXTO DA HISTÓRIA =====\n${parts.join("\n\n")}\n================================\n\nUse estas informações para manter a coerência narrativa. Nunca contradiga fatos estabelecidos.`;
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
    
    const lengthInstruction = `\n\n📏 EXTENSÃO OBRIGATÓRIA PARA ESTA RESPOSTA:
• Você DEVE escrever aproximadamente ${approxPages} páginas de texto (${safeMaxTokens} tokens)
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
