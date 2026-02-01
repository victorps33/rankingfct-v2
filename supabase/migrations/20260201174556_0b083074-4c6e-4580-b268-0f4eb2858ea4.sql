-- Drop the restrictive update policy
DROP POLICY IF EXISTS "Matches cannot be updated" ON public.matches;

-- Create new policy allowing admins to update matches
CREATE POLICY "Admins can update matches"
ON public.matches
FOR UPDATE
USING (is_competition_admin(auth.uid(), competition_id))
WITH CHECK (is_competition_admin(auth.uid(), competition_id));