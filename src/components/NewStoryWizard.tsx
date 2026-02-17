import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles, User, Globe, Sword, ChevronRight, ChevronLeft, Check, Wand2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CharacterProfile, CharacterPower } from "@/components/CharacterProfilesDialog";
import { StoryContextData, ContextItem } from "@/components/StoryContextSection";
import { cn } from "@/lib/utils";

interface NewStoryWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: (data: {
    title: string;
    protagonist: CharacterProfile;
    worldContext: StoryContextData;
    worldDescription: string;
    tags: string[];
  }) => void;
}

const STEPS = [
  { label: "Protagonista", icon: User, description: "Defina quem é o herói da história" },
  { label: "Mundo", icon: Globe, description: "Construa o mundo onde a história acontece" },
  { label: "Finalizar", icon: Check, description: "Revise e comece a escrever" },
];

const EMPTY_POWER: CharacterPower = {
  name: "", type: "offensive", description: "", limitations: "", cost: "", evolution: "",
  level: 1, currentForm: "Base", forms: [{ name: "Base", description: "Forma inicial", unlocked: true }], evolutionHistory: [],
};

export function NewStoryWizard({ open, onOpenChange, onComplete }: NewStoryWizardProps) {
  const [step, setStep] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);

  // Step 1: Protagonist
  const [charName, setCharName] = useState("");
  const [charRole, setCharRole] = useState<string>("protagonist");
  const [charReferences, setCharReferences] = useState("");
  const [charDescription, setCharDescription] = useState("");
  const [charArchetype, setCharArchetype] = useState("");
  const [charPersonality, setCharPersonality] = useState("");
  const [charVoiceStyle, setCharVoiceStyle] = useState("");
  const [charSpeechPatterns, setCharSpeechPatterns] = useState("");
  const [charMotivations, setCharMotivations] = useState("");
  const [charBackstory, setCharBackstory] = useState("");
  const [charPowers, setCharPowers] = useState<CharacterPower[]>([]);

  // Step 2: World
  const [storyTitle, setStoryTitle] = useState("");
  const [worldDescription, setWorldDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const handleGenerateArchetype = async () => {
    if (!charName.trim() && !charReferences.trim() && !charDescription.trim()) {
      toast({ variant: "destructive", title: "Preencha ao menos o nome, referências ou descrição" });
      return;
    }

    setIsGenerating(true);
    try {
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/build-archetype`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            characterName: charName,
            references: charReferences,
            description: charDescription,
            role: charRole,
          }),
        }
      );

      if (!resp.ok) throw new Error("Erro ao gerar arquétipo");
      const data = await resp.json();

      if (data.archetype) setCharArchetype(data.archetype);
      if (data.personality) setCharPersonality(data.personality);
      if (data.voiceStyle) setCharVoiceStyle(data.voiceStyle);
      if (data.speechPatterns) setCharSpeechPatterns(data.speechPatterns);
      if (data.motivations) setCharMotivations(data.motivations);
      if (data.backstory_suggestion) setCharBackstory(data.backstory_suggestion);
      if (data.suggested_powers?.length) {
        setCharPowers(data.suggested_powers.map((p: any) => ({
          name: p.name || "",
          type: p.type || "offensive",
          description: p.description || "",
          limitations: p.limitations || "",
          cost: p.cost || "",
          evolution: p.evolution || "",
        })));
      }

      toast({ title: "Arquétipo gerado!", description: "Revise e ajuste conforme necessário." });
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "Erro ao gerar arquétipo" });
    } finally {
      setIsGenerating(false);
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const addPower = () => {
    setCharPowers([...charPowers, { ...EMPTY_POWER }]);
  };

  const updatePower = (index: number, field: keyof CharacterPower, value: string) => {
    const updated = [...charPowers];
    updated[index] = { ...updated[index], [field]: value };
    setCharPowers(updated);
  };

  const removePower = (index: number) => {
    setCharPowers(charPowers.filter((_, i) => i !== index));
  };

  const handleComplete = () => {
    if (!charName.trim()) {
      toast({ variant: "destructive", title: "Nome do protagonista é obrigatório" });
      setStep(0);
      return;
    }

    const protagonist: CharacterProfile = {
      id: crypto.randomUUID(),
      name: charName,
      role: charRole as CharacterProfile["role"],
      voiceStyle: charVoiceStyle,
      personality: charPersonality,
      speechPatterns: charSpeechPatterns,
      archetype: charArchetype,
      archetypeReferences: charReferences,
      backstory: charBackstory,
      motivations: charMotivations,
      powers: charPowers.filter(p => p.name.trim()),
    };

    const worldContext: StoryContextData = {
      characters: [{ name: charName, description: charArchetype || charDescription }],
      locations: [],
      cities: [],
      abilities: charPowers.filter(p => p.name.trim()).map(p => ({ name: p.name, description: p.description })),
      creatures: [],
    };

    onComplete({
      title: storyTitle || `A Saga de ${charName}`,
      protagonist,
      worldContext,
      worldDescription,
      tags,
    });

    // Reset
    resetForm();
  };

  const resetForm = () => {
    setStep(0);
    setCharName(""); setCharRole("protagonist"); setCharReferences(""); setCharDescription("");
    setCharArchetype(""); setCharPersonality(""); setCharVoiceStyle(""); setCharSpeechPatterns("");
    setCharMotivations(""); setCharBackstory(""); setCharPowers([]);
    setStoryTitle(""); setWorldDescription(""); setTags([]); setTagInput("");
  };

  const canAdvance = step === 0 ? charName.trim().length > 0 : true;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); onOpenChange(v); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-primary" />
            Nova História — {STEPS[step].label}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">{STEPS[step].description}</p>
        </DialogHeader>

        {/* Step indicators */}
        <div className="flex items-center gap-2 px-1">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center gap-2 flex-1">
              <button
                onClick={() => i < step && setStep(i)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                  i === step ? "bg-primary text-primary-foreground" :
                  i < step ? "bg-primary/20 text-primary cursor-pointer" :
                  "bg-muted text-muted-foreground"
                )}
              >
                <s.icon className="w-3.5 h-3.5" />
                {s.label}
              </button>
              {i < STEPS.length - 1 && <div className={cn("flex-1 h-px", i < step ? "bg-primary/40" : "bg-border")} />}
            </div>
          ))}
        </div>

        <ScrollArea className="flex-1 max-h-[60vh] pr-4">
          {/* STEP 0: Protagonist */}
          {step === 0 && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Nome do Personagem *</Label>
                  <Input value={charName} onChange={(e) => setCharName(e.target.value)} placeholder="Ex: Kaito" />
                </div>
                <div>
                  <Label className="text-xs">Papel</Label>
                  <Select value={charRole} onValueChange={setCharRole}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="protagonist">Protagonista</SelectItem>
                      <SelectItem value="antagonist">Antagonista</SelectItem>
                      <SelectItem value="supporting">Coadjuvante</SelectItem>
                      <SelectItem value="mentor">Mentor</SelectItem>
                      <SelectItem value="rival">Rival</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label className="text-xs">Referências de personagens conhecidos</Label>
                <Input
                  value={charReferences}
                  onChange={(e) => setCharReferences(e.target.value)}
                  placeholder="Ex: Sukuna, Gojo Satoru, Itachi Uchiha"
                />
                <p className="text-xs text-muted-foreground mt-1">A IA usará como base para criar o arquétipo</p>
              </div>

              <div>
                <Label className="text-xs">Descrição livre do personagem</Label>
                <Textarea
                  value={charDescription}
                  onChange={(e) => setCharDescription(e.target.value)}
                  placeholder="Descreva como você imagina o personagem: aparência, história, personalidade..."
                  rows={3}
                />
              </div>

              <Button
                onClick={handleGenerateArchetype}
                disabled={isGenerating}
                variant="outline"
                className="w-full gap-2 border-primary/30 text-primary hover:bg-primary/10"
              >
                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {isGenerating ? "Gerando arquétipo..." : "Gerar Arquétipo com IA"}
              </Button>

              {charArchetype && (
                <div className="space-y-3 border border-primary/20 rounded-lg p-3 bg-primary/5">
                  <div>
                    <Label className="text-xs font-semibold text-primary">Arquétipo</Label>
                    <Textarea value={charArchetype} onChange={(e) => setCharArchetype(e.target.value)} rows={4} className="mt-1" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Personalidade</Label>
                      <Input value={charPersonality} onChange={(e) => setCharPersonality(e.target.value)} />
                    </div>
                    <div>
                      <Label className="text-xs">Estilo de Fala</Label>
                      <Input value={charVoiceStyle} onChange={(e) => setCharVoiceStyle(e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">Padrões de Fala</Label>
                    <Input value={charSpeechPatterns} onChange={(e) => setCharSpeechPatterns(e.target.value)} />
                  </div>
                  <div>
                    <Label className="text-xs">Motivações</Label>
                    <Textarea value={charMotivations} onChange={(e) => setCharMotivations(e.target.value)} rows={2} />
                  </div>
                  <div>
                    <Label className="text-xs">Backstory</Label>
                    <Textarea value={charBackstory} onChange={(e) => setCharBackstory(e.target.value)} rows={2} />
                  </div>
                </div>
              )}

              {/* Powers Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold flex items-center gap-1.5">
                    <Sword className="w-4 h-4 text-yellow-400" />
                    Poderes & Habilidades
                  </Label>
                  <Button variant="ghost" size="sm" onClick={addPower} className="text-xs">+ Adicionar</Button>
                </div>

                {charPowers.map((power, i) => (
                  <div key={i} className="border border-border rounded-lg p-3 space-y-2 bg-muted/30">
                    <div className="flex items-center gap-2">
                      <Input
                        value={power.name}
                        onChange={(e) => updatePower(i, "name", e.target.value)}
                        placeholder="Nome do poder"
                        className="flex-1"
                      />
                      <Select value={power.type} onValueChange={(v) => updatePower(i, "type", v)}>
                        <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="offensive">Ofensivo</SelectItem>
                          <SelectItem value="defensive">Defensivo</SelectItem>
                          <SelectItem value="support">Suporte</SelectItem>
                          <SelectItem value="passive">Passivo</SelectItem>
                          <SelectItem value="special">Especial</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removePower(i)}>×</Button>
                    </div>
                    <Textarea value={power.description} onChange={(e) => updatePower(i, "description", e.target.value)} placeholder="Descrição do poder" rows={2} />
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <Label className="text-xs">Limitações</Label>
                        <Input value={power.limitations} onChange={(e) => updatePower(i, "limitations", e.target.value)} placeholder="Fraquezas" />
                      </div>
                      <div>
                        <Label className="text-xs">Custo</Label>
                        <Input value={power.cost} onChange={(e) => updatePower(i, "cost", e.target.value)} placeholder="Energia, etc" />
                      </div>
                      <div>
                        <Label className="text-xs">Evolução</Label>
                        <Input value={power.evolution} onChange={(e) => updatePower(i, "evolution", e.target.value)} placeholder="Futuro" />
                      </div>
                    </div>
                  </div>
                ))}

                {charPowers.length === 0 && !charArchetype && (
                  <p className="text-xs text-muted-foreground text-center py-2">
                    Gere o arquétipo com IA para receber sugestões de poderes, ou adicione manualmente.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 1: World Building */}
          {step === 1 && (
            <div className="space-y-4 py-2">
              <div>
                <Label className="text-xs">Título da História</Label>
                <Input
                  value={storyTitle}
                  onChange={(e) => setStoryTitle(e.target.value)}
                  placeholder={`Ex: A Saga de ${charName || "..."}`}
                />
              </div>

              <div>
                <Label className="text-xs">Descrição do Mundo</Label>
                <Textarea
                  value={worldDescription}
                  onChange={(e) => setWorldDescription(e.target.value)}
                  placeholder="Descreva o mundo: tipo de universo (fantasia, sci-fi, etc), regras de magia/tecnologia, estrutura social, conflitos maiores, atmosfera geral..."
                  rows={6}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  A IA usará isso como base para contextualizar cada cena. Quanto mais detalhado, melhor.
                </p>
              </div>

              <div>
                <Label className="text-xs">Tags / Gêneros</Label>
                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                    placeholder="Ex: Fantasia, Ação, Dark..."
                    className="flex-1"
                  />
                  <Button variant="outline" size="sm" onClick={addTag}>+</Button>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {tags.map((t, i) => (
                    <Badge key={i} variant="secondary" className="cursor-pointer" onClick={() => setTags(tags.filter((_, j) => j !== i))}>
                      {t} ×
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Review */}
          {step === 2 && (
            <div className="space-y-4 py-2">
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-3">
                <h3 className="font-semibold text-primary flex items-center gap-2">
                  <User className="w-4 h-4" />
                  {charName}
                  <Badge variant="outline" className="text-xs">{charRole}</Badge>
                </h3>
                {charArchetype && <p className="text-sm text-muted-foreground line-clamp-3">{charArchetype}</p>}
                {charReferences && <p className="text-xs text-muted-foreground">Referências: {charReferences}</p>}
                {charPowers.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {charPowers.filter(p => p.name).map((p, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        <Sword className="w-3 h-3 mr-1" />{p.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-400" />
                  {storyTitle || `A Saga de ${charName}`}
                </h3>
                {worldDescription && <p className="text-sm text-muted-foreground line-clamp-4">{worldDescription}</p>}
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {tags.map((t, i) => <Badge key={i} variant="outline" className="text-xs">{t}</Badge>)}
                  </div>
                )}
              </div>

              <p className="text-sm text-center text-muted-foreground">
                Tudo pronto! Clique em "Começar a Escrever" para iniciar sua história.
                <br />
                <span className="text-xs">Você pode atualizar tudo isso depois no painel lateral.</span>
              </p>
            </div>
          )}
        </ScrollArea>

        {/* Navigation */}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <Button variant="ghost" onClick={() => step > 0 ? setStep(step - 1) : onOpenChange(false)} className="gap-1">
            <ChevronLeft className="w-4 h-4" />
            {step === 0 ? "Cancelar" : "Voltar"}
          </Button>

          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep(step + 1)} disabled={!canAdvance} className="gap-1">
              Próximo
              <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button onClick={handleComplete} className="gap-1 bg-primary hover:bg-primary/90">
              <Sparkles className="w-4 h-4" />
              Começar a Escrever
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
