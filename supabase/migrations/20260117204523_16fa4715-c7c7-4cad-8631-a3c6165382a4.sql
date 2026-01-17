-- RPC function to allow competition admins to update player profile names
CREATE OR REPLACE FUNCTION public.admin_update_profile_name(
  _profile_id uuid,
  _competition_id uuid,
  _display_name text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  v_user_id := auth.uid();
  
  -- Check if user is authenticated
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Validate display_name
  IF _display_name IS NULL OR trim(_display_name) = '' THEN
    RAISE EXCEPTION 'display_name cannot be empty';
  END IF;
  
  -- Check if user is admin of the competition
  IF NOT public.is_competition_admin(v_user_id, _competition_id) THEN
    RAISE EXCEPTION 'User is not an admin of this competition';
  END IF;
  
  -- Check if the profile is actually a player in this competition
  IF NOT EXISTS (
    SELECT 1 FROM public.competition_players
    WHERE profile_id = _profile_id AND competition_id = _competition_id
  ) THEN
    RAISE EXCEPTION 'Profile is not a player in this competition';
  END IF;
  
  -- Update the profile
  UPDATE public.global_profiles
  SET display_name = trim(_display_name)
  WHERE id = _profile_id;
  
  RETURN true;
END;
$$;