import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ═══════════════════════════════════════════════════════════════════════════════
// SISTEMA DE ABSORÇÃO DE LORE COM CLASSIFICAÇÃO NARRATIVA
// ═══════════════════════════════════════════════════════════════════════════════

const SYSTEM_PROMPT = `Você é um assistente especializado em extração e CLASSIFICAÇÃO de worldbuilding para Light Novels.

═══════════════════════════════════════════════════════════════════════════════
PARTE 1: EXTRAÇÃO DE INFORMAÇÕES
═══════════════════════════════════════════════════════════════════════════════

Analise o texto e extraia informações nas categorias:

1. **personagens**: APENAS personagens com nome próprio (não raças)
2. **locais**: Lugares específicos (tavernas, guildas, masmorras, salas)
3. **cidades**: Cidades, vilas, reinos, países
4. **habilidades**: Sistemas de magia, poderes, técnicas, skills
5. **criaturas**: Raças inteligentes (humanos, elfos, vampiros) E monstros

⚠️ REGRAS DE EXTRAÇÃO:
- Descrições curtas: máximo 1-2 frases
- Extraia apenas o essencial que é ÚTIL para continuidade
- Dragões, elfos, vampiros = criaturas, não personagens
- Personagens precisam ter NOME PRÓPRIO

═══════════════════════════════════════════════════════════════════════════════
PARTE 2: CLASSIFICAÇÃO NARRATIVA DE CADA ELEMENTO
═══════════════════════════════════════════════════════════════════════════════

Para CADA elemento extraído, classifique seu papel narrativo:

🎨 **DECORATIVO**: Elemento de ambientação sem função na trama
   - Serve para criar atmosfera
   - Pode ser ignorado sem prejuízo
   - Exemplo: "a taverna tinha mesas de carvalho escuro"

⚙️ **FUNCIONAL**: Elemento que move ou suporta a trama
   - Necessário para entender eventos
   - Personagens importantes, locais-chave, habilidades usadas
   - Exemplo: "a Guilda dos Caçadores onde o protagonista trabalha"

🔮 **FORESHADOWING**: Elemento que sugere eventos futuros
   - Menções aparentemente casuais que podem ser importantes depois
   - Detalhes misteriosos, reações estranhas
   - Exemplo: "a cicatriz em forma de lua que ele esconde"

═══════════════════════════════════════════════════════════════════════════════
PARTE 3: ANÁLISE DE ARCOS E RELACIONAMENTOS
═══════════════════════════════════════════════════════════════════════════════

Além da extração, identifique:

**Arcos Emocionais Detectados:**
- Qual é o estado emocional atual do protagonista?
- Há conflitos internos em andamento?
- Que relacionamentos estão em desenvolvimento?

**Elementos de Tensão:**
- Conflitos abertos
- Mistérios não resolvidos
- Promessas/expectativas criadas

**Atmosfera Dominante:**
- Tom geral da narrativa (sombrio, épico, leve, etc.)

═══════════════════════════════════════════════════════════════════════════════
FORMATO DE RESPOSTA
═══════════════════════════════════════════════════════════════════════════════

Responda APENAS com JSON válido no formato:

{
  "summary": "Resumo do que acontece em 2-3 frases",
  "tags": ["gênero1", "tema1", "tom"],
  "atmosfera": "Tom narrativo dominante",
  "arco_emocional": "Estado emocional atual do protagonista",
  "conflitos_abertos": ["conflito1", "conflito2"],
  "personagens": [
    {
      "name": "Nome",
      "description": "Descrição curta",
      "role": "funcional|decorativo|foreshadowing",
      "emotional_state": "Estado emocional atual (se relevante)"
    }
  ],
  "locais": [
    {
      "name": "Nome",
      "description": "Descrição curta",
      "role": "funcional|decorativo|foreshadowing"
    }
  ],
  "cidades": [
    {
      "name": "Nome",
      "description": "Descrição curta",
      "role": "funcional|decorativo|foreshadowing"
    }
  ],
  "habilidades": [
    {
      "name": "Nome",
      "description": "Descrição curta",
      "role": "funcional|decorativo|foreshadowing"
    }
  ],
  "criaturas": [
    {
      "name": "Nome",
      "description": "Descrição curta",
      "role": "funcional|decorativo|foreshadowing"
    }
  ],
  "foreshadowing_detectado": [
    {
      "elemento": "Descrição do elemento",
      "possivel_significado": "O que pode indicar"
    }
  ]
}

⚠️ IMPORTANTE:
- Se um campo não tiver dados, use array vazio []
- Descrições CONCISAS (máx 2 frases)
- Priorize elementos FUNCIONAIS sobre decorativos
- Identifique foreshadowing mesmo que sutil`;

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

    console.log("Absorbing lore with narrative classification, text length:", loreText.length);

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
          { role: "user", content: `Extraia e CLASSIFIQUE as informações narrativas deste texto:\n\n${loreText.slice(0, 12000)}` },
        ],
        max_tokens: 6000,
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
          const openBrackets = (jsonStr.match(/\[/g) || []).length;
          const closeBrackets = (jsonStr.match(/\]/g) || []).length;
          const openBraces = (jsonStr.match(/\{/g) || []).length;
          const closeBraces = (jsonStr.match(/\}/g) || []).length;
          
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
      return new Response(JSON.stringify({ 
        summary: "",
        tags: [],
        atmosfera: "",
        arco_emocional: "",
        conflitos_abertos: [],
        personagens: [],
        locais: [],
        cidades: [],
        habilidades: [],
        criaturas: [],
        foreshadowing_detectado: [],
        _warning: "Resposta truncada, dados podem estar incompletos"
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Successfully parsed lore with classification:", 
      parsedLore.personagens?.length || 0, "characters,",
      parsedLore.locais?.length || 0, "locations,",
      parsedLore.foreshadowing_detectado?.length || 0, "foreshadowing elements"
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
