-- Allow viewing global_profiles that are linked to competition_players 
-- in competitions where the current user is a member
CREATE POLICY "Members can view profiles in their competitions" 
ON public.global_profiles 
FOR SELECT 
TO authenticated
USING (
  id IN (
    SELECT cp.profile_id 
    FROM public.competition_players cp
    WHERE public.is_competition_member(auth.uid(), cp.competition_id)
  )
);