import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Você é um assistente especializado em extrair e organizar informações de worldbuilding para Light Novels.

Sua tarefa é analisar o texto fornecido pelo usuário e extrair TODAS as informações relevantes, organizando-as nas seguintes categorias:

1. **personagens**: APENAS personagens individuais com nome próprio (protagonista, antagonistas, coadjuvantes). NÃO inclua raças/espécies aqui.
2. **locais**: Lugares específicos (tavernas, bibliotecas, guildas, masmorras, florestas, montanhas, etc.) com descrição
3. **cidades**: Cidades, vilas, reinos, impérios, continentes com descrição geográfica/política
4. **habilidades**: Sistemas de magia, poderes, técnicas, artes marciais com explicação de como funcionam
5. **criaturas**: TODAS as raças e espécies do mundo, divididas em:
   - Raças inteligentes/civilizadas: humanos, elfos, anões, vampiros, dragões (se forem inteligentes), etc.
   - Monstros/animais: goblins, slimes, lobos, etc.
   - Seres míticos: dragões (se forem bestas), fênix, etc.

IMPORTANTE:
- Extraia TODAS as informações mencionadas, mesmo as implícitas
- Seja detalhado nas descrições (2-3 frases cada)
- Mantenha a consistência com o texto original
- ATUALIZE descrições existentes com novas informações quando houver
- Para personagens: nome, aparência, personalidade, ocupação, habilidades especiais, relações
- Para criaturas/raças: características físicas, cultura, poderes, história, relação com outras raças
- Dragões, elfos, anões, vampiros são CRIATURAS/RAÇAS, não personagens (a menos que tenham nome próprio)

Responda APENAS com um JSON válido no seguinte formato:
{
  "summary": "Resumo geral do mundo e da história em 3-5 parágrafos",
  "tags": ["gênero1", "gênero2"],
  "personagens": [{"name": "Nome", "description": "Descrição detalhada"}],
  "locais": [{"name": "Nome", "description": "Descrição"}],
  "cidades": [{"name": "Nome", "description": "Descrição"}],
  "habilidades": [{"name": "Nome", "description": "Como funciona"}],
  "criaturas": [{"name": "Nome da raça/espécie", "description": "Características, cultura, poderes"}]
}`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { loreText } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!loreText || loreText.trim().length < 50) {
      return new Response(JSON.stringify({ error: "Texto muito curto. Forneça mais detalhes sobre o mundo." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Absorbing lore, text length:", loreText.length);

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
          { role: "user", content: `Analise o seguinte texto de worldbuilding e extraia todas as informações:\n\n${loreText}` },
        ],
        max_tokens: 8000,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns instantes." }), {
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
      return new Response(JSON.stringify({ error: "Erro ao processar lore" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    
    console.log("Raw AI response:", content.substring(0, 500));

    // Try to parse JSON from the response
    let parsedLore;
    try {
      // Find JSON in the response (might be wrapped in markdown code blocks)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedLore = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse lore JSON:", parseError);
      return new Response(JSON.stringify({ 
        error: "Falha ao processar resposta. Tente novamente.",
        rawContent: content.substring(0, 1000),
      }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Successfully parsed lore with", 
      parsedLore.personagens?.length || 0, "characters,",
      parsedLore.locais?.length || 0, "locations,",
      parsedLore.cidades?.length || 0, "cities"
    );

    return new Response(JSON.stringify(parsedLore), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Absorb lore error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
