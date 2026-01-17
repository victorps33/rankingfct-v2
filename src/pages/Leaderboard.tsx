import { motion } from 'framer-motion';
import { Trophy, Medal, Crown, Clock, TrendingDown } from 'lucide-react';
import { useCompetitionPlayers } from '@/hooks/useCompetitionPlayers';
import { useNewMatches } from '@/hooks/useNewMatches';
import { useCompetition } from '@/contexts/CompetitionContext';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

export default function Leaderboard() {
  const { currentCompetition } = useCompetition();
  const { players, loading: playersLoading } = useCompetitionPlayers();
  const { getPlayerStats, getWeeksAtPosition } = useNewMatches();

  if (!currentCompetition) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Trophy className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Nenhuma competição</h2>
        <p className="text-muted-foreground mb-4">
          Crie uma competição nas configurações para começar
        </p>
        <Link to="/settings">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-6 py-3 rounded-xl gradient-primary font-semibold glow-primary"
          >
            Criar Competição
          </motion.button>
        </Link>
      </div>
    );
  }

  const getMedalIcon = (position: number) => {
    switch (position) {
      case 1:
        return <Crown className="h-6 w-6 text-gold" />;
      case 2:
        return <Medal className="h-5 w-5 text-silver" />;
      case 3:
        return <Medal className="h-5 w-5 text-bronze" />;
      default:
        return null;
    }
  };

  const getPositionBg = (position: number) => {
    switch (position) {
      case 1:
        return 'gradient-gold';
      case 2:
        return 'gradient-silver';
      case 3:
        return 'gradient-bronze';
      default:
        return 'bg-muted';
    }
  };

  if (playersLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Trophy className="h-8 w-8 text-primary" />
            Ranking
          </h1>
          <p className="text-muted-foreground mt-1">{currentCompetition.name}</p>
        </div>
      </div>

      {players.length === 0 ? (
        <Card className="glass">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Trophy className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhum jogador cadastrado</p>
            <Link to="/players" className="mt-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium"
              >
                Adicionar Jogadores
              </motion.button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {players.map((player, index) => {
            const position = index + 1;
            const stats = getPlayerStats(player.id);
            const isTop3 = position <= 3;
            const winRate = stats.games > 0 ? Math.round((stats.wins / stats.games) * 100) : 0;
            const isLeader = position === 1;
            const isLast = position === players.length && players.length > 1;
            
            // Calculate weeks at position for leader and last place
            const weeksAtPosition = (isLeader || isLast) 
              ? getWeeksAtPosition(player.id, isLeader ? 'first' : 'last', players)
              : 0;

            return (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 25 }}
              >
                <Link to={`/players/${player.id}`}>
                  <Card
                    className={cn(
                      'group relative overflow-hidden transition-all duration-300',
                      'hover:shadow-lg hover:-translate-y-0.5',
                      'border border-border/60 bg-card',
                      isTop3 && 'ring-1',
                      position === 1 && 'ring-gold/50 bg-gradient-to-r from-yellow-50/50 to-transparent',
                      position === 2 && 'ring-silver/50 bg-gradient-to-r from-slate-50/50 to-transparent',
                      position === 3 && 'ring-bronze/50 bg-gradient-to-r from-orange-50/30 to-transparent'
                    )}
                  >
                    {/* Decorative accent for top 3 */}
                    {isTop3 && (
                      <div
                        className={cn(
                          'absolute left-0 top-0 bottom-0 w-1',
                          position === 1 && 'bg-gold',
                          position === 2 && 'bg-silver',
                          position === 3 && 'bg-bronze'
                        )}
                      />
                    )}

                    <CardContent className="p-4 pl-5">
                      <div className="flex items-center gap-4">
                        {/* Position Badge */}
                        <div
                          className={cn(
                            'h-12 w-12 rounded-xl flex items-center justify-center font-bold text-lg shrink-0',
                            'shadow-sm transition-transform duration-300 group-hover:scale-105',
                            getPositionBg(position),
                            isTop3 ? 'text-white' : 'text-foreground'
                          )}
                        >
                          {getMedalIcon(position) || position}
                        </div>

                        {/* Player Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-lg truncate group-hover:text-primary transition-colors">
                              {player.profile?.display_name || 'Jogador'}
                            </h3>
                            {/* Weeks at position badge */}
                            {(isLeader || isLast) && weeksAtPosition > 0 && (
                              <span className={cn(
                                "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                                isLeader ? "bg-gold/20 text-gold" : "bg-muted text-muted-foreground"
                              )}>
                                {isLeader ? <Clock className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                {weeksAtPosition} {weeksAtPosition === 1 ? 'semana' : 'semanas'}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-sm mt-1.5">
                            <span className="text-muted-foreground">{stats.games} jogos</span>
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-win/10 text-win">
                                {stats.wins}V
                              </span>
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-loss/10 text-loss">
                                {stats.losses}D
                              </span>
                              {stats.draws > 0 && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-draw/10 text-draw">
                                  {stats.draws}E
                                </span>
                              )}
                            </div>
                            {stats.games > 0 && (
                              <span className="text-xs text-muted-foreground hidden sm:inline">
                                ({winRate}% vitórias)
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Rating */}
                        <div className="text-right shrink-0">
                          <div className="rating-badge bg-rating-badge text-rating-badge-foreground shadow-sm">
                            {player.current_rating}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
