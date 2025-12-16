import { useState, useCallback, useRef, useEffect } from "react";
import { toast } from "@/hooks/use-toast";

export type Message = {
  role: "user" | "assistant";
  content: string;
};

export interface StoryContext {
  summary?: string;
  characters?: string[];
  scenarios?: string[];
  tags?: string[];
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/light-novel-chat`;

interface UseChatOptions {
  initialMessages?: Message[];
  storyContext?: StoryContext;
  onMessagesChange?: (messages: Message[]) => void;
}

export function useChat({ initialMessages = [], storyContext, onMessagesChange }: UseChatOptions = {}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [isLoading, setIsLoading] = useState(false);
  const messagesRef = useRef(messages);
  const storyContextRef = useRef(storyContext);

  // Sync refs
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    storyContextRef.current = storyContext;
  }, [storyContext]);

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

    let assistantSoFar = "";
    let pendingChunks = "";
    let rafId: number | null = null;
    let lastUpdateTime = 0;
    const UPDATE_INTERVAL = 50; // Batch updates every 50ms for smooth rendering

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
      rafId = null;
    };

    const upsertAssistant = (nextChunk: string) => {
      pendingChunks += nextChunk;
      const now = Date.now();
      
      // Throttle updates to avoid overwhelming mobile rendering
      if (now - lastUpdateTime >= UPDATE_INTERVAL) {
        lastUpdateTime = now;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(flushUpdate);
      }
    };

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ 
          messages: currentMessages,
          storyContext: storyContextRef.current,
        }),
      });

      if (!resp.ok) {
        const errorData = await resp.json().catch(() => ({}));
        throw new Error(errorData.error || "Erro ao enviar mensagem");
      }

      if (!resp.body) throw new Error("Sem resposta do servidor");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Final flush
      if (textBuffer.trim()) {
        for (let raw of textBuffer.split("\n")) {
          if (!raw) continue;
          if (raw.endsWith("\r")) raw = raw.slice(0, -1);
          if (raw.startsWith(":") || raw.trim() === "") continue;
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch {
            /* ignore */
          }
        }
      }
      // Final flush of any pending chunks
      if (rafId) cancelAnimationFrame(rafId);
      flushUpdate();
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

  return { messages, isLoading, sendMessage, clearMessages, setMessages: setMessagesExternal };
}
