import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DETECT_PROMPT = `Você é um especialista em análise de texto narrativo de Light Novels.

Sua tarefa é identificar NOVOS PERSONAGENS mencionados no texto que ainda NÃO estão na lista de personagens conhecidos.

## REGRAS
- Identifique apenas PERSONAGENS (seres com nome próprio que agem na história)
- NÃO inclua locais, habilidades, criaturas genéricas ou objetos
- NÃO inclua personagens que já estão na lista de conhecidos
- NÃO inclua pronomes ou referências vagas ("ele", "a garota", "o velho")
- Inclua apenas personagens com NOME PRÓPRIO explícito no texto
- Para cada personagem, extraia o papel aparente e uma breve descrição baseada no contexto

## FORMATO DE RESPOSTA (JSON)
Responda APENAS com JSON válido:
{
  "new_characters": [
    {
      "name": "Nome do personagem",
      "apparent_role": "protagonist|antagonist|supporting|mentor|rival",
      "brief_description": "Breve descrição baseada no contexto do texto (1-2 frases)",
      "first_mention_context": "Frase ou trecho onde aparece pela primeira vez"
    }
  ]
}

Se não houver novos personagens, retorne: {"new_characters": []}`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { text, knownCharacters } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!text || text.trim().length < 50) {
      return new Response(JSON.stringify({ new_characters: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const knownList = (knownCharacters || []).join(", ") || "Nenhum";

    const userPrompt = `Personagens já conhecidos (NÃO incluir esses): ${knownList}

Texto a analisar:
"""
${text.slice(0, 8000)}
"""

Identifique NOVOS personagens com nome próprio que aparecem neste texto.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: DETECT_PROMPT },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const err = await response.text();
      console.error("AI error:", response.status, err);
      throw new Error(`AI error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    let parsed;
    try {
      const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : jsonStr);
    } catch {
      console.error("Failed to parse:", content);
      parsed = { new_characters: [] };
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Detect characters error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
