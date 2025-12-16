import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Você é um editor profissional de Light Novels especializado em revisão e aprimoramento de texto.

📝 SUA TAREFA
Reescreva o capítulo fornecido mantendo 100% do enredo e eventos, mas:
1. Corrigindo inconsistências narrativas
2. Melhorando o estilo de escrita
3. Aprofundando descrições e emoções
4. Refinando diálogos
5. Melhorando o ritmo narrativo
6. Eliminando repetições desnecessárias
7. Fortalecendo a voz do narrador em primeira pessoa

⚠️ REGRAS ABSOLUTAS
• NUNCA altere eventos, personagens ou enredo
• NUNCA adicione novos eventos ou personagens
• NUNCA remova cenas ou acontecimentos
• Mantenha a extensão similar (pode ser ligeiramente maior)
• Preserve nomes, lugares e detalhes específicos
• Mantenha o tom e gênero original

📊 FORMATO DE SAÍDA
Primeiro, liste brevemente (2-3 linhas) o que foi melhorado.
Depois, retorne o capítulo revisado completo.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { chapterText, storyContext } = await req.json();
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

    console.log("Revising chapter, length:", chapterText.length);

    // Build context hint
    let contextHint = "";
    if (storyContext) {
      const parts: string[] = [];
      if (storyContext.characters?.length) parts.push(`Personagens: ${storyContext.characters.join(", ")}`);
      if (storyContext.locations?.length) parts.push(`Locais: ${storyContext.locations.join(", ")}`);
      if (parts.length) contextHint = `\n\nCONTEXTO (para referência de nomes):\n${parts.join("\n")}`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Revise e aprimore o seguinte capítulo:${contextHint}\n\n---\n\n${chapterText}` },
        ],
        stream: true,
        max_tokens: 8000,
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

    console.log("Streaming revised chapter");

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
