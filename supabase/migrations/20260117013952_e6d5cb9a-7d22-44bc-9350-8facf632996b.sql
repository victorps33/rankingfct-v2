-- Remove email column from profiles table to prevent data duplication and exposure
-- Email is already stored securely in auth.users and should be accessed from there

-- First, update the handle_new_user function to not include email
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    INSERT INTO public.profiles (user_id, display_name)
    VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
    RETURN NEW;
END;
$function$;

-- Now drop the email column
ALTER TABLE public.profiles DROP COLUMN IF EXISTS email;