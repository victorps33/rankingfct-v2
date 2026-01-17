-- Create a public view for profiles that excludes email
CREATE VIEW public.profiles_public
WITH (security_invoker=on) AS
  SELECT id, user_id, display_name, created_at
  FROM public.profiles;

-- Grant access to authenticated users
GRANT SELECT ON public.profiles_public TO authenticated;

-- Add policy to allow competition members to view other members' basic profile info
-- This uses the public view, but we also need base table access for the view to work
CREATE POLICY "Competition members can view member profiles" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (
  user_id IN (
    SELECT cm.user_id 
    FROM public.competition_members cm
    WHERE public.is_competition_member(auth.uid(), cm.competition_id)
  )
);