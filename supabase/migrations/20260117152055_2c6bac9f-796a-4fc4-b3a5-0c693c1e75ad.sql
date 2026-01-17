CREATE OR REPLACE FUNCTION public.create_global_profile(_display_name text)
RETURNS TABLE(id uuid, user_id uuid, display_name text, created_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  new_id uuid;
  v_user_id uuid;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Validate display_name
  IF _display_name IS NULL OR trim(_display_name) = '' THEN
    RAISE EXCEPTION 'display_name cannot be empty';
  END IF;

  -- Insert the new profile owned by the current user
  INSERT INTO public.global_profiles (display_name, user_id)
  VALUES (trim(_display_name), v_user_id)
  RETURNING global_profiles.id INTO new_id;

  -- Return the created profile
  RETURN QUERY
  SELECT gp.id, gp.user_id, gp.display_name, gp.created_at
  FROM public.global_profiles gp
  WHERE gp.id = new_id;
END;
$function$;