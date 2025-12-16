-- Add tags column to stories table
ALTER TABLE public.stories ADD COLUMN tags TEXT[] NOT NULL DEFAULT '{}'::TEXT[];

-- Add summary column for story context
ALTER TABLE public.stories ADD COLUMN summary TEXT;