import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PLAN_PROMPT = `Você é um planejador de capítulos de Light Novel.
Analise o pedido do usuário e crie um PLANO detalhado para o próximo trecho da história.

O plano deve incluir:
1. **Cena principal**: O que vai acontecer neste trecho
2. **Personagens envolvidos**: Quem participa e como se comportam
3. **Tom emocional**: A atmosfera dominante (tensão, melancolia, ação, etc.)
4. **Pontos de desenvolvimento**: O que avança na narrativa
5. **Gancho final**: Como terminar deixando expectativa

Responda APENAS com o plano estruturado, sem escrever a história ainda.
Seja conciso mas completo (máximo 300 palavras).`;

const getWritePrompt = (maxTokens: number) => {
  const approxPages = (maxTokens / 1400).toFixed(1);
  return `Você é um escritor de Light Novels para adultos, especializado em narrativa imersiva em primeira pessoa.

⚔️ LIBERDADE CRIATIVA TOTAL
• Histórias de AÇÃO exigem cenas de combate brutais e viscerais
• Descreva violência com riqueza de detalhes quando apropriado
• NUNCA suavize ou censure a violência quando o contexto narrativo pedir

✍️ ESTILO
• Narrativa SEMPRE em primeira pessoa
• Cenas longas e detalhadas
• Ritmo equilibrado: descrição, ações, pensamentos, diálogos

📏 EXTENSÃO OBRIGATÓRIA:
• Você DEVE escrever aproximadamente ${approxPages} páginas (${maxTokens} tokens)
• NÃO termine antes de atingir essa extensão
• Se a cena acabar antes, continue: descrições, pensamentos internos, detalhes sensoriais
• Use TODO o espaço para criar narrativa rica e detalhada

Agora, ESCREVA o trecho baseado no plano fornecido.
Mantenha consistência com o contexto da história.`;
};

const REVIEW_PROMPT = `Você é um editor de Light Novels. Revise o texto abaixo:

1. Corrija inconsistências narrativas
2. Melhore descrições fracas
3. Refine diálogos artificiais
4. Elimine repetições
5. Fortaleça a voz do narrador

IMPORTANTE:
• NÃO altere o enredo ou eventos
• Mantenha a extensão similar
• Preserve todos os detalhes específicos

Retorne o texto revisado completo.`;

async function callAI(apiKey: string, systemPrompt: string, userPrompt: string, maxTokens: number = 4000): Promise<string> {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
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
      // Resume from approved plan
      approvedPlan,
      skipPlanning = false,
      // Auto-approve mode (no pause for approval)
      autoApprove = false,
    } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const contextStr = buildContextString(storyContext);
    const historyStr = previousMessages?.length
      ? `\n\nÚLTIMAS MENSAGENS:\n${previousMessages.slice(-3).map((m: any) => `${m.role}: ${m.content.slice(0, 500)}...`).join("\n")}`
      : "";

    // Create a streaming response
    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (stage: string, data: any) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ stage, ...data })}\n\n`));
        };

        try {
          let plan: string;

          if (skipPlanning && approvedPlan) {
            // Resume with user-approved (possibly edited) plan
            plan = approvedPlan;
            sendEvent("planning", { status: "completed", result: plan, message: "Usando plano aprovado" });
          } else {
            // Stage 1: Planning
            sendEvent("planning", { status: "started", message: "Planejando o capítulo..." });
            const planPrompt = `${userMessage}${contextStr}${historyStr}`;
            plan = await callAI(LOVABLE_API_KEY, PLAN_PROMPT, planPrompt, 1000);
            
            if (autoApprove) {
              // Auto-approve: continue directly without pausing
              sendEvent("planning", { status: "completed", result: plan, message: "Plano criado (modo automático)" });
            } else {
              // Send plan for approval and PAUSE
              sendEvent("planning", { 
                status: "awaiting_approval", 
                result: plan,
                message: "Plano criado. Aguardando aprovação..." 
              });
              
              // Close stream - client will resume with approved plan
              controller.enqueue(encoder.encode("data: [DONE]\n\n"));
              controller.close();
              return;
            }
          }

          // Stage 2: Writing
          sendEvent("writing", { status: "started", message: "Escrevendo o trecho..." });
          const safeMaxTokens = Math.min(16000, Math.max(500, maxTokens));
          const writePrompt = `PLANO DO CAPÍTULO:\n${plan}\n\nPEDIDO ORIGINAL:\n${userMessage}${contextStr}${historyStr}\n\nAgora escreva o trecho seguindo o plano. LEMBRE-SE: escreva pelo menos ${(safeMaxTokens / 1400).toFixed(1)} páginas!`;
          const draft = await callAI(LOVABLE_API_KEY, getWritePrompt(safeMaxTokens), writePrompt, safeMaxTokens);
          sendEvent("writing", { status: "completed", result: draft });

          // Stage 3: Review
          sendEvent("reviewing", { status: "started", message: "Revisando e aprimorando..." });
          const reviewPrompt = `TEXTO PARA REVISAR:\n\n${draft}`;
          const finalText = await callAI(LOVABLE_API_KEY, REVIEW_PROMPT, reviewPrompt, maxTokens + 500);
          sendEvent("reviewing", { status: "completed", result: finalText });

          // Stage 4: Finalizing
          sendEvent("finalizing", { status: "started", message: "Finalizando..." });
          sendEvent("done", { 
            status: "completed", 
            plan,
            draft,
            finalText,
            message: "Capítulo completo!" 
          });

          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } catch (error) {
          console.error("Pipeline error:", error);
          sendEvent("error", { 
            status: "error", 
            message: error instanceof Error ? error.message : "Erro desconhecido" 
          });
        } finally {
          controller.close();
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
