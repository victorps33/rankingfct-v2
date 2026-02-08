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
      // Get all snapshot dates ordered by date descending
      const { data: snapshots, error } = await supabase
        .from('rating_snapshots')
        .select('snapshot_date, player_id, rating')
        .eq('competition_id', currentCompetition.id)
        .order('snapshot_date', { ascending: false });

      if (error) throw error;

      // Calculate weeks since first match (true competition start)
      const { data: firstMatchData } = await supabase
        .from('matches')
        .select('played_at')
        .eq('competition_id', currentCompetition.id)
        .order('played_at', { ascending: true })
        .limit(1);

      const competitionStart = firstMatchData && firstMatchData.length > 0
        ? new Date(firstMatchData[0].played_at)
        : new Date(currentCompetition.created_at);
      const now = new Date();
      const weeksSinceStart = Math.floor(
        (now.getTime() - competitionStart.getTime()) / (7 * 24 * 60 * 60 * 1000)
      );

      if (!snapshots || snapshots.length === 0) {
        // No snapshots — use weeks since competition creation
        const { data: players } = await supabase
          .from('competition_players')
          .select('id, current_rating')
          .eq('competition_id', currentCompetition.id)
          .order('current_rating', { ascending: false })
          .limit(1);

        if (players && players.length > 0) {
          setLeaderStreak({
            playerId: players[0].id,
            weeksAsLeader: weeksSinceStart,
          });
        }
        setLoading(false);
        return;
      }

      // Group snapshots by date
      const snapshotsByDate = new Map<string, { player_id: string; rating: number }[]>();
      for (const snap of snapshots) {
        const dateStr = snap.snapshot_date;
        if (!snapshotsByDate.has(dateStr)) {
          snapshotsByDate.set(dateStr, []);
        }
        snapshotsByDate.get(dateStr)!.push({
          player_id: snap.player_id,
          rating: snap.rating,
        });
      }

      // Sort dates descending
      const sortedDates = Array.from(snapshotsByDate.keys()).sort((a, b) => 
        new Date(b).getTime() - new Date(a).getTime()
      );

      if (sortedDates.length === 0) {
        setLoading(false);
        return;
      }

      // Get current leader (highest rating in most recent snapshot)
      const mostRecentSnapshot = snapshotsByDate.get(sortedDates[0])!;
      const currentLeader = mostRecentSnapshot.reduce((max, p) => 
        p.rating > max.rating ? p : max
      );

      // Count consecutive weeks as leader
      let weeksAsLeader = 0;
      
      for (const date of sortedDates) {
        const playersAtDate = snapshotsByDate.get(date)!;
        const leaderAtDate = playersAtDate.reduce((max, p) => 
          p.rating > max.rating ? p : max
        );

        if (leaderAtDate.player_id === currentLeader.player_id) {
          weeksAsLeader++;
        } else {
          // Leadership streak broken
          break;
        }
      }

      // If snapshots don't cover full history, use weeks since competition start
      if (weeksAsLeader < 2) {
        weeksAsLeader = weeksSinceStart;
      }

      setLeaderStreak({
        playerId: currentLeader.player_id,
        weeksAsLeader,
      });
    } catch (error) {
      console.error('Error calculating leader streak:', error);
      // Fallback to current leader with dynamic weeks
      const { data: firstMatchData } = await supabase
        .from('matches')
        .select('played_at')
        .eq('competition_id', currentCompetition.id)
        .order('played_at', { ascending: true })
        .limit(1);
      const competitionStart = firstMatchData && firstMatchData.length > 0
        ? new Date(firstMatchData[0].played_at)
        : new Date(currentCompetition.created_at);
      const now = new Date();
      const weeksSinceStart = Math.floor(
        (now.getTime() - competitionStart.getTime()) / (7 * 24 * 60 * 60 * 1000)
      );
      const { data: players } = await supabase
        .from('competition_players')
        .select('id, current_rating')
        .eq('competition_id', currentCompetition.id)
        .order('current_rating', { ascending: false })
        .limit(1);

      if (players && players.length > 0) {
        setLeaderStreak({
          playerId: players[0].id,
          weeksAsLeader: weeksSinceStart,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [currentCompetition]);

  useEffect(() => {
    calculateLeaderStreak();
  }, [calculateLeaderStreak]);

  return { leaderStreak, loading, refetch: calculateLeaderStreak };
}
