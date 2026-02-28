
CREATE TABLE public.saved_skeletons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  story_id UUID REFERENCES public.stories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  skeleton JSONB NOT NULL DEFAULT '{}'::jsonb,
  scene_config JSONB,
  tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.saved_skeletons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own skeletons"
ON public.saved_skeletons FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own skeletons"
ON public.saved_skeletons FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own skeletons"
ON public.saved_skeletons FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own skeletons"
ON public.saved_skeletons FOR DELETE
USING (auth.uid() = user_id);

CREATE TRIGGER update_saved_skeletons_updated_at
BEFORE UPDATE ON public.saved_skeletons
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
