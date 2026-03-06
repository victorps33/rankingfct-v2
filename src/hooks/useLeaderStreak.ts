import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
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

export function useLeaderStreak() {
  const { currentCompetition } = useCompetition();
  const { players } = useCompetitionPlayers();
  const { matches } = useNewMatches();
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
      if (!players || players.length === 0) {
        setLoading(false);
        return;
      }

      // Calculate effective ratings (with inactivity penalties)
      const playersWithEffective = players.map(p => {
        const playerMatches = matches.filter(
          m => m.player_a_id === p.id || m.player_b_id === p.id
        );
        const penalty = getTotalInactivityPenalty(new Date(p.created_at), playerMatches);
        return {
          ...p,
          effectiveRating: p.current_rating - penalty,
        };
      }).sort((a, b) => b.effectiveRating - a.effectiveRating);

      // 2. Get all snapshots ordered by date
      const { data: snapshots, error: snapError } = await supabase
        .from('rating_snapshots')
        .select('snapshot_date, player_id, rating')
        .eq('competition_id', currentCompetition.id)
        .order('snapshot_date', { ascending: true });

      if (snapError) throw snapError;

      // Competition start date (hardcoded as per user request)
      const competitionStart = new Date('2025-11-29T00:00:00');
      const now = new Date();

      // Build name map
      const nameMap: Record<string, string> = {};
      for (const p of playersWithEffective) {
        nameMap[p.id] = p.profile?.display_name || 'Jogador';
      }

      // Current leader by effective rating
      const currentLeaderId = playersWithEffective[0].id;

      // 3. Build timeline of leaders from snapshots
      // Group snapshots by date, find #1 at each snapshot
      const snapshotsByDate = new Map<string, { player_id: string; rating: number }[]>();
      for (const snap of (snapshots || [])) {
        if (!snapshotsByDate.has(snap.snapshot_date)) {
          snapshotsByDate.set(snap.snapshot_date, []);
        }
        snapshotsByDate.get(snap.snapshot_date)!.push({
          player_id: snap.player_id,
          rating: snap.rating,
        });
      }

      const sortedDates = Array.from(snapshotsByDate.keys()).sort(
        (a, b) => new Date(a).getTime() - new Date(b).getTime()
      );

      // Build leader timeline: [{playerId, from, to}]
      interface LeaderPeriod {
        playerId: string;
        from: Date;
        to: Date | null; // null = still current
      }

      const periods: LeaderPeriod[] = [];

      // Determine leader at each checkpoint (snapshots + current)
      const checkpoints: { date: Date; leaderId: string }[] = [];

      for (const dateStr of sortedDates) {
        const playersAtDate = snapshotsByDate.get(dateStr)!;
        const leader = playersAtDate.reduce((max, p) =>
          p.rating > max.rating ? p : max
        );
        checkpoints.push({ date: new Date(dateStr), leaderId: leader.player_id });
      }

      // Add current state as final checkpoint
      checkpoints.push({ date: now, leaderId: currentLeaderId });

      // Build periods from checkpoints
      let prevLeader: string | null = null;
      let periodStart = competitionStart;

      for (const cp of checkpoints) {
        if (prevLeader === null) {
          // First checkpoint — leader from competition start to this point
          prevLeader = cp.leaderId;
          periodStart = competitionStart;
        } else if (cp.leaderId !== prevLeader) {
          // Leader changed — close previous period
          periods.push({ playerId: prevLeader, from: periodStart, to: cp.date });
          prevLeader = cp.leaderId;
          periodStart = cp.date;
        }
      }

      // Close the final period (current leader, still active)
      if (prevLeader) {
        periods.push({ playerId: prevLeader, from: periodStart, to: null });
      }

      // 4. Calculate total weeks per player
      const playerWeeks: Record<string, number> = {};
      for (const period of periods) {
        const end = period.to || now;
        const diffMs = end.getTime() - period.from.getTime();
        const weeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
        playerWeeks[period.playerId] = (playerWeeks[period.playerId] || 0) + weeks;
      }

      // 5. Build history sorted by total weeks desc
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
