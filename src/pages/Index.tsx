import { useRef, useEffect, useState, useCallback } from "react";
import { useChat, Message, StoryContext } from "@/hooks/useChat";
import { useStories, Story } from "@/hooks/useStories";
import { useAuth } from "@/hooks/useAuth";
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

// Simple entity extraction from narrative text
function extractEntities(messages: Message[]) {
  const text = messages
    .filter((m) => m.role === "assistant")
    .map((m) => m.content)
    .join(" ");

  // Extract potential character names (capitalized words that appear multiple times)
  const namePattern = /\b([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ][a-záéíóúâêîôûãõç]+)\b/g;
  const names = text.match(namePattern) || [];
  const nameCounts: Record<string, number> = {};
  names.forEach((name) => {
    if (name.length > 2) {
      nameCounts[name] = (nameCounts[name] || 0) + 1;
    }
  });
  const characters = Object.entries(nameCounts)
    .filter(([_, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name]) => name);

  // Extract scenarios (locations mentioned with keywords)
  const locationKeywords = [
    "vila", "cidade", "floresta", "castelo", "reino", "academia", "escola",
    "torre", "templo", "caverna", "montanha", "rio", "lago", "mar", "praia",
    "taverna", "casa", "mansão", "palácio", "rua", "praça", "mercado"
  ];
  const scenarios: string[] = [];
  locationKeywords.forEach((keyword) => {
    const pattern = new RegExp(`(a|o|na|no|da|do|uma|um)?\\s?${keyword}\\s+([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ][a-záéíóúâêîôûãõç]+)?`, "gi");
    const matches = text.match(pattern) || [];
    matches.forEach((match) => {
      const cleaned = match.trim();
      if (cleaned.length > 3 && !scenarios.includes(cleaned)) {
        scenarios.push(cleaned);
      }
    });
  });

  return {
    characters: [...new Set(characters)],
    scenarios: [...new Set(scenarios)].slice(0, 8),
  };
}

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

  const [characters, setCharacters] = useState<string[]>([]);
  const [scenarios, setScenarios] = useState<string[]>([]);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMessageCountRef = useRef(0);

  // Build story context for AI
  const storyContext: StoryContext | undefined = currentStory
    ? {
        summary: currentStory.summary || undefined,
        characters: currentStory.characters,
        scenarios: currentStory.scenarios,
        tags: currentStory.tags,
      }
    : undefined;

  const handleMessagesChange = useCallback(
    (messages: Message[]) => {
      if (!currentStory) return;

      // Extract entities
      const entities = extractEntities(messages);
      setCharacters(entities.characters);
      setScenarios(entities.scenarios);

      // Debounced save
      const timeout = setTimeout(() => {
        updateStory(currentStory.id, {
          messages,
          characters: entities.characters,
          scenarios: entities.scenarios,
        });
      }, 1000);

      return () => clearTimeout(timeout);
    },
    [currentStory, updateStory]
  );

  const { messages, isLoading, sendMessage, clearMessages, setMessages } = useChat({
    initialMessages: currentStory?.messages || [],
    storyContext,
    onMessagesChange: handleMessagesChange,
  });

  // Load story messages when currentStory changes
  useEffect(() => {
    if (currentStory) {
      setMessages(currentStory.messages);
      setCharacters(currentStory.characters);
      setScenarios(currentStory.scenarios);
    } else {
      setMessages([]);
      setCharacters([]);
      setScenarios([]);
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
          characters={characters}
          scenarios={scenarios}
          loadingStories={storiesLoading}
          onCreateStory={handleCreateStory}
          onLoadStory={loadStory}
          onDeleteStory={deleteStory}
          onEditStory={handleEditStory}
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
