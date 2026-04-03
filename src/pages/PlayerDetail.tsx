import { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, TrendingUp, Trophy, Swords, XCircle, User, Clock, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getInactivityPenaltyEntries } from '@/lib/inactivity';
import { useInactivityReversals } from '@/hooks/useInactivityReversals';
import { useCompetitionPlayers } from '@/hooks/useCompetitionPlayers';
import { useNewMatches } from '@/hooks/useNewMatches';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionMembers } from '@/hooks/useCompetitionMembers';
import { getMatchResult, formatDelta } from '@/lib/elo';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';
import { InactivityCard } from '@/components/players/InactivityCard';

export default function PlayerDetail() {
  const { id } = useParams<{ id: string }>();
  const { currentCompetition } = useCompetition();
  const { players, loading: playersLoading } = useCompetitionPlayers();
  const { getPlayerMatches, getPlayerStats, getPlayerRatingHistory, loading: matchesLoading } = useNewMatches();
  const { isAdmin } = useCompetitionMembers();
  const { getPlayerReversals, getPlayerReversalCount, addReversal, removeReversal } = useInactivityReversals();

  const player = players.find(p => p.id === id);
  const matches = id ? getPlayerMatches(id) : [];
  const stats = id ? getPlayerStats(id) : { wins: 0, losses: 0, draws: 0, games: 0 };
  const ratingHistory = id && player ? getPlayerRatingHistory(id, player.initial_rating) : [];

  // Inactivity penalty entries using fixed 15-day windows from 01/03/2026
  const inactivityPenaltyEntries = useMemo(() => {
    if (!player || !id) return [];
    const playerMatches = matches.filter(
      m => m.player_a_id === id || m.player_b_id === id
    );
    return getInactivityPenaltyEntries(new Date(player.created_at), playerMatches);
  }, [player, id, matches]);

  const playerReversals = id ? getPlayerReversals(id) : [];
  const reversalCount = playerReversals.length;
  const totalInactivityPenalty = Math.max(0, inactivityPenaltyEntries.reduce((sum, e) => sum + e.penalty, 0) - (reversalCount * 20));

  // How many reversals can still be used: min(3, penaltyCount) - reversalsUsed
  const maxReversals = Math.min(3, inactivityPenaltyEntries.length);
  const remainingReversals = maxReversals - reversalCount;

  // Which penalty windows have been reversed
  const reversedWindowKeys = new Set(
    playerReversals.map(r => `${new Date(r.window_start).getTime()}-${new Date(r.window_end).getTime()}`)
  );

  const loading = playersLoading || matchesLoading;

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!player) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <User className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Jogador não encontrado</h2>
        <Link to="/players">
          <Button>Voltar para Jogadores</Button>
        </Link>
      </div>
    );
  }

  const winRate = stats.games > 0 ? ((stats.wins / stats.games) * 100).toFixed(1) : '0';

  const chartData = ratingHistory.map(h => ({
    date: h.date === 'Início' ? 'Início' : format(new Date(h.date), 'dd/MM'),
    rating: h.rating,
  }));

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link to="/players">
        <Button variant="ghost" className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>
      </Link>

      {/* Player Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="bg-card rounded-2xl shadow-card">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
              <div className="flex-1">
                <h1 className="text-3xl font-bold">{player.profile?.display_name || 'Jogador'}</h1>
              </div>
              <div className="text-center sm:text-right">
                <div className="rating-badge bg-primary text-primary-foreground text-2xl px-6 py-2 shadow-md">
                  {player.current_rating - totalInactivityPenalty}
                </div>
                <p className="text-sm text-muted-foreground mt-2">Rating Efetivo</p>
                {totalInactivityPenalty > 0 && (
                  <p className="text-xs text-loss mt-1">
                    Base: {player.current_rating} | Inatividade: -{totalInactivityPenalty}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Inactivity Card */}
      <InactivityCard
        totalPenalty={totalInactivityPenalty}
        baseRating={player.current_rating}
        effectiveRating={player.current_rating - totalInactivityPenalty}
        reversalCount={reversalCount}
        maxReversals={maxReversals}
        remainingReversals={remainingReversals}
        isAdmin={isAdmin}
        onAddReversal={async () => {
          if (id) {
            const unreversed = inactivityPenaltyEntries.find(e => {
              const key = `${e.windowStart.getTime()}-${e.windowEnd.getTime()}`;
              return !reversedWindowKeys.has(key);
            });
            if (unreversed) {
              const success = await addReversal(id, unreversed.windowStart, unreversed.windowEnd);
              if (success) toast.success('Reversal adicionado');
              else toast.error('Erro ao adicionar reversal');
            }
          }
        }}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-card rounded-2xl shadow-card">
            <CardContent className="p-4 text-center">
              <Swords className="h-6 w-6 mx-auto text-muted-foreground mb-2" />
              <div className="stat-value text-2xl">{stats.games}</div>
              <p className="text-sm text-muted-foreground">Partidas</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className="bg-card rounded-2xl shadow-card border-l-4 border-l-win">
            <CardContent className="p-4 text-center">
              <Trophy className="h-6 w-6 mx-auto text-win mb-2" />
              <div className="stat-value text-2xl text-win">{stats.wins}</div>
              <p className="text-sm text-muted-foreground">Vitórias</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-card rounded-2xl shadow-card border-l-4 border-l-loss">
            <CardContent className="p-4 text-center">
              <XCircle className="h-6 w-6 mx-auto text-loss mb-2" />
              <div className="stat-value text-2xl text-loss">{stats.losses}</div>
              <p className="text-sm text-muted-foreground">Derrotas</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Card className="bg-card rounded-2xl shadow-card">
            <CardContent className="p-4 text-center">
              <TrendingUp className="h-6 w-6 mx-auto text-primary mb-2" />
              <div className="stat-value text-2xl">{winRate}%</div>
              <p className="text-sm text-muted-foreground">Taxa de Vitória</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Rating Chart */}
      {chartData.length > 1 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-card rounded-2xl shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Evolução do Rating
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="date"
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <YAxis
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      domain={['auto', 'auto']}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                      labelStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="rating"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Match History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
      >
        <Card className="bg-card rounded-2xl shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Swords className="h-5 w-5" />
              Histórico de Partidas
            </CardTitle>
          </CardHeader>
          <CardContent>
            {matches.length === 0 && inactivityPenaltyEntries.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Nenhuma partida registrada
              </p>
            ) : (
              <div className="space-y-3">
                {/* Merge matches and penalty entries chronologically (newest first) */}
                {(() => {
                   type TimelineEntry =
                    | { type: 'match'; date: Date; match: typeof matches[0] }
                    | { type: 'penalty'; date: Date; penalty: number; windowStart: Date; windowEnd: Date };

                  const timeline: TimelineEntry[] = [
                    ...matches.map(m => ({ type: 'match' as const, date: new Date(m.played_at), match: m })),
                    ...inactivityPenaltyEntries.map(e => ({ type: 'penalty' as const, date: e.windowEnd, penalty: e.penalty, windowStart: e.windowStart, windowEnd: e.windowEnd })),
                  ].sort((a, b) => b.date.getTime() - a.date.getTime());

                  return timeline.map((entry, idx) => {
                    if (entry.type === 'penalty') {
                      const windowKey = `${entry.windowStart.getTime()}-${entry.windowEnd.getTime()}`;
                      const isReversed = reversedWindowKeys.has(windowKey);

                      if (isReversed) {
                        return (
                          <div
                            key={`penalty-${idx}`}
                            className="p-4 rounded-lg bg-win/10 flex items-center justify-between gap-4 border-l-4 border-l-win"
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <RotateCcw className="h-4 w-4 text-win" />
                                <span className="font-medium text-win">Penalidade revertida</span>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {format(entry.windowStart, 'dd/MM', { locale: ptBR })} – {format(entry.windowEnd, 'dd/MM/yyyy', { locale: ptBR })} — reversão aplicada
                              </p>
                            </div>
                            <div className="text-right">
                              <div className="font-mono font-bold text-xl text-win">
                                +{entry.penalty}
                              </div>
                              <p className="text-xs text-muted-foreground">pontos recuperados</p>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={`penalty-${idx}`}
                          className="p-4 rounded-lg bg-loss/10 flex items-center justify-between gap-4 border-l-4 border-l-loss border-dashed"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-loss" />
                              <span className="font-medium text-loss">Penalidade por inatividade</span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {format(entry.windowStart, 'dd/MM', { locale: ptBR })} – {format(entry.windowEnd, 'dd/MM/yyyy', { locale: ptBR })} — sem partidas
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            {isAdmin && remainingReversals > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-win border-win hover:bg-win/10 gap-1"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  const success = await addReversal(player.id, entry.windowStart, entry.windowEnd);
                                  if (success) {
                                    toast.success('Penalidade revertida com sucesso!');
                                  } else {
                                    toast.error('Erro ao reverter penalidade');
                                  }
                                }}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Reverter
                              </Button>
                            )}
                            <div className="text-right">
                              <div className="font-mono font-bold text-xl text-loss">
                                -{entry.penalty}
                              </div>
                              <p className="text-xs text-muted-foreground">pontos</p>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const match = entry.match;
                    const isPlayerA = match.player_a_id === player.id;
                    const opponent = isPlayerA ? match.player_b : match.player_a;
                    const playerScore = isPlayerA ? match.score_a : match.score_b;
                    const opponentScore = isPlayerA ? match.score_b : match.score_a;
                    const delta = isPlayerA ? match.delta_a : -match.delta_a;
                    const formattedDelta = formatDelta(delta);
                    const result = getMatchResult(playerScore, opponentScore);

                    return (
                      <div
                        key={match.id}
                        className={cn(
                          'p-4 rounded-lg bg-secondary/50 flex items-center justify-between gap-4',
                          'border-l-4',
                          result === 'win' && 'border-l-win',
                          result === 'loss' && 'border-l-loss',
                          result === 'draw' && 'border-l-draw'
                        )}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">vs {opponent.profile?.display_name || 'Jogador'}</span>
                            <span className={cn('text-sm font-semibold', formattedDelta.colorClass)}>
                              ({formattedDelta.text})
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(match.played_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                          </p>
                        </div>
                        <div className="text-right">
                          <div
                            className={cn(
                              'font-mono font-bold text-xl',
                              result === 'win' && 'text-win',
                              result === 'loss' && 'text-loss',
                              result === 'draw' && 'text-draw'
                            )}
                          >
                            {playerScore} : {opponentScore}
                          </div>
                          <p className="text-xs text-muted-foreground capitalize">
                            {result === 'win' ? 'Vitória' : result === 'loss' ? 'Derrota' : 'Empate'}
                          </p>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
