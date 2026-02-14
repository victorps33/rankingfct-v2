import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompetition } from '@/contexts/CompetitionContext';

interface LeaderStreak {
  playerId: string;
  weeksAsLeader: number;
}

export function useLeaderStreak() {
  const { currentCompetition } = useCompetition();
  const [leaderStreak, setLeaderStreak] = useState<LeaderStreak | null>(null);
  const [loading, setLoading] = useState(true);

  const calculateLeaderStreak = useCallback(async () => {
    if (!currentCompetition) {
      setLeaderStreak(null);
      setLoading(false);
      return;
    }

    try {
      // 1. Determine the CURRENT leader by current_rating
      const { data: topPlayers, error: topError } = await supabase
        .from('competition_players')
        .select('id, current_rating')
        .eq('competition_id', currentCompetition.id)
        .order('current_rating', { ascending: false })
        .limit(1);

      if (topError) throw topError;
      if (!topPlayers || topPlayers.length === 0) {
        setLoading(false);
        return;
      }

      const currentLeaderId = topPlayers[0].id;

      // 2. Get first match date as competition start reference
      const { data: firstMatchData } = await supabase
        .from('matches')
        .select('played_at')
        .eq('competition_id', currentCompetition.id)
        .order('played_at', { ascending: true })
        .limit(1);

      const competitionStart = firstMatchData && firstMatchData.length > 0
        ? new Date(firstMatchData[0].played_at)
        : new Date(currentCompetition.created_at);

      // 3. Check snapshots to find when current leader took #1
      const { data: snapshots, error: snapError } = await supabase
        .from('rating_snapshots')
        .select('snapshot_date, player_id, rating')
        .eq('competition_id', currentCompetition.id)
        .order('snapshot_date', { ascending: false });

      if (snapError) throw snapError;

      const now = new Date();

      if (!snapshots || snapshots.length === 0) {
        // No snapshots — assume current leader has been leading since start
        const weeksSinceStart = Math.floor(
          (now.getTime() - competitionStart.getTime()) / (7 * 24 * 60 * 60 * 1000)
        );
        setLeaderStreak({ playerId: currentLeaderId, weeksAsLeader: weeksSinceStart });
        setLoading(false);
        return;
      }

      // Group snapshots by date
      const snapshotsByDate = new Map<string, { player_id: string; rating: number }[]>();
      for (const snap of snapshots) {
        if (!snapshotsByDate.has(snap.snapshot_date)) {
          snapshotsByDate.set(snap.snapshot_date, []);
        }
        snapshotsByDate.get(snap.snapshot_date)!.push({
          player_id: snap.player_id,
          rating: snap.rating,
        });
      }

      // Sort dates descending
      const sortedDates = Array.from(snapshotsByDate.keys()).sort(
        (a, b) => new Date(b).getTime() - new Date(a).getTime()
      );

      // 4. Count consecutive snapshots where currentLeader was #1
      let consecutiveWeeks = 0;

      for (const date of sortedDates) {
        const playersAtDate = snapshotsByDate.get(date)!;
        const leaderAtDate = playersAtDate.reduce((max, p) =>
          p.rating > max.rating ? p : max
        );

        if (leaderAtDate.player_id === currentLeaderId) {
          consecutiveWeeks++;
        } else {
          break;
        }
      }

      // 5. If no snapshots show current leader as #1, they took over after last snapshot
      // Calculate weeks since the last snapshot date
      if (consecutiveWeeks === 0) {
        const lastSnapshotDate = new Date(sortedDates[0]);
        const weeksSinceLastSnapshot = Math.floor(
          (now.getTime() - lastSnapshotDate.getTime()) / (7 * 24 * 60 * 60 * 1000)
        );
        setLeaderStreak({ playerId: currentLeaderId, weeksAsLeader: weeksSinceLastSnapshot });
      } else {
        // Leader was #1 in snapshots — count from earliest consecutive snapshot
        const earliestConsecutiveDate = new Date(sortedDates[consecutiveWeeks - 1]);
        const weeksSinceEarliest = Math.floor(
          (now.getTime() - earliestConsecutiveDate.getTime()) / (7 * 24 * 60 * 60 * 1000)
        );
        // Use the larger value: snapshot-based weeks or weeks since earliest date
        setLeaderStreak({
          playerId: currentLeaderId,
          weeksAsLeader: Math.max(consecutiveWeeks, weeksSinceEarliest),
        });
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

  return { leaderStreak, loading, refetch: calculateLeaderStreak };
}
