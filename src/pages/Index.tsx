import { useRef, useEffect, useState, useCallback } from "react";
import { useChat, Message, StoryContext } from "@/hooks/useChat";
import { useStories, Story } from "@/hooks/useStories";
import { useAuth } from "@/hooks/useAuth";
import { useSettings } from "@/hooks/useSettings";
import { useGenerationPipeline } from "@/hooks/useGenerationPipeline";
import { useSwipeGesture } from "@/hooks/useSwipeGesture";
import { useMobileSettings } from "@/hooks/useMobileSettings";
import { useKeyboardVisible } from "@/hooks/useKeyboardVisible";
import { usePWAUpdate } from "@/hooks/usePWAUpdate";
import { useSavedSkeletons } from "@/hooks/useSavedSkeletons";
import { useCustomTemplates } from "@/hooks/useCustomTemplates";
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
import { GenerationPipeline } from "@/components/GenerationPipeline";
import { PlanPreviewDialog } from "@/components/PlanPreviewDialog";
import { CharacterProfilesDialog, CharacterProfile } from "@/components/CharacterProfilesDialog";
import { NewStoryWizard } from "@/components/NewStoryWizard";
import { SceneDirectorDialog, SceneSkeleton } from "@/components/SceneDirectorDialog";
import { PipelineAnalysisDialog } from "@/components/PipelineAnalysisDialog";
import { RelationshipGraphDialog, CharacterRelationship, RelationshipHistoryEntry } from "@/components/RelationshipGraphDialog";
import { NewCharacterDetector, SuggestedEvolution, SuggestedRelationship, SuggestedPowerEvolution } from "@/components/NewCharacterDetector";
import { WorldDirectorDialog } from "@/components/WorldDirectorDialog";
import { MobileDrawer, MobileMenuTrigger } from "@/components/MobileDrawer";
import { MobileFAB } from "@/components/MobileFAB";
import { MobileReadingControls } from "@/components/MobileReadingControls";
import { MobileVoiceInput } from "@/components/MobileVoiceInput";
import PWAUpdateIndicator from "@/components/PWAUpdateIndicator";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Loader2, FastForward, Sparkles, Maximize2, Minimize2, Smartphone, Monitor, Save, Wand2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { StoryContextData, ContextItem } from "@/components/StoryContextSection";
import { exportToTxt, exportToPdf, exportApprovedChaptersPdf, exportConversationHistoryPdf, exportConversationHistoryTxt } from "@/utils/exportStory";
import { cn } from "@/lib/utils";

const EMPTY_CONTEXT: StoryContextData = {
  characters: [],
  locations: [],
  cities: [],
  abilities: [],
  creatures: [],
};

function getStreamDraftCheckpointKey(storyId: string) {
  return `lns_stream_draft_checkpoint:${storyId}`;
}

const Index = () => {
  const { user, loading: authLoading } = useAuth();
  const { stories, currentStory, loading: storiesLoading, createStory, updateStory, deleteStory, loadStory, setCurrentStory } = useStories();
  const { settings, setTypingSpeed, setMaxTokens, setDisplayMode, setAutoApprovePlan, setTokensPerBlock, setLyricism, setPacing, getUpdateInterval } = useSettings();
  const pipeline = useGenerationPipeline();
  const savedSkeletonsHook = useSavedSkeletons(currentStory?.id);
  const customTemplatesHook = useCustomTemplates();

  const [storyContext, setStoryContext] = useState<StoryContextData>(EMPTY_CONTEXT);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const [absorbLoreOpen, setAbsorbLoreOpen] = useState(false);
  const [reviseOpen, setReviseOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [profilesOpen, setProfilesOpen] = useState(false);
  const [pipelineAnalysisOpen, setPipelineAnalysisOpen] = useState(false);
  const [relationshipGraphOpen, setRelationshipGraphOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [sceneDirectorOpen, setSceneDirectorOpen] = useState(false);
  const [worldDirectorOpen, setWorldDirectorOpen] = useState(false);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [usePipeline, setUsePipeline] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [mobileMode, setMobileMode] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showReadingControls, setShowReadingControls] = useState(false);
  const [showSaveIndicator, setShowSaveIndicator] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [detectedCharacters, setDetectedCharacters] = useState<Array<{
    name: string;
    apparent_role: CharacterProfile["role"];
    brief_description: string;
    first_mention_context: string;
  }>>([]);
  const [suggestedRelationships, setSuggestedRelationships] = useState<SuggestedRelationship[]>([]);
  const [suggestedEvolutions, setSuggestedEvolutions] = useState<SuggestedEvolution[]>([]);
  const [suggestedPowerEvolutions, setSuggestedPowerEvolutions] = useState<SuggestedPowerEvolution[]>([]);
  const [generatingArchetypeFor, setGeneratingArchetypeFor] = useState<string | null>(null);
  const [pendingProfile, setPendingProfile] = useState<CharacterProfile | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMessageCountRef = useRef(0);

  // Mobile settings
  const mobileSettings = useMobileSettings();
  
  // Detect keyboard visibility for mobile layout adjustments
  const { isKeyboardVisible } = useKeyboardVisible();
  
  // PWA update management
  const { updateAvailable, triggerUpdate } = usePWAUpdate();

  const wasLoadingRef = useRef(false);
  const pendingContextPersistRef = useRef<StoryContextData | null>(null);
  const lastAbsorbAtRef = useRef<number>(0);

  // Swipe gestures for mobile mode
  useSwipeGesture({
    onSwipeRight: () => {
      if (mobileMode && !mobileDrawerOpen) {
        setMobileDrawerOpen(true);
      }
    },
    onSwipeLeft: () => {
      if (mobileMode && mobileDrawerOpen) {
        setMobileDrawerOpen(false);
      }
    },
    enabled: mobileMode,
  });

  const aiStoryContext: StoryContext | undefined = currentStory
    ? { 
        summary: currentStory.summary || undefined, 
        characters: storyContext.characters.map((c) => c.name), 
        scenarios: [...storyContext.locations.map((l) => l.name), ...storyContext.cities.map((c) => c.name)], 
        tags: currentStory.tags,
        abilities: storyContext.abilities || [],
        locations: storyContext.locations || [],
        cities: storyContext.cities || [],
        creatures: storyContext.creatures || [],
      }
    : undefined;

  const messagesAutosaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagePersistVersionRef = useRef(0);
  const messagePersistSavedVersionRef = useRef(0);
  const lastMessagePersistAtRef = useRef(0);
  const latestMessagesRef = useRef<Message[]>([]);
  const isLoadingRef = useRef(false);
  const storyIdRef = useRef<string | null>(null);
  const lastDraftCheckpointAtRef = useRef(0);
  const recoveryDraftRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (messagesAutosaveTimeoutRef.current) {
        clearTimeout(messagesAutosaveTimeoutRef.current);
        messagesAutosaveTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (messagesAutosaveTimeoutRef.current) {
      clearTimeout(messagesAutosaveTimeoutRef.current);
      messagesAutosaveTimeoutRef.current = null;
    }
    messagePersistVersionRef.current = 0;
    messagePersistSavedVersionRef.current = 0;
    lastMessagePersistAtRef.current = 0;
    latestMessagesRef.current = currentStory?.messages || [];
    storyIdRef.current = currentStory?.id || null;

    // Clear any previous in-progress draft when switching stories
    lastDraftCheckpointAtRef.current = 0;
    recoveryDraftRef.current = null;
  }, [currentStory?.id]);

  const handleMessagesChange = useCallback((nextMessages: Message[]) => {
    if (!currentStory) return;

    latestMessagesRef.current = nextMessages;
    messagePersistVersionRef.current += 1;

    const scheduleSave = (delayMs: number) => {
      if (messagesAutosaveTimeoutRef.current) {
        clearTimeout(messagesAutosaveTimeoutRef.current);
      }

      const storyIdAtSchedule = currentStory.id;
      const versionAtSchedule = messagePersistVersionRef.current;

      messagesAutosaveTimeoutRef.current = setTimeout(() => {
        messagesAutosaveTimeoutRef.current = null;

        if (storyIdRef.current !== storyIdAtSchedule) return;

        const toSave = latestMessagesRef.current;
        updateStory(storyIdAtSchedule, { messages: toSave });
        lastMessagePersistAtRef.current = Date.now();
        messagePersistSavedVersionRef.current = Math.max(messagePersistSavedVersionRef.current, versionAtSchedule);

        if (isLoadingRef.current && messagePersistVersionRef.current > messagePersistSavedVersionRef.current) {
          scheduleSave(3000);
        }
      }, delayMs);
    };

    if (isLoadingRef.current) {
      const now = Date.now();
      const nextAllowedAt = lastMessagePersistAtRef.current + 3000;
      const delay = Math.max(0, nextAllowedAt - now);
      scheduleSave(delay);
      return;
    }

    scheduleSave(1000);
  }, [currentStory, updateStory]);


  const { messages, isLoading: chatIsLoading, stream, sendMessage, clearMessages, setMessages } = useChat({
    initialMessages: currentStory?.messages || [],
    storyContext: aiStoryContext,
    characterProfiles: currentStory?.character_profiles || [],
    characterRelationships: currentStory?.character_relationships || [],
    voice: { lyricism: settings.lyricism, pacing: settings.pacing },
    onMessagesChange: handleMessagesChange,
    updateInterval: settings.displayMode === "buffered" ? 999999 : getUpdateInterval(),
    maxTokens: settings.maxTokens,
  });

  // Buffered-mode crash recovery: persist stream.draft periodically to localStorage
  useEffect(() => {
    if (!currentStory) return;
    if (!chatIsLoading) return;
    if (settings.displayMode !== "buffered") return;
    if (!(stream.draft || "").trim()) return;

    const now = Date.now();
    if (now - lastDraftCheckpointAtRef.current < 3000) return;
    lastDraftCheckpointAtRef.current = now;

    try {
      localStorage.setItem(
        getStreamDraftCheckpointKey(currentStory.id),
        JSON.stringify({
          draft: stream.draft,
          updatedAt: now,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [chatIsLoading, currentStory?.id, settings.displayMode, stream.draft]);

  // When streaming ends, clear checkpoint
  useEffect(() => {
    if (!currentStory) return;
    if (chatIsLoading) return;
    try {
      localStorage.removeItem(getStreamDraftCheckpointKey(currentStory.id));
    } catch {
      // ignore
    }
  }, [chatIsLoading, currentStory?.id]);

  // On story open, offer restore if a checkpoint exists
  useEffect(() => {
    if (!currentStory) return;
    if (usePipeline) return;
    try {
      const raw = localStorage.getItem(getStreamDraftCheckpointKey(currentStory.id));
      if (!raw) return;
      const parsed = JSON.parse(raw) as { draft?: string; updatedAt?: number };
      const draft = typeof parsed.draft === "string" ? parsed.draft : "";
      if (!draft.trim()) return;

      const updatedAt = typeof parsed.updatedAt === "number" ? parsed.updatedAt : 0;
      const maxAgeMs = 12 * 60 * 60 * 1000;
      if (updatedAt && Date.now() - updatedAt > maxAgeMs) {
        localStorage.removeItem(getStreamDraftCheckpointKey(currentStory.id));
        return;
      }

      const lastMsg = (currentStory.messages || []).slice(-1)[0];
      const alreadyHas = lastMsg?.role === "assistant" && typeof lastMsg.content === "string" && lastMsg.content.trim() === draft.trim();
      if (alreadyHas) {
        localStorage.removeItem(getStreamDraftCheckpointKey(currentStory.id));
        return;
      }

      if (recoveryDraftRef.current === draft) return;
      recoveryDraftRef.current = draft;

      toast({
        title: "Recuperar geração em andamento?",
        description: "Encontrei um rascunho salvo automaticamente durante a última geração.",
        action: (
          <ToastAction
            altText="Restaurar"
            onClick={() => {
              if (!currentStory) return;
              const existing = currentStory.messages || [];
              const last = existing[existing.length - 1];

              // If the last message is an assistant message that looks like an incomplete draft,
              // prefer replacing it instead of appending (prevents duplicates).
              const canReplaceLast =
                last?.role === "assistant" &&
                typeof last.content === "string" &&
                last.content.trim().length > 0 &&
                draft.trim().startsWith(last.content.trim()) &&
                draft.trim().length >= last.content.trim().length;

              const restored = canReplaceLast
                ? [...existing.slice(0, -1), { ...last, content: draft }]
                : [...existing, { role: "assistant" as const, content: draft }];

              setMessages(restored);
              updateStory(currentStory.id, { messages: restored });
              try { localStorage.removeItem(getStreamDraftCheckpointKey(currentStory.id)); } catch { /* ignore */ }
            }}
          >
            Restaurar
          </ToastAction>
        ),
      });
    } catch {
      // ignore
    }
  }, [currentStory?.id, setMessages, updateStory, usePipeline]);

  useEffect(() => {
    isLoadingRef.current = chatIsLoading;
  }, [chatIsLoading]);

  useEffect(() => {
    if (!currentStory) return;
    if (chatIsLoading) return;

    if (messagePersistVersionRef.current > messagePersistSavedVersionRef.current) {
      updateStory(currentStory.id, { messages: latestMessagesRef.current });
      lastMessagePersistAtRef.current = Date.now();
      messagePersistSavedVersionRef.current = messagePersistVersionRef.current;
    }
  }, [chatIsLoading, currentStory?.id, updateStory]);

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
      setTimelineEvents(currentStory.timeline_events || []);
      setDetectedCharacters([]);
      setSuggestedRelationships([]);
      setSuggestedEvolutions([]);
    } else {
      setMessages([]);
      setStoryContext(EMPTY_CONTEXT);
      setTimelineEvents([]);
      setDetectedCharacters([]);
      setSuggestedRelationships([]);
      setSuggestedEvolutions([]);
    }
  }, [currentStory?.id]);

  // Timer for pipeline elapsed seconds
  useEffect(() => {
    if (!pipeline.isRunning) {
      setElapsedSeconds(0);
      return;
    }
    const interval = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [pipeline.isRunning]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior) => { messagesEndRef.current?.scrollIntoView({ behavior }); }, []);

  useEffect(() => {
    const currentCount = messages.length;
    const prevCount = prevMessageCountRef.current;
    prevMessageCountRef.current = currentCount;
    if (currentCount === 0) return;
    if (currentCount !== prevCount) { scrollToBottom(chatIsLoading ? "auto" : "smooth"); }
  }, [messages.length, chatIsLoading, scrollToBottom]);

  const handleCreateStory = async () => { 
    // Open the wizard instead of creating directly
    setWizardOpen(true);
  };

  const handleWizardComplete = async (data: {
    title: string;
    protagonist: CharacterProfile;
    worldContext: StoryContextData;
    worldDescription: string;
    tags: string[];
  }) => {
    clearMessages();
    setStoryContext(EMPTY_CONTEXT);
    setTimelineEvents([]);
    const newStory = await createStory(data.title);
    if (newStory) {
      // Update with wizard data
      const ctx = data.worldContext;
      setStoryContext(ctx);
      updateStory(newStory.id, {
        tags: data.tags,
        summary: data.worldDescription,
        context_characters: ctx.characters,
        context_locations: ctx.locations,
        context_cities: ctx.cities,
        context_abilities: ctx.abilities,
        context_creatures: ctx.creatures,
        character_profiles: [data.protagonist],
      });
    }
    setWizardOpen(false);
  };
  const handleClearStory = () => { clearMessages(); setCurrentStory(null); };
  
  const handleSendMessage = async (input: string) => {
    if (!currentStory) {
      const newStory = await createStory(input.slice(0, 50) + (input.length > 50 ? "..." : ""));
      if (newStory) { 
        setTimeout(() => {
          if (usePipeline) {
            handlePipelineSend(input);
          } else {
            sendMessage(input);
          }
        }, 100); 
      }
    } else if (usePipeline) {
      handlePipelineSend(input);
    } else {
      sendMessage(input);
    }
  };

  const pendingMessagesRef = useRef<Message[]>([]);

  const handlePipelineSend = useCallback(async (input: string) => {
    if (!currentStory) return;
    
    // Add user message immediately
    const userMsg: Message = { role: "user", content: input };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    pendingMessagesRef.current = newMessages;
    
    pipeline.runPipeline(input, {
      storyContext: aiStoryContext,
      previousMessages: messages,
      maxTokens: settings.maxTokens,
      tokensPerBlock: settings.tokensPerBlock,
      autoApprove: settings.autoApprovePlan,
      voice: { lyricism: settings.lyricism, pacing: settings.pacing },
      characterProfiles: currentStory?.character_profiles || [],
      characterRelationships: currentStory?.character_relationships || [],
      onComplete: (result) => {
        // Add assistant message with final text
        const assistantMsg: Message = { role: "assistant", content: result.finalText };
        setMessages([...pendingMessagesRef.current, assistantMsg]);
        toast({ title: "Capítulo gerado!", description: "Pipeline completo com plano, escrita e revisão." });
      },
    });
  }, [currentStory, aiStoryContext, messages, settings.maxTokens, settings.tokensPerBlock, settings.autoApprovePlan, pipeline, setMessages]);

  const handleApprovePlan = useCallback((approvedPlan: string) => {
    pipeline.approvePlan(approvedPlan);
  }, [pipeline]);

  const handleCancelPlan = useCallback(() => {
    pipeline.cancel();
    // Remove the pending user message
    if (pendingMessagesRef.current.length > 0) {
      setMessages(pendingMessagesRef.current.slice(0, -1));
    }
  }, [pipeline, setMessages]);

  const handleEditStory = (story: Story) => { setEditingStory(story); };
  const handleSaveStoryEdit = (updates: { title: string; tags: string[]; summary: string | null }) => {
    if (editingStory) { updateStory(editingStory.id, updates); toast({ title: "História atualizada" }); }
  };
  const handleUpdateTitle = (title: string) => { if (currentStory) { updateStory(currentStory.id, { title }); } };

  // Handle edit requests from chat messages (quick edits - streaming)
  const handleRequestEdit = useCallback((editPrompt: string) => {
    if (!currentStory) return;
    sendMessage(editPrompt);
  }, [currentStory, sendMessage]);

  // Handle pipeline edit requests (full rewrite with loading bar)
  const [isEditingMessage, setIsEditingMessage] = useState(false);
  const editTargetIndexRef = useRef<number>(-1);
  const [previousMessageContent, setPreviousMessageContent] = useState<string | null>(null);

  const handleRequestPipelineEdit = useCallback((editPrompt: string) => {
    if (!currentStory) return;
    
    // Find the last assistant message index
    const lastAssistantIndex = messages.reduce((acc, m, i) => m.role === "assistant" ? i : acc, -1);
    if (lastAssistantIndex === -1) return;
    
    // Save current content before editing (for undo)
    setPreviousMessageContent(messages[lastAssistantIndex].content);
    
    editTargetIndexRef.current = lastAssistantIndex;
    setIsEditingMessage(true);
    
    pipeline.runPipeline(editPrompt, {
      storyContext: aiStoryContext,
      previousMessages: messages.slice(0, lastAssistantIndex),
      maxTokens: settings.maxTokens,
      tokensPerBlock: settings.tokensPerBlock,
      autoApprove: true,
      characterProfiles: currentStory?.character_profiles || [],
      characterRelationships: currentStory?.character_relationships || [],
      onComplete: (result) => {
        // Replace the last assistant message with the edited version
        const newMessages = [...messages];
        newMessages[editTargetIndexRef.current] = { 
          role: "assistant", 
          content: result.finalText 
        };
        setMessages(newMessages);
        setIsEditingMessage(false);
        editTargetIndexRef.current = -1;
        toast({ title: "Texto editado!", description: "O trecho foi reescrito com sucesso." });
      },
    });
  }, [currentStory, aiStoryContext, messages, settings.maxTokens, settings.tokensPerBlock, pipeline, setMessages]);

  // Undo last edit
  const handleUndoEdit = useCallback(() => {
    if (!previousMessageContent) return;
    
    const lastAssistantIndex = messages.reduce((acc, m, i) => m.role === "assistant" ? i : acc, -1);
    if (lastAssistantIndex === -1) return;
    
    const newMessages = [...messages];
    newMessages[lastAssistantIndex] = { 
      role: "assistant", 
      content: previousMessageContent 
    };
    setMessages(newMessages);
    setPreviousMessageContent(null);
    toast({ title: "Desfeito!", description: "O texto anterior foi restaurado." });
  }, [messages, previousMessageContent, setMessages]);

  const handleContinueChapter = useCallback(async () => {
    if (!currentStory || messages.length === 0) return;
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    if (!lastAssistant) return;
    
    // Count approved chapters
    const approvedCount = messages.filter((m) => m.role === "assistant" && m.approved).length;
    
    // Build context summary for the AI
    const contextSummary = [
      storyContext.characters.length > 0 ? `Personagens: ${storyContext.characters.map(c => c.name).join(", ")}` : "",
      storyContext.creatures.length > 0 ? `Raças/Criaturas: ${storyContext.creatures.map(c => c.name).join(", ")}` : "",
      storyContext.locations.length > 0 ? `Locais: ${storyContext.locations.map(l => l.name).join(", ")}` : "",
      storyContext.cities.length > 0 ? `Cidades: ${storyContext.cities.map(c => c.name).join(", ")}` : "",
    ].filter(Boolean).join("\n");
    
    const prompt = `Continue a história EXATAMENTE de onde parou. 
${approvedCount > 0 ? `\n⚠️ IMPORTANTE: Existem ${approvedCount} capítulo(s) APROVADO(s) que são conteúdo FINALIZADO - NÃO repita esse conteúdo, apenas continue a partir dele.\n` : ""}
Mantenha o mesmo tom, ritmo e consistência. Prossiga naturalmente com a narrativa, criando transições fluidas para novos eventos ou cenários.

${contextSummary ? `[Contexto do mundo para referência:\n${contextSummary}]` : ""}`;
    
    // Always use pipeline for continue - better quality with plan/write/review
    handlePipelineSend(prompt);
  }, [currentStory, messages, handlePipelineSend, storyContext]);

  const getLastChapterText = useCallback(() => {
    const assistantMessages = messages.filter((m) => m.role === "assistant");
    if (assistantMessages.length === 0) return "";
    return assistantMessages[assistantMessages.length - 1].content;
  }, [messages]);

  const handleSceneDirectorGenerate = useCallback((skeleton: SceneSkeleton, customPrompt: string) => {
    if (!currentStory) return;
    
    // Add user message describing the scene
    const userMsg: Message = { role: "user", content: `🎬 [Diretor de Cena] ${skeleton.sceneTitle}\n\n${customPrompt}` };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    pendingMessagesRef.current = newMessages;
    
    // Run pipeline with the skeleton as approved plan (skip planning)
    pipeline.runPipeline(`Escreva a cena: ${skeleton.sceneTitle}`, {
      storyContext: aiStoryContext,
      previousMessages: messages,
      maxTokens: settings.maxTokens,
      tokensPerBlock: settings.tokensPerBlock,
      autoApprove: true,
      voice: { lyricism: settings.lyricism, pacing: settings.pacing },
      characterProfiles: currentStory?.character_profiles || [],
      characterRelationships: currentStory?.character_relationships || [],
      onComplete: (result) => {
        const assistantMsg: Message = { role: "assistant", content: result.finalText };
        setMessages([...pendingMessagesRef.current, assistantMsg]);
        toast({ title: "Cena gerada!", description: `"${skeleton.sceneTitle}" — Pipeline completo.` });
      },
    });
  }, [currentStory, aiStoryContext, messages, settings.maxTokens, settings.tokensPerBlock, settings.lyricism, settings.pacing, pipeline, setMessages]);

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

  const handleTimelineChange = useCallback((events: TimelineEvent[]) => {
    setTimelineEvents(events);
    if (currentStory) {
      updateStory(currentStory.id, { timeline_events: events });
    }
  }, [currentStory, updateStory]);

  // Enquanto estiver em modo "texto completo", vamos:
  // 1) mostrar progresso e
  // 2) atualizar o contexto em "quase tempo real" (sem gravar no banco a cada passo)
  useEffect(() => {
    if (!currentStory) return;
    if (!chatIsLoading) return;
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
  }, [currentStory?.id, chatIsLoading, settings.displayMode, stream.draft, storyContext, mergeByName]);

  // Ao terminar a geração, persistimos o contexto final (uma única vez)
  useEffect(() => {
    const wasLoading = wasLoadingRef.current;
    wasLoadingRef.current = chatIsLoading;

    if (!currentStory) return;
    if (wasLoading && !chatIsLoading && pendingContextPersistRef.current) {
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
  }, [chatIsLoading, currentStory?.id, updateStory]);

  // Detect new characters after generation completes
  useEffect(() => {
    const wasLoading2 = wasLoadingRef.current;
    if (wasLoading2 || chatIsLoading || pipeline.isRunning) return;
    // Only run once when loading transitions from true to false (handled by wasLoadingRef in previous effect)
  }, []);

  // Separate effect: detect characters when a new assistant message appears
  const lastDetectRef = useRef<number>(0);
  useEffect(() => {
    if (!currentStory || chatIsLoading || pipeline.isRunning) return;
    
    const assistantMsgs = messages.filter(m => m.role === "assistant" && !m.rejected);
    if (assistantMsgs.length === 0) return;
    
    const lastMsg = assistantMsgs[assistantMsgs.length - 1];
    const msgHash = lastMsg.content.length; // Simple change detection
    if (msgHash === lastDetectRef.current) return;
    lastDetectRef.current = msgHash;

    // Debounce: wait 2s after generation completes
    const timer = setTimeout(async () => {
      try {
        const knownNames = [
          ...(currentStory.character_profiles || []).map((p) => p.name),
          ...storyContext.characters.map(c => c.name),
        ].filter(Boolean);

        const resp = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/detect-characters`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            },
            body: JSON.stringify({
              text: lastMsg.content,
              knownCharacters: knownNames,
              existingRelationships: currentStory.character_relationships || [],
              characterPowers: (currentStory.character_profiles || []).map((p) => ({
                name: p.name,
                powers: (p.powers || []).map((pw) => ({ name: pw.name, level: pw.level || 1, type: pw.type })),
              })),
            }),
          }
        );
        if (!resp.ok) return;
        const data = await resp.json();
        if (data.new_characters?.length > 0) {
          setDetectedCharacters(data.new_characters);
        }
        if (data.suggested_relationships?.length > 0) {
          setSuggestedRelationships(data.suggested_relationships);
        }
        if (data.suggested_evolutions?.length > 0) {
          setSuggestedEvolutions(data.suggested_evolutions);
        }
        if (data.suggested_power_evolutions?.length > 0) {
          setSuggestedPowerEvolutions(data.suggested_power_evolutions);
        }
      } catch {
        // Silent - detection is non-critical
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [messages, chatIsLoading, pipeline.isRunning, currentStory?.id, storyContext.characters]);

  const handleGenerateArchetypeForDetected = useCallback(async (char: (typeof detectedCharacters)[number]) => {
    if (!currentStory) return;
    setGeneratingArchetypeFor(char.name);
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
            characterName: char.name,
            references: "",
            description: char.brief_description,
            role: char.apparent_role,
            existingContext: currentStory.summary || "",
          }),
        }
      );
      if (!resp.ok) throw new Error("Erro");
      const data = (await resp.json()) as Record<string, unknown>;

      const suggestedPowersRaw = Array.isArray(data.suggested_powers) ? data.suggested_powers : [];

      const newProfile: CharacterProfile = {
        id: crypto.randomUUID(),
        name: char.name,
        role: char.apparent_role,
        archetype: typeof data.archetype === "string" ? data.archetype : "",
        archetypeReferences: "",
        personality: typeof data.personality === "string" ? data.personality : "",
        voiceStyle: typeof data.voiceStyle === "string" ? data.voiceStyle : "",
        speechPatterns: typeof data.speechPatterns === "string" ? data.speechPatterns : "",
        motivations: typeof data.motivations === "string" ? data.motivations : "",
        backstory: typeof data.backstory_suggestion === "string" ? data.backstory_suggestion : "",
        powers: suggestedPowersRaw.map((p) => {
          const pw = p as Record<string, unknown>;
          return {
            name: typeof pw.name === "string" ? pw.name : "",
            type: (typeof pw.type === "string" ? pw.type : "offensive") as CharacterProfile["powers"][number]["type"],
            description: typeof pw.description === "string" ? pw.description : "",
            limitations: typeof pw.limitations === "string" ? pw.limitations : "",
            cost: typeof pw.cost === "string" ? pw.cost : "",
            evolution: typeof pw.evolution === "string" ? pw.evolution : "",
            level: 1,
            currentForm: "",
            forms: [],
            evolutionHistory: [],
          };
        }),
      };

      // Show preview instead of saving immediately
      setPendingProfile(newProfile);
      setDetectedCharacters(prev => prev.filter(c => c.name !== char.name));
    } catch {
      toast({ variant: "destructive", title: "Erro ao gerar arquétipo" });
    } finally {
      setGeneratingArchetypeFor(null);
    }
  }, [currentStory]);

  const handleSavePendingProfile = useCallback((profile: CharacterProfile) => {
    if (!currentStory) return;
    const updatedProfiles = [...(currentStory.character_profiles || []), profile];
    updateStory(currentStory.id, { character_profiles: updatedProfiles });
    setPendingProfile(null);
    toast({ title: `Arquétipo de ${profile.name} salvo!`, description: "Perfil adicionado à história." });
  }, [currentStory, updateStory]);

  const handleDiscardPendingProfile = useCallback(() => {
    setPendingProfile(null);
  }, []);

  const handleDismissDetectedCharacter = useCallback((name: string) => {
    setDetectedCharacters(prev => prev.filter(c => c.name !== name));
  }, []);

  const handleAcceptRelationship = useCallback((rel: SuggestedRelationship) => {
    if (!currentStory) return;
    const newRel: CharacterRelationship = {
      from: rel.from,
      to: rel.to,
      type: rel.type,
      description: rel.description || "",
    };
    const updated = [...(currentStory.character_relationships || []), newRel];
    updateStory(currentStory.id, { character_relationships: updated });
    setSuggestedRelationships(prev => prev.filter(r => !(r.from === rel.from && r.to === rel.to && r.type === rel.type)));
    toast({ title: `Relacionamento adicionado`, description: `${rel.from} ↔ ${rel.to} (${rel.type})` });
  }, [currentStory, updateStory]);

  const handleDismissRelationship = useCallback((index: number) => {
    setSuggestedRelationships(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleAcceptEvolution = useCallback((ev: SuggestedEvolution) => {
    if (!currentStory) return;
    const rels = [...(currentStory.character_relationships || [])];
    const idx = rels.findIndex((r) =>
      ((r.from === ev.from && r.to === ev.to) || (r.from === ev.to && r.to === ev.from)) &&
      r.type === ev.currentType
    );
    if (idx === -1) return;
    const rel = rels[idx];
    const entry: RelationshipHistoryEntry = {
      fromType: ev.currentType,
      toType: ev.newType,
      reason: ev.reason,
      timestamp: new Date().toISOString(),
    };
    rels[idx] = {
      ...rel,
      type: ev.newType as CharacterRelationship["type"],
      description: ev.reason || rel.description,
      history: [...(rel.history || []), entry],
    };
    updateStory(currentStory.id, { character_relationships: rels });
    setSuggestedEvolutions(prev => prev.filter((_, i) => !(prev[i].from === ev.from && prev[i].to === ev.to)));
    toast({ title: "Relacionamento evoluiu!", description: `${ev.from} ↔ ${ev.to}: ${ev.currentType} → ${ev.newType}` });
  }, [currentStory, updateStory]);

  const handleDismissEvolution = useCallback((index: number) => {
    setSuggestedEvolutions(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleAcceptPowerEvolution = useCallback((pe: SuggestedPowerEvolution) => {
    if (!currentStory) return;
    const profiles = [...(currentStory.character_profiles || [])];
    const profileIdx = profiles.findIndex((p) => p.name === pe.characterName);
    if (profileIdx === -1) return;
    const profile = { ...profiles[profileIdx] };
    const powers = [...(profile.powers || [])];
    const powerIdx = powers.findIndex((p) => p.name === pe.powerName);
    if (powerIdx === -1) return;
    const power = { ...powers[powerIdx] };
    const currentLevel = power.level || 1;
    const newLevel = pe.change === "seal" ? Math.max(1, currentLevel - 1) : currentLevel + 1;
    const entry = {
      fromLevel: currentLevel,
      toLevel: newLevel,
      change: pe.change,
      description: pe.description,
      timestamp: new Date().toISOString(),
    };
    power.level = newLevel;
    power.evolutionHistory = [...(power.evolutionHistory || []), entry];
    if (pe.change === "new_form" && pe.newFormName) {
      power.forms = [...(power.forms || []), { name: pe.newFormName, description: pe.newFormDescription || "", unlocked: true, unlockedAt: new Date().toISOString() }];
      power.currentForm = pe.newFormName;
    }
    if (pe.change === "new_limitation") {
      power.limitations = power.limitations ? `${power.limitations}; ${pe.description}` : pe.description;
    }
    powers[powerIdx] = power;
    profile.powers = powers;
    profiles[profileIdx] = profile;
    updateStory(currentStory.id, { character_profiles: profiles });
    setSuggestedPowerEvolutions(prev => prev.filter((p) => !(p.characterName === pe.characterName && p.powerName === pe.powerName)));
    toast({ title: "Poder evoluído!", description: `${pe.characterName}: ${pe.powerName} → ${pe.change}` });
  }, [currentStory, updateStory]);

  const handleDismissPowerEvolution = useCallback((index: number) => {
    setSuggestedPowerEvolutions(prev => prev.filter((_, i) => i !== index));
  }, []);

  // Export handlers
  const handleExportTxt = useCallback(() => {
    if (currentStory && messages.length > 0) {
      exportToTxt(currentStory.title, messages);
      toast({ title: "Exportado!", description: "Arquivo TXT baixado." });
    }
  }, [currentStory, messages]);

  const handleExportPdf = useCallback(() => {
    if (currentStory && messages.length > 0) {
      exportToPdf(currentStory.title, messages);
      toast({ title: "Exportado!", description: "Arquivo PDF baixado." });
    }
  }, [currentStory, messages]);

  const handleExportApprovedPdf = useCallback(() => {
    if (currentStory && messages.length > 0) {
      exportApprovedChaptersPdf(currentStory.title, messages);
      toast({ title: "Exportado!", description: "PDF com trechos aprovados baixado." });
    }
  }, [currentStory, messages]);

  const handleExportConversationPdf = useCallback(() => {
    if (currentStory && messages.length > 0) {
      exportConversationHistoryPdf(currentStory.title, messages);
      toast({ title: "Exportado!", description: "PDF do histórico da conversa baixado." });
    }
  }, [currentStory, messages]);

  const handleExportConversationTxt = useCallback(() => {
    if (currentStory && messages.length > 0) {
      exportConversationHistoryTxt(currentStory.title, messages);
      toast({ title: "Exportado!", description: "TXT do histórico da conversa baixado." });
    }
  }, [currentStory, messages]);

  const handleToggleApproval = useCallback((index: number) => {
    const newMessages = messages.map((msg, i) => 
      i === index ? { ...msg, approved: !msg.approved, rejected: false } : msg
    );
    setMessages(newMessages);
    const msg = messages[index];
    if (msg) {
      toast({
        title: msg.approved ? "Aprovação removida" : "Trecho aprovado!",
        description: msg.approved 
          ? "Este trecho não será incluído na exportação de aprovados." 
          : "Este trecho será incluído na exportação de aprovados.",
      });
    }
  }, [messages, setMessages]);

  const handleRejectMessage = useCallback((index: number, reason?: string) => {
    const newMessages = messages.map((msg, i) => 
      i === index ? { ...msg, rejected: true, approved: false, rejectionReason: reason } : msg
    );
    setMessages(newMessages);
    toast({
      title: "Trecho descartado",
      description: "Este trecho será ignorado em futuras gerações. A IA aprenderá a evitar este estilo.",
    });
  }, [messages, setMessages]);

  const handleCopyLast = useCallback(async () => {
    const lastText = getLastChapterText();
    if (lastText) {
      await navigator.clipboard.writeText(lastText);
      toast({ title: "Copiado!", description: "Último texto copiado." });
    }
  }, [getLastChapterText]);

  // Show save indicator when story is updated
  useEffect(() => {
    if (currentStory && messages.length > 0) {
      setShowSaveIndicator(true);
      const timer = setTimeout(() => setShowSaveIndicator(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [currentStory?.updated_at]);

  // Reading theme class
  const readingThemeClass = mobileMode && mobileSettings.readingTheme !== 'default' 
    ? `reading-theme-${mobileSettings.readingTheme}` 
    : '';

  if (authLoading) { return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>; }
  if (!user) { return <AuthForm />; }

  return (
    <SidebarProvider>
      <div 
        className={cn(
          "flex min-h-screen w-full bg-background transition-all duration-300",
          focusMode && 'focus-reading-mode',
          mobileMode && 'mobile-optimized-mode',
          mobileMode && isKeyboardVisible && 'mobile-keyboard-open',
          mobileSettings.fullscreenReading && mobileMode && 'mobile-fullscreen-reading',
          readingThemeClass
        )}
        style={mobileMode ? { fontSize: `${mobileSettings.fontSize}px` } : undefined}
      >
        {!focusMode && !mobileMode && (
          <AppSidebar
            stories={stories} currentStory={currentStory} storyContext={storyContext} loadingStories={storiesLoading}
            onCreateStory={handleCreateStory} onLoadStory={loadStory} onDeleteStory={deleteStory} onEditStory={handleEditStory}
            onContextChange={handleContextChange} onAbsorbLore={() => setAbsorbLoreOpen(true)}
            onReviseChapter={() => setReviseOpen(true)} onOpenTimeline={() => setTimelineOpen(true)}
            onOpenCharacterProfiles={() => setProfilesOpen(true)}
            onOpenRelationshipGraph={() => setRelationshipGraphOpen(true)}
            onOpenPipelineAnalysis={() => setPipelineAnalysisOpen(true)}
            onOpenWorldDirector={() => setWorldDirectorOpen(true)}
            typingSpeed={settings.typingSpeed} maxTokens={settings.maxTokens} displayMode={settings.displayMode}
            autoApprovePlan={settings.autoApprovePlan} tokensPerBlock={settings.tokensPerBlock}
            lyricism={settings.lyricism} pacing={settings.pacing}
            onTypingSpeedChange={setTypingSpeed} onMaxTokensChange={setMaxTokens} onDisplayModeChange={setDisplayMode}
            onAutoApprovePlanChange={setAutoApprovePlan} onTokensPerBlockChange={setTokensPerBlock}
            onLyricismChange={setLyricism} onPacingChange={setPacing}
          />
        )}
        <div className="flex-1 flex flex-col min-w-0">
          <header
            className={cn(
              "sticky top-0 z-50 flex items-center gap-2 bg-background/95 backdrop-blur-md border-b border-border",
              "px-4 pb-3",
              mobileMode
                ? "pt-[calc(env(safe-area-inset-top,0px)+0.75rem)]"
                : "pt-3",
              (focusMode || mobileMode) && "justify-between"
            )}
          >
            {!focusMode && !mobileMode && <SidebarTrigger />}
            {mobileMode && <MobileMenuTrigger onClick={() => setMobileDrawerOpen(true)} />}
            <ChatHeader
              messageCount={messages.length}
              onClear={handleClearStory}
              storyTitle={currentStory?.title}
              onUpdateTitle={handleUpdateTitle}
              onExportPdf={!mobileMode ? handleExportPdf : undefined}
              onExportTxt={!mobileMode ? handleExportTxt : undefined}
              onExportApprovedPdf={!mobileMode ? handleExportApprovedPdf : undefined}
              onExportConversationPdf={!mobileMode ? handleExportConversationPdf : undefined}
              onExportConversationTxt={!mobileMode ? handleExportConversationTxt : undefined}
            />
            <div className="flex items-center gap-1 ml-auto">
              {mobileMode && updateAvailable && (
                <PWAUpdateIndicator visible={true} onUpdate={triggerUpdate} />
              )}
              {mobileMode && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileMode(false)}
                  title="Voltar ao modo desktop"
                  className="h-8 w-8"
                >
                  <Monitor className="w-4 h-4" />
                </Button>
              )}
              {!mobileMode && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setMobileMode(true);
                    setFocusMode(false);
                  }}
                  title="Modo mobile otimizado"
                  className="h-8 w-8"
                >
                  <Smartphone className="w-4 h-4" />
                </Button>
              )}
              {!mobileMode && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setFocusMode(!focusMode)}
                  title={focusMode ? "Sair do modo leitura" : "Modo leitura focada"}
                  className="h-8 w-8"
                >
                  {focusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </Button>
              )}
            </div>
          </header>
          <main className="flex-1 overflow-y-auto scroll-smooth">
            <div className={`mx-auto px-2 md:px-4 transition-all duration-300 ${focusMode ? 'max-w-3xl' : mobileMode ? 'max-w-full px-1' : 'max-w-5xl'}`}>
              {messages.length === 0 ? <WelcomeScreen onSelectSuggestion={handleSendMessage} onOpenWorldDirector={() => setWorldDirectorOpen(true)} /> : (
                <div className="py-8 space-y-8">
                  {messages.map((message, index) => {
                    const isLastAssistant = message.role === "assistant" && index === messages.map((m, i) => m.role === "assistant" ? i : -1).filter(i => i !== -1).pop();
                    return (
                      <ChatMessage 
                        key={index} 
                        message={message}
                        messageIndex={index}
                        isStreaming={chatIsLoading && index === messages.length - 1 && message.role === "assistant"}
                        onRequestEdit={handleRequestEdit}
                        onRequestPipelineEdit={handleRequestPipelineEdit}
                        onToggleApproval={handleToggleApproval}
                        onRejectMessage={handleRejectMessage}
                        showActions={!chatIsLoading && !pipeline.isRunning && isLastAssistant}
                        isEditingViaoPipeline={isEditingMessage && editTargetIndexRef.current === index}
                        canUndo={isLastAssistant && previousMessageContent !== null}
                        onUndo={handleUndoEdit}
                        isMobileMode={mobileMode}
                      />
                    );
                  })}
                  <div ref={messagesEndRef} className="h-4" />
                </div>
              )}
            </div>
          </main>
          <footer className={cn(
            "sticky bottom-0 z-20 bg-gradient-to-t from-background via-background to-transparent pt-4 pb-4 px-4",
            mobileMode && !isKeyboardVisible && "pb-24", // Extra padding for FAB when keyboard closed
            mobileMode && isKeyboardVisible && "pb-2 pt-2 bg-background border-t border-border" // Compact mode when keyboard open
          )}>
            <div className={cn(
              "max-w-3xl mx-auto",
              mobileMode && isKeyboardVisible ? "space-y-1" : "space-y-3"
            )}>
              {/* Save indicator */}
              {showSaveIndicator && (
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground save-indicator">
                  <Save className="w-3 h-3" />
                  Salvo automaticamente
                </div>
              )}

              {/* Detected new characters */}
              <NewCharacterDetector
                detectedCharacters={detectedCharacters}
                suggestedRelationships={suggestedRelationships}
                suggestedEvolutions={suggestedEvolutions}
                suggestedPowerEvolutions={suggestedPowerEvolutions}
                pendingProfile={pendingProfile}
                isMobile={mobileMode}
                onDismiss={() => { setDetectedCharacters([]); setSuggestedRelationships([]); setSuggestedEvolutions([]); setSuggestedPowerEvolutions([]); setPendingProfile(null); }}
                onGenerateArchetype={handleGenerateArchetypeForDetected}
                onDismissCharacter={handleDismissDetectedCharacter}
                onAcceptRelationship={handleAcceptRelationship}
                onDismissRelationship={handleDismissRelationship}
                onAcceptEvolution={handleAcceptEvolution}
                onDismissEvolution={handleDismissEvolution}
                onAcceptPowerEvolution={handleAcceptPowerEvolution}
                onDismissPowerEvolution={handleDismissPowerEvolution}
                onSaveProfile={handleSavePendingProfile}
                onDiscardProfile={handleDiscardPendingProfile}
                generatingFor={generatingArchetypeFor}
              />

              {/* Pipeline status */}
              {pipeline.isRunning && (
                <GenerationPipeline
                  currentStage={pipeline.currentStage}
                  logs={pipeline.logs}
                  elapsedSeconds={elapsedSeconds}
                  blockProgress={pipeline.blockProgress}
                  onRetryBlock={pipeline.retryLast}
                  onCancel={pipeline.cancel}
                />
              )}

              {/* Regular streaming status */}
              {!pipeline.isRunning && !mobileMode && (
                <GenerationStatusBar
                  active={chatIsLoading && settings.displayMode === "buffered"}
                  progress={stream.progress}
                  label="Montando o trecho completo…"
                  details={`Atualizando contexto: ${storyContext.characters.length} personagens, ${storyContext.locations.length} locais, ${storyContext.cities.length} cidades, ${storyContext.abilities.length} habilidades, ${storyContext.creatures.length} monstros`}
                />
              )}

              {/* Pipeline toggle & Scene Director - hide on mobile */}
              {!mobileMode && (
                <div className="flex items-center justify-end gap-3 text-xs">
                  {currentStory && !chatIsLoading && !pipeline.isRunning && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSceneDirectorOpen(true)}
                      className="gap-1.5 h-7 text-xs border-primary/30 text-primary hover:bg-primary/10"
                    >
                      <Wand2 className="w-3 h-3" />
                      Diretor de Cena
                    </Button>
                  )}
                  <div className="flex items-center gap-2">
                    <Switch
                      id="pipeline-mode"
                      checked={usePipeline}
                      onCheckedChange={setUsePipeline}
                      disabled={chatIsLoading || pipeline.isRunning}
                    />
                    <Label htmlFor="pipeline-mode" className="text-muted-foreground flex items-center gap-1 cursor-pointer">
                      <Sparkles className="w-3 h-3" />
                      Modo Pipeline
                    </Label>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <div className="flex-1">
                  {mobileMode ? (
                    <MobileVoiceInput
                      onSend={handleSendMessage}
                      isLoading={chatIsLoading || pipeline.isRunning}
                      placeholder={messages.length === 0 ? "Descreva o início..." : "Continue..."}
                    />
                  ) : (
                    <ChatInput onSend={handleSendMessage} isLoading={chatIsLoading || pipeline.isRunning} placeholder={messages.length === 0 ? "Descreva o início da sua história..." : "Continue a narrativa..."} />
                  )}
                </div>
                {!mobileMode && messages.length > 0 && !chatIsLoading && !pipeline.isRunning && (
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

          {/* Mobile FAB - hide when keyboard is open */}
          {mobileMode && !isKeyboardVisible && (
            <MobileFAB
              onNewStory={handleCreateStory}
              onContinue={handleContinueChapter}
              onCopyLast={handleCopyLast}
              onExportTxt={handleExportTxt}
              onExportPdf={handleExportPdf}
              onExportApprovedPdf={handleExportApprovedPdf}
              onExportConversationPdf={handleExportConversationPdf}
              onExportConversationTxt={handleExportConversationTxt}
              onOpenReadingControls={() => setShowReadingControls(true)}
              onOpenSceneDirector={() => setSceneDirectorOpen(true)}
              onOpenWorldDirector={() => setWorldDirectorOpen(true)}
              hasMessages={messages.length > 0}
              disabled={chatIsLoading || pipeline.isRunning}
            />
          )}

          {/* Mobile Reading Controls */}
          {mobileMode && showReadingControls && (
            <MobileReadingControls
              fontSize={mobileSettings.fontSize}
              readingTheme={mobileSettings.readingTheme}
              onFontSizeChange={mobileSettings.setFontSize}
              onThemeChange={mobileSettings.setReadingTheme}
              onClose={() => setShowReadingControls(false)}
            />
          )}
        </div>
      </div>
      {editingStory && <StoryEditDialog story={editingStory} open={!!editingStory} onOpenChange={(open) => !open && setEditingStory(null)} onSave={handleSaveStoryEdit} />}
      <AbsorbLoreDialog 
        open={absorbLoreOpen} 
        onOpenChange={setAbsorbLoreOpen} 
        onAbsorb={handleAbsorbLore}
        storyMessages={messages}
        existingContext={storyContext}
      />
      <ReviseChapterDialog
        open={reviseOpen}
        onOpenChange={setReviseOpen}
        initialText={getLastChapterText()}
        voice={{ lyricism: settings.lyricism, pacing: settings.pacing }}
        storyContext={{
          characters: storyContext.characters.map((c) => c.name),
          locations: storyContext.locations.map((l) => l.name),
        }}
      />
      <TimelineView
        open={timelineOpen}
        onOpenChange={setTimelineOpen}
        events={timelineEvents}
        onChange={handleTimelineChange}
      />
      <PlanPreviewDialog
        open={pipeline.awaitingApproval}
        plan={pipeline.plan}
        onApprove={handleApprovePlan}
        onCancel={handleCancelPlan}
      />
      <CharacterProfilesDialog
        open={profilesOpen}
        onOpenChange={setProfilesOpen}
        profiles={currentStory?.character_profiles || []}
        onChange={(profiles) => currentStory && updateStory(currentStory.id, { character_profiles: profiles })}
      />
      <PipelineAnalysisDialog
        open={pipelineAnalysisOpen}
        onOpenChange={setPipelineAnalysisOpen}
        textToAnalyze={getLastChapterText()}
        onAnalyze={() => pipeline.runAnalysis(getLastChapterText())}
        analysisResult={pipeline.analysisResult}
        isAnalyzing={pipeline.isAnalyzing}
      />
      <NewStoryWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        onComplete={handleWizardComplete}
      />
      <WorldDirectorDialog
        open={worldDirectorOpen}
        onOpenChange={setWorldDirectorOpen}
        existingContext={currentStory ? {
          storyTitle: currentStory.title,
          summary: currentStory.summary || undefined,
          tags: currentStory.tags,
          context: storyContext,
        } : undefined}
        onComplete={(data) => {
          setWorldDirectorOpen(false);
          handleWizardComplete(data);
        }}
        onExpandComplete={(data) => {
          setWorldDirectorOpen(false);
          if (currentStory) {
            setStoryContext(data.worldContext);
            updateStory(currentStory.id, {
              summary: data.summary || currentStory.summary,
              tags: [...new Set([...(currentStory.tags || []), ...data.tags])],
              context_characters: data.worldContext.characters,
              context_locations: data.worldContext.locations,
              context_cities: data.worldContext.cities,
              context_abilities: data.worldContext.abilities,
              context_creatures: data.worldContext.creatures,
            });
            toast({ title: "Mundo expandido!", description: "O contexto da história foi atualizado com os novos elementos." });
          }
        }}
      />
      <SceneDirectorDialog
        open={sceneDirectorOpen}
        onOpenChange={setSceneDirectorOpen}
        storyContext={aiStoryContext}
        rawContext={storyContext}
        characterProfiles={currentStory?.character_profiles || []}
        characterRelationships={currentStory?.character_relationships || []}
        lastChapterSnippet={getLastChapterText()}
        onStartGeneration={handleSceneDirectorGenerate}
        savedSkeletons={savedSkeletonsHook.skeletons}
        onSaveSkeleton={(title, skeleton, config) => savedSkeletonsHook.saveSkeleton(title, skeleton, config)}
        onDeleteSkeleton={savedSkeletonsHook.deleteSkeleton}
        customTemplates={customTemplatesHook.templates}
        onSaveCustomTemplate={customTemplatesHook.saveTemplate}
        onDeleteCustomTemplate={customTemplatesHook.deleteTemplate}
      />
      <RelationshipGraphDialog
        open={relationshipGraphOpen}
        onOpenChange={setRelationshipGraphOpen}
        relationships={currentStory?.character_relationships || []}
        characterNames={[
          ...(currentStory?.character_profiles || []).map(p => p.name),
          ...storyContext.characters.map(c => c.name),
        ].filter((n, i, a) => a.indexOf(n) === i)}
        onChange={(relationships) => currentStory && updateStory(currentStory.id, { character_relationships: relationships })}
      />
      {/* Mobile Drawer */}
      <MobileDrawer
        open={mobileDrawerOpen}
        onOpenChange={setMobileDrawerOpen}
        stories={stories}
        currentStory={currentStory}
        storyContext={storyContext}
        loadingStories={storiesLoading}
        onCreateStory={handleCreateStory}
        onLoadStory={loadStory}
        onDeleteStory={deleteStory}
        onEditStory={handleEditStory}
        onAbsorbLore={() => setAbsorbLoreOpen(true)}
        onReviseChapter={() => setReviseOpen(true)}
        onOpenTimeline={() => setTimelineOpen(true)}
        onOpenCharacterProfiles={() => setProfilesOpen(true)}
        onOpenPipelineAnalysis={() => setPipelineAnalysisOpen(true)}
        onOpenWorldDirector={() => setWorldDirectorOpen(true)}
        typingSpeed={settings.typingSpeed}
        maxTokens={settings.maxTokens}
        displayMode={settings.displayMode}
        autoApprovePlan={settings.autoApprovePlan}
        tokensPerBlock={settings.tokensPerBlock}
        lyricism={settings.lyricism}
        pacing={settings.pacing}
        onTypingSpeedChange={setTypingSpeed}
        onMaxTokensChange={setMaxTokens}
        onDisplayModeChange={setDisplayMode}
        onAutoApprovePlanChange={setAutoApprovePlan}
        onTokensPerBlockChange={setTokensPerBlock}
        onLyricismChange={setLyricism}
        onPacingChange={setPacing}
      />
    </SidebarProvider>
  );
};

export default Index;
