import { Swords, Eye, Dumbbell, Map, Heart, Skull, Crown, Sparkles, Users, Shield } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface SceneTemplate {
  id: string;
  name: string;
  icon: LucideIcon;
  description: string;
  color: string;
  config: {
    title: string;
    type: "dramatic" | "functional" | "breather";
    tension: "low" | "medium" | "high" | "explosive";
    conflict: string;
    emotionalTone: string;
    notes: string;
  };
}

export const SCENE_TEMPLATES: SceneTemplate[] = [
  {
    id: "confronto",
    name: "Confronto",
    icon: Swords,
    description: "Batalha, duelo ou embate direto entre personagens com tensão crescente",
    color: "text-red-400 bg-red-400/10 border-red-400/30",
    config: {
      title: "Confronto decisivo",
      type: "dramatic",
      tension: "explosive",
      conflict: "Dois lados opostos se encontram em um embate inevitável. O resultado definirá o rumo da narrativa.",
      emotionalTone: "tensão crescente → clímax explosivo → consequências reverberantes",
      notes: "Foco em coreografia de ação fluida, intercalar golpes com diálogos curtos e revelações. Usar ambiente como elemento ativo no combate.",
    },
  },
  {
    id: "revelacao",
    name: "Revelação",
    icon: Eye,
    description: "Segredo exposto, verdade chocante ou plot twist que muda tudo",
    color: "text-purple-400 bg-purple-400/10 border-purple-400/30",
    config: {
      title: "A verdade revelada",
      type: "dramatic",
      tension: "high",
      conflict: "Uma verdade oculta vem à tona, forçando os personagens a reavaliar tudo o que sabiam.",
      emotionalTone: "suspense crescente → choque → reavaliação silenciosa",
      notes: "Construir tensão com pistas sutis antes da revelação. Focar nas reações dos personagens. Deixar o leitor processar o impacto.",
    },
  },
  {
    id: "treinamento",
    name: "Treinamento",
    icon: Dumbbell,
    description: "Evolução de poder, aprendizado de técnica ou superação de limite",
    color: "text-amber-400 bg-amber-400/10 border-amber-400/30",
    config: {
      title: "Superando limites",
      type: "functional",
      tension: "medium",
      conflict: "O protagonista enfrenta seus próprios limites enquanto tenta dominar uma nova habilidade ou técnica.",
      emotionalTone: "frustração → perseverança → breakthrough satisfatório",
      notes: "Mostrar falhas antes do sucesso. Usar o mentor/parceiro como espelho. Conectar o progresso com o arco emocional do personagem.",
    },
  },
  {
    id: "viagem",
    name: "Viagem",
    icon: Map,
    description: "Jornada entre locais, worldbuilding e interações de caminho",
    color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30",
    config: {
      title: "A jornada continua",
      type: "breather",
      tension: "low",
      conflict: "O grupo atravessa um novo território, descobrindo aspectos do mundo e estreitando laços entre si.",
      emotionalTone: "contemplação serena → curiosidade → conexão interpessoal",
      notes: "Worldbuilding orgânico através de observações e diálogos naturais. Descrever paisagens sensorialmente. Semear foreshadowing sutil.",
    },
  },
  {
    id: "romance",
    name: "Romance",
    icon: Heart,
    description: "Desenvolvimento romântico, confissão ou momento íntimo entre personagens",
    color: "text-pink-400 bg-pink-400/10 border-pink-400/30",
    config: {
      title: "Corações em conflito",
      type: "dramatic",
      tension: "medium",
      conflict: "Sentimentos não ditos criam tensão entre personagens que precisam confrontar o que sentem.",
      emotionalTone: "vulnerabilidade nervosa → aproximação hesitante → conexão genuína",
      notes: "Linguagem corporal sutil é mais poderosa que declarações diretas. Usar silêncios e olhares. Intercalar humor leve para aliviar tensão.",
    },
  },
  {
    id: "tragedia",
    name: "Tragédia",
    icon: Skull,
    description: "Perda, sacrifício ou consequência devastadora que marca os personagens",
    color: "text-gray-400 bg-gray-400/10 border-gray-400/30",
    config: {
      title: "O preço a pagar",
      type: "dramatic",
      tension: "high",
      conflict: "Uma perda irreversível força os personagens a confrontar a mortalidade e o peso de suas escolhas.",
      emotionalTone: "pressentimento sombrio → impacto devastador → luto silencioso",
      notes: "Não apressar o momento emocional. Dar espaço para o luto reverberar. Contrastar memórias felizes com o presente.",
    },
  },
  {
    id: "politica",
    name: "Intriga Política",
    icon: Crown,
    description: "Manipulação, alianças e jogos de poder entre facções",
    color: "text-yellow-400 bg-yellow-400/10 border-yellow-400/30",
    config: {
      title: "Movimentos nas sombras",
      type: "functional",
      tension: "high",
      conflict: "Facções rivais manobram por poder enquanto alianças são testadas e traições se formam.",
      emotionalTone: "desconfiança calculada → revelação de jogada → reposicionamento estratégico",
      notes: "Diálogos com duplo sentido. Cada personagem tem agenda oculta. Informação é a verdadeira arma.",
    },
  },
  {
    id: "despertar",
    name: "Despertar de Poder",
    icon: Sparkles,
    description: "Momento de power-up, awakening ou evolução dramática de habilidades",
    color: "text-cyan-400 bg-cyan-400/10 border-cyan-400/30",
    config: {
      title: "Despertar interior",
      type: "dramatic",
      tension: "explosive",
      conflict: "Pressionado ao limite, o personagem desbloqueia um novo nível de poder que muda o equilíbrio da situação.",
      emotionalTone: "desespero → resistência interna → liberação catártica",
      notes: "O despertar deve ser emocional, não apenas mecânico. Conectar com trauma ou desejo profundo. Efeitos visuais grandiosos.",
    },
  },
  {
    id: "reuniao",
    name: "Reunião / Reencontro",
    icon: Users,
    description: "Reencontro de aliados, formação de grupo ou reconciliação",
    color: "text-blue-400 bg-blue-400/10 border-blue-400/30",
    config: {
      title: "Caminhos que se cruzam",
      type: "breather",
      tension: "low",
      conflict: "Personagens separados se reencontram, trazendo novas informações e perspectivas que mudam o cenário.",
      emotionalTone: "alívio nostálgico → atualização tensa → renovação de propósito",
      notes: "Mostrar como cada personagem mudou durante a separação. Humor do reencontro contrasta com a gravidade da situação.",
    },
  },
  {
    id: "defesa",
    name: "Defesa / Cerco",
    icon: Shield,
    description: "Proteção de algo importante, resistência contra invasão ou ataque",
    color: "text-orange-400 bg-orange-400/10 border-orange-400/30",
    config: {
      title: "A linha que não pode cair",
      type: "dramatic",
      tension: "explosive",
      conflict: "Os personagens devem defender algo precioso contra forças superiores, testando seus limites e convicções.",
      emotionalTone: "determinação férrea → pressão crescente → sacrifício e resiliência",
      notes: "Escalar a pressão progressivamente. Cada onda é mais difícil. Momentos de camaradagem entre ondas de ataque.",
    },
  },
];
