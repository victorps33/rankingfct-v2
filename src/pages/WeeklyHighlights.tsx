import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  Trophy, 
  Clock, 
  Swords, 
  Award,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Flame,
  Percent,
  Crown
} from 'lucide-react';
import { useCompetitionPlayers } from '@/hooks/useCompetitionPlayers';
import { useNewMatches } from '@/hooks/useNewMatches';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useLeaderStreak } from '@/hooks/useLeaderStreak';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { getMatchResult } from '@/lib/elo';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type PeriodDays = 7 | 14 | 30 | 'all';

export default function WeeklyHighlights() {
  const { currentCompetition } = useCompetition();
  const { players, loading: playersLoading } = useCompetitionPlayers();
  const { matches, loading: matchesLoading } = useNewMatches();
  const { leaderStreak, leaderHistory } = useLeaderStreak();
  const [periodDays, setPeriodDays] = useState<PeriodDays>(7);

  const loading = playersLoading || matchesLoading;

  // Get matches from the selected period
  const weeklyData = useMemo(() => {
    const now = new Date();
    const isAllTime = periodDays === 'all';
    const periodStart = isAllTime 
      ? new Date(0) // Beginning of time
      : new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);
    
    const weeklyMatches = isAllTime 
      ? matches 
      : matches.filter(m => new Date(m.played_at) >= periodStart);
    
    // Calculate rating changes for each player
    const playerChanges: Record<string, { 
      playerId: string;
      name: string;
      ratingChange: number;
      wins: number;
      losses: number;
      draws: number;
      games: number;
      lastMatchDate: Date | null;
      currentWinStreak: number;
      maxWinStreak: number;
    }> = {};

    // Initialize all players
    for (const player of players) {
      playerChanges[player.id] = {
        playerId: player.id,
        name: player.profile?.display_name || 'Jogador',
        ratingChange: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        games: 0,
        lastMatchDate: null,
        currentWinStreak: 0,
        maxWinStreak: 0,
      };
    }

    // Process weekly matches (oldest first for streak calculation)
    const sortedWeeklyMatches = [...weeklyMatches].sort(
      (a, b) => new Date(a.played_at).getTime() - new Date(b.played_at).getTime()
    );

    for (const match of sortedWeeklyMatches) {
      const result = getMatchResult(match.score_a, match.score_b);
      
      // Player A
      if (playerChanges[match.player_a_id]) {
        playerChanges[match.player_a_id].ratingChange += match.delta_a;
        playerChanges[match.player_a_id].games++;
        
        if (result === 'win') {
          playerChanges[match.player_a_id].wins++;
          playerChanges[match.player_a_id].currentWinStreak++;
          if (playerChanges[match.player_a_id].currentWinStreak > playerChanges[match.player_a_id].maxWinStreak) {
            playerChanges[match.player_a_id].maxWinStreak = playerChanges[match.player_a_id].currentWinStreak;
          }
        } else if (result === 'loss') {
          playerChanges[match.player_a_id].losses++;
          playerChanges[match.player_a_id].currentWinStreak = 0;
        } else {
          playerChanges[match.player_a_id].draws++;
          playerChanges[match.player_a_id].currentWinStreak = 0;
        }
      }
      
      // Player B
      if (playerChanges[match.player_b_id]) {
        playerChanges[match.player_b_id].ratingChange += -match.delta_a;
        playerChanges[match.player_b_id].games++;
        
        if (result === 'loss') {
          playerChanges[match.player_b_id].wins++;
          playerChanges[match.player_b_id].currentWinStreak++;
          if (playerChanges[match.player_b_id].currentWinStreak > playerChanges[match.player_b_id].maxWinStreak) {
            playerChanges[match.player_b_id].maxWinStreak = playerChanges[match.player_b_id].currentWinStreak;
          }
        } else if (result === 'win') {
          playerChanges[match.player_b_id].losses++;
          playerChanges[match.player_b_id].currentWinStreak = 0;
        } else {
          playerChanges[match.player_b_id].draws++;
          playerChanges[match.player_b_id].currentWinStreak = 0;
        }
      }
    }

    // Calculate last match date for each player (from all matches)
    const allMatchesSorted = [...matches].sort(
      (a, b) => new Date(b.played_at).getTime() - new Date(a.played_at).getTime()
    );

    for (const player of players) {
      for (const match of allMatchesSorted) {
        if (match.player_a_id === player.id || match.player_b_id === player.id) {
          if (playerChanges[player.id]) {
            playerChanges[player.id].lastMatchDate = new Date(match.played_at);
          }
          break;
        }
      }
    }

    const playerList = Object.values(playerChanges);
    
    // Top rating gainers
    const topGainers = [...playerList]
      .filter(p => p.ratingChange > 0)
      .sort((a, b) => b.ratingChange - a.ratingChange)
      .slice(0, 3);

    // Most wins this week
    const topWinners = [...playerList]
      .filter(p => p.wins > 0)
      .sort((a, b) => b.wins - a.wins)
      .slice(0, 3);

    // Players longest without games (only those with at least one match)
    const longestWithoutGames = [...playerList]
      .filter(p => p.lastMatchDate !== null)
      .sort((a, b) => (a.lastMatchDate?.getTime() || 0) - (b.lastMatchDate?.getTime() || 0))
      .slice(0, 3);

    // Most active player
    const mostActive = [...playerList]
      .filter(p => p.games > 0)
      .sort((a, b) => b.games - a.games)
      .slice(0, 3);

    // Best win streaks
    const topWinStreaks = [...playerList]
      .filter(p => p.maxWinStreak > 0)
      .sort((a, b) => b.maxWinStreak - a.maxWinStreak)
      .slice(0, 3);

    // Best win rate (min 3 games to qualify)
    const topWinRates = [...playerList]
      .filter(p => p.games >= 3)
      .map(p => ({
        ...p,
        winRate: Math.round((p.wins / p.games) * 100)
      }))
      .sort((a, b) => b.winRate - a.winRate)
      .slice(0, 3);

    // Weekly stats
    const totalMatches = weeklyMatches.length;
    const totalPointsExchanged = weeklyMatches.reduce((sum, m) => sum + Math.abs(m.delta_a), 0);
    const avgPointsPerMatch = totalMatches > 0 ? Math.round(totalPointsExchanged / totalMatches) : 0;

    // Count active players (played at least one game this week)
    const activePlayers = playerList.filter(p => p.games > 0).length;
    
    // Count inactive players (no games this week)
    const inactivePlayers = playerList.filter(p => p.games === 0).length;

    return {
      topGainers,
      topWinners,
      longestWithoutGames,
      mostActive,
      topWinStreaks,
      topWinRates,
      totalMatches,
      activePlayers,
      inactivePlayers,
      periodStart,
    };
  }, [matches, players, periodDays]);

  if (!currentCompetition) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Award className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Nenhuma competição</h2>
        <p className="text-muted-foreground mb-4">
          Selecione uma competição para ver os destaques
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  };

  const periodLabel = periodDays === 'all' ? 'All-Time' : periodDays === 7 ? 'Semana' : periodDays === 14 ? '14 Dias' : 'Mês';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Award className="h-8 w-8 text-primary" />
            Destaques {periodDays === 'all' ? 'All-Time' : periodDays === 7 ? 'da Semana' : periodDays === 14 ? 'de 14 Dias' : 'do Mês'}
          </h1>
          {periodDays !== 'all' && (
            <p className="text-muted-foreground mt-1 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              {formatDate(weeklyData.periodStart)} - {formatDate(new Date())}
            </p>
          )}
        </div>
        <Select 
          value={String(periodDays)} 
          onValueChange={(v) => setPeriodDays(v === 'all' ? 'all' : Number(v) as PeriodDays)}
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Período" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">7 dias</SelectItem>
            <SelectItem value="14">14 dias</SelectItem>
            <SelectItem value="30">30 dias</SelectItem>
            <SelectItem value="all">All-Time</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Weekly Stats Summary */}
      <div className="grid grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <Card className="bg-card border">
            <CardContent className="p-4 text-center">
              <Swords className="h-6 w-6 mx-auto text-primary mb-2" />
              <div className="text-2xl font-bold">{weeklyData.totalMatches}</div>
              <p className="text-xs text-muted-foreground">Partidas</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-card border">
            <CardContent className="p-4 text-center">
              <Trophy className="h-6 w-6 mx-auto text-win mb-2" />
              <div className="text-2xl font-bold">{weeklyData.activePlayers}</div>
              <p className="text-xs text-muted-foreground">Ativos</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className="bg-card border">
            <CardContent className="p-4 text-center">
              <Clock className="h-6 w-6 mx-auto text-loss mb-2" />
              <div className="text-2xl font-bold">{weeklyData.inactivePlayers}</div>
              <p className="text-xs text-muted-foreground">Inativos</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Main Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top Rating Gainers */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Card className="bg-card border h-full shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <TrendingUp className="h-5 w-5 text-win" />
                Mais Pontos Ganhos
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {weeklyData.topGainers.length === 0 ? (
                <p className="text-muted-foreground text-center py-6 text-sm">
                  Nenhum jogador subiu pontos neste período
                </p>
              ) : (
                <div className="space-y-1">
                  {weeklyData.topGainers.map((player, index) => (
                    <Link 
                      key={player.playerId}
                      to={`/players/${player.playerId}`}
                      className="block"
                    >
                      <div className={cn(
                        "flex items-center gap-3 px-3 py-3 rounded-lg transition-all",
                        "hover:bg-muted/50",
                        index === 0 && "bg-win/10"
                      )}>
                        <div className={cn(
                          "h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0",
                          index === 0 ? "bg-win text-white" : "text-muted-foreground"
                        )}>
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{player.name}</p>
                          <p className="text-xs text-muted-foreground">{player.games} jogos</p>
                        </div>
                        <div className="flex items-center gap-1 text-win font-bold text-sm">
                          <ArrowUpRight className="h-4 w-4" />
                          +{player.ratingChange}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Most Wins */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-card border h-full shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Trophy className="h-5 w-5 text-gold" />
                Mais Vitórias
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {weeklyData.topWinners.length === 0 ? (
                <p className="text-muted-foreground text-center py-6 text-sm">
                  Nenhuma vitória registrada neste período
                </p>
              ) : (
                <div className="space-y-1">
                  {weeklyData.topWinners.map((player, index) => (
                    <Link 
                      key={player.playerId}
                      to={`/players/${player.playerId}`}
                      className="block"
                    >
                      <div className={cn(
                        "flex items-center gap-3 px-3 py-3 rounded-lg transition-all",
                        "hover:bg-muted/50",
                        index === 0 && "bg-gold/10"
                      )}>
                        <div className={cn(
                          "h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0",
                          index === 0 ? "bg-gold text-white" : "text-muted-foreground"
                        )}>
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{player.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {player.wins}V / {player.losses}D / {player.draws}E
                          </p>
                        </div>
                        <div className="flex items-center gap-1 font-bold text-gold text-sm">
                          <Trophy className="h-4 w-4" />
                          {player.wins}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Most Active */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <Card className="bg-card border h-full shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Swords className="h-5 w-5 text-win" />
                Jogadores Mais Ativos
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {weeklyData.mostActive.length === 0 ? (
                <p className="text-muted-foreground text-center py-6 text-sm">
                  Nenhuma partida registrada neste período
                </p>
              ) : (
                <div className="space-y-1">
                  {weeklyData.mostActive.map((player, index) => (
                    <Link 
                      key={player.playerId}
                      to={`/players/${player.playerId}`}
                      className="block"
                    >
                      <div className={cn(
                        "flex items-center gap-3 px-3 py-3 rounded-lg transition-all",
                        "hover:bg-muted/50",
                        index === 0 && "bg-win/10"
                      )}>
                        <div className={cn(
                          "h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0",
                          index === 0 ? "bg-win text-white" : "text-muted-foreground"
                        )}>
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{player.name}</p>
                          <p className="text-xs">
                            {player.ratingChange >= 0 ? (
                              <span className="text-win">+{player.ratingChange} pts</span>
                            ) : (
                              <span className="text-loss">{player.ratingChange} pts</span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 font-bold text-win text-sm">
                          <Swords className="h-4 w-4" />
                          {player.games}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Best Win Streaks */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-card border h-full shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Flame className="h-5 w-5 text-primary" />
                Mais Vitórias Consecutivas
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {weeklyData.topWinStreaks.length === 0 ? (
                <p className="text-muted-foreground text-center py-6 text-sm">
                  Nenhuma sequência de vitórias neste período
                </p>
              ) : (
                <div className="space-y-1">
                  {weeklyData.topWinStreaks.map((player, index) => (
                    <Link 
                      key={player.playerId}
                      to={`/players/${player.playerId}`}
                      className="block"
                    >
                      <div className={cn(
                        "flex items-center gap-3 px-3 py-3 rounded-lg transition-all",
                        "hover:bg-muted/50",
                        index === 0 && "bg-primary/10"
                      )}>
                        <div className={cn(
                          "h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0",
                          index === 0 ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                        )}>
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{player.name}</p>
                          <p className="text-xs text-muted-foreground">{player.games} jogos</p>
                        </div>
                        <div className="flex items-center gap-1 font-bold text-primary text-sm">
                          <Flame className="h-4 w-4" />
                          {player.maxWinStreak}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Best Win Rate */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <Card className="bg-card border h-full shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Percent className="h-5 w-5 text-win" />
                Maior Aproveitamento
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {weeklyData.topWinRates.length === 0 ? (
                <p className="text-muted-foreground text-center py-6 text-sm">
                  Mínimo 3 jogos para aparecer
                </p>
              ) : (
                <div className="space-y-1">
                  {weeklyData.topWinRates.map((player, index) => (
                    <Link 
                      key={player.playerId}
                      to={`/players/${player.playerId}`}
                      className="block"
                    >
                      <div className={cn(
                        "flex items-center gap-3 px-3 py-3 rounded-lg transition-all",
                        "hover:bg-muted/50",
                        index === 0 && "bg-win/10"
                      )}>
                        <div className={cn(
                          "h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0",
                          index === 0 ? "bg-win text-white" : "text-muted-foreground"
                        )}>
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{player.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {player.wins}V / {player.losses}D / {player.draws}E
                          </p>
                        </div>
                        <div className="flex items-center gap-1 font-bold text-win text-sm">
                          {player.winRate}%
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Longest Without Games */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="bg-card border h-full shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Clock className="h-5 w-5 text-loss" />
                Há Mais Tempo Sem Jogar
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {weeklyData.longestWithoutGames.length === 0 ? (
                <p className="text-muted-foreground text-center py-6 text-sm">
                  Nenhum jogador encontrado
                </p>
              ) : (
                <div className="space-y-1">
                  {weeklyData.longestWithoutGames.map((player, index) => {
                    const daysSinceLastMatch = player.lastMatchDate
                      ? Math.floor((new Date().getTime() - player.lastMatchDate.getTime()) / (1000 * 60 * 60 * 24))
                      : null;
                    
                    return (
                      <Link 
                        key={player.playerId}
                        to={`/players/${player.playerId}`}
                        className="block"
                      >
                        <div className={cn(
                          "flex items-center gap-3 px-3 py-3 rounded-lg transition-all",
                          "hover:bg-muted/50",
                          index === 0 && "bg-loss/10"
                        )}>
                          <div className={cn(
                            "h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0",
                            index === 0 ? "bg-loss text-white" : "text-muted-foreground"
                          )}>
                            {index + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{player.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {player.lastMatchDate?.toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 font-bold text-loss text-sm">
                            <Clock className="h-4 w-4" />
                            {daysSinceLastMatch}d
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Semanas Consecutivas no Topo — not filtered by period */}
      {leaderHistory.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
        >
          <Card className="bg-card border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Crown className="h-5 w-5 text-gold" />
                Semanas Consecutivas no Topo
                <span className="ml-auto text-xs font-normal text-muted-foreground">Geral</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-1">
                {leaderHistory.map((entry, index) => (
                  <Link
                    key={entry.playerId}
                    to={`/players/${entry.playerId}`}
                    className="block"
                  >
                    <div className={cn(
                      "flex items-center gap-3 px-3 py-3 rounded-lg transition-all",
                      "hover:bg-muted/50",
                      index === 0 && "bg-gold/10"
                    )}>
                      <div className={cn(
                        "h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0",
                        index === 0 ? "bg-gold text-white" : "text-muted-foreground"
                      )}>
                        {index === 0 ? <Crown className="h-4 w-4" /> : index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{entry.playerName}</p>
                        <p className="text-xs text-muted-foreground">
                          {entry.isCurrent ? 'Líder atual' : 'Ex-líder'}
                        </p>
                      </div>
                      <div className={cn(
                        "flex items-center gap-1 font-bold text-sm",
                        index === 0 ? "text-gold" : "text-muted-foreground"
                      )}>
                        <Crown className="h-4 w-4" />
                        {entry.totalWeeks} sem.
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}