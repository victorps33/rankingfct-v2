
-- Change matches foreign keys from CASCADE to RESTRICT to prevent deleting matches when a player is removed
ALTER TABLE public.matches DROP CONSTRAINT matches_player_a_id_fkey;
ALTER TABLE public.matches DROP CONSTRAINT matches_player_b_id_fkey;

ALTER TABLE public.matches ADD CONSTRAINT matches_player_a_id_fkey 
  FOREIGN KEY (player_a_id) REFERENCES public.competition_players(id) ON DELETE RESTRICT;

ALTER TABLE public.matches ADD CONSTRAINT matches_player_b_id_fkey 
  FOREIGN KEY (player_b_id) REFERENCES public.competition_players(id) ON DELETE RESTRICT;
