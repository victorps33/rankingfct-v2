-- Create or replace function to update player ratings after match insert
CREATE OR REPLACE FUNCTION public.update_player_ratings_after_match()
RETURNS TRIGGER AS $$
BEGIN
  -- Update player A's rating
  UPDATE public.competition_players
  SET current_rating = NEW.rating_after_a,
      updated_at = now()
  WHERE id = NEW.player_a_id;

  -- Update player B's rating
  UPDATE public.competition_players
  SET current_rating = NEW.rating_after_b,
      updated_at = now()
  WHERE id = NEW.player_b_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Drop the trigger if it exists and recreate
DROP TRIGGER IF EXISTS trigger_update_player_ratings ON public.matches;

-- Create trigger to run after match insert
CREATE TRIGGER trigger_update_player_ratings
AFTER INSERT ON public.matches
FOR EACH ROW
EXECUTE FUNCTION public.update_player_ratings_after_match();