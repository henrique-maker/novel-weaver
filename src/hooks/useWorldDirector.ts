import { useState, useRef, useCallback } from "react";
import { toast } from "@/hooks/use-toast";
import { CharacterProfile, CharacterPower } from "@/components/CharacterProfilesDialog";
import { StoryContextData, ContextItem } from "@/components/StoryContextSection";

export interface WorldDirectorMessage {
  role: "user" | "assistant";
  content: string;
}

function normalizeWizardLike(raw: unknown, fallbackStep: WizardStep): WizardResponse | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const stepFromAlt = typeof obj.current_step === "string" ? obj.current_step : undefined;
  const step = (typeof obj.step === "string" ? (obj.step as WizardStep) : (typeof stepFromAlt === "string" ? (stepFromAlt as WizardStep) : fallbackStep)) as WizardStep;
  const title = typeof obj.title === "string" ? obj.title : undefined;

  // Already close enough
  if (obj.fields && typeof obj.fields === "object") {
    return {
      step,
      title,
      fields: obj.fields as Record<string, unknown>,
      options: (obj.options && typeof obj.options === "object") ? (obj.options as Record<string, unknown>) : undefined,
    };
  }

  // Another common failure mode: { current_step, step_data, summary_prompt, next_step_data }
  if (obj.step_data && typeof obj.step_data === "object") {
    return {
      step,
      title,
      fields: obj.step_data as Record<string, unknown>,
      options: (obj.options && typeof obj.options === "object") ? (obj.options as Record<string, unknown>) : undefined,
    };
  }

  // Common failure mode: { questions: [{ field, question, options: { suggestions: [...] } }] }
  if (Array.isArray(obj.questions)) {
    const questionsArr = obj.questions as unknown[];
    const questions: Array<{ id: string; question: string; answer: string }> = [];
    const suggestions: Record<string, string[]> = {};

    questionsArr.forEach((q, idx) => {
      const r = (q && typeof q === "object") ? (q as Record<string, unknown>) : {};
      const field = typeof r.field === "string" ? r.field : "";
      const qid = field ? String(field) : `q${idx + 1}`;
      const questionText = typeof r.question === "string" ? r.question : "";
      questions.push({ id: qid, question: questionText || `Pergunta ${idx + 1}`, answer: "" });

      const opts = (r.options && typeof r.options === "object") ? (r.options as Record<string, unknown>) : {};
      const sug = opts.suggestions;
      if (Array.isArray(sug)) {
        const list = (sug.filter((x) => typeof x === "string") as string[]).slice(0, 12);
        if (list.length) suggestions[qid] = list;
      }
    });

    return {
      step,
      title,
      fields: { questions },
      options: { suggestions },
    };
  }

  // Another failure mode: top-level keys are intended as fields
  const shallowFields: Record<string, unknown> = { ...obj };
  delete shallowFields.step;
  delete shallowFields.title;
  delete shallowFields.options;
  if (Object.keys(shallowFields).length > 0) {
    return { step, title, fields: shallowFields, options: (obj.options && typeof obj.options === "object") ? (obj.options as Record<string, unknown>) : undefined };
  }

  return null;
}

function parseWizardPatch(text: string): { cleanText: string; patch: WizardPatchPayload | null } {
  const patchRegex = /```wizard_patch\r?\n([\s\S]*?)```/g;
  const match = patchRegex.exec(text);
  let patch: WizardPatchPayload | null = null;
  if (match) {
    try {
      const parsed = JSON.parse(match[1].trim());
      if (parsed && typeof parsed === "object") patch = parsed as WizardPatchPayload;
    } catch {
      patch = null;
    }
  }
  const cleanText = text.replace(patchRegex, "").replace(/\n{3,}/g, "\n\n").trim();
  return { cleanText, patch };
}

export interface WorldArtifact {
  type: "character" | "location" | "city" | "ability" | "creature" | "rule" | "arc" | "summary" | "tags";
  data: unknown;
  id: string;
}

export interface WorldBuildingState {
  characters: WorldArtifact[];
  locations: WorldArtifact[];
  cities: WorldArtifact[];
  abilities: WorldArtifact[];
  creatures: WorldArtifact[];
  rules: WorldArtifact[];
  arcs: WorldArtifact[];
  summary: string;
  tags: string[];
}

export interface ExistingWorldContext {
  storyTitle: string;
  summary?: string;
  tags?: string[];
  context: StoryContextData;
}

export type WizardStep =
  | "reference"
  | "naming"
  | "world_bible"
  | "protagonist"
  | "cast"
  | "premise"
  | "outline";

export type WizardOutputLevel = "world_bible" | "world_plus" | "outline";

export interface WizardResponse {
  step: WizardStep;
  title?: string;
  fields?: Record<string, unknown>;
  options?: Record<string, unknown>;
}

interface WizardPatchPayload {
  patch?: Record<string, unknown>;
}

interface WizardState {
  enabled: boolean;
  outputLevel: WizardOutputLevel;
  outlineChapters: number;
  step: WizardStep;
  approved: Record<WizardStep, boolean>;
  data: Record<string, unknown>;
  lastResponse: WizardResponse | null;
}

const EMPTY_STATE: WorldBuildingState = {
  characters: [],
  locations: [],
  cities: [],
  abilities: [],
  creatures: [],
  rules: [],
  arcs: [],
  summary: "",
  tags: [],
};

function buildInitialState(existing: ExistingWorldContext): WorldBuildingState {
  return {
    characters: existing.context.characters.map(c => ({
      type: "character" as const,
      data: { name: c.name, description: c.description },
      id: crypto.randomUUID(),
    })),
    locations: existing.context.locations.map(l => ({
      type: "location" as const,
      data: { name: l.name, description: l.description },
      id: crypto.randomUUID(),
    })),
    cities: (existing.context.cities || []).map(c => ({
      type: "city" as const,
      data: { name: c.name, description: c.description },
      id: crypto.randomUUID(),
    })),
    abilities: (existing.context.abilities || []).map(a => ({
      type: "ability" as const,
      data: { name: a.name, description: a.description },
      id: crypto.randomUUID(),
    })),
    creatures: (existing.context.creatures || []).map(c => ({
      type: "creature" as const,
      data: { name: c.name, description: c.description },
      id: crypto.randomUUID(),
    })),
    rules: [],
    arcs: [],
    summary: existing.summary || "",
    tags: existing.tags || [],
  };
}

function buildContextSummaryMessage(existing: ExistingWorldContext): string {
  const parts: string[] = [`A história "${existing.storyTitle}" já possui os seguintes elementos:`];
  if (existing.summary) parts.push(`\n**Resumo:** ${existing.summary}`);
  if (existing.tags?.length) parts.push(`**Tags:** ${existing.tags.join(", ")}`);
  const { context } = existing;
  if (context.characters.length) parts.push(`**Personagens (${context.characters.length}):** ${context.characters.map(c => c.name).join(", ")}`);
  if (context.locations.length) parts.push(`**Locais (${context.locations.length}):** ${context.locations.map(l => l.name).join(", ")}`);
  if (context.cities?.length) parts.push(`**Cidades (${context.cities.length}):** ${context.cities.map(c => c.name).join(", ")}`);
  if (context.abilities?.length) parts.push(`**Habilidades (${context.abilities.length}):** ${context.abilities.map(a => a.name).join(", ")}`);
  if (context.creatures?.length) parts.push(`**Criaturas (${context.creatures.length}):** ${context.creatures.map(c => c.name).join(", ")}`);
  parts.push("\nQuero expandir e aprofundar este mundo. Me ajude a desenvolver novos elementos e detalhar os existentes.");
  return parts.join("\n");
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/world-director`;

function parseWizard(text: string, fallbackStep: WizardStep = "reference"): { cleanText: string; wizard: WizardResponse | null } {
  const candidates: Array<{ block: string; start: number; end: number }> = [];
  const fencedRegex = /```(wizard|json)?\r?\n([\s\S]*?)```/gi;
  let m: RegExpExecArray | null;
  while ((m = fencedRegex.exec(text)) !== null) {
    const label = (m[1] || "").toLowerCase();
    if (label && label !== "wizard" && label !== "json") continue;
    candidates.push({ block: m[2], start: m.index, end: fencedRegex.lastIndex });
  }

  const tryParseWizard = (raw: string): WizardResponse | null => {
    try {
      const parsed = JSON.parse(raw.trim());
      if (parsed && typeof parsed === "object" && typeof (parsed as Record<string, unknown>).step === "string") {
        return parsed as WizardResponse;
      }
    } catch {
      // ignore
    }
    return null;
  };

  const tryParseAny = (raw: string): unknown | null => {
    try {
      return JSON.parse(raw.trim());
    } catch {
      return null;
    }
  };

  // Prefer the LAST matching fenced block (models sometimes emit multiple)
  for (let i = candidates.length - 1; i >= 0; i--) {
    const w = tryParseWizard(candidates[i].block);
    if (w) {
      const cleanText = (text.slice(0, candidates[i].start) + text.slice(candidates[i].end)).replace(/\n{3,}/g, "\n\n").trim();
      return { cleanText, wizard: w };
    }
  }

  // If it's JSON but missing step, still parse and let the caller normalize.
  for (let i = candidates.length - 1; i >= 0; i--) {
    const any = tryParseAny(candidates[i].block);
    if (any) {
      const cleanText = (text.slice(0, candidates[i].start) + text.slice(candidates[i].end)).replace(/\n{3,}/g, "\n\n").trim();
      return { cleanText, wizard: normalizeWizardLike(any, fallbackStep) };
    }
  }

  // Fallback: capture the LAST balanced JSON object in the text (even if it lacks "step")
  const lastBrace = text.lastIndexOf("{");
  if (lastBrace !== -1) {
    for (let start = lastBrace; start >= 0; start--) {
      if (text[start] !== "{") continue;
      let depth = 0;
      let inStr = false;
      let escaped = false;
      for (let i = start; i < text.length; i++) {
        const ch = text[i];
        if (inStr) {
          if (escaped) {
            escaped = false;
          } else if (ch === "\\") {
            escaped = true;
          } else if (ch === '"') {
            inStr = false;
          }
          continue;
        }
        if (ch === '"') {
          inStr = true;
          continue;
        }
        if (ch === "{") depth++;
        if (ch === "}") depth--;
        if (depth === 0) {
          const raw = text.slice(start, i + 1);
          const any = tryParseAny(raw);
          if (any) {
            const normalized = normalizeWizardLike(any, fallbackStep);
            if (normalized) {
              const cleanText = (text.slice(0, start) + text.slice(i + 1)).replace(/\n{3,}/g, "\n\n").trim();
              return { cleanText, wizard: normalized };
            }
          }
          break;
        }
      }
    }
  }

  // Last-resort: models sometimes output a JS-like object dump (invalid JSON) such as:
  // wizard { current_step: 'reference', step_data: {...} }
  // We can't parse it, but we can strip it from the visible message so the UI doesn't show raw dumps.
  const hintIdx = Math.max(
    text.lastIndexOf("current_step"),
    text.lastIndexOf("step_data"),
    text.lastIndexOf("next_step_data"),
    text.toLowerCase().lastIndexOf("wizard")
  );
  if (hintIdx !== -1) {
    const start = text.lastIndexOf("{", hintIdx);
    if (start !== -1) {
      let depth = 0;
      let inStr = false;
      let escaped = false;
      for (let i = start; i < text.length; i++) {
        const ch = text[i];
        if (inStr) {
          if (escaped) {
            escaped = false;
          } else if (ch === "\\") {
            escaped = true;
          } else if (ch === '"') {
            inStr = false;
          }
          continue;
        }
        if (ch === '"') {
          inStr = true;
          continue;
        }
        if (ch === "{") depth++;
        if (ch === "}") depth--;
        if (depth === 0) {
          const cleanText = (text.slice(0, start) + text.slice(i + 1)).replace(/\n{3,}/g, "\n\n").trim();
          return { cleanText, wizard: null };
        }
      }
    }
  }

  return { cleanText: text.replace(/\n{3,}/g, "\n\n").trim(), wizard: null };
}

function parseArtifacts(text: string): { cleanText: string; artifacts: WorldArtifact[] } {
  const artifacts: WorldArtifact[] = [];
  const artifactRegex = /```artifact:(character|location|city|ability|creature|rule|arc|summary|tags)\r?\n([\s\S]*?)```/g;
  
  let match;
  while ((match = artifactRegex.exec(text)) !== null) {
    try {
      const type = match[1] as WorldArtifact["type"];
      const data = JSON.parse(match[2].trim());
      artifacts.push({ type, data, id: crypto.randomUUID() });
    } catch (e) {
      // Skip invalid JSON
    }
  }

  // Clean text: remove artifact blocks
  const cleanText = text.replace(artifactRegex, "").replace(/\n{3,}/g, "\n\n").trim();

  return { cleanText, artifacts };
}

async function readSseToString(resp: Response, onProgress?: (content: string) => void): Promise<string> {
  if (!resp.body) throw new Error("No response body");
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullContent = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, newlineIndex);
      buffer = buffer.slice(newlineIndex + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;
      const jsonStr = line.slice(6).trim();
      if (jsonStr === "[DONE]") break;
      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) {
          fullContent += content;
          onProgress?.(fullContent);
        }
      } catch {
        // ignore partial chunks
      }
    }
  }

  return fullContent;
}

function isUsableWizard(w: WizardResponse | null): boolean {
  if (!w) return false;
  const f = w.fields ?? {};
  if (f && typeof f === "object" && Array.isArray((f as Record<string, unknown>).questions)) return true;
  if (f && typeof f === "object" && Array.isArray((f as Record<string, unknown>).originalWorldPaths)) return true;
  // If neither questions nor paths exist, wizard isn't useful for the Steps UI.
  return false;
}

export function useWorldDirector() {
  const [messages, setMessages] = useState<WorldDirectorMessage[]>([]);
  const [worldState, setWorldState] = useState<WorldBuildingState>({ ...EMPTY_STATE });
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [isExpandMode, setIsExpandMode] = useState(false);
  const [wizardState, setWizardState] = useState<WizardState>({
    enabled: false,
    outputLevel: "outline",
    outlineChapters: 10,
    step: "reference",
    approved: {
      reference: false,
      naming: false,
      world_bible: false,
      protagonist: false,
      cast: false,
      premise: false,
      outline: false,
    },
    data: {},
    lastResponse: null,
  });
  const abortRef = useRef<AbortController | null>(null);

  const processArtifacts = useCallback((artifacts: WorldArtifact[]) => {
    setWorldState(prev => {
      const next = { ...prev };
      for (const artifact of artifacts) {
        switch (artifact.type) {
          case "character":
            next.characters = [...prev.characters, artifact];
            break;
          case "location":
            next.locations = [...prev.locations, artifact];
            break;
          case "city":
            next.cities = [...prev.cities, artifact];
            break;
          case "ability":
            next.abilities = [...prev.abilities, artifact];
            break;
          case "creature":
            next.creatures = [...prev.creatures, artifact];
            break;
          case "rule":
            next.rules = [...prev.rules, artifact];
            break;
          case "arc":
            next.arcs = [...prev.arcs, artifact];
            break;
          case "summary":
            {
              const d = artifact.data as Record<string, unknown>;
              next.summary = typeof d.text === "string" ? d.text : prev.summary;
            }
            break;
          case "tags":
            {
              const d = artifact.data as Record<string, unknown>;
              const tags = Array.isArray(d.tags) ? (d.tags.filter((t) => typeof t === "string") as string[]) : [];
              next.tags = [...new Set([...prev.tags, ...tags])];
            }
            break;
        }
      }
      return next;
    });
  }, []);

  const sendMessage = useCallback(async (input: string) => {
    if (!input.trim()) return;

    const userMsg: WorldDirectorMessage = { role: "user", content: input };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setIsLoading(true);
    setStreamingContent("");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: newMessages,
          wizardState: wizardState.data,
        }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({ error: "Erro desconhecido" }));
        throw new Error(errData.error || `Erro ${resp.status}`);
      }

      const fullContent = await readSseToString(resp, (c) => setStreamingContent(c));

      const { cleanText: withoutPatch, patch } = parseWizardPatch(fullContent);
      const { cleanText, artifacts } = parseArtifacts(withoutPatch);
      
      // Add assistant message with clean text
      const assistantMsg: WorldDirectorMessage = { role: "assistant", content: cleanText || withoutPatch || fullContent };
      setMessages([...newMessages, assistantMsg]);
      
      // Process artifacts
      if (artifacts.length > 0) {
        processArtifacts(artifacts);
      }

      if (patch?.patch && typeof patch.patch === "object") {
        setWizardState((prev) => {
          const patchObj = patch.patch as Record<string, unknown>;
          const nextData = { ...prev.data } as Record<string, unknown>;
          for (const stepKey of Object.keys(patchObj)) {
            const stepPatch = patchObj[stepKey];
            if (!stepPatch || typeof stepPatch !== "object") continue;
            const prevStep = (nextData[stepKey] as Record<string, unknown> | undefined) ?? {};
            const sp = stepPatch as Record<string, unknown>;
            const nextStep: Record<string, unknown> = { ...prevStep };
            if (typeof sp.title === "string") nextStep.title = sp.title;
            if (sp.fields && typeof sp.fields === "object") {
              const prevFields = (prevStep.fields as Record<string, unknown> | undefined) ?? {};
              nextStep.fields = { ...prevFields, ...(sp.fields as Record<string, unknown>) };
            }
            if (sp.options && typeof sp.options === "object") {
              const prevOptions = (prevStep.options as Record<string, unknown> | undefined) ?? {};
              nextStep.options = { ...prevOptions, ...(sp.options as Record<string, unknown>) };
            }
            nextData[stepKey] = nextStep;
          }
          return { ...prev, data: nextData };
        });
      }
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") return;
      console.error("[WorldDirector] Error:", e);
      toast({ variant: "destructive", title: "Erro", description: e instanceof Error ? e.message : "Erro ao comunicar com a IA" });
      // Remove user message on error
      setMessages(messages);
    } finally {
      setIsLoading(false);
      setStreamingContent("");
      abortRef.current = null;
    }
  }, [messages, processArtifacts, wizardState.data]);

  const setWizardEnabled = useCallback((enabled: boolean) => {
    setWizardState((prev) => ({ ...prev, enabled }));
  }, []);

  const setWizardOutput = useCallback((outputLevel: WizardOutputLevel, outlineChapters: number) => {
    setWizardState((prev) => ({
      ...prev,
      outputLevel,
      outlineChapters: Math.max(1, Math.min(50, Math.floor(outlineChapters || 1))),
    }));
  }, []);

  const setWizardStep = useCallback((step: WizardStep) => {
    setWizardState((prev) => ({ ...prev, step }));
  }, []);

  const approveWizardStep = useCallback((step: WizardStep) => {
    setWizardState((prev) => ({
      ...prev,
      approved: { ...prev.approved, [step]: true },
    }));
  }, []);

  const updateWizardData = useCallback((patch: Record<string, unknown>) => {
    setWizardState((prev) => ({
      ...prev,
      data: { ...prev.data, ...patch },
    }));
  }, []);

  const sendWizardStep = useCallback(async (userInput: string) => {
    if (wizardState.enabled !== true) return;
    if (!userInput.trim()) return;
    if (isLoading) return;

    const userMsg: WorldDirectorMessage = { role: "user", content: userInput };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setIsLoading(true);
    setStreamingContent("");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          mode: "wizard",
          step: wizardState.step,
          wizardState: wizardState.data,
          outputLevel: wizardState.outputLevel,
          outlineChapters: wizardState.outlineChapters,
          messages: newMessages,
        }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({ error: "Erro desconhecido" }));
        throw new Error(errData.error || `Erro ${resp.status}`);
      }
      const fullContent = await readSseToString(resp, (c) => setStreamingContent(c));

      const { cleanText: withoutWizard, wizard } = parseWizard(fullContent, wizardState.step);
      const { cleanText, artifacts } = parseArtifacts(withoutWizard);

      let finalWizard = wizard;
      let assistantContent = cleanText || withoutWizard || fullContent;

      // One auto-retry to force a valid wizard JSON if the model drifted.
      if (!isUsableWizard(finalWizard)) {
        const repairMsg: WorldDirectorMessage = {
          role: "user",
          content:
            `REPARO DE FORMATO: sua resposta anterior veio sem um bloco wizard válido. ` +
            `Agora responda SOMENTE com um bloco \`\`\`wizard\n{JSON VÁLIDO}\n\`\`\` para a etapa "${wizardState.step}". ` +
            `Sem texto fora do bloco. Use suas próprias informações da resposta anterior para preencher fields/options.`,
        };

        const retryMessages: WorldDirectorMessage[] = [
          ...newMessages,
          { role: "assistant", content: assistantContent },
          repairMsg,
        ];
        setMessages(retryMessages);
        setStreamingContent("");

        const retryResp = await fetch(CHAT_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            mode: "wizard",
            step: wizardState.step,
            wizardState: wizardState.data,
            outputLevel: wizardState.outputLevel,
            outlineChapters: wizardState.outlineChapters,
            messages: retryMessages,
          }),
          signal: controller.signal,
        });

        if (retryResp.ok) {
          const retryContent = await readSseToString(retryResp, (c) => setStreamingContent(c));
          const { cleanText: retryWithoutWizard, wizard: retryWizard } = parseWizard(retryContent, wizardState.step);
          // We intentionally ignore artifacts on retry to avoid duplicates.
          if (isUsableWizard(retryWizard)) {
            finalWizard = retryWizard;
            assistantContent = retryWithoutWizard || retryContent;
          }
        }
      }

      const assistantMsg: WorldDirectorMessage = { role: "assistant", content: assistantContent };
      setMessages((prev) => {
        // Avoid duplicating messages if we already appended retryMessages above.
        const base = prev.length >= newMessages.length ? prev.slice(0, newMessages.length) : newMessages;
        return [...base, assistantMsg];
      });
      if (artifacts.length > 0) processArtifacts(artifacts);

      if (finalWizard) {
        setWizardState((prev) => ({
          ...prev,
          lastResponse: finalWizard,
          data: {
            ...prev.data,
            [finalWizard.step]: {
              ...(prev.data[finalWizard.step] as Record<string, unknown> | undefined),
              title: finalWizard.title,
              fields: finalWizard.fields,
              options: finalWizard.options,
            },
          },
        }));
      } else {
        setWizardState((prev) => ({ ...prev, lastResponse: null }));
      }
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") return;
      console.error("[WorldDirector] Wizard error:", e);
      toast({ variant: "destructive", title: "Erro", description: e instanceof Error ? e.message : "Erro ao comunicar com a IA" });
      setMessages(messages);
    } finally {
      setIsLoading(false);
      setStreamingContent("");
      abortRef.current = null;
    }
  }, [wizardState, isLoading, messages, processArtifacts]);

  const removeArtifact = useCallback((type: WorldArtifact["type"], id: string) => {
    setWorldState(prev => {
      const next = { ...prev };
      const key = type === "rule" ? "rules" : type === "arc" ? "arcs" : `${type}s` as keyof WorldBuildingState;
      if (Array.isArray(next[key])) {
        (next[key] as WorldArtifact[]) = (next[key] as WorldArtifact[]).filter(a => a.id !== id);
      }
      return next;
    });
  }, []);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setIsLoading(false);
    setStreamingContent("");
  }, []);

  const reset = useCallback(() => {
    setMessages([]);
    setWorldState({ ...EMPTY_STATE });
    setStreamingContent("");
    setIsLoading(false);
    setIsExpandMode(false);
    setWizardState({
      enabled: false,
      outputLevel: "outline",
      outlineChapters: 10,
      step: "reference",
      approved: {
        reference: false,
        naming: false,
        world_bible: false,
        protagonist: false,
        cast: false,
        premise: false,
        outline: false,
      },
      data: {},
      lastResponse: null,
    });
  }, []);

  const initWithContext = useCallback((existing: ExistingWorldContext) => {
    const initialState = buildInitialState(existing);
    setWorldState(initialState);
    setIsExpandMode(true);
    // Auto-send the context summary as first user message
    const contextMessage = buildContextSummaryMessage(existing);
    // We set messages empty first, then sendMessage will handle it
    setMessages([]);
    // Use a small delay to ensure state is set before sending
    setTimeout(() => {
      // Directly send the context message
      const userMsg: WorldDirectorMessage = { role: "user", content: contextMessage };
      setMessages([userMsg]);
      // Trigger the AI response
      fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: [userMsg] }),
      }).then(async (resp) => {
        if (!resp.ok || !resp.body) return;
        setIsLoading(true);
        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullContent = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let newlineIndex: number;
          while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
            let line = buffer.slice(0, newlineIndex);
            buffer = buffer.slice(newlineIndex + 1);
            if (line.endsWith("\r")) line = line.slice(0, -1);
            if (line.startsWith(":") || line.trim() === "") continue;
            if (!line.startsWith("data: ")) continue;
            const jsonStr = line.slice(6).trim();
            if (jsonStr === "[DONE]") break;
            try {
              const parsed = JSON.parse(jsonStr);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                fullContent += content;
                setStreamingContent(fullContent);
              }
            } catch {
              // ignore JSON parse errors from partial chunks
            }
          }
        }
        const { cleanText, artifacts } = parseArtifacts(fullContent);
        const assistantMsg: WorldDirectorMessage = { role: "assistant", content: cleanText || fullContent };
        setMessages(prev => [...prev, assistantMsg]);
        if (artifacts.length > 0) processArtifacts(artifacts);
        setIsLoading(false);
        setStreamingContent("");
      }).catch((e) => {
        console.error("[WorldDirector] Init error:", e);
        setIsLoading(false);
        setStreamingContent("");
      });
    }, 100);
  }, [processArtifacts]);

  // Export world state to story-compatible format
  const exportToStory = useCallback((): {
    protagonist: CharacterProfile | null;
    worldContext: StoryContextData;
    summary: string;
    tags: string[];
    title: string;
    arcs: WorldArtifact[];
    rules: WorldArtifact[];
  } => {
    const protagonistArtifact = worldState.characters.find((c) => {
      const d = c.data as Record<string, unknown>;
      return d.role === "protagonist";
    });

    let protagonist: CharacterProfile | null = null;
    if (protagonistArtifact) {
      const d = protagonistArtifact.data as Record<string, unknown>;
      protagonist = {
        id: crypto.randomUUID(),
        name: typeof d.name === "string" ? d.name : "Protagonista",
        role: "protagonist",
        voiceStyle: typeof d.voiceStyle === "string" ? d.voiceStyle : "",
        personality: typeof d.personality === "string" ? d.personality : "",
        speechPatterns: typeof d.speechPatterns === "string" ? d.speechPatterns : "",
        archetype: typeof d.archetype === "string" ? d.archetype : "",
        archetypeReferences: "",
        backstory: typeof d.backstory === "string" ? d.backstory : "",
        motivations: typeof d.motivations === "string" ? d.motivations : "",
        powers: (Array.isArray(d.powers) ? d.powers : []).map((p) => {
          const pw = p as Record<string, unknown>;
          return {
            name: typeof pw.name === "string" ? pw.name : "",
            type: (typeof pw.type === "string" ? pw.type : "offensive") as CharacterPower["type"],
            description: typeof pw.description === "string" ? pw.description : "",
            limitations: typeof pw.limitations === "string" ? pw.limitations : "",
            cost: typeof pw.cost === "string" ? pw.cost : "",
            evolution: typeof pw.evolution === "string" ? pw.evolution : "",
            level: typeof pw.level === "number" ? pw.level : 1,
            currentForm: typeof pw.currentForm === "string" ? pw.currentForm : "",
            forms: Array.isArray(pw.forms) ? (pw.forms as CharacterPower["forms"]) : [],
            evolutionHistory: Array.isArray(pw.evolutionHistory) ? (pw.evolutionHistory as CharacterPower["evolutionHistory"]) : [],
          };
        }),
      };
    }

    const worldContext: StoryContextData = {
      characters: worldState.characters.map(c => ({
        name: typeof (c.data as Record<string, unknown>)?.name === "string" ? ((c.data as Record<string, unknown>).name as string) : "",
        description: (() => {
          const d2 = c.data as Record<string, unknown>;
          const desc = typeof d2.description === "string" ? d2.description : "";
          const arc = typeof d2.archetype === "string" ? d2.archetype : "";
          return desc || arc;
        })(),
      })),
      locations: worldState.locations.map(l => ({
        name: typeof (l.data as Record<string, unknown>)?.name === "string" ? ((l.data as Record<string, unknown>).name as string) : "",
        description: typeof (l.data as Record<string, unknown>)?.description === "string" ? ((l.data as Record<string, unknown>).description as string) : "",
      })),
      cities: worldState.cities.map(c => ({
        name: typeof (c.data as Record<string, unknown>)?.name === "string" ? ((c.data as Record<string, unknown>).name as string) : "",
        description: typeof (c.data as Record<string, unknown>)?.description === "string" ? ((c.data as Record<string, unknown>).description as string) : "",
      })),
      abilities: worldState.abilities.map(a => ({
        name: typeof (a.data as Record<string, unknown>)?.name === "string" ? ((a.data as Record<string, unknown>).name as string) : "",
        description: typeof (a.data as Record<string, unknown>)?.description === "string" ? ((a.data as Record<string, unknown>).description as string) : "",
      })),
      creatures: worldState.creatures.map(c => ({
        name: typeof (c.data as Record<string, unknown>)?.name === "string" ? ((c.data as Record<string, unknown>).name as string) : "",
        description: typeof (c.data as Record<string, unknown>)?.description === "string" ? ((c.data as Record<string, unknown>).description as string) : "",
      })),
    };

    // Try to derive title from summary or first character
    const title = protagonistArtifact
      ? `A Saga de ${typeof (protagonistArtifact.data as Record<string, unknown>)?.name === "string" ? ((protagonistArtifact.data as Record<string, unknown>).name as string) : "Protagonista"}`
      : "Nova História";

    return {
      protagonist,
      worldContext,
      summary: worldState.summary,
      tags: worldState.tags,
      title,
      arcs: worldState.arcs,
      rules: worldState.rules,
    };
  }, [worldState]);

  return {
    messages,
    worldState,
    isLoading,
    isExpandMode,
    streamingContent,
    sendMessage,
    sendWizardStep,
    removeArtifact,
    cancel,
    reset,
    initWithContext,
    exportToStory,
    wizardState,
    setWizardEnabled,
    setWizardOutput,
    setWizardStep,
    approveWizardStep,
    updateWizardData,
  };
}
