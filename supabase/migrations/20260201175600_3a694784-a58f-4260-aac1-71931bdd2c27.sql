-- Create a SECURITY DEFINER function to recalculate all ratings for a competition
CREATE OR REPLACE FUNCTION public.recalculate_competition_ratings(_competition_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  match_record RECORD;
  player_ratings JSONB := '{}';
  player_record RECORD;
  rating_a INTEGER;
  rating_b INTEGER;
  expected_a NUMERIC;
  score_diff NUMERIC;
  delta_a INTEGER;
  new_rating_a INTEGER;
  new_rating_b INTEGER;
  k_factor INTEGER;
  initial_rating INTEGER;
BEGIN
  -- Get competition settings
  SELECT c.k_factor, c.initial_rating INTO k_factor, initial_rating
  FROM competitions c WHERE c.id = _competition_id;
  
  IF k_factor IS NULL THEN
    RAISE EXCEPTION 'Competition not found';
  END IF;

  -- Initialize all players with their initial_rating
  FOR player_record IN 
    SELECT cp.id, cp.initial_rating 
    FROM competition_players cp 
    WHERE cp.competition_id = _competition_id
  LOOP
    player_ratings := player_ratings || jsonb_build_object(player_record.id::text, player_record.initial_rating);
  END LOOP;

  -- Process all matches in chronological order
  FOR match_record IN 
    SELECT m.* 
    FROM matches m 
    WHERE m.competition_id = _competition_id 
    ORDER BY m.played_at ASC
  LOOP
    -- Get current ratings from our tracking object
    rating_a := COALESCE((player_ratings->>match_record.player_a_id::text)::integer, initial_rating);
    rating_b := COALESCE((player_ratings->>match_record.player_b_id::text)::integer, initial_rating);
    
    -- Calculate expected score for player A
    expected_a := 1.0 / (1.0 + power(10.0, (rating_b - rating_a)::numeric / 400.0));
    
    -- Calculate score difference based on sets (use sets_a/sets_b if available, otherwise score_a/score_b)
    DECLARE
      sets_a_val INTEGER := COALESCE(match_record.sets_a, match_record.score_a);
      sets_b_val INTEGER := COALESCE(match_record.sets_b, match_record.score_b);
    BEGIN
      IF sets_a_val > sets_b_val THEN
        score_diff := 1.0 - expected_a;
      ELSIF sets_a_val < sets_b_val THEN
        score_diff := 0.0 - expected_a;
      ELSE
        score_diff := 0.5 - expected_a;
      END IF;
    END;
    
    -- Calculate delta
    delta_a := round(k_factor * score_diff);
    
    -- Calculate new ratings
    new_rating_a := rating_a + delta_a;
    new_rating_b := rating_b - delta_a;
    
    -- Update match record with recalculated values
    UPDATE matches SET
      rating_before_a = rating_a,
      rating_before_b = rating_b,
      expected_a = expected_a,
      delta_a = delta_a,
      rating_after_a = new_rating_a,
      rating_after_b = new_rating_b
    WHERE id = match_record.id;
    
    -- Update our tracking object
    player_ratings := player_ratings || jsonb_build_object(match_record.player_a_id::text, new_rating_a);
    player_ratings := player_ratings || jsonb_build_object(match_record.player_b_id::text, new_rating_b);
  END LOOP;

  -- Update all player current_ratings
  FOR player_record IN 
    SELECT cp.id, cp.initial_rating 
    FROM competition_players cp 
    WHERE cp.competition_id = _competition_id
  LOOP
    UPDATE competition_players SET 
      current_rating = COALESCE((player_ratings->>player_record.id::text)::integer, player_record.initial_rating),
      updated_at = now()
    WHERE id = player_record.id;
  END LOOP;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.recalculate_competition_ratings(uuid) TO authenticated;