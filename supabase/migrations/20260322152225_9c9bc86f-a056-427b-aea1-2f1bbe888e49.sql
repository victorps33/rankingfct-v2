
CREATE TABLE public.inactivity_reversals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id uuid NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.competition_players(id) ON DELETE CASCADE,
  window_start timestamptz NOT NULL,
  window_end timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.inactivity_reversals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view reversals"
  ON public.inactivity_reversals FOR SELECT
  TO authenticated
  USING (is_competition_member(auth.uid(), competition_id));

CREATE POLICY "Admins can insert reversals"
  ON public.inactivity_reversals FOR INSERT
  TO authenticated
  WITH CHECK (is_competition_admin(auth.uid(), competition_id));

CREATE POLICY "Admins can delete reversals"
  ON public.inactivity_reversals FOR DELETE
  TO authenticated
  USING (is_competition_admin(auth.uid(), competition_id));
