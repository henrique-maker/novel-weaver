-- Add character_profiles column to stories for voice/personality profiles
ALTER TABLE public.stories 
ADD COLUMN character_profiles jsonb NOT NULL DEFAULT '[]'::jsonb;