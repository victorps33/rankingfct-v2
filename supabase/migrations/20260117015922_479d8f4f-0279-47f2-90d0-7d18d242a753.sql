-- Create invite_attempts table for rate limiting
CREATE TABLE IF NOT EXISTS public.invite_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create index for efficient querying
CREATE INDEX IF NOT EXISTS idx_invite_attempts_user_time 
  ON public.invite_attempts(user_id, attempted_at);

-- Enable RLS
ALTER TABLE public.invite_attempts ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to insert their own attempts (via the RPC function)
-- No direct access needed - only the SECURITY DEFINER function will access this

-- Update the use_invite function with rate limiting and generic error messages
CREATE OR REPLACE FUNCTION public.use_invite(invite_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    v_invite RECORD;
    v_user_id UUID;
    v_attempt_count INTEGER;
BEGIN
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Invalid or expired invite';
    END IF;
    
    -- Rate limiting: Check attempts in the last hour
    SELECT COUNT(*) INTO v_attempt_count
    FROM public.invite_attempts
    WHERE user_id = v_user_id
    AND attempted_at > now() - interval '1 hour';
    
    -- Log this attempt
    INSERT INTO public.invite_attempts (user_id) VALUES (v_user_id);
    
    -- Rate limit: max 10 attempts per hour
    IF v_attempt_count >= 10 THEN
        RAISE EXCEPTION 'Invalid or expired invite';
    END IF;
    
    -- Get and validate invite
    SELECT * INTO v_invite FROM public.competition_invites
    WHERE token = invite_token;
    
    IF v_invite IS NULL THEN
        RAISE EXCEPTION 'Invalid or expired invite';
    END IF;
    
    IF v_invite.expires_at IS NOT NULL AND v_invite.expires_at < now() THEN
        RAISE EXCEPTION 'Invalid or expired invite';
    END IF;
    
    IF v_invite.max_uses IS NOT NULL AND v_invite.uses >= v_invite.max_uses THEN
        RAISE EXCEPTION 'Invalid or expired invite';
    END IF;
    
    -- Check if already a member
    IF EXISTS (SELECT 1 FROM public.competition_members WHERE competition_id = v_invite.competition_id AND user_id = v_user_id) THEN
        RETURN v_invite.competition_id;
    END IF;
    
    -- Add as member
    INSERT INTO public.competition_members (competition_id, user_id, role)
    VALUES (v_invite.competition_id, v_user_id, 'member');
    
    -- Increment uses
    UPDATE public.competition_invites SET uses = uses + 1 WHERE id = v_invite.id;
    
    RETURN v_invite.competition_id;
END;
$function$;

-- Clean up old attempts periodically (optional: can be done via cron job)
-- This function can be called to clean up old records
CREATE OR REPLACE FUNCTION public.cleanup_invite_attempts()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    DELETE FROM public.invite_attempts
    WHERE attempted_at < now() - interval '24 hours';
END;
$function$;