import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Search, TrendingUp, TrendingDown, Minus, Plus, ChevronRight, Crown } from 'lucide-react';
import { useCompetitionPlayers } from '@/hooks/useCompetitionPlayers';
import { useNewMatches } from '@/hooks/useNewMatches';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionMembers } from '@/hooks/useCompetitionMembers';
import { useLeaderStreak } from '@/hooks/useLeaderStreak';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Link, useNavigate } from 'react-router-dom';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function Leaderboard() {
  const { currentCompetition } = useCompetition();
  const { isAdmin } = useCompetitionMembers();
  const { players, loading: playersLoading } = useCompetitionPlayers();
  const { matches, getPlayerStats } = useNewMatches();
  const { leaderStreak } = useLeaderStreak();
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  // Calculate 7-day rating change for each player
  // Get last match date for each player
  const playerLastMatch = useMemo(() => {
    const lastMatches: Record<string, Date | null> = {};
    
    for (const player of players) {
      const playerMatches = matches.filter(
        m => m.player_a_id === player.id || m.player_b_id === player.id
      );
      
      if (playerMatches.length > 0) {
        lastMatches[player.id] = new Date(playerMatches[0].played_at);
      } else {
        lastMatches[player.id] = null;
      }
    }
    return lastMatches;
  }, [players, matches]);

  // Inactivity penalty: -20 pts per 15 days inactive, counting from 2026-02-14
  const INACTIVITY_RULE_START = new Date('2026-02-14T00:00:00');
  const INACTIVITY_PERIOD_DAYS = 15;
  const INACTIVITY_PENALTY_PER_PERIOD = 20;

  const playerInactivityPenalty = useMemo(() => {
    const penalties: Record<string, number> = {};
    const now = new Date();

    if (now < INACTIVITY_RULE_START) {
      for (const player of players) penalties[player.id] = 0;
      return penalties;
    }

    for (const player of players) {
      const lastMatch = playerLastMatch[player.id];
      const playerCreatedAt = new Date(player.created_at);
      const referenceDate = lastMatch
        ? (lastMatch > INACTIVITY_RULE_START ? lastMatch : INACTIVITY_RULE_START)
        : (playerCreatedAt > INACTIVITY_RULE_START ? playerCreatedAt : INACTIVITY_RULE_START);

      const diffMs = now.getTime() - referenceDate.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const periods = Math.floor(diffDays / INACTIVITY_PERIOD_DAYS);
      penalties[player.id] = periods * INACTIVITY_PENALTY_PER_PERIOD;
    }
    return penalties;
  }, [players, playerLastMatch]);

  // Calculate 7-day rating change for each player (includes inactivity penalty)
  const playerRatingChanges = useMemo(() => {
    const changes: Record<string, number> = {};
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    for (const player of players) {
      const recentMatches = matches.filter(m => {
        const matchDate = new Date(m.played_at);
        return matchDate >= sevenDaysAgo && 
          (m.player_a_id === player.id || m.player_b_id === player.id);
      });

      let totalChange = 0;
      for (const match of recentMatches) {
        if (match.player_a_id === player.id) {
          totalChange += match.delta_a;
        } else {
          totalChange -= match.delta_a;
        }
      }
      const penalty = playerInactivityPenalty[player.id] || 0;
      changes[player.id] = Math.round(totalChange) - penalty;
    }
    return changes;
  }, [players, matches, playerInactivityPenalty]);

  // Effective rating = current_rating - inactivity penalty
  const getEffectiveRating = (player: typeof players[0]) => {
    return player.current_rating - (playerInactivityPenalty[player.id] || 0);
  };

  // Sort players by effective rating
  const sortedPlayers = useMemo(() => {
    return [...players].sort((a, b) => getEffectiveRating(b) - getEffectiveRating(a));
  }, [players, playerInactivityPenalty]);

  // Filter players by search
  const filteredPlayers = useMemo(() => {
    if (!searchQuery.trim()) return sortedPlayers;
    const query = searchQuery.toLowerCase();
    return sortedPlayers.filter(p => 
      p.profile?.display_name?.toLowerCase().includes(query)
    );
  }, [sortedPlayers, searchQuery]);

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

  if (playersLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-10 w-full max-w-md" />
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const formatLastMatch = (date: Date | null) => {
    if (!date) return '—';
    return formatDistanceToNow(date, { locale: ptBR, addSuffix: false });
  };

  const getRatingChangeDisplay = (change: number) => {
    if (change === 0) {
      return (
        <span className="flex items-center justify-center gap-1 text-muted-foreground">
          <Minus className="h-3 w-3" />
          <span>0</span>
        </span>
      );
    }
    if (change > 0) {
      return (
        <span className="flex items-center justify-center gap-1 text-win font-medium">
          <TrendingUp className="h-3.5 w-3.5" />
          <span>+{change}</span>
        </span>
      );
    }
    return (
      <span className="flex items-center justify-center gap-1 text-loss font-medium">
        <TrendingDown className="h-3.5 w-3.5" />
        <span>{change}</span>
      </span>
    );
  };

  const getWinRate = (stats: { wins: number; games: number }) => {
    if (stats.games === 0) return 0;
    return Math.round((stats.wins / stats.games) * 100);
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Trophy className="h-8 w-8 text-primary" />
              Ranking
            </h1>
            <p className="text-muted-foreground mt-1">
              {players.length} {players.length === 1 ? 'jogador' : 'jogadores'} na competição
            </p>
          </div>
          {isAdmin && (
            <Button onClick={() => navigate('/players')} className="gap-2">
              <Plus className="h-4 w-4" />
              Adicionar Jogador
            </Button>
          )}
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
          <>
            {/* Search */}
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar jogadores..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Table */}
            <Card className="glass overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-b-2">
                    <TableHead className="w-16 text-center font-semibold">#</TableHead>
                    <TableHead className="font-semibold">Jogador</TableHead>
                    <TableHead className="text-center font-semibold">Rating</TableHead>
                    <TableHead className="text-center font-semibold">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="cursor-help">△ 7d</span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Variação nos últimos 7 dias</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableHead>
                    <TableHead className="text-center font-semibold">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="cursor-help">V–D–E</span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Vitórias – Derrotas – Empates</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableHead>
                    <TableHead className="text-center font-semibold">Jogos</TableHead>
                    <TableHead className="text-center font-semibold">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="cursor-help flex items-center justify-center gap-1">
                            <Crown className="h-3.5 w-3.5 text-gold" />
                            Semanas no topo
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Semanas consecutivas como líder</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableHead>
                    <TableHead className="text-right font-semibold">Último Jogo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {filteredPlayers.map((player, index) => {
                      const position = sortedPlayers.indexOf(player) + 1;
                      const stats = getPlayerStats(player.id);
                      const ratingChange = playerRatingChanges[player.id] || 0;
                      const lastMatch = playerLastMatch[player.id];
                      const penalty = playerInactivityPenalty[player.id] || 0;
                      const effectiveRating = getEffectiveRating(player);
                      const isTop3 = position <= 3;
                      const winRate = getWinRate(stats);

                      return (
                        <motion.tr
                          key={player.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ delay: index * 0.03, duration: 0.2 }}
                          className={cn(
                            "cursor-pointer transition-all duration-200 group border-b",
                            "hover:shadow-md",
                            position === 1 && "bg-gold/10 hover:bg-gold/20",
                            position === 2 && "bg-silver/10 hover:bg-silver/20",
                            position === 3 && "bg-bronze/10 hover:bg-bronze/20",
                            !isTop3 && "hover:bg-muted/50"
                          )}
                          onClick={() => navigate(`/players/${player.id}`)}
                          style={isTop3 ? {
                            borderLeft: `4px solid hsl(var(--${position === 1 ? 'gold' : position === 2 ? 'silver' : 'bronze'}))`
                          } : { borderLeft: '4px solid transparent' }}
                        >
                          {/* Position */}
                          <TableCell className="text-center">
                            <span className={cn(
                              "font-bold text-lg",
                              position === 1 && "text-gold",
                              position === 2 && "text-silver",
                              position === 3 && "text-bronze",
                              !isTop3 && "text-muted-foreground"
                            )}>
                              {position}
                            </span>
                          </TableCell>

                          {/* Player Name */}
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="flex flex-col">
                                <span className="font-semibold group-hover:text-primary transition-colors">
                                  {player.profile?.display_name || 'Jogador'}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {winRate}% aproveitamento
                                </span>
                              </div>
                              <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity ml-auto" />
                            </div>
                          </TableCell>

                          {/* Rating */}
                          <TableCell className="text-center">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className={cn(
                                  "inline-flex items-center justify-center min-w-[65px] px-3 py-1.5 rounded-full font-bold text-sm transition-transform group-hover:scale-105",
                                  isTop3 
                                    ? position === 1 
                                      ? "bg-gold/20 text-gold" 
                                      : position === 2 
                                        ? "bg-silver/20 text-silver"
                                        : "bg-bronze/20 text-bronze"
                                    : "bg-primary/10 text-primary"
                                )}>
                                  {effectiveRating}
                                </span>
                              </TooltipTrigger>
                              {penalty > 0 && (
                                <TooltipContent>
                                  <p>Rating base: {player.current_rating}</p>
                                  <p className="text-loss">Penalidade inatividade: -{penalty}</p>
                                </TooltipContent>
                              )}
                            </Tooltip>
                          </TableCell>

                          {/* 7d Change */}
                          <TableCell className="text-center">
                            {getRatingChangeDisplay(ratingChange)}
                          </TableCell>

                          {/* W-L-D */}
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1 text-sm">
                              <span className="text-win font-medium">{stats.wins}</span>
                              <span className="text-muted-foreground">–</span>
                              <span className="text-loss font-medium">{stats.losses}</span>
                              <span className="text-muted-foreground">–</span>
                              <span className="text-draw font-medium">{stats.draws}</span>
                            </div>
                          </TableCell>

                          {/* Games */}
                          <TableCell className="text-center text-muted-foreground font-medium">
                            {stats.games}
                          </TableCell>

                          {/* Leader Streak */}
                          <TableCell className="text-center">
                            {position === 1 && leaderStreak?.playerId === player.id ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-full bg-gold/20 text-gold font-bold text-sm">
                                    <Crown className="h-3.5 w-3.5" />
                                    {leaderStreak.weeksAsLeader}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{leaderStreak.weeksAsLeader} semanas como líder</p>
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>

                          {/* Last Match */}
                          <TableCell className="text-right text-muted-foreground">
                            {formatLastMatch(lastMatch)}
                          </TableCell>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>

                  {filteredPlayers.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                        <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>Nenhum jogador encontrado</p>
                        <p className="text-sm">Tente buscar por outro nome</p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>

            {/* Quick stats footer */}
            {filteredPlayers.length > 0 && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-wrap gap-4 justify-center text-sm text-muted-foreground"
              >
                <span>
                  Rating médio: <strong className="text-foreground">
                    {Math.round(players.reduce((acc, p) => acc + getEffectiveRating(p), 0) / players.length)}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Total de partidas: <strong className="text-foreground">
                    {matches.length}
                  </strong>
                </span>
              </motion.div>
            )}
          </>
        )}
      </div>
    </TooltipProvider>
  );
}
