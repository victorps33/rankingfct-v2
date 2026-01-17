-- Add RLS policy to deny direct access to invite_attempts table
-- Only the SECURITY DEFINER function should access this table

CREATE POLICY "No direct access to invite_attempts"
ON public.invite_attempts
FOR ALL
USING (false)
WITH CHECK (false);