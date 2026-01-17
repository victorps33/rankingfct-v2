-- Drop the restrictive INSERT policy
DROP POLICY IF EXISTS "Authenticated users can create profiles" ON public.global_profiles;

-- Create a PERMISSIVE INSERT policy (default behavior)
CREATE POLICY "Authenticated users can create profiles" 
ON public.global_profiles 
FOR INSERT 
TO authenticated
WITH CHECK ((user_id IS NULL) OR (user_id = auth.uid()));