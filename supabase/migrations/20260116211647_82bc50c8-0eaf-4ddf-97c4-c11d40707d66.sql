-- Fix overly permissive RLS policies by making them more specific

-- Drop and recreate global_profiles INSERT policy with proper check
DROP POLICY IF EXISTS "Authenticated users can create profiles" ON public.global_profiles;
CREATE POLICY "Authenticated users can create profiles"
ON public.global_profiles FOR INSERT
TO authenticated
WITH CHECK (user_id IS NULL OR user_id = auth.uid());

-- Drop the overly permissive public SELECT on invites and make it token-specific
DROP POLICY IF EXISTS "Anyone can read invite by token" ON public.competition_invites;
-- We'll handle invite validation through the use_invite function which is SECURITY DEFINER