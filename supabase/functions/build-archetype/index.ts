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

const REGEN_FIELD_PROMPT = `Você é um especialista em construção de personagens para Light Novels e ficção.

O usuário já tem um personagem parcialmente definido e quer REGENERAR UM CAMPO ESPECÍFICO do arquétipo.

## INSTRUÇÕES
- Mantenha coerência com os outros campos existentes do personagem
- Gere algo DIFERENTE e MELHOR do que o valor atual
- Seja criativo mas consistente com o perfil geral
- Responda APENAS com JSON válido

## CAMPOS REGENERÁVEIS E FORMATOS

Se o campo for "archetype":
{ "archetype": "Nova descrição do arquétipo em 2-3 parágrafos" }

Se for "personality":
{ "personality": "Novos traços de personalidade (3-5 traços)" }

Se for "voiceStyle":
{ "voiceStyle": "Novo estilo de voz" }

Se for "speechPatterns":
{ "speechPatterns": "Novos padrões de fala" }

Se for "motivations":
{ "motivations": "Novas motivações" }

Se for "backstory":
{ "backstory_suggestion": "Nova backstory (2-3 frases)" }

Se for "powers":
{ "suggested_powers": [{ "name": "...", "type": "offensive|defensive|support|passive|special", "description": "...", "limitations": "...", "cost": "...", "evolution": "..." }] }

Responda APENAS o JSON do campo solicitado, sem markdown.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { characterName, references, description, role, existingContext, regenerateField, currentProfile } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    let systemPrompt: string;
    let userPrompt: string;

    if (regenerateField && currentProfile) {
      // Field-specific regeneration
      systemPrompt = REGEN_FIELD_PROMPT;
      
      const profileSummary = `Nome: ${currentProfile.name || characterName}
Papel: ${currentProfile.role || role || "protagonista"}
Referências: ${currentProfile.archetypeReferences || references || "Nenhuma"}
Arquétipo atual: ${currentProfile.archetype || "N/A"}
Personalidade atual: ${currentProfile.personality || "N/A"}
Voz atual: ${currentProfile.voiceStyle || "N/A"}
Padrões de fala atuais: ${currentProfile.speechPatterns || "N/A"}
Motivações atuais: ${currentProfile.motivations || "N/A"}
Backstory atual: ${currentProfile.backstory || "N/A"}
Poderes atuais: ${(currentProfile.powers || []).map((p: any) => p.name).join(", ") || "Nenhum"}`;

      const fieldLabels: Record<string, string> = {
        archetype: "Arquétipo (descrição completa)",
        personality: "Personalidade (traços)",
        voiceStyle: "Estilo de voz",
        speechPatterns: "Padrões de fala",
        motivations: "Motivações",
        backstory: "Backstory",
        powers: "Poderes e habilidades",
      };

      userPrompt = `Perfil atual do personagem:
${profileSummary}

${existingContext ? `Contexto do mundo:\n${existingContext}` : ""}

REGENERE APENAS o campo: **${fieldLabels[regenerateField] || regenerateField}**

Gere algo diferente e melhor que o valor atual, mantendo coerência com o resto do perfil.`;
    } else {
      // Full archetype generation
      systemPrompt = ARCHETYPE_PROMPT;
      userPrompt = `Crie um arquétipo para o seguinte personagem:

**Nome:** ${characterName || "A definir"}
**Papel na história:** ${role || "protagonista"}
**Referências de personagens:** ${references || "Nenhuma - crie livremente"}
**Descrição do usuário:** ${description || "Nenhuma descrição fornecida"}

${existingContext ? `**Contexto do mundo:**\n${existingContext}` : ""}

Gere o arquétipo completo em JSON.`;
    }

    const models = regenerateField 
      ? ["google/gemini-2.5-flash", "google/gemini-2.5-pro"] 
      : ["google/gemini-2.5-pro", "google/gemini-2.5-flash"];
    
    let parsed = null;
    let lastError = "";

    for (const model of models) {
      try {
        console.log(`Trying model: ${model}`);
        const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            max_completion_tokens: regenerateField === "powers" ? 2000 : (regenerateField ? 800 : 3000),
          }),
        });

        if (!response.ok) {
          if (response.status === 429) {
            return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
              status: 429,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          if (response.status === 402) {
            return new Response(JSON.stringify({ error: "Payment required" }), {
              status: 402,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          const err = await response.text();
          console.error(`AI error with ${model}:`, response.status, err);
          lastError = `AI error ${response.status} with ${model}`;
          continue;
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || "";
        
        if (!content || content.trim().length === 0) {
          console.error(`Empty response from ${model}`);
          lastError = `Empty response from ${model}`;
          continue;
        }

        const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
        parsed = JSON.parse(jsonMatch ? jsonMatch[0] : jsonStr);
        break; // success
      } catch (e) {
        console.error(`Failed with model ${model}:`, e);
        lastError = e instanceof Error ? e.message : String(e);
        continue;
      }
    }

    if (!parsed) {
      throw new Error(`Falha ao gerar arquétipo: ${lastError}`);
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
