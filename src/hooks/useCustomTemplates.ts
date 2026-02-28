import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

export interface CustomTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  config: {
    title: string;
    type: "dramatic" | "functional" | "breather";
    tension: "low" | "medium" | "high" | "explosive";
    conflict: string;
    emotionalTone: string;
    notes: string;
  };
  created_at: string;
  updated_at: string;
}

const db = () => (supabase as any).from("custom_scene_templates");

export function useCustomTemplates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<CustomTemplate[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTemplates = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await db()
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      setTemplates(
        (data || []).map((row: any) => ({
          id: row.id,
          name: row.name,
          description: row.description || "",
          icon: row.icon || "Sparkles",
          color: row.color || "text-primary bg-primary/10 border-primary/30",
          config: row.config as CustomTemplate["config"],
          created_at: row.created_at,
          updated_at: row.updated_at,
        }))
      );
    } catch (e) {
      console.error("Failed to fetch custom templates:", e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const saveTemplate = useCallback(
    async (template: Omit<CustomTemplate, "id" | "created_at" | "updated_at">) => {
      if (!user) return null;
      try {
        const { data, error } = await db()
          .insert({
            user_id: user.id,
            name: template.name,
            description: template.description,
            icon: template.icon,
            color: template.color,
            config: template.config,
          })
          .select()
          .single();
        if (error) throw error;

        const saved: CustomTemplate = {
          id: data.id,
          name: data.name,
          description: data.description || "",
          icon: data.icon || "Sparkles",
          color: data.color || "text-primary bg-primary/10 border-primary/30",
          config: data.config as CustomTemplate["config"],
          created_at: data.created_at,
          updated_at: data.updated_at,
        };

        setTemplates((prev) => [saved, ...prev]);
        toast({ title: "Template salvo!", description: `"${template.name}" disponível para reutilização.` });
        return saved;
      } catch (e) {
        console.error("Failed to save template:", e);
        toast({ variant: "destructive", title: "Erro ao salvar template", description: (e as Error).message });
        return null;
      }
    },
    [user]
  );

  const deleteTemplate = useCallback(async (id: string) => {
    try {
      const { error } = await db().delete().eq("id", id);
      if (error) throw error;
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      toast({ title: "Template removido" });
    } catch (e) {
      console.error("Failed to delete template:", e);
      toast({ variant: "destructive", title: "Erro ao remover", description: (e as Error).message });
    }
  }, []);

  return { templates, loading, saveTemplate, deleteTemplate, refetch: fetchTemplates };
}
