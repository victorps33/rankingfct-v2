import { motion } from 'framer-motion';
import { Trophy, Medal, TrendingUp, Minus, Crown } from 'lucide-react';
import { usePlayers } from '@/hooks/usePlayers';
import { useMatches } from '@/hooks/useMatches';
import { useCompetition } from '@/contexts/CompetitionContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

export default function Leaderboard() {
  const { currentCompetition } = useCompetition();
  const { players, loading: playersLoading } = usePlayers();
  const { getPlayerStats } = useMatches();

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

            return (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Link to={`/players/${player.id}`}>
                  <Card
                    className={cn(
                      'glass hover:border-primary/50 transition-all cursor-pointer group',
                      isTop3 && 'border-l-4',
                      position === 1 && 'border-l-gold',
                      position === 2 && 'border-l-silver',
                      position === 3 && 'border-l-bronze'
                    )}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        {/* Position */}
                        <div
                          className={cn(
                            'h-12 w-12 rounded-xl flex items-center justify-center font-bold text-lg',
                            getPositionBg(position),
                            isTop3 ? 'text-background' : 'text-foreground'
                          )}
                        >
                          {getMedalIcon(position) || position}
                        </div>

                        {/* Player Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-lg truncate group-hover:text-primary transition-colors">
                              {player.name}
                            </h3>
                            {player.nickname && (
                              <span className="text-sm text-muted-foreground">
                                ({player.nickname})
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                            <span>{stats.games} jogos</span>
                            <span className="text-win">{stats.wins}V</span>
                            <span className="text-loss">{stats.losses}D</span>
                            {stats.draws > 0 && (
                              <span className="text-draw">{stats.draws}E</span>
                            )}
                          </div>
                        </div>

                        {/* Rating */}
                        <div className="text-right">
                          <div className="rating-badge bg-secondary">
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
