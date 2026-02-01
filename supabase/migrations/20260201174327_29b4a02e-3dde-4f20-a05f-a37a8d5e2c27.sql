-- Drop the existing check constraint
ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS valid_sets_combination;

-- Add new check constraint that includes 2-1 and 1-2
ALTER TABLE public.matches ADD CONSTRAINT valid_sets_combination CHECK (
  (sets_a IS NULL AND sets_b IS NULL) OR
  (sets_a = 2 AND sets_b = 0) OR
  (sets_a = 0 AND sets_b = 2) OR
  (sets_a = 2 AND sets_b = 1) OR
  (sets_a = 1 AND sets_b = 2) OR
  (sets_a = 1 AND sets_b = 0) OR
  (sets_a = 0 AND sets_b = 1) OR
  (sets_a = 1 AND sets_b = 1)
);