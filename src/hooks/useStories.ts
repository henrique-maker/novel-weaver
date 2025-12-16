import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { Message } from "@/hooks/useChat";

export interface Story {
  id: string;
  title: string;
  messages: Message[];
  characters: string[];
  scenarios: string[];
  tags: string[];
  summary: string | null;
  created_at: string;
  updated_at: string;
}

export function useStories() {
  const { user } = useAuth();
  const [stories, setStories] = useState<Story[]>([]);
  const [currentStory, setCurrentStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchStories = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("stories")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) throw error;
      
      const parsed: Story[] = (data || []).map((s) => ({
        id: s.id,
        title: s.title,
        created_at: s.created_at,
        updated_at: s.updated_at,
        summary: s.summary,
        messages: (Array.isArray(s.messages) ? s.messages : []) as Message[],
        characters: (Array.isArray(s.characters) ? s.characters : []) as string[],
        scenarios: (Array.isArray(s.scenarios) ? s.scenarios : []) as string[],
        tags: (Array.isArray(s.tags) ? s.tags : []) as string[],
      }));
      
      setStories(parsed);
    } catch (error) {
      console.error("Error fetching stories:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  const createStory = useCallback(async (title: string = "Nova história") => {
    if (!user) return null;
    
    try {
      const { data, error } = await supabase
        .from("stories")
        .insert({
          user_id: user.id,
          title,
          messages: [],
          characters: [],
          scenarios: [],
          tags: [],
        })
        .select()
        .single();

      if (error) throw error;
      
      const newStory: Story = {
        ...data,
        messages: [],
        characters: [],
        scenarios: [],
        tags: data.tags || [],
        summary: data.summary,
      };
      
      setStories((prev) => [newStory, ...prev]);
      setCurrentStory(newStory);
      toast({ title: "Nova história criada" });
      return newStory;
    } catch (error) {
      console.error("Error creating story:", error);
      toast({ variant: "destructive", title: "Erro ao criar história" });
      return null;
    }
  }, [user]);

  const updateStory = useCallback(async (
    storyId: string,
    updates: Partial<Pick<Story, "title" | "messages" | "characters" | "scenarios" | "tags" | "summary">>
  ) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from("stories")
        .update(updates)
        .eq("id", storyId);

      if (error) throw error;

      setStories((prev) =>
        prev.map((s) => (s.id === storyId ? { ...s, ...updates, updated_at: new Date().toISOString() } : s))
      );
      
      if (currentStory?.id === storyId) {
        setCurrentStory((prev) => prev ? { ...prev, ...updates } : null);
      }
    } catch (error) {
      console.error("Error updating story:", error);
    }
  }, [user, currentStory]);

  const deleteStory = useCallback(async (storyId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from("stories")
        .delete()
        .eq("id", storyId);

      if (error) throw error;

      setStories((prev) => prev.filter((s) => s.id !== storyId));
      if (currentStory?.id === storyId) {
        setCurrentStory(null);
      }
      toast({ title: "História excluída" });
    } catch (error) {
      console.error("Error deleting story:", error);
      toast({ variant: "destructive", title: "Erro ao excluir história" });
    }
  }, [user, currentStory]);

  const loadStory = useCallback((story: Story) => {
    setCurrentStory(story);
  }, []);

  return {
    stories,
    currentStory,
    loading,
    createStory,
    updateStory,
    deleteStory,
    loadStory,
    setCurrentStory,
    fetchStories,
  };
}
