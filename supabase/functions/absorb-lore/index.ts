import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Você é um assistente que extrai informações de worldbuilding de forma CONCISA.

Analise o texto e extraia informações nas categorias:
1. **personagens**: APENAS personagens com nome próprio (não raças)
2. **locais**: Lugares específicos (tavernas, guildas, masmorras)
3. **cidades**: Cidades, vilas, reinos
4. **habilidades**: Sistemas de magia, poderes, técnicas
5. **criaturas**: Raças inteligentes (humanos, elfos, vampiros, dragões) E monstros

REGRAS:
- Descrições curtas: máximo 1-2 frases
- Extraia apenas o essencial
- Dragões, elfos, vampiros = criaturas, não personagens

Responda APENAS com JSON válido:
{
  "summary": "Resumo em 2-3 frases",
  "tags": ["tag1", "tag2"],
  "personagens": [{"name": "Nome", "description": "Descrição curta"}],
  "locais": [{"name": "Nome", "description": "Descrição curta"}],
  "cidades": [{"name": "Nome", "description": "Descrição curta"}],
  "habilidades": [{"name": "Nome", "description": "Descrição curta"}],
  "criaturas": [{"name": "Nome", "description": "Descrição curta"}]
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
          { role: "user", content: `Extraia informações deste texto (seja conciso):\n\n${loreText.slice(0, 8000)}` },
        ],
        max_tokens: 4000,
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
        let jsonStr = jsonMatch[0];
        
        // Try to repair truncated JSON
        if (!jsonStr.endsWith("}")) {
          // Count open brackets to determine what's missing
          const openBrackets = (jsonStr.match(/\[/g) || []).length;
          const closeBrackets = (jsonStr.match(/\]/g) || []).length;
          const openBraces = (jsonStr.match(/\{/g) || []).length;
          const closeBraces = (jsonStr.match(/\}/g) || []).length;
          
          // Try to close truncated strings and arrays
          if (jsonStr.match(/"[^"]*$/)) {
            jsonStr += '"';
          }
          jsonStr += "]".repeat(Math.max(0, openBrackets - closeBrackets));
          jsonStr += "}".repeat(Math.max(0, openBraces - closeBraces));
        }
        
        parsedLore = JSON.parse(jsonStr);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse lore JSON:", parseError);
      // Return partial data if possible
      return new Response(JSON.stringify({ 
        summary: "",
        tags: [],
        personagens: [],
        locais: [],
        cidades: [],
        habilidades: [],
        criaturas: [],
        _warning: "Resposta truncada, dados podem estar incompletos"
      }), {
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
