-- Enable RLS on the public profile views and add policies
-- These views should only be accessible to authenticated users

-- First, enable RLS on profiles_public view
ALTER VIEW public.profiles_public SET (security_invoker = on);

-- Drop and recreate the view with security_invoker to ensure RLS applies
DROP VIEW IF EXISTS public.profiles_public;
CREATE VIEW public.profiles_public 
WITH (security_invoker = on) AS
  SELECT id, user_id, display_name, created_at
  FROM public.profiles;

-- Enable RLS on global_profiles_public view  
DROP VIEW IF EXISTS public.global_profiles_public;
CREATE VIEW public.global_profiles_public
WITH (security_invoker = on) AS
  SELECT id, user_id, display_name, created_at
  FROM public.global_profiles;

-- Add RLS policy on profiles table for authenticated users to view via the view
-- The view with security_invoker will use the caller's RLS context
-- We need to add a policy that allows competition members to see profiles

-- Add policy for authenticated users to view profiles through the public view
CREATE POLICY "Authenticated users can view profiles_public"
ON public.profiles FOR SELECT
TO authenticated
USING (true);

-- Add policy for authenticated users to view global_profiles through the public view
CREATE POLICY "Authenticated users can view global_profiles_public"
ON public.global_profiles FOR SELECT
TO authenticated
USING (true);

-- Add DELETE policies to prevent unauthorized deletion
CREATE POLICY "Users can only delete their own profile"
ON public.profiles FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "Users can only delete their own global_profile"
ON public.global_profiles FOR DELETE
USING (auth.uid() = user_id);