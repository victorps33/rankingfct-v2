-- Drop the function with phone parameter and recreate without it
DROP FUNCTION IF EXISTS public.create_global_profile(text, text);

CREATE OR REPLACE FUNCTION public.create_global_profile(_display_name text)
RETURNS TABLE(id uuid, user_id uuid, display_name text, created_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  new_id uuid;
BEGIN
  -- Validate display_name
  IF _display_name IS NULL OR trim(_display_name) = '' THEN
    RAISE EXCEPTION 'display_name cannot be empty';
  END IF;
  
  -- Insert the new profile
  INSERT INTO public.global_profiles (display_name)
  VALUES (trim(_display_name))
  RETURNING global_profiles.id INTO new_id;
  
  -- Return the created profile
  RETURN QUERY
  SELECT gp.id, gp.user_id, gp.display_name, gp.created_at
  FROM public.global_profiles gp
  WHERE gp.id = new_id;
END;
$$;