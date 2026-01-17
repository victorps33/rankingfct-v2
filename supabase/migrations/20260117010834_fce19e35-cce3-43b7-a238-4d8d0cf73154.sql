-- Recreate profiles_public WITHOUT security_invoker (runs as definer, bypasses RLS)
DROP VIEW IF EXISTS public.profiles_public;
CREATE VIEW public.profiles_public AS
  SELECT id, user_id, display_name, created_at
  FROM public.profiles;
GRANT SELECT ON public.profiles_public TO authenticated;

-- Recreate global_profiles_public WITHOUT security_invoker
DROP VIEW IF EXISTS public.global_profiles_public;
CREATE VIEW public.global_profiles_public AS
  SELECT id, user_id, display_name, created_at
  FROM public.global_profiles;
GRANT SELECT ON public.global_profiles_public TO authenticated;

-- Drop the broad SELECT policies that expose sensitive data on base tables
DROP POLICY IF EXISTS "Competition members can view member profiles" ON public.profiles;
DROP POLICY IF EXISTS "Members can view profiles in their competitions" ON public.global_profiles;