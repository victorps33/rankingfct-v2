import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompetition } from '@/contexts/CompetitionContext';

export interface InactivityReversal {
  id: string;
  competition_id: string;
  player_id: string;
  window_start: string;
  window_end: string;
  created_at: string;
}

export function useInactivityReversals() {
  const { currentCompetition } = useCompetition();
  const [reversals, setReversals] = useState<InactivityReversal[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchReversals = async () => {
    if (!currentCompetition) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('inactivity_reversals' as any)
      .select('*')
      .eq('competition_id', currentCompetition.id);

    if (!error && data) {
      setReversals(data as unknown as InactivityReversal[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchReversals();
  }, [currentCompetition?.id]);

  const getPlayerReversals = (playerId: string) =>
    reversals.filter(r => r.player_id === playerId);

  const getPlayerReversalCount = (playerId: string) =>
    getPlayerReversals(playerId).length;

  const addReversal = async (playerId: string, windowStart: Date, windowEnd: Date) => {
    if (!currentCompetition) return false;
    const { error } = await supabase
      .from('inactivity_reversals' as any)
      .insert({
        competition_id: currentCompetition.id,
        player_id: playerId,
        window_start: windowStart.toISOString(),
        window_end: windowEnd.toISOString(),
      } as any);

    if (!error) {
      await fetchReversals();
      return true;
    }
    return false;
  };

  const removeReversal = async (reversalId: string) => {
    const { error } = await supabase
      .from('inactivity_reversals' as any)
      .delete()
      .eq('id', reversalId);

    if (!error) {
      await fetchReversals();
      return true;
    }
    return false;
  };

  return {
    reversals,
    loading,
    getPlayerReversals,
    getPlayerReversalCount,
    addReversal,
    removeReversal,
    refetch: fetchReversals,
  };
}
