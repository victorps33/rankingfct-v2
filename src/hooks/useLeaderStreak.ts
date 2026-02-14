import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompetition } from '@/contexts/CompetitionContext';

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

export function useLeaderStreak() {
  const { currentCompetition } = useCompetition();
  const [leaderStreak, setLeaderStreak] = useState<LeaderStreak | null>(null);
  const [leaderHistory, setLeaderHistory] = useState<LeaderHistory[]>([]);
  const [loading, setLoading] = useState(true);

  const calculateLeaderStreak = useCallback(async () => {
    if (!currentCompetition) {
      setLeaderStreak(null);
      setLeaderHistory([]);
      setLoading(false);
      return;
    }

    try {
      // Get all players with profiles
      const { data: allPlayers, error: playersError } = await supabase
        .from('competition_players')
        .select('id, initial_rating, current_rating, profile:global_profiles(display_name)')
        .eq('competition_id', currentCompetition.id);

      if (playersError) throw playersError;
      if (!allPlayers || allPlayers.length === 0) {
        setLoading(false);
        return;
      }

      // Get all non-legacy matches in chronological order
      const { data: allMatches, error: matchesError } = await supabase
        .from('matches')
        .select('played_at, player_a_id, player_b_id, rating_after_a, rating_after_b')
        .eq('competition_id', currentCompetition.id)
        .eq('is_legacy', false)
        .order('played_at', { ascending: true });

      if (matchesError) throw matchesError;

      // Competition start: Nov 29, 2025 as specified by user
      const competitionStart = new Date('2025-11-29T00:00:00');
      const now = new Date();

      // Build a timeline of leader changes
      // Initialize ratings
      const ratings: Record<string, number> = {};
      for (const p of allPlayers) {
        ratings[p.id] = p.initial_rating;
      }

      // Track leader periods: array of { playerId, startDate }
      interface LeaderPeriod {
        playerId: string;
        startDate: Date;
        endDate: Date | null; // null = still current
      }

      const getLeader = (r: Record<string, number>): string | null => {
        let maxId: string | null = null;
        let maxRating = -Infinity;
        for (const [id, rating] of Object.entries(r)) {
          if (rating > maxRating) {
            maxRating = rating;
            maxId = id;
          }
        }
        return maxId;
      };

      const periods: LeaderPeriod[] = [];
      let currentLeader: string | null = null;

      // Don't assign a leader before any match — all ratings are equal initially.
      // Start tracking only after the first match creates a rating difference.

      // Replay matches
      for (const match of allMatches || []) {
        ratings[match.player_a_id] = match.rating_after_a;
        ratings[match.player_b_id] = match.rating_after_b;

        const newLeader = getLeader(ratings);
        if (newLeader && newLeader !== currentLeader) {
          // Close previous period
          if (periods.length > 0) {
            periods[periods.length - 1].endDate = new Date(match.played_at);
          }
          // Open new period — for the very first leader, start from competitionStart
          const startDate = periods.length === 0 ? competitionStart : new Date(match.played_at);
          periods.push({ playerId: newLeader, startDate, endDate: null });
          currentLeader = newLeader;
        }
      }

      // Calculate total weeks per player
      const playerWeeks: Record<string, number> = {};
      for (const period of periods) {
        const end = period.endDate || now;
        const diffMs = end.getTime() - period.startDate.getTime();
        const weeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
        playerWeeks[period.playerId] = (playerWeeks[period.playerId] || 0) + weeks;
      }

      // Build player name map
      const nameMap: Record<string, string> = {};
      for (const p of allPlayers) {
        const profile = p.profile as any;
        nameMap[p.id] = profile?.display_name || 'Jogador';
      }

      // Current leader
      const actualCurrentLeader = currentLeader;

      // Build history sorted by total weeks desc
      const history: LeaderHistory[] = Object.entries(playerWeeks)
        .filter(([, weeks]) => weeks > 0 || actualCurrentLeader !== null)
        .map(([playerId, totalWeeks]) => ({
          playerId,
          playerName: nameMap[playerId] || 'Jogador',
          totalWeeks,
          isCurrent: playerId === actualCurrentLeader,
        }))
        .sort((a, b) => b.totalWeeks - a.totalWeeks);

      // Include current leader even if 0 weeks (just took over)
      if (actualCurrentLeader && !history.find(h => h.playerId === actualCurrentLeader)) {
        history.push({
          playerId: actualCurrentLeader,
          playerName: nameMap[actualCurrentLeader] || 'Jogador',
          totalWeeks: 0,
          isCurrent: true,
        });
      }

      setLeaderHistory(history);

      // Current leader streak (consecutive from now)
      if (actualCurrentLeader && periods.length > 0) {
        const lastPeriod = periods[periods.length - 1];
        const consecutiveWeeks = Math.floor(
          (now.getTime() - lastPeriod.startDate.getTime()) / (7 * 24 * 60 * 60 * 1000)
        );
        setLeaderStreak({ playerId: actualCurrentLeader, weeksAsLeader: consecutiveWeeks });
      }
    } catch (error) {
      console.error('Error calculating leader streak:', error);
    } finally {
      setLoading(false);
    }
  }, [currentCompetition]);

  useEffect(() => {
    calculateLeaderStreak();
  }, [calculateLeaderStreak]);

  return { leaderStreak, leaderHistory, loading, refetch: calculateLeaderStreak };
}
