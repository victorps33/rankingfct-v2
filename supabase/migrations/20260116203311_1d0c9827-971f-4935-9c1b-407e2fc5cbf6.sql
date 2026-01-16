-- Create enum for player stats computation
CREATE TYPE public.match_result AS ENUM ('win', 'loss', 'draw');

-- Profiles table for user data
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    email TEXT,
    display_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Competitions table
CREATE TABLE public.competitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    owner_user_id UUID REFERENCES public.profiles(user_id) ON DELETE CASCADE NOT NULL,
    initial_rating INTEGER DEFAULT 1000 NOT NULL,
    k_factor INTEGER DEFAULT 64 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Players table
CREATE TABLE public.players (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID REFERENCES public.competitions(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    nickname TEXT,
    current_rating INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Matches table with all ELO data
CREATE TABLE public.matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID REFERENCES public.competitions(id) ON DELETE CASCADE NOT NULL,
    played_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    player_a_id UUID REFERENCES public.players(id) ON DELETE CASCADE NOT NULL,
    player_b_id UUID REFERENCES public.players(id) ON DELETE CASCADE NOT NULL,
    score_a INTEGER NOT NULL,
    score_b INTEGER NOT NULL,
    notes TEXT,
    rating_before_a INTEGER NOT NULL,
    rating_before_b INTEGER NOT NULL,
    expected_a NUMERIC(10, 6) NOT NULL,
    delta_a INTEGER NOT NULL,
    rating_after_a INTEGER NOT NULL,
    rating_after_b INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    CONSTRAINT different_players CHECK (player_a_id != player_b_id)
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = user_id);

-- Competitions policies
CREATE POLICY "Users can view their own competitions"
ON public.competitions FOR SELECT
USING (owner_user_id = auth.uid());

CREATE POLICY "Users can create competitions"
ON public.competitions FOR INSERT
WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY "Users can update their own competitions"
ON public.competitions FOR UPDATE
USING (owner_user_id = auth.uid());

CREATE POLICY "Users can delete their own competitions"
ON public.competitions FOR DELETE
USING (owner_user_id = auth.uid());

-- Players policies (based on competition ownership)
CREATE POLICY "Users can view players in their competitions"
ON public.players FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.competitions 
        WHERE competitions.id = players.competition_id 
        AND competitions.owner_user_id = auth.uid()
    )
);

CREATE POLICY "Users can create players in their competitions"
ON public.players FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.competitions 
        WHERE competitions.id = players.competition_id 
        AND competitions.owner_user_id = auth.uid()
    )
);

CREATE POLICY "Users can update players in their competitions"
ON public.players FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM public.competitions 
        WHERE competitions.id = players.competition_id 
        AND competitions.owner_user_id = auth.uid()
    )
);

CREATE POLICY "Users can delete players in their competitions"
ON public.players FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM public.competitions 
        WHERE competitions.id = players.competition_id 
        AND competitions.owner_user_id = auth.uid()
    )
);

-- Matches policies (based on competition ownership)
CREATE POLICY "Users can view matches in their competitions"
ON public.matches FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.competitions 
        WHERE competitions.id = matches.competition_id 
        AND competitions.owner_user_id = auth.uid()
    )
);

CREATE POLICY "Users can create matches in their competitions"
ON public.matches FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.competitions 
        WHERE competitions.id = matches.competition_id 
        AND competitions.owner_user_id = auth.uid()
    )
);

CREATE POLICY "Users can delete matches in their competitions"
ON public.matches FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM public.competitions 
        WHERE competitions.id = matches.competition_id 
        AND competitions.owner_user_id = auth.uid()
    )
);

-- Function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (user_id, email, display_name)
    VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();