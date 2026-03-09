import { useState, useCallback, useRef, useEffect } from "react";
import { toast } from "@/hooks/use-toast";
import { fetchEdgeFunction, sseJsonStream } from "@/utils/edge";

export type Message = {
  role: "user" | "assistant";
  content: string;
  approved?: boolean; // For manual approval of story chapters
  rejected?: boolean; // For marking content as rejected/discarded
  rejectionReason?: string; // Optional reason for rejection
};

export interface StoryContext {
  summary?: string;
  characters?: string[];
  scenarios?: string[];
  tags?: string[];
  abilities?: any[];
  locations?: any[];
  cities?: any[];
  creatures?: any[];
}

interface UseChatOptions {
  initialMessages?: Message[];
  storyContext?: StoryContext;
  characterProfiles?: any[];
  characterRelationships?: any[];
  voice?: {
    lyricism: number;
    pacing: number;
  };
  onMessagesChange?: (messages: Message[]) => void;
  updateInterval?: number;
  maxTokens?: number;
}

type StreamState = {
  draft: string;
  progress: number; // 0-100 (estimated)
};

export function useChat({
  initialMessages = [],
  storyContext,
  characterProfiles,
  characterRelationships,
  voice,
  onMessagesChange,
  updateInterval = 60,
  maxTokens = 4000,
}: UseChatOptions = {}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [isLoading, setIsLoading] = useState(false);
  const [stream, setStream] = useState<StreamState>({ draft: "", progress: 0 });

  const messagesRef = useRef(messages);
  const updateIntervalRef = useRef(updateInterval);
  const maxTokensRef = useRef(maxTokens);

  const draftRef = useRef("");
  const streamUpdateTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep refs in sync
  useEffect(() => {
    updateIntervalRef.current = updateInterval;
  }, [updateInterval]);

  useEffect(() => {
    maxTokensRef.current = maxTokens;
  }, [maxTokens]);
  const storyContextRef = useRef(storyContext);
  const characterProfilesRef = useRef(characterProfiles);
  const characterRelationshipsRef = useRef(characterRelationships);

  // Sync refs
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    storyContextRef.current = storyContext;
  }, [storyContext]);

  useEffect(() => {
    characterProfilesRef.current = characterProfiles;
  }, [characterProfiles]);

  useEffect(() => {
    characterRelationshipsRef.current = characterRelationships;
  }, [characterRelationships]);

  // Notify parent of changes
  useEffect(() => {
    onMessagesChange?.(messages);
  }, [messages, onMessagesChange]);

  // Load initial messages when they change externally
  useEffect(() => {
    if (initialMessages.length > 0) {
      setMessages(initialMessages);
    }
  }, [initialMessages]);

  const sendMessage = useCallback(async (input: string) => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { role: "user", content: input };
    const currentMessages = [...messagesRef.current, userMsg];
    setMessages(currentMessages);
    setIsLoading(true);

    // Reset stream state for this run
    draftRef.current = "";
    setStream({ draft: "", progress: 0 });

    let assistantSoFar = "";
    let pendingChunks = "";
    let updateTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let lastUpdateTime = 0;

    // Use the interval from ref (can be "slow", "normal", "fast" mapped to ms)
    const getInterval = () => updateIntervalRef.current;

    const scheduleStreamUpdate = () => {
      if (streamUpdateTimeoutRef.current) return;
      streamUpdateTimeoutRef.current = setTimeout(() => {
        streamUpdateTimeoutRef.current = null;
        const draft = draftRef.current;
        const estimatedTokens = Math.max(1, Math.round(draft.length / 4));
        const maxT = Math.max(1, maxTokensRef.current || 1);
        const progress = Math.min(95, (estimatedTokens / maxT) * 100);
        setStream({ draft, progress });
      }, 200);
    };

    const flushUpdate = () => {
      if (pendingChunks) {
        assistantSoFar += pendingChunks;
        pendingChunks = "";
        const finalContent = assistantSoFar;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) =>
              i === prev.length - 1 ? { ...m, content: finalContent } : m
            );
          }
          return [...prev, { role: "assistant", content: finalContent }];
        });
      }
      updateTimeoutId = null;
    };

    const upsertAssistant = (nextChunk: string) => {
      pendingChunks += nextChunk;
      draftRef.current += nextChunk;
      scheduleStreamUpdate();

      const now = Date.now();
      const interval = getInterval();

      // Throttle updates using setTimeout for consistent timing (better than rAF for typing effect)
      if (now - lastUpdateTime >= interval) {
        lastUpdateTime = now;
        if (updateTimeoutId) clearTimeout(updateTimeoutId);
        updateTimeoutId = setTimeout(flushUpdate, 0);
      } else if (!updateTimeoutId) {
        // Schedule next update
        updateTimeoutId = setTimeout(flushUpdate, interval - (now - lastUpdateTime));
      }
    };

    try {
      const resp = await fetchEdgeFunction("light-novel-chat", {
        body: {
          messages: currentMessages,
          storyContext: storyContextRef.current,
          maxTokens: maxTokensRef.current,
          characterProfiles: characterProfilesRef.current,
          characterRelationships: characterRelationshipsRef.current,
          voice,
        },
      });

      if (!resp.ok) {
        const errorData = await resp.json().catch(() => ({}));
        throw new Error(errorData.error || "Erro ao enviar mensagem");
      }
      let streamDone = false;

      for await (const parsed of sseJsonStream<any>(resp)) {
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) upsertAssistant(content);
      }
      streamDone = true;

      // Final flush of any pending chunks
      if (updateTimeoutId) clearTimeout(updateTimeoutId);
      flushUpdate();

      // Mark stream as complete
      if (streamUpdateTimeoutRef.current) {
        clearTimeout(streamUpdateTimeoutRef.current);
        streamUpdateTimeoutRef.current = null;
      }
      setStream({ draft: draftRef.current, progress: 100 });
      setTimeout(() => setStream({ draft: "", progress: 0 }), 300);
    } catch (e) {
      console.error("Chat error:", e);
      toast({
        variant: "destructive",
        title: "Erro",
        description: e instanceof Error ? e.message : "Não foi possível enviar a mensagem",
      });
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  }, [isLoading]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const setMessagesExternal = useCallback((msgs: Message[]) => {
    setMessages(msgs);
  }, []);

  return { messages, isLoading, stream, sendMessage, clearMessages, setMessages: setMessagesExternal };
}
