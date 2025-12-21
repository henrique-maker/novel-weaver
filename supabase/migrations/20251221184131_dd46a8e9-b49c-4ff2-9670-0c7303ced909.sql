-- Add saved_plans column to stories table for storing approved plans
ALTER TABLE public.stories 
ADD COLUMN saved_plans jsonb NOT NULL DEFAULT '[]'::jsonb;