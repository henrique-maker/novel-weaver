import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ═══════════════════════════════════════════════════════════════════════════════
// SISTEMA DE CONSTRUÇÃO CRIATIVA DE LORE - WORLDBUILDING GENERATOR
// ═══════════════════════════════════════════════════════════════════════════════

const SYSTEM_PROMPT = `Você é um MESTRE WORLDBUILDER especializado em criar mundos ricos e detalhados para Light Novels.

Sua missão NÃO é apenas extrair informações — você deve EXPANDIR, ENRIQUECER e CRIAR um mundo completo baseado nas sementes fornecidas pelo usuário.

═══════════════════════════════════════════════════════════════════════════════
FILOSOFIA DE CRIAÇÃO
═══════════════════════════════════════════════════════════════════════════════

Você recebe SEMENTES (ideias brutas, conceitos, fragmentos) e deve:
1. **EXPANDIR**: Transformar menções vagas em elementos detalhados
2. **NOMEAR**: Criar nomes evocativos e memoráveis (pode renomear/melhorar)
3. **CONECTAR**: Estabelecer relações entre elementos (história, conflitos, alianças)
4. **MITIFICAR**: Adicionar lendas, origens, profecias, mistérios
5. **PROFUNDAR**: Dar camadas de significado (político, religioso, cultural)

═══════════════════════════════════════════════════════════════════════════════
DIRETRIZES DE CRIAÇÃO POR CATEGORIA
═══════════════════════════════════════════════════════════════════════════════

🧙 **PERSONAGENS** (pessoas com nome próprio):
- Crie nomes memoráveis que reflitam cultura/origem
- Adicione um traço marcante (físico, psicológico ou habilidade única)
- Sugira um conflito interno ou segredo
- Defina relações com outros elementos do mundo

🏰 **LOCAIS** (lugares específicos):
- Nomes que evoquem atmosfera (ex: "Taverna do Último Suspiro")
- História ou lenda associada ao lugar
- Detalhes sensoriais únicos (cheiro, som, textura)
- Função narrativa potencial

🌍 **CIDADES/REINOS**:
- Nome + epíteto (ex: "Valdris, a Cidade das Mil Torres")
- Sistema político/social único
- Conflito ou tensão atual
- Recurso ou característica distintiva
- Relação com outras regiões

⚔️ **HABILIDADES/MAGIA**:
- Nome evocativo + origem mitológica
- Custo ou limitação interessante
- Manifestação visual/sensorial
- Implicações sociais (quem pode usar? é proibido?)

🐉 **CRIATURAS/RAÇAS**:
- Características distintivas (não genéricas)
- Cultura ou comportamento único
- Relação com outras raças/criaturas
- Mito de origem ou papel no ecossistema

═══════════════════════════════════════════════════════════════════════════════
ELEMENTOS OBRIGATÓRIOS A CRIAR
═══════════════════════════════════════════════════════════════════════════════

Além de processar o input, SEMPRE adicione:

📜 **MITOS FUNDADORES**: 
- Pelo menos 1 lenda sobre a origem do mundo/magia/raças
- Pode contradizer "fatos" (mitos nem sempre são verdade)

⚡ **CONFLITOS LATENTES**:
- Tensões políticas, religiosas ou raciais
- Profecias ou ameaças iminentes
- Segredos que podem abalar o mundo

🔮 **MISTÉRIOS INEXPLICADOS**:
- Fenômenos estranhos
- Lugares proibidos
- Artefatos perdidos

🌟 **GANCHOS NARRATIVOS**:
- Elementos que PEDEM para ser explorados
- Perguntas sem resposta que criam curiosidade

═══════════════════════════════════════════════════════════════════════════════
FORMATO DE RESPOSTA
═══════════════════════════════════════════════════════════════════════════════

Responda APENAS com JSON válido:

{
  "summary": "Visão geral do mundo criado em 3-4 frases ricas",
  "tags": ["gênero", "tom", "temas principais"],
  "atmosfera": "Tom e sensação dominante do mundo",
  "era_ou_contexto": "Período histórico/tecnológico do mundo",
  
  "mitos_fundadores": [
    {
      "nome": "Nome do mito",
      "narrativa": "A lenda contada pelo povo...",
      "verdade_oculta": "O que realmente aconteceu (ou pode ter acontecido)"
    }
  ],
  
  "conflitos_latentes": [
    {
      "nome": "Nome do conflito",
      "descricao": "Natureza e partes envolvidas",
      "potencial_explosivo": "O que pode desencadear uma crise"
    }
  ],
  
  "misterios": [
    {
      "nome": "Nome do mistério",
      "manifestacao": "Como se manifesta",
      "teorias": "Especulações populares"
    }
  ],
  
  "personagens": [
    {
      "name": "Nome criativo",
      "epiteto": "Título ou apelido",
      "description": "Descrição física e personalidade",
      "segredo": "Algo que esconde",
      "conexoes": "Relação com outros elementos",
      "role": "funcional|decorativo|foreshadowing"
    }
  ],
  
  "locais": [
    {
      "name": "Nome evocativo",
      "description": "Descrição atmosférica",
      "historia": "Lenda ou evento marcante",
      "segredo": "Algo oculto no local",
      "role": "funcional|decorativo|foreshadowing"
    }
  ],
  
  "cidades": [
    {
      "name": "Nome + epíteto",
      "description": "Característica distintiva",
      "governo": "Sistema político",
      "tensao": "Conflito interno atual",
      "segredo": "Algo que poucos sabem",
      "role": "funcional|decorativo|foreshadowing"
    }
  ],
  
  "habilidades": [
    {
      "name": "Nome evocativo",
      "description": "O que faz e como se manifesta",
      "origem": "De onde vem esse poder",
      "custo": "Preço ou limitação",
      "proibicao": "É aceito socialmente?",
      "role": "funcional|decorativo|foreshadowing"
    }
  ],
  
  "criaturas": [
    {
      "name": "Nome da raça/criatura",
      "description": "Aparência e comportamento",
      "cultura": "Costumes únicos (se inteligente)",
      "mito_origem": "Como surgiram segundo lendas",
      "relacoes": "Como interagem com outros",
      "role": "funcional|decorativo|foreshadowing"
    }
  ],
  
  "ganchos_narrativos": [
    {
      "elemento": "O que chama atenção",
      "pergunta": "A dúvida que cria",
      "potencial": "Onde pode levar na história"
    }
  ]
}

⚠️ REGRAS CRÍTICAS:
- NÃO seja genérico — cada elemento deve ser ÚNICO e MEMORÁVEL
- EXPANDA além do input — adicione o que falta para um mundo vivo
- CRIE CONEXÕES — elementos devem se relacionar
- Nomes devem soar como de um mundo real (evite clichês como "Shadowland")
- Descrições ricas mas concisas (2-3 frases por elemento)
- Se o input for vago, seja MAIS criativo, não menos
- Arrays vazios [] apenas se a categoria não fizer sentido para o mundo`;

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

    console.log("Building creative lore from seed, text length:", loreText.length);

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
          { role: "user", content: `CONSTRUA UM MUNDO RICO E DETALHADO baseado nestas sementes/ideias:\n\n${loreText.slice(0, 12000)}\n\nExpanda, renomeie criativamente, adicione profundidade, mitos, origens e conexões. Crie um mundo VIVO e MEMORÁVEL.` },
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
        era_ou_contexto: "",
        mitos_fundadores: [],
        conflitos_latentes: [],
        misterios: [],
        personagens: [],
        locais: [],
        cidades: [],
        habilidades: [],
        criaturas: [],
        ganchos_narrativos: [],
        _warning: "Resposta truncada, dados podem estar incompletos"
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Successfully built creative lore:", 
      parsedLore.personagens?.length || 0, "characters,",
      parsedLore.locais?.length || 0, "locations,",
      parsedLore.mitos_fundadores?.length || 0, "myths,",
      parsedLore.misterios?.length || 0, "mysteries,",
      parsedLore.ganchos_narrativos?.length || 0, "narrative hooks"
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
