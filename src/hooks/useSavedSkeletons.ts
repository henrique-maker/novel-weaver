import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import type { SceneSkeleton } from "@/components/SceneDirectorDialog";

export interface SavedSkeleton {
  id: string;
  title: string;
  skeleton: SceneSkeleton;
  scene_config?: any;
  tags: string[];
  story_id?: string | null;
  created_at: string;
  updated_at: string;
}

// Helper to bypass strict typing until migration creates the table
const db = () => (supabase as any).from("saved_skeletons");

export function useSavedSkeletons(storyId?: string) {
  const { user } = useAuth();
  const [skeletons, setSkeletons] = useState<SavedSkeleton[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSkeletons = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      let query = db()
        .select("*")
        .order("updated_at", { ascending: false });

      if (storyId) {
        query = query.or(`story_id.eq.${storyId},story_id.is.null`);
      }

      const { data, error } = await query;
      if (error) throw error;
      setSkeletons(
        (data || []).map((row: any) => ({
          id: row.id,
          title: row.title,
          skeleton: row.skeleton as SceneSkeleton,
          scene_config: row.scene_config,
          tags: row.tags || [],
          story_id: row.story_id,
          created_at: row.created_at,
          updated_at: row.updated_at,
        }))
      );
    } catch (e) {
      console.error("Failed to fetch skeletons:", e);
    } finally {
      setLoading(false);
    }
  }, [user, storyId]);

  useEffect(() => {
    fetchSkeletons();
  }, [fetchSkeletons]);

  const saveSkeleton = useCallback(
    async (title: string, skeleton: SceneSkeleton, sceneConfig?: any, tags: string[] = []) => {
      if (!user) return null;
      try {
        const { data, error } = await db()
          .insert({
            user_id: user.id,
            story_id: storyId || null,
            title,
            skeleton,
            scene_config: sceneConfig || null,
            tags,
          })
          .select()
          .single();

        if (error) throw error;

        const saved: SavedSkeleton = {
          id: data.id,
          title: data.title,
          skeleton: data.skeleton as SceneSkeleton,
          scene_config: data.scene_config,
          tags: data.tags || [],
          story_id: data.story_id,
          created_at: data.created_at,
          updated_at: data.updated_at,
        };

        setSkeletons((prev) => [saved, ...prev]);
        toast({ title: "Esqueleto salvo!", description: `"${title}" disponível para reutilização.` });
        return saved;
      } catch (e) {
        console.error("Failed to save skeleton:", e);
        toast({ variant: "destructive", title: "Erro ao salvar esqueleto", description: (e as Error).message });
        return null;
      }
    },
    [user, storyId]
  );

  const deleteSkeleton = useCallback(
    async (id: string) => {
      try {
        const { error } = await db().delete().eq("id", id);
        if (error) throw error;
        setSkeletons((prev) => prev.filter((s) => s.id !== id));
        toast({ title: "Esqueleto removido" });
      } catch (e) {
        console.error("Failed to delete skeleton:", e);
        toast({ variant: "destructive", title: "Erro ao remover", description: (e as Error).message });
      }
    },
    []
  );

  return { skeletons, loading, saveSkeleton, deleteSkeleton, refetch: fetchSkeletons };
}
