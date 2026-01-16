import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Trophy, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type JoinStatus = 'checking' | 'needs_auth' | 'joining' | 'success' | 'error' | 'already_member';

export default function JoinCompetition() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<JoinStatus>('checking');
  const [error, setError] = useState<string>('');
  const [competitionId, setCompetitionId] = useState<string>('');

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
          // Get competition ID from error context or redirect
          setTimeout(() => navigate('/leaderboard'), 2000);
        } else {
          throw error;
        }
        return;
      }

      setCompetitionId(data as string);
      setStatus('success');

      // Clear pending invite
      sessionStorage.removeItem('pendingInviteToken');

      // Redirect after short delay
      setTimeout(() => {
        navigate('/leaderboard');
      }, 2000);
    } catch (err: any) {
      console.error('Join error:', err);
      setError(err.message || 'Erro ao entrar na competição');
      setStatus('error');
    }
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
