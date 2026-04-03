import { useState, useMemo } from 'react';
import { Trophy, Search } from 'lucide-react';
import { useCompetitionPlayers } from '@/hooks/useCompetitionPlayers';
import { useNewMatches } from '@/hooks/useNewMatches';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionMembers } from '@/hooks/useCompetitionMembers';
import { useLeaderStreak } from '@/hooks/useLeaderStreak';
import { getTotalInactivityPenalty } from '@/lib/inactivity';
import { useInactivityReversals } from '@/hooks/useInactivityReversals';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Link, useNavigate } from 'react-router-dom';
import { PlayerRankCard } from '@/components/ranking/PlayerRankCard';

export default function Leaderboard() {
  const { currentCompetition } = useCompetition();
  const { isAdmin } = useCompetitionMembers();
  const { players, loading: playersLoading } = useCompetitionPlayers();
  const { matches, getPlayerStats } = useNewMatches();
  const { leaderStreak } = useLeaderStreak();
  const { getPlayerReversalCount } = useInactivityReversals();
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

  // Inactivity penalty using fixed 15-day windows from 01/03/2026 (minus reversals)
  const playerInactivityPenalty = useMemo(() => {
    const penalties: Record<string, number> = {};
    for (const player of players) {
      const playerMatches = matches.filter(
        m => m.player_a_id === player.id || m.player_b_id === player.id
      );
      const totalPenalty = getTotalInactivityPenalty(
        new Date(player.created_at),
        playerMatches
      );
      const reversalCount = getPlayerReversalCount(player.id);
      const reversedPoints = reversalCount * 20;
      penalties[player.id] = Math.max(0, totalPenalty - reversedPoints);
    }
    return penalties;
  }, [players, matches, getPlayerReversalCount]);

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
    return [...players]
      .filter(p => p.is_active !== false)
      .sort((a, b) => getEffectiveRating(b) - getEffectiveRating(a));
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
        <h2 className="text-2xl font-bold mb-2">Nenhuma competicao</h2>
        <p className="text-muted-foreground mb-4">
          Crie uma competicao nas configuracoes para comecar
        </p>
        <Link to="/settings">
          <button className="px-6 py-3 rounded-xl gradient-primary font-semibold glow-primary">
            Criar Competicao
          </button>
        </Link>
      </div>
    );
  }

  if (playersLoading) {
    return (
      <div className="space-y-4 pt-4">
        <div className="h-8 w-32 bg-muted animate-pulse rounded" />
        <div className="h-10 w-full bg-muted animate-pulse rounded" />
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-16 w-full bg-muted animate-pulse rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pt-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Ranking</h1>
        <p className="text-sm text-muted-foreground">
          {players.filter(p => p.is_active !== false).length} jogadores
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar jogadores..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Player Cards */}
      <div className="space-y-2">
        {filteredPlayers.map((player) => {
          const position = sortedPlayers.indexOf(player) + 1;
          const stats = getPlayerStats(player.id);
          const ratingChange = playerRatingChanges[player.id] || 0;
          const effectiveRating = getEffectiveRating(player);
          const winRate = stats.games > 0 ? Math.round((stats.wins / stats.games) * 100) : 0;

          return (
            <PlayerRankCard
              key={player.id}
              position={position}
              name={player.profile?.display_name || 'Jogador'}
              rating={effectiveRating}
              ratingChange={ratingChange}
              wins={stats.wins}
              losses={stats.losses}
              winRate={winRate}
              onClick={() => navigate(`/players/${player.id}`)}
            />
          );
        })}
      </div>

      {/* Empty state */}
      {filteredPlayers.length === 0 && players.length > 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>Nenhum jogador encontrado</p>
        </div>
      )}

      {/* Stats footer */}
      {filteredPlayers.length > 0 && (
        <div className="flex flex-wrap gap-4 justify-center text-sm text-muted-foreground">
          <span>
            Rating medio: <strong className="text-foreground">
              {Math.round(players.filter(p => p.is_active !== false).reduce((acc, p) => acc + getEffectiveRating(p), 0) / players.filter(p => p.is_active !== false).length)}
            </strong>
          </span>
          <span>|</span>
          <span>
            Total de partidas: <strong className="text-foreground">{matches.length}</strong>
          </span>
        </div>
      )}
    </div>
  );
}
