-- Ensure draws (e.g., 1-1) do NOT change ratings (delta = 0)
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
  v_rating_a INTEGER;
  v_rating_b INTEGER;
  v_expected_a NUMERIC;
  v_delta_a INTEGER;
  v_new_rating_a INTEGER;
  v_new_rating_b INTEGER;
  v_k_factor INTEGER;
  v_initial_rating INTEGER;
  v_sets_a INTEGER;
  v_sets_b INTEGER;
BEGIN
  -- Get competition settings
  SELECT c.k_factor, c.initial_rating
    INTO v_k_factor, v_initial_rating
  FROM competitions c
  WHERE c.id = _competition_id;

  IF v_k_factor IS NULL THEN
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
    v_rating_a := COALESCE((player_ratings->>match_record.player_a_id::text)::integer, v_initial_rating);
    v_rating_b := COALESCE((player_ratings->>match_record.player_b_id::text)::integer, v_initial_rating);

    v_expected_a := 1.0 / (1.0 + power(10.0, (v_rating_b - v_rating_a)::numeric / 400.0));

    v_sets_a := COALESCE(match_record.sets_a, match_record.score_a);
    v_sets_b := COALESCE(match_record.sets_b, match_record.score_b);

    -- IMPORTANT RULE: draw does not change rating
    IF v_sets_a = v_sets_b THEN
      v_delta_a := 0;
    ELSIF v_sets_a > v_sets_b THEN
      v_delta_a := round(v_k_factor * (1.0 - v_expected_a))::int;
    ELSE
      v_delta_a := round(v_k_factor * (0.0 - v_expected_a))::int;
    END IF;

    v_new_rating_a := v_rating_a + v_delta_a;
    v_new_rating_b := v_rating_b - v_delta_a;

    UPDATE matches
    SET
      rating_before_a = v_rating_a,
      rating_before_b = v_rating_b,
      expected_a = v_expected_a,
      delta_a = v_delta_a,
      rating_after_a = v_new_rating_a,
      rating_after_b = v_new_rating_b
    WHERE id = match_record.id;

    player_ratings := player_ratings || jsonb_build_object(match_record.player_a_id::text, v_new_rating_a);
    player_ratings := player_ratings || jsonb_build_object(match_record.player_b_id::text, v_new_rating_b);
  END LOOP;

  -- Update all player current_ratings
  FOR player_record IN
    SELECT cp.id, cp.initial_rating
    FROM competition_players cp
    WHERE cp.competition_id = _competition_id
  LOOP
    UPDATE competition_players
    SET
      current_rating = COALESCE((player_ratings->>player_record.id::text)::integer, player_record.initial_rating),
      updated_at = now()
    WHERE id = player_record.id;
  END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION public.recalculate_competition_ratings(uuid) TO authenticated;