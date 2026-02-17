import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DETECT_PROMPT = `Você é um especialista em análise de texto narrativo de Light Novels.

Sua tarefa é:
1. Identificar NOVOS PERSONAGENS mencionados no texto que ainda NÃO estão na lista de personagens conhecidos.
2. Sugerir RELACIONAMENTOS entre os novos personagens e os personagens CONHECIDOS, baseado nas interações no texto.

## REGRAS PARA PERSONAGENS
- Identifique apenas PERSONAGENS (seres com nome próprio que agem na história)
- NÃO inclua locais, habilidades, criaturas genéricas ou objetos
- NÃO inclua personagens que já estão na lista de conhecidos
- NÃO inclua pronomes ou referências vagas ("ele", "a garota", "o velho")
- Inclua apenas personagens com NOME PRÓPRIO explícito no texto

## REGRAS PARA RELACIONAMENTOS
- Sugira relacionamentos APENAS quando houver evidência clara no texto
- Tipos válidos: ally, rival, mentor, student, enemy, lover, family, neutral
- "from" e "to" devem ser nomes de personagens (novos OU conhecidos)
- A descrição deve ser curta e baseada no contexto do texto
- NÃO invente relacionamentos sem evidência textual

## FORMATO DE RESPOSTA (JSON)
Responda APENAS com JSON válido:
{
  "new_characters": [
    {
      "name": "Nome do personagem",
      "apparent_role": "protagonist|antagonist|supporting|mentor|rival",
      "brief_description": "Breve descrição (1-2 frases)",
      "first_mention_context": "Frase onde aparece pela primeira vez"
    }
  ],
  "suggested_relationships": [
    {
      "from": "Nome personagem A",
      "to": "Nome personagem B",
      "type": "ally|rival|mentor|student|enemy|lover|family|neutral",
      "description": "Breve justificativa baseada no texto",
      "confidence": "high|medium|low"
    }
  ]
}

Se não houver novos personagens, retorne: {"new_characters": [], "suggested_relationships": []}`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { text, knownCharacters, existingRelationships } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!text || text.trim().length < 50) {
      return new Response(JSON.stringify({ new_characters: [], suggested_relationships: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const knownList = (knownCharacters || []).join(", ") || "Nenhum";
    
    const existingRels = (existingRelationships || [])
      .map((r: any) => `${r.from} ↔ ${r.to} [${r.type}]`)
      .join("; ") || "Nenhum";

    const userPrompt = `Personagens já conhecidos (NÃO incluir como novos): ${knownList}

Relacionamentos já existentes (NÃO duplicar): ${existingRels}

Texto a analisar:
"""
${text.slice(0, 8000)}
"""

Identifique NOVOS personagens e sugira RELACIONAMENTOS baseados nas interações no texto.`;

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
        max_tokens: 2000,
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
      parsed = { new_characters: [], suggested_relationships: [] };
    }

    // Ensure both fields exist
    parsed.new_characters = parsed.new_characters || [];
    parsed.suggested_relationships = parsed.suggested_relationships || [];

    // Filter out relationships that already exist
    if (existingRelationships?.length && parsed.suggested_relationships.length) {
      const existingSet = new Set(
        existingRelationships.map((r: any) => `${r.from}|${r.to}|${r.type}`)
      );
      parsed.suggested_relationships = parsed.suggested_relationships.filter(
        (r: any) => !existingSet.has(`${r.from}|${r.to}|${r.type}`) && !existingSet.has(`${r.to}|${r.from}|${r.type}`)
      );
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
