-- Add is_legacy column to matches table
ALTER TABLE public.matches 
ADD COLUMN is_legacy boolean NOT NULL DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN public.matches.is_legacy IS 'Legacy matches count for statistics but do not affect ELO ratings (delta_a = 0)';