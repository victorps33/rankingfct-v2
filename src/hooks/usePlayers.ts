import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompetition } from '@/contexts/CompetitionContext';
import { toast } from 'sonner';

export interface Player {
  id: string;
  competition_id: string;
  name: string;
  nickname: string | null;
  current_rating: number;
  created_at: string;
}

export interface PlayerStats {
  wins: number;
  losses: number;
  draws: number;
  games: number;
}

export function usePlayers() {
  const { currentCompetition } = useCompetition();
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPlayers = useCallback(async () => {
    if (!currentCompetition) {
      setPlayers([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('players')
        .select('*')
        .eq('competition_id', currentCompetition.id)
        .order('current_rating', { ascending: false });

      if (error) throw error;

      setPlayers(data as Player[]);
    } catch (error) {
      console.error('Error fetching players:', error);
    } finally {
      setLoading(false);
    }
  }, [currentCompetition]);

  useEffect(() => {
    fetchPlayers();
  }, [fetchPlayers]);

  const createPlayer = async (name: string, nickname?: string): Promise<Player | null> => {
    if (!currentCompetition) return null;

    try {
      const { data, error } = await supabase
        .from('players')
        .insert({
          competition_id: currentCompetition.id,
          name,
          nickname: nickname || null,
          current_rating: currentCompetition.initial_rating,
        })
        .select()
        .single();

      if (error) throw error;

      const newPlayer = data as Player;
      setPlayers(prev => [...prev, newPlayer].sort((a, b) => b.current_rating - a.current_rating));
      toast.success('Jogador adicionado!');
      return newPlayer;
    } catch (error: any) {
      toast.error('Erro ao adicionar jogador: ' + error.message);
      return null;
    }
  };

  const updatePlayer = async (id: string, updates: Partial<Player>) => {
    try {
      const { error } = await supabase
        .from('players')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      setPlayers(prev =>
        prev.map(p => (p.id === id ? { ...p, ...updates } : p))
          .sort((a, b) => b.current_rating - a.current_rating)
      );

      toast.success('Jogador atualizado!');
    } catch (error: any) {
      toast.error('Erro ao atualizar: ' + error.message);
    }
  };

  const deletePlayer = async (id: string) => {
    try {
      const { error } = await supabase
        .from('players')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setPlayers(prev => prev.filter(p => p.id !== id));
      toast.success('Jogador removido!');
    } catch (error: any) {
      toast.error('Erro ao remover: ' + error.message);
    }
  };

  const updatePlayerRating = async (id: string, newRating: number) => {
    try {
      const { error } = await supabase
        .from('players')
        .update({ current_rating: newRating })
        .eq('id', id);

      if (error) throw error;

      setPlayers(prev =>
        prev.map(p => (p.id === id ? { ...p, current_rating: newRating } : p))
          .sort((a, b) => b.current_rating - a.current_rating)
      );
    } catch (error: any) {
      console.error('Error updating rating:', error);
    }
  };

  return {
    players,
    loading,
    createPlayer,
    updatePlayer,
    deletePlayer,
    updatePlayerRating,
    refreshPlayers: fetchPlayers,
  };
}
