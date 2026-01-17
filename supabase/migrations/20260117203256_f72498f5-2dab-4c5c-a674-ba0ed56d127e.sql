-- Add sets columns and set_details to matches table
ALTER TABLE public.matches 
ADD COLUMN sets_a integer,
ADD COLUMN sets_b integer,
ADD COLUMN set_details jsonb;

-- Add comment to explain the set_details structure
COMMENT ON COLUMN public.matches.set_details IS 'Array of set details: [{setNumber, gamesA, gamesB, tiebreakA, tiebreakB}]';

-- Add check constraint for valid set combinations
ALTER TABLE public.matches 
ADD CONSTRAINT valid_sets_combination 
CHECK (
  sets_a IS NULL OR sets_b IS NULL OR
  (sets_a, sets_b) IN ((2,0), (0,2), (1,0), (0,1), (1,1))
);