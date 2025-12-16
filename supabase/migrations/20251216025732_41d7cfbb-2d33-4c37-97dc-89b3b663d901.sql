ALTER TABLE public.stories
ADD COLUMN IF NOT EXISTS context_characters jsonb NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS context_locations jsonb NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS context_cities jsonb NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS context_abilities jsonb NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS context_creatures jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_stories_context_characters_gin ON public.stories USING GIN (context_characters);
CREATE INDEX IF NOT EXISTS idx_stories_context_locations_gin ON public.stories USING GIN (context_locations);
CREATE INDEX IF NOT EXISTS idx_stories_context_cities_gin ON public.stories USING GIN (context_cities);
CREATE INDEX IF NOT EXISTS idx_stories_context_abilities_gin ON public.stories USING GIN (context_abilities);
CREATE INDEX IF NOT EXISTS idx_stories_context_creatures_gin ON public.stories USING GIN (context_creatures);