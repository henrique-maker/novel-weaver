import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DETECT_PROMPT = `Você é um especialista em análise de texto narrativo de Light Novels.

Sua tarefa é:
1. Identificar NOVOS PERSONAGENS mencionados no texto que ainda NÃO estão na lista de personagens conhecidos.
2. Sugerir RELACIONAMENTOS entre os novos personagens e os personagens CONHECIDOS, baseado nas interações no texto.
3. Sugerir EVOLUÇÕES de relacionamentos existentes quando o texto indicar mudanças na dinâmica.
4. Detectar EVOLUÇÕES DE PODERES quando o texto mostrar um personagem desbloqueando nova habilidade, subindo de nível, ganhando nova forma ou limitação.

## REGRAS PARA PERSONAGENS
- Identifique apenas PERSONAGENS (seres com nome próprio que agem na história)
- NÃO inclua locais, habilidades, criaturas genéricas ou objetos
- NÃO inclua personagens que já estão na lista de conhecidos
- NÃO inclua pronomes ou referências vagas ("ele", "a garota", "o velho")
- Inclua apenas personagens com NOME PRÓPRIO explícito no texto

## REGRAS PARA RELACIONAMENTOS
- Sugira relacionamentos APENAS quando houver evidência clara no texto
- Tipos válidos: ally, rival, mentor, student, enemy, lover, family, neutral
- NÃO invente relacionamentos sem evidência textual

## REGRAS PARA EVOLUÇÕES DE RELACIONAMENTO
- Sugira evolução APENAS quando o texto mostrar MUDANÇA CLARA na dinâmica entre dois personagens
- A evolução deve ser justificada por eventos concretos no texto
- NÃO sugira evolução se a dinâmica permanece a mesma

## REGRAS PARA EVOLUÇÕES DE PODERES
- Detecte quando um poder existente MUDA no texto: sobe de nível, ganha nova forma, nova limitação, é selado, sofre mutação, ou desperta
- O personagem DEVE estar na lista de personagens conhecidos COM poderes registrados
- Tipos de mudança: level_up, new_form, new_limitation, awakening, seal, mutation
- Para new_form, inclua nome e descrição da nova forma
- NÃO sugira evolução de poder se não houver evidência clara no texto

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
  ],
  "suggested_evolutions": [
    {
      "from": "Nome personagem A",
      "to": "Nome personagem B",
      "currentType": "tipo atual do relacionamento",
      "newType": "novo tipo sugerido",
      "reason": "Justificativa baseada nos eventos do texto",
      "confidence": "high|medium|low"
    }
  ],
  "suggested_power_evolutions": [
    {
      "characterName": "Nome do personagem",
      "powerName": "Nome do poder",
      "change": "level_up|new_form|new_limitation|awakening|seal|mutation",
      "description": "O que mudou e por quê",
      "newFormName": "Nome da nova forma (apenas se change=new_form)",
      "newFormDescription": "Descrição da nova forma (apenas se change=new_form)",
      "confidence": "high|medium|low"
    }
  ]
}

Se não houver detecções, retorne arrays vazios.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { text, knownCharacters, existingRelationships, characterPowers } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!text || text.trim().length < 50) {
      return new Response(JSON.stringify({ new_characters: [], suggested_relationships: [], suggested_evolutions: [], suggested_power_evolutions: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const knownList = (knownCharacters || []).join(", ") || "Nenhum";
    
    const existingRels = (existingRelationships || [])
      .map((r: any) => `${r.from} ↔ ${r.to} [${r.type}]${r.description ? ` "${r.description}"` : ""}`)
      .join("\n") || "Nenhum";

    const powersInfo = (characterPowers || [])
      .map((cp: any) => `${cp.name}: ${(cp.powers || []).map((p: any) => `${p.name} (Nv.${p.level || 1}, ${p.type})`).join(", ")}`)
      .join("\n") || "Nenhum";

    const userPrompt = `Personagens já conhecidos (NÃO incluir como novos): ${knownList}

Relacionamentos já existentes (NÃO duplicar, mas PODE sugerir evoluções):
${existingRels}

Poderes registrados dos personagens (PODE sugerir evoluções):
${powersInfo}

Texto a analisar:
"""
${text.slice(0, 8000)}
"""

Identifique NOVOS personagens, sugira RELACIONAMENTOS, detecte EVOLUÇÕES de relacionamentos e EVOLUÇÕES DE PODERES baseados nas interações no texto.`;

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
        max_tokens: 2500,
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
      parsed = { new_characters: [], suggested_relationships: [], suggested_evolutions: [], suggested_power_evolutions: [] };
    }

    parsed.new_characters = parsed.new_characters || [];
    parsed.suggested_relationships = parsed.suggested_relationships || [];
    parsed.suggested_evolutions = parsed.suggested_evolutions || [];
    parsed.suggested_power_evolutions = parsed.suggested_power_evolutions || [];

    // Filter out duplicate relationships
    if (existingRelationships?.length && parsed.suggested_relationships.length) {
      const existingSet = new Set(
        existingRelationships.map((r: any) => `${r.from}|${r.to}|${r.type}`)
      );
      parsed.suggested_relationships = parsed.suggested_relationships.filter(
        (r: any) => !existingSet.has(`${r.from}|${r.to}|${r.type}`) && !existingSet.has(`${r.to}|${r.from}|${r.type}`)
      );
    }

    // Validate evolutions against existing relationships
    if (existingRelationships?.length && parsed.suggested_evolutions.length) {
      parsed.suggested_evolutions = parsed.suggested_evolutions.filter((ev: any) => {
        return existingRelationships.some((r: any) =>
          ((r.from === ev.from && r.to === ev.to) || (r.from === ev.to && r.to === ev.from)) &&
          r.type === ev.currentType &&
          r.type !== ev.newType
        );
      });
    } else {
      parsed.suggested_evolutions = [];
    }

    // Validate power evolutions against known character powers
    if (characterPowers?.length && parsed.suggested_power_evolutions.length) {
      parsed.suggested_power_evolutions = parsed.suggested_power_evolutions.filter((pe: any) => {
        return characterPowers.some((cp: any) =>
          cp.name === pe.characterName &&
          (cp.powers || []).some((p: any) => p.name === pe.powerName)
        );
      });
    } else {
      parsed.suggested_power_evolutions = [];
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
