-- Create a public view for global_profiles that excludes sensitive phone field
CREATE VIEW public.global_profiles_public
WITH (security_invoker=on) AS
  SELECT id, user_id, display_name, created_at
  FROM public.global_profiles;

-- Drop the overly permissive SELECT policy
DROP POLICY "Authenticated users can view all profiles" ON public.global_profiles;

-- Create a restricted policy: users can only view their own profile directly
-- (This prevents direct API access to other users' phone numbers)
CREATE POLICY "Users can view own profile only" ON public.global_profiles 
FOR SELECT
USING (user_id = auth.uid());

-- Grant authenticated users access to the public view (for searching)
GRANT SELECT ON public.global_profiles_public TO authenticated;