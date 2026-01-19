import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Search, TrendingUp, TrendingDown, Minus, Plus } from 'lucide-react';
import { useCompetitionPlayers } from '@/hooks/useCompetitionPlayers';
import { useNewMatches } from '@/hooks/useNewMatches';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionMembers } from '@/hooks/useCompetitionMembers';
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
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function Leaderboard() {
  const { currentCompetition } = useCompetition();
  const { isAdmin } = useCompetitionMembers();
  const { players, loading: playersLoading } = useCompetitionPlayers();
  const { matches, getPlayerStats } = useNewMatches();
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  // Calculate 7-day rating change for each player
  const playerRatingChanges = useMemo(() => {
    const changes: Record<string, number> = {};
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    for (const player of players) {
      // Get matches from the last 7 days for this player
      const recentMatches = matches.filter(m => {
        const matchDate = new Date(m.played_at);
        return matchDate >= sevenDaysAgo && 
          (m.player_a_id === player.id || m.player_b_id === player.id);
      });

      // Sum up the rating changes
      let totalChange = 0;
      for (const match of recentMatches) {
        if (match.player_a_id === player.id) {
          totalChange += match.delta_a;
        } else {
          totalChange -= match.delta_a; // delta_a is from A's perspective
        }
      }
      changes[player.id] = Math.round(totalChange);
    }
    return changes;
  }, [players, matches]);

  // Get last match date for each player
  const playerLastMatch = useMemo(() => {
    const lastMatches: Record<string, Date | null> = {};
    
    for (const player of players) {
      const playerMatches = matches.filter(
        m => m.player_a_id === player.id || m.player_b_id === player.id
      );
      
      if (playerMatches.length > 0) {
        // Matches are already sorted by played_at desc
        lastMatches[player.id] = new Date(playerMatches[0].played_at);
      } else {
        lastMatches[player.id] = null;
      }
    }
    return lastMatches;
  }, [players, matches]);

  // Filter players by search
  const filteredPlayers = useMemo(() => {
    if (!searchQuery.trim()) return players;
    const query = searchQuery.toLowerCase();
    return players.filter(p => 
      p.profile?.display_name?.toLowerCase().includes(query)
    );
  }, [players, searchQuery]);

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
        <span className="flex items-center gap-1 text-muted-foreground">
          <Minus className="h-3 w-3" />
          <span>0</span>
        </span>
      );
    }
    if (change > 0) {
      return (
        <span className="flex items-center gap-1 text-win">
          <TrendingUp className="h-3 w-3" />
          <span>+{change}</span>
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-loss">
        <TrendingDown className="h-3 w-3" />
        <span>{change}</span>
      </span>
    );
  };

  return (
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
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead>Jogador</TableHead>
                  <TableHead className="text-center">Rating</TableHead>
                  <TableHead className="text-center">△ 7d</TableHead>
                  <TableHead className="text-center">W–L–D</TableHead>
                  <TableHead className="text-center">Jogos</TableHead>
                  <TableHead className="text-right">Último Jogo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPlayers.map((player) => {
                  const position = players.indexOf(player) + 1;
                  const stats = getPlayerStats(player.id);
                  const ratingChange = playerRatingChanges[player.id] || 0;
                  const lastMatch = playerLastMatch[player.id];
                  const isTop3 = position <= 3;

                  return (
                    <TableRow 
                      key={player.id}
                      className={cn(
                        "cursor-pointer transition-colors relative",
                        position === 1 && "bg-gold/10 hover:bg-gold/20",
                        position === 2 && "bg-silver/10 hover:bg-silver/20",
                        position === 3 && "bg-bronze/10 hover:bg-bronze/20"
                      )}
                      onClick={() => navigate(`/players/${player.id}`)}
                      style={isTop3 ? {
                        borderLeft: `4px solid hsl(var(--${position === 1 ? 'gold' : position === 2 ? 'silver' : 'bronze'}))`
                      } : undefined}
                    >
                      {/* Position */}
                      <TableCell className="text-center font-bold">
                        <span className={cn(
                          position === 1 && "text-gold",
                          position === 2 && "text-silver",
                          position === 3 && "text-bronze"
                        )}>
                          {position}
                        </span>
                      </TableCell>

                      {/* Player Name */}
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold">
                            {player.profile?.display_name || 'Jogador'}
                          </span>
                          <span className="text-xs text-primary">
                            #{position} Atual
                          </span>
                        </div>
                      </TableCell>

                      {/* Rating */}
                      <TableCell className="text-center">
                        <span className="inline-flex items-center justify-center min-w-[60px] px-3 py-1 rounded-full bg-primary/10 text-primary font-bold text-sm">
                          {player.current_rating}
                        </span>
                      </TableCell>

                      {/* 7d Change */}
                      <TableCell className="text-center">
                        {getRatingChangeDisplay(ratingChange)}
                      </TableCell>

                      {/* W-L-D */}
                      <TableCell className="text-center text-sm text-muted-foreground">
                        {stats.wins}–{stats.losses}–{stats.draws}
                      </TableCell>

                      {/* Games */}
                      <TableCell className="text-center text-muted-foreground">
                        {stats.games}
                      </TableCell>

                      {/* Last Match */}
                      <TableCell className="text-right text-muted-foreground">
                        {formatLastMatch(lastMatch)}
                      </TableCell>
                    </TableRow>
                  );
                })}

                {filteredPlayers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Nenhum jogador encontrado
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </div>
  );
}
