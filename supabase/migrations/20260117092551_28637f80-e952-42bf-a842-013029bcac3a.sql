-- Drop the older function signature that only has _display_name
DROP FUNCTION IF EXISTS public.create_global_profile(text);

-- Keep only the version with optional _phone parameter (already exists)