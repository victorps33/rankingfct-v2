import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompetition } from '@/contexts/CompetitionContext';
import { toast } from 'sonner';

export interface RatingSnapshot {
  player_id: string;
  profile_id: string;
  display_name: string;
  rating: number;
  rank_position: number;
}

export interface SnapshotDate {
  snapshot_date: string;
  player_count: number;
}

export function useRatingSnapshots() {
  const { currentCompetition } = useCompetition();
  const [loading, setLoading] = useState(false);

  const takeSnapshot = useCallback(async (date?: Date): Promise<number | null> => {
    if (!currentCompetition) {
      toast.error('Nenhuma competição selecionada');
      return null;
    }

    setLoading(true);
    try {
      const snapshotDate = date 
        ? date.toISOString().split('T')[0] 
        : new Date().toISOString().split('T')[0];

      const { data, error } = await supabase.rpc('take_rating_snapshot', {
        _competition_id: currentCompetition.id,
        _snapshot_date: snapshotDate,
      });

      if (error) throw error;

      toast.success(`Snapshot salvo! ${data} jogadores registrados.`);
      return data as number;
    } catch (error: any) {
      toast.error('Erro ao salvar snapshot: ' + error.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [currentCompetition]);

  const getSnapshotDates = useCallback(async (): Promise<SnapshotDate[]> => {
    if (!currentCompetition) return [];

    try {
      const { data, error } = await supabase
        .from('rating_snapshots')
        .select('snapshot_date')
        .eq('competition_id', currentCompetition.id)
        .order('snapshot_date', { ascending: false });

      if (error) throw error;

      // Group by date and count
      const dateMap = new Map<string, number>();
      for (const row of data || []) {
        const date = row.snapshot_date;
        dateMap.set(date, (dateMap.get(date) || 0) + 1);
      }

      return Array.from(dateMap.entries()).map(([date, count]) => ({
        snapshot_date: date,
        player_count: count,
      }));
    } catch (error) {
      console.error('Error fetching snapshot dates:', error);
      return [];
    }
  }, [currentCompetition]);

  const getRankingAtDate = useCallback(async (date: string): Promise<RatingSnapshot[]> => {
    if (!currentCompetition) return [];

    try {
      const { data, error } = await supabase.rpc('get_ranking_at_date', {
        _competition_id: currentCompetition.id,
        _target_date: date,
      });

      if (error) throw error;

      return (data || []) as RatingSnapshot[];
    } catch (error) {
      console.error('Error fetching ranking at date:', error);
      return [];
    }
  }, [currentCompetition]);

  const compareRankings = useCallback(async (
    date1: string, 
    date2: string
  ): Promise<{ 
    date1Ranking: RatingSnapshot[]; 
    date2Ranking: RatingSnapshot[];
    changes: Array<{
      display_name: string;
      rating1: number;
      rating2: number;
      position1: number;
      position2: number;
      ratingDiff: number;
      positionDiff: number;
    }>;
  }> => {
    const [ranking1, ranking2] = await Promise.all([
      getRankingAtDate(date1),
      getRankingAtDate(date2),
    ]);

    const changes = ranking2.map(player2 => {
      const player1 = ranking1.find(p => p.player_id === player2.player_id);
      return {
        display_name: player2.display_name,
        rating1: player1?.rating ?? 0,
        rating2: player2.rating,
        position1: player1?.rank_position ?? 0,
        position2: player2.rank_position,
        ratingDiff: player2.rating - (player1?.rating ?? player2.rating),
        positionDiff: (player1?.rank_position ?? player2.rank_position) - player2.rank_position,
      };
    });

    return { date1Ranking: ranking1, date2Ranking: ranking2, changes };
  }, [getRankingAtDate]);

  return {
    loading,
    takeSnapshot,
    getSnapshotDates,
    getRankingAtDate,
    compareRankings,
  };
}
