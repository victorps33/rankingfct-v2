
-- Create table to store daily rating snapshots
CREATE TABLE public.rating_snapshots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.competition_players(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.global_profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL,
  snapshot_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Unique constraint: one snapshot per player per day per competition
  UNIQUE(competition_id, player_id, snapshot_date)
);

-- Create index for faster queries
CREATE INDEX idx_rating_snapshots_date ON public.rating_snapshots(competition_id, snapshot_date);
CREATE INDEX idx_rating_snapshots_player ON public.rating_snapshots(player_id, snapshot_date);

-- Enable RLS
ALTER TABLE public.rating_snapshots ENABLE ROW LEVEL SECURITY;

-- RLS policies: members can view snapshots of their competitions
CREATE POLICY "Members can view rating snapshots"
ON public.rating_snapshots
FOR SELECT
USING (is_competition_member(auth.uid(), competition_id));

-- Only admins can create/delete snapshots
CREATE POLICY "Admins can create rating snapshots"
ON public.rating_snapshots
FOR INSERT
WITH CHECK (is_competition_admin(auth.uid(), competition_id));

CREATE POLICY "Admins can delete rating snapshots"
ON public.rating_snapshots
FOR DELETE
USING (is_competition_admin(auth.uid(), competition_id));

-- Function to take a snapshot of all players in a competition
CREATE OR REPLACE FUNCTION public.take_rating_snapshot(_competition_id UUID, _snapshot_date DATE DEFAULT CURRENT_DATE)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  -- Check if user is admin of competition
  IF NOT is_competition_admin(auth.uid(), _competition_id) THEN
    RAISE EXCEPTION 'Only admins can take snapshots';
  END IF;

  -- Insert snapshots for all players (upsert to handle duplicates)
  INSERT INTO public.rating_snapshots (competition_id, player_id, profile_id, rating, snapshot_date)
  SELECT 
    cp.competition_id,
    cp.id,
    cp.profile_id,
    cp.current_rating,
    _snapshot_date
  FROM public.competition_players cp
  WHERE cp.competition_id = _competition_id
  ON CONFLICT (competition_id, player_id, snapshot_date) 
  DO UPDATE SET rating = EXCLUDED.rating, created_at = now();
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  
  RETURN v_count;
END;
$$;

-- Function to get ranking at a specific date
CREATE OR REPLACE FUNCTION public.get_ranking_at_date(_competition_id UUID, _target_date DATE)
RETURNS TABLE (
  player_id UUID,
  profile_id UUID,
  display_name TEXT,
  rating INTEGER,
  rank_position INTEGER
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rs.player_id,
    rs.profile_id,
    gp.display_name,
    rs.rating,
    ROW_NUMBER() OVER (ORDER BY rs.rating DESC)::INTEGER as rank_position
  FROM public.rating_snapshots rs
  JOIN public.global_profiles gp ON gp.id = rs.profile_id
  WHERE rs.competition_id = _competition_id
    AND rs.snapshot_date = _target_date
  ORDER BY rs.rating DESC;
END;
$$;
