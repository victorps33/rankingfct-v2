import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Trophy, Loader2, AlertCircle, CheckCircle2, UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

type JoinStatus = 'checking' | 'needs_auth' | 'joining' | 'success' | 'create_player' | 'error' | 'already_member';

export default function JoinCompetition() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<JoinStatus>('checking');
  const [error, setError] = useState<string>('');
  const [competitionId, setCompetitionId] = useState<string>('');
  const [competitionName, setCompetitionName] = useState<string>('');
  const [playerName, setPlayerName] = useState<string>('');
  const [initialRating, setInitialRating] = useState<number>(1000);
  const [isCreatingPlayer, setIsCreatingPlayer] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      // Store token in sessionStorage for after auth
      if (token) {
        sessionStorage.setItem('pendingInviteToken', token);
      }
      setStatus('needs_auth');
      return;
    }

    // User is logged in, try to join
    joinCompetition();
  }, [user, authLoading, token]);

  const joinCompetition = async () => {
    if (!token || !user) return;

    setStatus('joining');

    try {
      const { data, error } = await supabase.rpc('use_invite', {
        invite_token: token
      });

      if (error) {
        if (error.message.includes('already')) {
          setStatus('already_member');
          setTimeout(() => navigate('/leaderboard'), 2000);
        } else {
          throw error;
        }
        return;
      }

      const compId = data as string;
      setCompetitionId(compId);

      // Fetch competition details for initial rating
      const { data: compData } = await supabase
        .from('competitions')
        .select('name, initial_rating')
        .eq('id', compId)
        .single();

      if (compData) {
        setCompetitionName(compData.name);
        setInitialRating(compData.initial_rating);
      }

      // Clear pending invite
      sessionStorage.removeItem('pendingInviteToken');

      // Show create player option
      setStatus('create_player');
    } catch (err: any) {
      console.error('Join error:', err);
      setError(err.message || 'Erro ao entrar na competição');
      setStatus('error');
    }
  };

  const createPlayerProfile = async () => {
    if (!user || !playerName.trim() || !competitionId) return;

    setIsCreatingPlayer(true);

    try {
      const displayName = playerName.trim();
      let profileId: string | null = null;

      // Create (or reuse) global profile
      const { data: profileData, error: profileError } = await supabase.rpc('create_global_profile', {
        _display_name: displayName,
      });

      if (profileError) {
        const isDuplicateProfile =
          profileError.code === '23505' ||
          (typeof profileError.message === 'string' &&
            profileError.message.includes('global_profiles_user_id_key'));

        if (!isDuplicateProfile) throw profileError;

        // If the user already has a global profile, reuse it
        const { data: existingProfile, error: existingError } = await supabase
          .from('global_profiles')
          .select('id, display_name')
          .eq('user_id', user.id)
          .maybeSingle();

        if (existingError) throw existingError;
        if (!existingProfile?.id) {
          throw new Error('Seu perfil já existe, mas não foi possível recuperá-lo.');
        }

        profileId = existingProfile.id;

        // Keep the global profile name in sync with what the user typed
        if (existingProfile.display_name !== displayName) {
          await supabase
            .from('global_profiles')
            .update({ display_name: displayName })
            .eq('id', existingProfile.id);
        }
      } else {
        const createdProfile = Array.isArray(profileData) ? profileData?.[0] : null;
        if (!createdProfile?.id) throw new Error('Falha ao criar perfil');
        profileId = createdProfile.id;
      }

      if (!profileId) throw new Error('Falha ao obter perfil');

      // Add player to competition
      const { error: playerError } = await supabase.from('competition_players').insert({
        competition_id: competitionId,
        profile_id: profileId,
        initial_rating: initialRating,
        current_rating: initialRating,
      });

      if (playerError) {
        if (playerError.message.includes('duplicate')) {
          toast.info('Você já está cadastrado como jogador!');
        } else {
          throw playerError;
        }
      } else {
        toast.success('Jogador criado com sucesso!');
      }

      setStatus('success');
      setTimeout(() => navigate('/leaderboard'), 2000);
    } catch (err: any) {
      console.error('Create player error:', err);
      toast.error('Erro ao criar jogador: ' + err.message);
    } finally {
      setIsCreatingPlayer(false);
    }
  };

  const skipPlayerCreation = () => {
    setStatus('success');
    setTimeout(() => navigate('/leaderboard'), 2000);
  };

  const goToAuth = () => {
    navigate('/auth');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md"
      >
        <Card className="glass">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-16 w-16 rounded-2xl gradient-primary flex items-center justify-center">
              <Trophy className="h-8 w-8 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl">Entrar na Competição</CardTitle>
            <CardDescription>
              Você foi convidado para participar de uma competição
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {status === 'checking' && (
              <div className="flex flex-col items-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Verificando convite...</p>
              </div>
            )}

            {status === 'needs_auth' && (
              <div className="space-y-4">
                <p className="text-center text-muted-foreground">
                  Faça login ou crie uma conta para entrar na competição
                </p>
                <Button onClick={goToAuth} className="w-full glow-primary">
                  Continuar
                </Button>
              </div>
            )}

            {status === 'joining' && (
              <div className="flex flex-col items-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Entrando na competição...</p>
              </div>
            )}

            {status === 'create_player' && (
              <div className="space-y-6">
                <div className="flex flex-col items-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center mb-4"
                  >
                    <UserPlus className="h-8 w-8 text-primary" />
                  </motion.div>
                  <p className="text-lg font-semibold text-center">
                    Bem-vindo à {competitionName || 'competição'}!
                  </p>
                  <p className="text-muted-foreground text-center mt-2">
                    Crie seu perfil de jogador para participar dos jogos
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="playerName">Seu nome de jogador</Label>
                    <Input
                      id="playerName"
                      placeholder="Digite seu nome"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      disabled={isCreatingPlayer}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="initialRating">Rating inicial</Label>
                    <Input
                      id="initialRating"
                      type="number"
                      value={initialRating}
                      onChange={(e) => setInitialRating(Number(e.target.value))}
                      disabled={isCreatingPlayer}
                    />
                    <p className="text-xs text-muted-foreground">
                      Este é o rating padrão da competição
                    </p>
                  </div>

                  <Button
                    onClick={createPlayerProfile}
                    disabled={!playerName.trim() || isCreatingPlayer}
                    className="w-full glow-primary"
                  >
                    {isCreatingPlayer ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Criando...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Criar meu jogador
                      </>
                    )}
                  </Button>

                  <Button
                    variant="ghost"
                    onClick={skipPlayerCreation}
                    disabled={isCreatingPlayer}
                    className="w-full"
                  >
                    Pular por agora
                  </Button>
                </div>
              </div>
            )}

            {status === 'success' && (
              <div className="flex flex-col items-center py-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="h-16 w-16 rounded-full bg-win/20 flex items-center justify-center mb-4"
                >
                  <CheckCircle2 className="h-8 w-8 text-win" />
                </motion.div>
                <p className="text-lg font-semibold text-win">Você entrou na competição!</p>
                <p className="text-muted-foreground mt-2">Redirecionando...</p>
              </div>
            )}

            {status === 'already_member' && (
              <div className="flex flex-col items-center py-8">
                <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center mb-4">
                  <CheckCircle2 className="h-8 w-8 text-primary" />
                </div>
                <p className="text-lg font-semibold">Você já é membro!</p>
                <p className="text-muted-foreground mt-2">Redirecionando...</p>
              </div>
            )}

            {status === 'error' && (
              <div className="flex flex-col items-center py-8">
                <div className="h-16 w-16 rounded-full bg-destructive/20 flex items-center justify-center mb-4">
                  <AlertCircle className="h-8 w-8 text-destructive" />
                </div>
                <p className="text-lg font-semibold text-destructive">Erro</p>
                <p className="text-muted-foreground mt-2 text-center">{error}</p>
                <Link to="/" className="mt-4">
                  <Button variant="outline">Voltar ao Início</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
