-- Remove phone column from global_profiles table to eliminate sensitive data exposure
-- Phone numbers are not essential for the competition player feature

-- First, update the create_global_profile function to remove phone parameter
CREATE OR REPLACE FUNCTION public.create_global_profile(_display_name text)
 RETURNS TABLE(id uuid, user_id uuid, display_name text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;

-- Now drop the phone column
ALTER TABLE public.global_profiles DROP COLUMN IF EXISTS phone;