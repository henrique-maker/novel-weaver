ALTER TABLE public.stories 
ADD COLUMN character_relationships jsonb NOT NULL DEFAULT '[]'::jsonb;