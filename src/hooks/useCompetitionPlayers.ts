import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompetition } from '@/contexts/CompetitionContext';
import { toast } from 'sonner';

export interface GlobalProfile {
  id: string;
  user_id: string | null;
  display_name: string;
  created_at: string;
}

export interface CompetitionPlayer {
  id: string;
  competition_id: string;
  profile_id: string;
  initial_rating: number;
  current_rating: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  profile?: GlobalProfile;
}

export interface CompetitionPlayerWithProfile extends CompetitionPlayer {
  profile: GlobalProfile;
}

export function useCompetitionPlayers() {
  const { currentCompetition } = useCompetition();
  const [players, setPlayers] = useState<CompetitionPlayerWithProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPlayers = useCallback(async () => {
    if (!currentCompetition) {
      setPlayers([]);
      setLoading(false);
      return;
    }

    try {
      // Select only non-sensitive profile fields (exclude phone)
      const { data, error } = await supabase
        .from('competition_players')
        .select(`
          *,
          profile:global_profiles(id, user_id, display_name, created_at)
        `)
        .eq('competition_id', currentCompetition.id)
        .order('current_rating', { ascending: false });

      if (error) throw error;

      setPlayers(data as CompetitionPlayerWithProfile[]);
    } catch (error) {
      console.error('Error fetching competition players:', error);
    } finally {
      setLoading(false);
    }
  }, [currentCompetition]);

  useEffect(() => {
    fetchPlayers();
  }, [fetchPlayers]);

  const searchProfiles = async (query: string): Promise<GlobalProfile[]> => {
    if (!query.trim()) return [];

    // Escape ILIKE special characters to prevent pattern injection
    const escapedQuery = query.trim()
      .replace(/\\/g, '\\\\')  // Escape backslashes first
      .replace(/%/g, '\\%')    // Escape percent signs
      .replace(/_/g, '\\_');   // Escape underscores

    try {
      // Query the secure public view that excludes phone numbers
      // The view global_profiles_public provides database-level protection
      // We use type assertion since the view isn't in auto-generated types
      const { data, error } = await (supabase
        .from('global_profiles_public') as any)
        .select('id, user_id, display_name, created_at')
        .ilike('display_name', `%${escapedQuery}%`)
        .limit(10);

      if (error) throw error;
      
      const results = (data || []) as Array<{ id: string; user_id: string | null; display_name: string; created_at: string }>;
      return results.map(p => ({ 
        id: p.id,
        user_id: p.user_id,
        display_name: p.display_name,
        created_at: p.created_at,
      }));
    } catch (error) {
      console.error('Error searching profiles:', error);
      return [];
    }
  };

  const createProfile = async (displayName: string): Promise<GlobalProfile | null> => {
    const name = displayName.trim();
    if (!name) {
      toast.error('Nome inválido');
      return null;
    }

    try {
      // IMPORTANT:
      // - When an admin creates a new "player profile" (not necessarily a registered user),
      //   we must NOT tie it to the current authenticated user.
      // - Otherwise, the unique constraint (global_profiles_user_id_key) would prevent creating
      //   more than one profile per user.
      const { data, error } = await supabase
        .from('global_profiles')
        .insert({ display_name: name, user_id: null })
        .select('id, user_id, display_name, created_at')
        .single();

      if (error) throw error;

      return data as GlobalProfile;
    } catch (error: any) {
      toast.error('Erro ao criar perfil: ' + (error?.message ?? 'Erro desconhecido'));
      return null;
    }
  };

  const addPlayerToCompetition = async (
    profileId: string,
    initialRating?: number
  ): Promise<CompetitionPlayerWithProfile | null> => {
    if (!currentCompetition) return null;

    const rating = initialRating ?? currentCompetition.initial_rating;

    try {
      const { data, error } = await supabase
        .from('competition_players')
        .insert({
          competition_id: currentCompetition.id,
          profile_id: profileId,
          initial_rating: rating,
          current_rating: rating,
        })
        .select(`
          *,
          profile:global_profiles(id, user_id, display_name, created_at)
        `)
        .single();

      if (error) {
        if (error.code === '23505') {
          toast.error('Jogador já está na competição!');
        } else {
          throw error;
        }
        return null;
      }

      const newPlayer = data as CompetitionPlayerWithProfile;
      setPlayers(prev => 
        [...prev, newPlayer].sort((a, b) => b.current_rating - a.current_rating)
      );
      toast.success('Jogador adicionado à competição!');
      return newPlayer;
    } catch (error: any) {
      toast.error('Erro ao adicionar jogador: ' + error.message);
      return null;
    }
  };

  const removePlayerFromCompetition = async (playerId: string) => {
    try {
      // Check if player has any matches first
      const { count, error: countError } = await supabase
        .from('matches')
        .select('id', { count: 'exact', head: true })
        .or(`player_a_id.eq.${playerId},player_b_id.eq.${playerId}`);

      if (countError) throw countError;

      if (count && count > 0) {
        toast.error(`Não é possível remover: jogador tem ${count} partida(s) registrada(s). Remova as partidas primeiro.`);
        return;
      }

      const { error } = await supabase
        .from('competition_players')
        .delete()
        .eq('id', playerId);

      if (error) throw error;

      setPlayers(prev => prev.filter(p => p.id !== playerId));
      toast.success('Jogador removido da competição!');
    } catch (error: any) {
      if (error.message?.includes('violates foreign key constraint')) {
        toast.error('Não é possível remover: jogador tem partidas registradas.');
      } else {
        toast.error('Erro ao remover jogador: ' + error.message);
      }
    }
  };

  const updatePlayerRating = async (playerId: string, newRating: number): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('competition_players')
        .update({ current_rating: newRating })
        .eq('id', playerId);

      if (error) throw error;

      setPlayers(prev =>
        prev.map(p => (p.id === playerId ? { ...p, current_rating: newRating } : p))
          .sort((a, b) => b.current_rating - a.current_rating)
      );
      return true;
    } catch (error: any) {
      console.error('Error updating rating:', error);
      toast.error('Erro ao atualizar rating: ' + error.message);
      return false;
    }
  };

  const togglePlayerActive = async (playerId: string, isActive: boolean): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('competition_players')
        .update({ is_active: isActive })
        .eq('id', playerId);

      if (error) throw error;

      setPlayers(prev =>
        prev.map(p => (p.id === playerId ? { ...p, is_active: isActive } : p))
          .sort((a, b) => b.current_rating - a.current_rating)
      );
      toast.success(isActive ? 'Jogador ativado!' : 'Jogador desativado!');
      return true;
    } catch (error: any) {
      toast.error('Erro ao atualizar status: ' + error.message);
      return false;
    }
  };

  const updateProfile = async (profileId: string, displayName: string): Promise<boolean> => {
    if (!currentCompetition) {
      toast.error('Nenhuma competição selecionada');
      return false;
    }

    try {
      // Use RPC function that allows admins to update any player's profile in their competition
      const { data, error } = await supabase.rpc('admin_update_profile_name', {
        _profile_id: profileId,
        _competition_id: currentCompetition.id,
        _display_name: displayName.trim(),
      });

      if (error) throw error;

      setPlayers(prev =>
        prev.map(p => 
          p.profile_id === profileId 
            ? { ...p, profile: { ...p.profile, display_name: displayName.trim() } }
            : p
        )
      );
      
      toast.success('Perfil atualizado!');
      return true;
    } catch (error: any) {
      // Provide user-friendly error messages
      if (error.message?.includes('not an admin')) {
        toast.error('Sem permissão: você não é admin desta competição');
      } else if (error.message?.includes('not a player')) {
        toast.error('Este perfil não está nesta competição');
      } else {
        toast.error('Erro ao atualizar perfil: ' + error.message);
      }
      return false;
    }
  };

  return {
    players,
    loading,
    searchProfiles,
    createProfile,
    addPlayerToCompetition,
    removePlayerFromCompetition,
    togglePlayerActive,
    updatePlayerRating,
    updateProfile,
    refreshPlayers: fetchPlayers,
  };
}
