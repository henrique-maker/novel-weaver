-- Add timeline_events column to stories table
ALTER TABLE public.stories
ADD COLUMN timeline_events jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Add index for better query performance
CREATE INDEX idx_stories_timeline_events ON public.stories USING GIN(timeline_events);