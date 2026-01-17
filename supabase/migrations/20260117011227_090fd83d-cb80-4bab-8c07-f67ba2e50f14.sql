-- Restrict invite tokens visibility to admins only (not all members)
DROP POLICY IF EXISTS "Members can view competition invites" ON public.competition_invites;
CREATE POLICY "Admins can view competition invites"
ON public.competition_invites
FOR SELECT
TO authenticated
USING (public.is_competition_admin(auth.uid(), competition_id));

-- Add explicit UPDATE policy for matches - deny all (matches are immutable)
CREATE POLICY "Matches cannot be updated"
ON public.matches
FOR UPDATE
TO authenticated
USING (false);