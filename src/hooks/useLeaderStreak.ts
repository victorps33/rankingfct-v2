import { useState, useEffect, useCallback, useMemo } from 'react';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionPlayers } from './useCompetitionPlayers';
import { useNewMatches } from './useNewMatches';
import { getTotalInactivityPenalty } from '@/lib/inactivity';

export interface LeaderStreak {
  playerId: string;
  weeksAsLeader: number;
}

export interface LeaderHistory {
  playerId: string;
  playerName: string;
  totalWeeks: number;
  isCurrent: boolean;
}

interface LeaderPeriod {
  playerId: string;
  from: Date;
  to: Date | null;
}

export function useLeaderStreak() {
  const { currentCompetition } = useCompetition();
  const { players } = useCompetitionPlayers();
  const { matches } = useNewMatches();
  const [leaderStreak, setLeaderStreak] = useState<LeaderStreak | null>(null);
  const [leaderHistory, setLeaderHistory] = useState<LeaderHistory[]>([]);
  const [loading, setLoading] = useState(true);

  const calculateLeaderStreak = useCallback(() => {
    if (!currentCompetition || !players || players.length === 0) {
      setLeaderStreak(null);
      setLeaderHistory([]);
      setLoading(false);
      return;
    }

    try {
      const competitionStart = new Date('2025-11-29T00:00:00');
      const now = new Date();

      // Build name map
      const nameMap: Record<string, string> = {};
      for (const p of players) {
        nameMap[p.id] = p.profile?.display_name || 'Jogador';
      }

      // Replay all non-legacy matches chronologically to reconstruct ratings
      const nonLegacyMatches = matches
        .filter(m => !m.is_legacy)
        .sort((a, b) => new Date(a.played_at).getTime() - new Date(b.played_at).getTime());

      // Initialize ratings from initial_rating
      const ratings: Record<string, number> = {};
      for (const p of players) {
        ratings[p.id] = p.initial_rating;
      }

      // Build checkpoints: after each match, who is #1?
      const getLeaderId = (): string => {
        let maxRating = -Infinity;
        let leaderId = '';
        for (const id of Object.keys(ratings)) {
          if (ratings[id] > maxRating) {
            maxRating = ratings[id];
            leaderId = id;
          }
        }
        return leaderId;
      };

      // Initial leader (before any non-legacy match)
      const periods: LeaderPeriod[] = [];
      let prevLeader = getLeaderId();
      let periodStart = competitionStart;

      for (const match of nonLegacyMatches) {
        // Apply match result
        ratings[match.player_a_id] = match.rating_after_a;
        ratings[match.player_b_id] = match.rating_after_b;

        const newLeader = getLeaderId();
        if (newLeader !== prevLeader) {
          periods.push({ playerId: prevLeader, from: periodStart, to: new Date(match.played_at) });
          prevLeader = newLeader;
          periodStart = new Date(match.played_at);
        }
      }

      // Now determine current leader considering inactivity penalties
      const playersWithEffective = players.map(p => {
        const playerMatches = matches.filter(
          m => m.player_a_id === p.id || m.player_b_id === p.id
        );
        const penalty = getTotalInactivityPenalty(new Date(p.created_at), playerMatches);
        return { id: p.id, effectiveRating: p.current_rating - penalty };
      }).sort((a, b) => b.effectiveRating - a.effectiveRating);

      const currentLeaderId = playersWithEffective[0].id;

      // If leadership changed due to inactivity penalties (not captured by matches)
      if (currentLeaderId !== prevLeader) {
        // Close previous period at "now" since we can't pinpoint the exact moment
        periods.push({ playerId: prevLeader, from: periodStart, to: now });
        periods.push({ playerId: currentLeaderId, from: now, to: null });
      } else {
        periods.push({ playerId: prevLeader, from: periodStart, to: null });
      }

      // Calculate total weeks per player
      const playerWeeks: Record<string, number> = {};
      for (const period of periods) {
        const end = period.to || now;
        const diffMs = end.getTime() - period.from.getTime();
        const weeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
        playerWeeks[period.playerId] = (playerWeeks[period.playerId] || 0) + weeks;
      }

      // Build history sorted by total weeks desc
      const history: LeaderHistory[] = Object.entries(playerWeeks)
        .map(([playerId, totalWeeks]) => ({
          playerId,
          playerName: nameMap[playerId] || 'Jogador',
          totalWeeks,
          isCurrent: playerId === currentLeaderId,
        }))
        .sort((a, b) => b.totalWeeks - a.totalWeeks);

      // Include current leader even if 0 weeks
      if (!history.find(h => h.playerId === currentLeaderId)) {
        history.push({
          playerId: currentLeaderId,
          playerName: nameMap[currentLeaderId] || 'Jogador',
          totalWeeks: 0,
          isCurrent: true,
        });
      }

      setLeaderHistory(history);

      // Current leader consecutive streak
      const lastPeriod = periods[periods.length - 1];
      if (lastPeriod && lastPeriod.playerId === currentLeaderId) {
        const consecutiveWeeks = Math.floor(
          (now.getTime() - lastPeriod.from.getTime()) / (7 * 24 * 60 * 60 * 1000)
        );
        setLeaderStreak({ playerId: currentLeaderId, weeksAsLeader: consecutiveWeeks });
      } else {
        setLeaderStreak(null);
      }
    } catch (error) {
      console.error('Error calculating leader streak:', error);
    } finally {
      setLoading(false);
    }
  }, [currentCompetition, players, matches]);

  useEffect(() => {
    calculateLeaderStreak();
  }, [calculateLeaderStreak]);

  return { leaderStreak, leaderHistory, loading, refetch: calculateLeaderStreak };
}
