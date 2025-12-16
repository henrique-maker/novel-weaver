import { useRef, useEffect, useState, useCallback } from "react";
import { useChat, Message, StoryContext } from "@/hooks/useChat";
import { useStories, Story } from "@/hooks/useStories";
import { useAuth } from "@/hooks/useAuth";
import { useSettings } from "@/hooks/useSettings";
import { ChatMessage } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";
import { ChatHeader } from "@/components/ChatHeader";
import { WelcomeScreen } from "@/components/WelcomeScreen";
import { AppSidebar } from "@/components/AppSidebar";
import { AuthForm } from "@/components/AuthForm";
import { StoryEditDialog } from "@/components/StoryEditDialog";
import { AbsorbLoreDialog } from "@/components/AbsorbLoreDialog";
import { ReviseChapterDialog } from "@/components/ReviseChapterDialog";
import { TimelineView, TimelineEvent } from "@/components/TimelineView";
import { GenerationStatusBar } from "@/components/GenerationStatusBar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Loader2, FastForward } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { StoryContextData, ContextItem } from "@/components/StoryContextSection";

const EMPTY_CONTEXT: StoryContextData = {
  characters: [],
  locations: [],
  cities: [],
  abilities: [],
  creatures: [],
};

const Index = () => {
  const { user, loading: authLoading } = useAuth();
  const { stories, currentStory, loading: storiesLoading, createStory, updateStory, deleteStory, loadStory, setCurrentStory } = useStories();
  const { settings, setTypingSpeed, setMaxTokens, setDisplayMode, getUpdateInterval } = useSettings();

  const [storyContext, setStoryContext] = useState<StoryContextData>(EMPTY_CONTEXT);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const [absorbLoreOpen, setAbsorbLoreOpen] = useState(false);
  const [reviseOpen, setReviseOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMessageCountRef = useRef(0);

  const wasLoadingRef = useRef(false);
  const pendingContextPersistRef = useRef<StoryContextData | null>(null);
  const lastAbsorbAtRef = useRef<number>(0);

  const aiStoryContext: StoryContext | undefined = currentStory
    ? { summary: currentStory.summary || undefined, characters: storyContext.characters.map((c) => c.name), scenarios: [...storyContext.locations.map((l) => l.name), ...storyContext.cities.map((c) => c.name)], tags: currentStory.tags }
    : undefined;

  const handleMessagesChange = useCallback((messages: Message[]) => {
    if (!currentStory) return;
    const timeout = setTimeout(() => { updateStory(currentStory.id, { messages }); }, 1000);
    return () => clearTimeout(timeout);
  }, [currentStory, updateStory]);

  const { messages, isLoading, stream, sendMessage, clearMessages, setMessages } = useChat({
    initialMessages: currentStory?.messages || [],
    storyContext: aiStoryContext,
    onMessagesChange: handleMessagesChange,
    updateInterval: settings.displayMode === "buffered" ? 999999 : getUpdateInterval(),
    maxTokens: settings.maxTokens,
  });

  useEffect(() => {
    if (currentStory) {
      setMessages(currentStory.messages);
      setStoryContext({
        characters: currentStory.context_characters || [],
        locations: currentStory.context_locations || [],
        cities: currentStory.context_cities || [],
        abilities: currentStory.context_abilities || [],
        creatures: currentStory.context_creatures || [],
      });
    } else {
      setMessages([]);
      setStoryContext(EMPTY_CONTEXT);
    }
  }, [currentStory?.id]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior) => { messagesEndRef.current?.scrollIntoView({ behavior }); }, []);

  useEffect(() => {
    const currentCount = messages.length;
    const prevCount = prevMessageCountRef.current;
    prevMessageCountRef.current = currentCount;
    if (currentCount === 0) return;
    if (currentCount !== prevCount) { scrollToBottom(isLoading ? "auto" : "smooth"); }
  }, [messages.length, isLoading, scrollToBottom]);

  const handleCreateStory = async () => { await createStory(); };
  const handleClearStory = () => { clearMessages(); setCurrentStory(null); };
  const handleSendMessage = async (input: string) => {
    if (!currentStory) {
      const newStory = await createStory(input.slice(0, 50) + (input.length > 50 ? "..." : ""));
      if (newStory) { setTimeout(() => sendMessage(input), 100); }
    } else { sendMessage(input); }
  };
  const handleEditStory = (story: Story) => { setEditingStory(story); };
  const handleSaveStoryEdit = (updates: { title: string; tags: string[]; summary: string | null }) => {
    if (editingStory) { updateStory(editingStory.id, updates); toast({ title: "História atualizada" }); }
  };
  const handleUpdateTitle = (title: string) => { if (currentStory) { updateStory(currentStory.id, { title }); } };

  const handleContinueChapter = useCallback(() => {
    if (!currentStory || messages.length === 0) return;
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    if (!lastAssistant) return;
    const prompt = "Continue a história de onde parou, mantendo o mesmo tom, ritmo e consistência. Não repita o que já foi escrito, apenas prossiga naturalmente com a narrativa.";
    sendMessage(prompt);
  }, [currentStory, messages, sendMessage]);

  const getLastChapterText = useCallback(() => {
    const assistantMessages = messages.filter((m) => m.role === "assistant");
    if (assistantMessages.length === 0) return "";
    return assistantMessages[assistantMessages.length - 1].content;
  }, [messages]);

  const handleContextChange = useCallback((ctx: StoryContextData) => {
    setStoryContext(ctx);
    if (currentStory) {
      updateStory(currentStory.id, {
        context_characters: ctx.characters,
        context_locations: ctx.locations,
        context_cities: ctx.cities,
        context_abilities: ctx.abilities,
        context_creatures: ctx.creatures,
      });
    }
  }, [currentStory, updateStory]);

  const mergeByName = useCallback((base: ContextItem[], incoming: ContextItem[]) => {
    const map = new Map<string, ContextItem>();
    for (const item of base) map.set(item.name.trim().toLowerCase(), item);
    for (const item of incoming) {
      const key = item.name.trim().toLowerCase();
      if (!key) continue;
      const prev = map.get(key);
      map.set(key, prev ? { ...prev, description: prev.description || item.description } : item);
    }
    return Array.from(map.values());
  }, []);

  const handleAbsorbLore = useCallback((ctx: StoryContextData, summary: string, tags: string[]) => {
    setStoryContext(ctx);
    if (currentStory) {
      updateStory(currentStory.id, {
        summary,
        tags,
        context_characters: ctx.characters,
        context_locations: ctx.locations,
        context_cities: ctx.cities,
        context_abilities: ctx.abilities,
        context_creatures: ctx.creatures,
      });
      toast({ title: "Lore absorvido!", description: `${ctx.characters.length} personagens, ${ctx.locations.length} locais extraídos` });
    }
  }, [currentStory, updateStory]);

  // Enquanto estiver em modo "texto completo", vamos:
  // 1) mostrar progresso e
  // 2) atualizar o contexto em "quase tempo real" (sem gravar no banco a cada passo)
  useEffect(() => {
    if (!currentStory) return;
    if (!isLoading) return;
    if (settings.displayMode !== "buffered") return;

    const now = Date.now();
    const minIntervalMs = 2500;
    if (now - lastAbsorbAtRef.current < minIntervalMs) return;
    if ((stream.draft || "").length < 400) return;

    lastAbsorbAtRef.current = now;

    let cancelled = false;
    (async () => {
      try {
        const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/absorb-lore`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ loreText: stream.draft }),
        });
        if (!resp.ok) return;
        const data = await resp.json().catch(() => null);
        if (!data || cancelled) return;

        const next: StoryContextData = {
          characters: mergeByName(storyContext.characters, (data.personagens || []) as ContextItem[]),
          locations: mergeByName(storyContext.locations, (data.locais || []) as ContextItem[]),
          cities: mergeByName(storyContext.cities, (data.cidades || []) as ContextItem[]),
          abilities: mergeByName(storyContext.abilities, (data.habilidades || []) as ContextItem[]),
          creatures: mergeByName(storyContext.creatures, (data.criaturas || []) as ContextItem[]),
        };

        setStoryContext(next);
        pendingContextPersistRef.current = next;
      } catch {
        // silencioso: é só enriquecimento visual durante geração
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentStory?.id, isLoading, settings.displayMode, stream.draft, storyContext, mergeByName]);

  // Ao terminar a geração, persistimos o contexto final (uma única vez)
  useEffect(() => {
    const wasLoading = wasLoadingRef.current;
    wasLoadingRef.current = isLoading;

    if (!currentStory) return;
    if (wasLoading && !isLoading && pendingContextPersistRef.current) {
      const ctx = pendingContextPersistRef.current;
      pendingContextPersistRef.current = null;
      updateStory(currentStory.id, {
        context_characters: ctx.characters,
        context_locations: ctx.locations,
        context_cities: ctx.cities,
        context_abilities: ctx.abilities,
        context_creatures: ctx.creatures,
      });
    }
  }, [isLoading, currentStory?.id, updateStory]);

  if (authLoading) { return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>; }
  if (!user) { return <AuthForm />; }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar
          stories={stories} currentStory={currentStory} storyContext={storyContext} loadingStories={storiesLoading}
          onCreateStory={handleCreateStory} onLoadStory={loadStory} onDeleteStory={deleteStory} onEditStory={handleEditStory}
          onContextChange={handleContextChange} onAbsorbLore={() => setAbsorbLoreOpen(true)}
          onReviseChapter={() => setReviseOpen(true)} onOpenTimeline={() => setTimelineOpen(true)}
          typingSpeed={settings.typingSpeed} maxTokens={settings.maxTokens} displayMode={settings.displayMode}
          onTypingSpeedChange={setTypingSpeed} onMaxTokensChange={setMaxTokens} onDisplayModeChange={setDisplayMode}
        />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-10 flex items-center gap-2 px-4 py-3 bg-background/80 backdrop-blur-md border-b border-border">
            <SidebarTrigger />
            <ChatHeader messageCount={messages.length} onClear={handleClearStory} storyTitle={currentStory?.title} onUpdateTitle={handleUpdateTitle} />
          </header>
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
              {messages.length === 0 ? <WelcomeScreen onSelectSuggestion={handleSendMessage} /> : (
                <div className="py-6 space-y-6">
                  {messages.map((message, index) => (
                    <ChatMessage key={index} message={message} isStreaming={isLoading && index === messages.length - 1 && message.role === "assistant"} />
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>
          </main>
          <footer className="sticky bottom-0 bg-gradient-to-t from-background via-background to-transparent pt-6 pb-4 px-4">
            <div className="max-w-3xl mx-auto space-y-3">
              <GenerationStatusBar
                active={isLoading && settings.displayMode === "buffered"}
                progress={stream.progress}
                label="Montando o trecho completo…"
                details={`Atualizando contexto: ${storyContext.characters.length} personagens, ${storyContext.locations.length} locais, ${storyContext.cities.length} cidades, ${storyContext.abilities.length} habilidades, ${storyContext.creatures.length} monstros`}
              />
              <div className="flex gap-2">
                <div className="flex-1">
                  <ChatInput onSend={handleSendMessage} isLoading={isLoading} placeholder={messages.length === 0 ? "Descreva o início da sua história..." : "Continue a narrativa..."} />
                </div>
                {messages.length > 0 && !isLoading && (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleContinueChapter}
                    title="Continuar capítulo"
                    className="h-12 w-12 shrink-0"
                  >
                    <FastForward className="w-5 h-5" />
                  </Button>
                )}
              </div>
            </div>
          </footer>
        </div>
      </div>
      {editingStory && <StoryEditDialog story={editingStory} open={!!editingStory} onOpenChange={(open) => !open && setEditingStory(null)} onSave={handleSaveStoryEdit} />}
      <AbsorbLoreDialog open={absorbLoreOpen} onOpenChange={setAbsorbLoreOpen} onAbsorb={handleAbsorbLore} />
      <ReviseChapterDialog
        open={reviseOpen}
        onOpenChange={setReviseOpen}
        initialText={getLastChapterText()}
        storyContext={{
          characters: storyContext.characters.map((c) => c.name),
          locations: storyContext.locations.map((l) => l.name),
        }}
      />
      <TimelineView
        open={timelineOpen}
        onOpenChange={setTimelineOpen}
        events={timelineEvents}
        onChange={setTimelineEvents}
      />
    </SidebarProvider>
  );
};

export default Index;
