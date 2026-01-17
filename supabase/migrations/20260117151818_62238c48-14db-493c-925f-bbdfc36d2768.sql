-- Create a function to check if a global_profile belongs to the current user
CREATE OR REPLACE FUNCTION public.is_own_profile(_profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.global_profiles
    WHERE id = _profile_id
      AND user_id = auth.uid()
  )
$$;

-- Drop the existing insert policy
DROP POLICY IF EXISTS "Admins can insert competition players" ON public.competition_players;

-- Create new policy that allows admins OR members inserting their own profile
CREATE POLICY "Members can insert own player or admins can insert any"
ON public.competition_players
FOR INSERT
WITH CHECK (
  is_competition_admin(auth.uid(), competition_id) 
  OR (is_competition_member(auth.uid(), competition_id) AND is_own_profile(profile_id))
);