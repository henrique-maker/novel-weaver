import { useState, useRef, useCallback } from "react";
import { toast } from "@/hooks/use-toast";
import { CharacterProfile, CharacterPower } from "@/components/CharacterProfilesDialog";
import { StoryContextData, ContextItem } from "@/components/StoryContextSection";

export interface WorldDirectorMessage {
  role: "user" | "assistant";
  content: string;
}

export interface WorldArtifact {
  type: "character" | "location" | "city" | "ability" | "creature" | "rule" | "arc" | "summary" | "tags";
  data: any;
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

function parseArtifacts(text: string): { cleanText: string; artifacts: WorldArtifact[] } {
  const artifacts: WorldArtifact[] = [];
  const artifactRegex = /```artifact:(character|location|city|ability|creature|rule|arc|summary|tags)\n([\s\S]*?)```/g;
  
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

export function useWorldDirector() {
  const [messages, setMessages] = useState<WorldDirectorMessage[]>([]);
  const [worldState, setWorldState] = useState<WorldBuildingState>({ ...EMPTY_STATE });
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [isExpandMode, setIsExpandMode] = useState(false);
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
            next.summary = artifact.data.text || prev.summary;
            break;
          case "tags":
            next.tags = [...new Set([...prev.tags, ...(artifact.data.tags || [])])];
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
        body: JSON.stringify({ messages: newMessages }),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({ error: "Erro desconhecido" }));
        throw new Error(errData.error || `Erro ${resp.status}`);
      }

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
              setStreamingContent(fullContent);
            }
          } catch {
            // partial JSON, skip
          }
        }
      }

      // Parse artifacts from the complete response
      const { cleanText, artifacts } = parseArtifacts(fullContent);
      
      // Add assistant message with clean text
      const assistantMsg: WorldDirectorMessage = { role: "assistant", content: cleanText || fullContent };
      setMessages([...newMessages, assistantMsg]);
      
      // Process artifacts
      if (artifacts.length > 0) {
        processArtifacts(artifacts);
      }
    } catch (e: any) {
      if (e.name === "AbortError") return;
      console.error("[WorldDirector] Error:", e);
      toast({ variant: "destructive", title: "Erro", description: e.message || "Erro ao comunicar com a IA" });
      // Remove user message on error
      setMessages(messages);
    } finally {
      setIsLoading(false);
      setStreamingContent("");
      abortRef.current = null;
    }
  }, [messages, processArtifacts]);

  const removeArtifact = useCallback((type: WorldArtifact["type"], id: string) => {
    setWorldState(prev => {
      const next = { ...prev };
      const key = type === "rule" ? "rules" : type === "arc" ? "arcs" : `${type}s` as keyof WorldBuildingState;
      if (Array.isArray(next[key])) {
        (next as any)[key] = (next[key] as WorldArtifact[]).filter(a => a.id !== id);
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
            } catch {}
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
    const protagonistArtifact = worldState.characters.find(
      c => c.data.role === "protagonist"
    );

    let protagonist: CharacterProfile | null = null;
    if (protagonistArtifact) {
      const d = protagonistArtifact.data;
      protagonist = {
        id: crypto.randomUUID(),
        name: d.name || "Protagonista",
        role: "protagonist",
        voiceStyle: d.voiceStyle || "",
        personality: d.personality || "",
        speechPatterns: d.speechPatterns || "",
        archetype: d.archetype || "",
        archetypeReferences: "",
        backstory: d.backstory || "",
        motivations: d.motivations || "",
        powers: (d.powers || []).map((p: any) => ({
          name: p.name || "",
          type: p.type || "offensive",
          description: p.description || "",
          limitations: p.limitations || "",
          cost: p.cost || "",
          evolution: p.evolution || "",
        })),
      };
    }

    const worldContext: StoryContextData = {
      characters: worldState.characters.map(c => ({
        name: c.data.name || "",
        description: c.data.description || c.data.archetype || "",
      })),
      locations: worldState.locations.map(l => ({
        name: l.data.name || "",
        description: l.data.description || "",
      })),
      cities: worldState.cities.map(c => ({
        name: c.data.name || "",
        description: c.data.description || "",
      })),
      abilities: worldState.abilities.map(a => ({
        name: a.data.name || "",
        description: a.data.description || "",
      })),
      creatures: worldState.creatures.map(c => ({
        name: c.data.name || "",
        description: c.data.description || "",
      })),
    };

    // Try to derive title from summary or first character
    const title = protagonistArtifact
      ? `A Saga de ${protagonistArtifact.data.name}`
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
    removeArtifact,
    cancel,
    reset,
    initWithContext,
    exportToStory,
  };
}
