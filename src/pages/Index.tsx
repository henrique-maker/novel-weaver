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
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { StoryContextData } from "@/components/StoryContextSection";

const EMPTY_CONTEXT: StoryContextData = {
  characters: [],
  locations: [],
  cities: [],
  abilities: [],
  creatures: [],
};

const Index = () => {
  const { user, loading: authLoading } = useAuth();
  const {
    stories,
    currentStory,
    loading: storiesLoading,
    createStory,
    updateStory,
    deleteStory,
    loadStory,
    setCurrentStory,
  } = useStories();

  const { settings, setTypingSpeed, setMaxTokens, getUpdateInterval } = useSettings();

  const [storyContext, setStoryContext] = useState<StoryContextData>(EMPTY_CONTEXT);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMessageCountRef = useRef(0);

  // Build story context for AI (convert our StoryContextData to the AI format)
  const aiStoryContext: StoryContext | undefined = currentStory
    ? {
        summary: currentStory.summary || undefined,
        characters: storyContext.characters.map((c) => c.name),
        scenarios: [
          ...storyContext.locations.map((l) => l.name),
          ...storyContext.cities.map((c) => c.name),
        ],
        tags: currentStory.tags,
      }
    : undefined;

  const handleMessagesChange = useCallback(
    (messages: Message[]) => {
      if (!currentStory) return;

      // Debounced save
      const timeout = setTimeout(() => {
        updateStory(currentStory.id, { messages });
      }, 1000);

      return () => clearTimeout(timeout);
    },
    [currentStory, updateStory]
  );

  const { messages, isLoading, sendMessage, clearMessages, setMessages } = useChat({
    initialMessages: currentStory?.messages || [],
    storyContext: aiStoryContext,
    onMessagesChange: handleMessagesChange,
    updateInterval: getUpdateInterval(),
    maxTokens: settings.maxTokens,
  });

  // Load story messages when currentStory changes
  useEffect(() => {
    if (currentStory) {
      setMessages(currentStory.messages);
      // Reset context when switching stories (for now; could persist later)
      setStoryContext(EMPTY_CONTEXT);
    } else {
      setMessages([]);
      setStoryContext(EMPTY_CONTEXT);
    }
  }, [currentStory?.id]);

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior) => {
      messagesEndRef.current?.scrollIntoView({ behavior });
    },
    []
  );

  // IMPORTANT: avoid repeated "smooth" scroll during streaming (causes mobile jitter)
  useEffect(() => {
    const currentCount = messages.length;
    const prevCount = prevMessageCountRef.current;
    const isNewMessage = currentCount !== prevCount;

    // keep in sync
    prevMessageCountRef.current = currentCount;

    if (currentCount === 0) return;

    if (isNewMessage) {
      // Smooth scroll only when a new message is appended and we're not streaming.
      scrollToBottom(isLoading ? "auto" : "smooth");
      return;
    }

    // Do nothing on content updates; streaming updates shouldn't trigger re-scrolling.
  }, [messages.length, isLoading, scrollToBottom]);

  const handleCreateStory = async () => {
    await createStory();
  };

  const handleClearStory = () => {
    clearMessages();
    setCurrentStory(null);
  };

  const handleSendMessage = async (input: string) => {
    // Auto-create story if none exists
    if (!currentStory) {
      const newStory = await createStory(input.slice(0, 50) + (input.length > 50 ? "..." : ""));
      if (newStory) {
        // Small delay to ensure story is set
        setTimeout(() => sendMessage(input), 100);
      }
    } else {
      sendMessage(input);
    }
  };

  const handleEditStory = (story: Story) => {
    setEditingStory(story);
  };

  const handleSaveStoryEdit = (updates: { title: string; tags: string[]; summary: string | null }) => {
    if (editingStory) {
      updateStory(editingStory.id, updates);
      toast({ title: "História atualizada" });
    }
  };

  const handleUpdateTitle = (title: string) => {
    if (currentStory) {
      updateStory(currentStory.id, { title });
    }
  };

  const handleContextChange = useCallback((ctx: StoryContextData) => {
    setStoryContext(ctx);
    // Could also persist to DB here if needed
  }, []);

  // Loading state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Auth gate
  if (!user) {
    return <AuthForm />;
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar
          stories={stories}
          currentStory={currentStory}
          storyContext={storyContext}
          loadingStories={storiesLoading}
          onCreateStory={handleCreateStory}
          onLoadStory={loadStory}
          onDeleteStory={deleteStory}
          onEditStory={handleEditStory}
          onContextChange={handleContextChange}
          typingSpeed={settings.typingSpeed}
          maxTokens={settings.maxTokens}
          onTypingSpeedChange={setTypingSpeed}
          onMaxTokensChange={setMaxTokens}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-10 flex items-center gap-2 px-4 py-3 bg-background/80 backdrop-blur-md border-b border-border">
            <SidebarTrigger />
            <ChatHeader
              messageCount={messages.length}
              onClear={handleClearStory}
              storyTitle={currentStory?.title}
              onUpdateTitle={handleUpdateTitle}
            />
          </header>

          <main className="flex-1 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
              {messages.length === 0 ? (
                <WelcomeScreen onSelectSuggestion={handleSendMessage} />
              ) : (
                <div className="py-6 space-y-6">
                  {messages.map((message, index) => (
                    <ChatMessage
                      key={index}
                      message={message}
                      isStreaming={
                        isLoading &&
                        index === messages.length - 1 &&
                        message.role === "assistant"
                      }
                    />
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>
          </main>

          <footer className="sticky bottom-0 bg-gradient-to-t from-background via-background to-transparent pt-6 pb-4 px-4">
            <div className="max-w-3xl mx-auto">
              <ChatInput
                onSend={handleSendMessage}
                isLoading={isLoading}
                placeholder={
                  messages.length === 0
                    ? "Descreva o início da sua história..."
                    : "Continue a narrativa, adicione personagens ou eventos..."
                }
              />
            </div>
          </footer>
        </div>
      </div>

      {/* Edit Story Dialog */}
      {editingStory && (
        <StoryEditDialog
          story={editingStory}
          open={!!editingStory}
          onOpenChange={(open) => !open && setEditingStory(null)}
          onSave={handleSaveStoryEdit}
        />
      )}
    </SidebarProvider>
  );
};

export default Index;
