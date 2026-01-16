-- Create app_role enum for competition members
CREATE TYPE public.app_role AS ENUM ('owner', 'admin', 'member');

-- Create competition_members table
CREATE TABLE public.competition_members (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    role app_role NOT NULL DEFAULT 'member',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(competition_id, user_id)
);

-- Create competition_invites table
CREATE TABLE public.competition_invites (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    created_by_user_id UUID NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE,
    max_uses INTEGER,
    uses INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create global_profiles table (distinct from auth profiles)
CREATE TABLE public.global_profiles (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID UNIQUE,
    display_name TEXT NOT NULL,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create competition_players linking table
CREATE TABLE public.competition_players (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
    profile_id UUID NOT NULL REFERENCES public.global_profiles(id) ON DELETE CASCADE,
    initial_rating INTEGER NOT NULL DEFAULT 1000,
    current_rating INTEGER NOT NULL DEFAULT 1000,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(competition_id, profile_id)
);

-- Enable RLS on all new tables
ALTER TABLE public.competition_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_players ENABLE ROW LEVEL SECURITY;

-- Security definer function to check if user is member of competition
CREATE OR REPLACE FUNCTION public.is_competition_member(_user_id UUID, _competition_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.competition_members
        WHERE user_id = _user_id AND competition_id = _competition_id
    )
$$;

-- Security definer function to check if user is owner/admin of competition
CREATE OR REPLACE FUNCTION public.is_competition_admin(_user_id UUID, _competition_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.competition_members
        WHERE user_id = _user_id 
        AND competition_id = _competition_id
        AND role IN ('owner', 'admin')
    )
$$;

-- RLS Policies for competition_members
CREATE POLICY "Members can view their competition members"
ON public.competition_members FOR SELECT
USING (public.is_competition_member(auth.uid(), competition_id));

CREATE POLICY "Admins can insert competition members"
ON public.competition_members FOR INSERT
WITH CHECK (public.is_competition_admin(auth.uid(), competition_id) OR auth.uid() = user_id);

CREATE POLICY "Admins can update competition members"
ON public.competition_members FOR UPDATE
USING (public.is_competition_admin(auth.uid(), competition_id));

CREATE POLICY "Admins can delete competition members"
ON public.competition_members FOR DELETE
USING (public.is_competition_admin(auth.uid(), competition_id) AND user_id != auth.uid());

-- RLS Policies for competition_invites
CREATE POLICY "Members can view competition invites"
ON public.competition_invites FOR SELECT
USING (public.is_competition_member(auth.uid(), competition_id));

CREATE POLICY "Admins can create competition invites"
ON public.competition_invites FOR INSERT
WITH CHECK (public.is_competition_admin(auth.uid(), competition_id));

CREATE POLICY "Admins can delete competition invites"
ON public.competition_invites FOR DELETE
USING (public.is_competition_admin(auth.uid(), competition_id));

CREATE POLICY "Admins can update competition invites"
ON public.competition_invites FOR UPDATE
USING (public.is_competition_admin(auth.uid(), competition_id));

-- Public read policy for invite tokens (needed for join flow)
CREATE POLICY "Anyone can read invite by token"
ON public.competition_invites FOR SELECT
USING (true);

-- RLS Policies for global_profiles
CREATE POLICY "Authenticated users can view all profiles"
ON public.global_profiles FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can create profiles"
ON public.global_profiles FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Users can update their own profile"
ON public.global_profiles FOR UPDATE
USING (auth.uid() = user_id);

-- RLS Policies for competition_players
CREATE POLICY "Members can view competition players"
ON public.competition_players FOR SELECT
USING (public.is_competition_member(auth.uid(), competition_id));

CREATE POLICY "Admins can insert competition players"
ON public.competition_players FOR INSERT
WITH CHECK (public.is_competition_admin(auth.uid(), competition_id));

CREATE POLICY "Admins can update competition players"
ON public.competition_players FOR UPDATE
USING (public.is_competition_admin(auth.uid(), competition_id));

CREATE POLICY "Admins can delete competition players"
ON public.competition_players FOR DELETE
USING (public.is_competition_admin(auth.uid(), competition_id));

-- Update competitions RLS to use membership
DROP POLICY IF EXISTS "Users can view their own competitions" ON public.competitions;
DROP POLICY IF EXISTS "Users can create competitions" ON public.competitions;
DROP POLICY IF EXISTS "Users can update their own competitions" ON public.competitions;
DROP POLICY IF EXISTS "Users can delete their own competitions" ON public.competitions;

CREATE POLICY "Members can view competitions"
ON public.competitions FOR SELECT
USING (public.is_competition_member(auth.uid(), id) OR owner_user_id = auth.uid());

CREATE POLICY "Users can create competitions"
ON public.competitions FOR INSERT
WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY "Owners can update competitions"
ON public.competitions FOR UPDATE
USING (owner_user_id = auth.uid());

CREATE POLICY "Owners can delete competitions"
ON public.competitions FOR DELETE
USING (owner_user_id = auth.uid());

-- Update matches RLS to use membership
DROP POLICY IF EXISTS "Users can view matches in their competitions" ON public.matches;
DROP POLICY IF EXISTS "Users can create matches in their competitions" ON public.matches;
DROP POLICY IF EXISTS "Users can delete matches in their competitions" ON public.matches;

CREATE POLICY "Members can view matches"
ON public.matches FOR SELECT
USING (public.is_competition_member(auth.uid(), competition_id));

CREATE POLICY "Members can create matches"
ON public.matches FOR INSERT
WITH CHECK (public.is_competition_member(auth.uid(), competition_id));

CREATE POLICY "Admins can delete matches"
ON public.matches FOR DELETE
USING (public.is_competition_admin(auth.uid(), competition_id));

-- Trigger to auto-add owner as member when competition is created
CREATE OR REPLACE FUNCTION public.handle_new_competition()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.competition_members (competition_id, user_id, role)
    VALUES (NEW.id, NEW.owner_user_id, 'owner');
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_competition_created
AFTER INSERT ON public.competitions
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_competition();

-- Function to use invite and join competition
CREATE OR REPLACE FUNCTION public.use_invite(invite_token TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_invite RECORD;
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'User must be authenticated';
    END IF;
    
    -- Get and validate invite
    SELECT * INTO v_invite FROM public.competition_invites
    WHERE token = invite_token;
    
    IF v_invite IS NULL THEN
        RAISE EXCEPTION 'Invalid invite token';
    END IF;
    
    IF v_invite.expires_at IS NOT NULL AND v_invite.expires_at < now() THEN
        RAISE EXCEPTION 'Invite has expired';
    END IF;
    
    IF v_invite.max_uses IS NOT NULL AND v_invite.uses >= v_invite.max_uses THEN
        RAISE EXCEPTION 'Invite has reached maximum uses';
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
$$;

-- Trigger to update competition_players.updated_at
CREATE OR REPLACE FUNCTION public.update_competition_players_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_competition_players_updated_at
BEFORE UPDATE ON public.competition_players
FOR EACH ROW
EXECUTE FUNCTION public.update_competition_players_updated_at();