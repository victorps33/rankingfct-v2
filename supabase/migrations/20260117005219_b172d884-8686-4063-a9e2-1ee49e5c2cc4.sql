-- Create a security definer function to create global profiles
-- This bypasses RLS and allows authenticated users to create profiles
CREATE OR REPLACE FUNCTION public.create_global_profile(
  _display_name text,
  _phone text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  display_name text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id uuid;
BEGIN
  -- Validate display_name
  IF _display_name IS NULL OR trim(_display_name) = '' THEN
    RAISE EXCEPTION 'display_name cannot be empty';
  END IF;
  
  -- Insert the new profile
  INSERT INTO public.global_profiles (display_name, phone)
  VALUES (trim(_display_name), nullif(trim(_phone), ''))
  RETURNING global_profiles.id INTO new_id;
  
  -- Return the created profile (without phone for privacy)
  RETURN QUERY
  SELECT gp.id, gp.user_id, gp.display_name, gp.created_at
  FROM public.global_profiles gp
  WHERE gp.id = new_id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.create_global_profile(text, text) TO authenticated;