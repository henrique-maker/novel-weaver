import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ARCHETYPE_PROMPT = `Você é um especialista em construção de personagens para Light Novels e ficção.

Sua função é criar um ARQUÉTIPO DETALHADO para um personagem, usando referências de personagens conhecidos como base.

## INSTRUÇÕES

Quando o usuário fornecer referências (ex: "Sukuna", "Gojo Satoru", "Itachi Uchiha"), analise:
- Traços de personalidade dominantes
- Motivações centrais
- Padrões de comportamento
- Estilo de fala e comunicação
- Filosofia/visão de mundo
- Relação com poder e conflito

Combine essas referências com a descrição do usuário para criar um arquétipo ÚNICO.

## FORMATO DE RESPOSTA (JSON)

Responda APENAS com um JSON válido no seguinte formato:
{
  "archetype": "Descrição completa do arquétipo em 2-3 parágrafos. Inclua personalidade, motivações, conflitos internos, filosofia de vida e como se comporta em diferentes situações.",
  "personality": "Traços de personalidade principais separados por vírgula (3-5 traços)",
  "voiceStyle": "Como o personagem fala: tom, nível de formalidade, peculiaridades",
  "speechPatterns": "Padrões de fala específicos: tiques verbais, expressões recorrentes, maneirismos",
  "motivations": "O que move o personagem: objetivos, medos, desejos profundos",
  "backstory_suggestion": "Sugestão breve de backstory que justifica o arquétipo (2-3 frases)",
  "suggested_powers": [
    {
      "name": "Nome do poder/habilidade",
      "type": "offensive|defensive|support|passive|special",
      "description": "Descrição do poder",
      "limitations": "Limitações e fraquezas",
      "cost": "Custo de uso (energia, consequências)",
      "evolution": "Como pode evoluir no futuro"
    }
  ]
}

## REGRAS
- Crie algo ORIGINAL inspirado nas referências, não uma cópia
- Os poderes devem ter limitações realistas (dentro do universo)
- Personalidade deve ter nuances (não unidimensional)
- Combine referências de forma criativa
- Se não conhecer uma referência, baseie-se no nome e contexto fornecido
- Responda APENAS o JSON, sem markdown ou explicações`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { characterName, references, description, role, existingContext } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const userPrompt = `Crie um arquétipo para o seguinte personagem:

**Nome:** ${characterName || "A definir"}
**Papel na história:** ${role || "protagonista"}
**Referências de personagens:** ${references || "Nenhuma - crie livremente"}
**Descrição do usuário:** ${description || "Nenhuma descrição fornecida"}

${existingContext ? `**Contexto do mundo:**\n${existingContext}` : ""}

Gere o arquétipo completo em JSON.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-5",
        messages: [
          { role: "system", content: ARCHETYPE_PROMPT },
          { role: "user", content: userPrompt },
        ],
        max_completion_tokens: 3000,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("AI error:", response.status, err);
      throw new Error(`AI error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    
    // Parse JSON from response (handle markdown code blocks)
    let parsed;
    try {
      const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(jsonStr);
    } catch {
      console.error("Failed to parse AI response as JSON:", content);
      throw new Error("Resposta da IA não é JSON válido");
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Build archetype error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
