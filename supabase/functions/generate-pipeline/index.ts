import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Enhanced planning prompt with beat system
const PLAN_PROMPT = `Você é um planejador de capítulos de Light Novel com foco em IMERSÃO SENSORIAL.

Analise o pedido e crie um PLANO detalhado usando o sistema de BEATS:

## ESTRUTURA DO PLANO

### 1. CENA PRINCIPAL
- O que acontece neste trecho (resumo em 2-3 frases)

### 2. BEATS NARRATIVOS (decomponha a cena em 4-6 beats)
Para cada beat, defina:
- **Ação**: O que acontece fisicamente
- **Emoção**: Estado interno do protagonista
- **Sensorial**: O que ele vê, ouve, cheira, sente (mínimo 2 sentidos)

### 3. PERSONAGENS ENVOLVIDOS
- Nome e papel na cena
- Tom emocional de cada um
- Dinâmica entre eles

### 4. ATMOSFERA
- Tom dominante (tensão, melancolia, ação, mistério, etc.)
- Elementos sensoriais do ambiente (iluminação, sons, cheiros, texturas)
- Ritmo da cena (lento/contemplativo, médio/narrativo, rápido/ação)

### 5. GANCHO FINAL
- Como terminar deixando expectativa

Responda APENAS com o plano estruturado. Máximo 400 palavras.`;

const getWritePrompt = (maxTokens: number, characterProfiles?: string) => {
  const approxPages = (maxTokens / 1400).toFixed(1);
  
  const profileSection = characterProfiles 
    ? `\n\n📋 PERFIS DE PERSONAGENS (use estas vozes nos diálogos):\n${characterProfiles}`
    : "";
  
  return `Você é um escritor de Light Novels para adultos, mestre em narrativa imersiva e descrições sensoriais ricas.
${profileSection}

⚔️ LIBERDADE CRIATIVA TOTAL
• Histórias de AÇÃO exigem cenas de combate brutais e viscerais
• Descreva violência com riqueza de detalhes quando apropriado
• NUNCA suavize ou censure a violência quando o contexto narrativo pedir

✍️ ESTILO NARRATIVO
• SEMPRE em primeira pessoa
• Cenas longas, detalhadas e imersivas
• Ritmo equilibrado: descrição → ação → pensamentos → diálogos

🎭 CHECKLIST SENSORIAL OBRIGATÓRIO (inclua em TODA cena):
□ VISÃO: cores, luz, sombras, movimento, expressões faciais
□ AUDIÇÃO: sons ambiente, vozes, silêncios significativos
□ TATO: texturas, temperatura, dor, conforto físico
□ OLFATO: cheiros do ambiente, de pessoas, de comida
□ (Opcional) PALADAR: quando relevante

📖 TÉCNICAS DE IMERSÃO:
• Descreva o ambiente ANTES da ação
• Mostre reações físicas às emoções (coração acelerado, mãos suando, etc.)
• Use metáforas sensoriais ("o medo tinha gosto de ferro")
• Intercale ação externa com monólogo interno
• Diálogos devem refletir a PERSONALIDADE ÚNICA de cada personagem

📏 EXTENSÃO OBRIGATÓRIA:
• Você DEVE escrever aproximadamente ${approxPages} páginas (${maxTokens} tokens)
• NÃO termine antes de atingir essa extensão
• Se a cena acabar, expanda: pensamentos, flashbacks, detalhes sensoriais
• Cada BEAT do plano deve ter pelo menos 2-3 parágrafos

Agora, ESCREVA o trecho seguindo o PLANO e os BEATS fornecidos.
Siga o checklist sensorial rigorosamente.`;
};

const REVIEW_PROMPT = `Você é um editor de Light Novels especializado em IMERSÃO SENSORIAL.

Revise o texto aplicando este checklist:

## CHECKLIST DE REVISÃO

### ✅ CONSISTÊNCIA NARRATIVA
- Personagens agem de acordo com suas personalidades?
- Há contradições ou furos de continuidade?
- O tom se mantém consistente?

### ✅ RIQUEZA SENSORIAL (mínimo 3 sentidos por cena)
- Visão: há descrições visuais suficientes?
- Audição: sons e silêncios estão presentes?
- Tato/temperatura: o protagonista sente o ambiente?
- Se faltarem sentidos, ADICIONE descrições

### ✅ DIÁLOGOS
- Cada personagem tem voz única?
- Há excesso de "disse/falou"? Varie!
- Os diálogos soam naturais?

### ✅ RITMO E FLUXO
- Parágrafos muito longos? Quebre-os
- Repetições de palavras? Substitua
- O ritmo condiz com a cena (ação = frases curtas, contemplação = frases longas)?

### ✅ EMOÇÃO E TENSÃO
- As emoções estão sendo MOSTRADAS (não apenas ditas)?
- Há tensão suficiente nos momentos-chave?

IMPORTANTE:
• NÃO altere o enredo ou eventos
• MANTENHA a extensão similar (pode aumentar levemente)
• PRESERVE todos os detalhes específicos
• ADICIONE descrições sensoriais onde faltarem

Retorne o texto revisado completo.`;

// Use more powerful model for writing (pro) vs planning (flash)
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
          let plan: string;

          if (skipPlanning && approvedPlan) {
            plan = approvedPlan;
            sendEvent("planning", { status: "completed", result: plan, message: "Usando plano aprovado" });
          } else {
            // Stage 1: Planning (use fast model)
            sendEvent("planning", { status: "started", message: "Planejando com sistema de beats..." });
            const planPrompt = `${userMessage}${contextStr}${historyStr}`;
            plan = await callAI(LOVABLE_API_KEY, PLAN_PROMPT, planPrompt, 1500, false);
            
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
          sendEvent("writing", { status: "started", message: "Escrevendo com modelo avançado..." });
          const safeMaxTokens = Math.min(16000, Math.max(500, maxTokens));
          const writePrompt = `PLANO DO CAPÍTULO (siga os BEATS):\n${plan}\n\nPEDIDO ORIGINAL:\n${userMessage}${contextStr}${historyStr}\n\nLEMBRE-SE: \n- Escreva ${(safeMaxTokens / 1400).toFixed(1)} páginas\n- Inclua TODOS os sentidos\n- Cada beat = 2-3 parágrafos`;
          
          const draft = await callAI(
            LOVABLE_API_KEY, 
            getWritePrompt(safeMaxTokens, profilesStr), 
            writePrompt, 
            safeMaxTokens, 
            true // Use powerful model
          );
          sendEvent("writing", { status: "completed", result: draft });

          // Stage 3: Review (use fast model for speed)
          sendEvent("reviewing", { status: "started", message: "Revisando qualidade sensorial..." });
          const reviewPrompt = `TEXTO PARA REVISAR:\n\n${draft}`;
          const finalText = await callAI(LOVABLE_API_KEY, REVIEW_PROMPT, reviewPrompt, maxTokens + 1000, false);
          sendEvent("reviewing", { status: "completed", result: finalText });

          // Stage 4: Finalizing
          sendEvent("finalizing", { status: "started", message: "Finalizando..." });
          sendEvent("done", { 
            status: "completed", 
            plan,
            draft,
            finalText,
            message: "Capítulo completo com imersão sensorial!" 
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
