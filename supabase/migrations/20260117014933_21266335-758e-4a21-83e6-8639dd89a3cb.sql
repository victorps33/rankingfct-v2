-- Fix foreign keys on matches table to reference competition_players instead of players
-- This fixes the error when creating matches

-- Drop old foreign key constraints
ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_player_a_id_fkey;
ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_player_b_id_fkey;

-- Add new foreign key constraints referencing competition_players
ALTER TABLE public.matches 
  ADD CONSTRAINT matches_player_a_id_fkey 
  FOREIGN KEY (player_a_id) REFERENCES public.competition_players(id) ON DELETE CASCADE;

ALTER TABLE public.matches 
  ADD CONSTRAINT matches_player_b_id_fkey 
  FOREIGN KEY (player_b_id) REFERENCES public.competition_players(id) ON DELETE CASCADE;