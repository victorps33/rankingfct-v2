import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionPlayers, CompetitionPlayerWithProfile } from './useCompetitionPlayers';
import { 
  calculateNewRatings, 
  calculateNewRatingsFromSets, 
  isValidSets, 
  getMatchResult, 
  getMatchResultFromSets,
  SetDetail 
} from '@/lib/elo';
import { toast } from 'sonner';
import { Json } from '@/integrations/supabase/types';

export interface Match {
  id: string;
  competition_id: string;
  played_at: string;
  player_a_id: string;
  player_b_id: string;
  score_a: number;
  score_b: number;
  sets_a: number | null;
  sets_b: number | null;
  set_details: SetDetail[] | null;
  notes: string | null;
  rating_before_a: number;
  rating_before_b: number;
  expected_a: number;
  delta_a: number;
  rating_after_a: number;
  rating_after_b: number;
  created_at: string;
  is_legacy: boolean;
}

export interface MatchWithPlayers extends Match {
  player_a: {
    id: string;
    profile?: {
      display_name: string;
    };
  };
  player_b: {
    id: string;
    profile?: {
      display_name: string;
    };
  };
}

export function useNewMatches() {
  const { currentCompetition } = useCompetition();
  const { players, updatePlayerRating, refreshPlayers } = useCompetitionPlayers();
  const [matches, setMatches] = useState<MatchWithPlayers[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMatches = useCallback(async () => {
    if (!currentCompetition) {
      setMatches([]);
      setLoading(false);
      return;
    }

    try {
      // Fetch matches
      const { data: matchesData, error: matchesError } = await supabase
        .from('matches')
        .select('*')
        .eq('competition_id', currentCompetition.id)
        .order('played_at', { ascending: false });

      if (matchesError) throw matchesError;

      // Fetch competition players
      const { data: playersData, error: playersError } = await supabase
        .from('competition_players')
        .select('id, profile_id')
        .eq('competition_id', currentCompetition.id);

      if (playersError) throw playersError;

      // Fetch profiles from the public view (excludes phone for privacy)
      const profileIds = playersData?.map(p => p.profile_id) || [];
      const { data: profilesData, error: profilesError } = await (supabase
        .from('global_profiles_public') as any)
        .select('id, display_name')
        .in('id', profileIds);

      if (profilesError) throw profilesError;

      // Map profiles by id with proper typing
      const profileMap = new Map<string, { display_name: string }>(
        (profilesData || []).map((p: { id: string; display_name: string }) => [p.id, { display_name: p.display_name || 'Desconhecido' }])
      );

      // Map players with their profiles
      type PlayerWithProfile = { id: string; profile: { display_name: string } };
      const playerMap = new Map<string, PlayerWithProfile>(
        playersData?.map(p => [p.id, { 
          id: p.id, 
          profile: profileMap.get(p.profile_id) || { display_name: 'Desconhecido' }
        }]) || []
      );

      // Enrich matches with player data and parse set_details
      const enrichedMatches: MatchWithPlayers[] = (matchesData || []).map(m => ({
        ...m,
        set_details: m.set_details ? (m.set_details as unknown as SetDetail[]) : null,
        player_a: playerMap.get(m.player_a_id) || { id: m.player_a_id, profile: { display_name: 'Desconhecido' } },
        player_b: playerMap.get(m.player_b_id) || { id: m.player_b_id, profile: { display_name: 'Desconhecido' } }
      }));

      setMatches(enrichedMatches);
    } catch (error) {
      console.error('Error fetching matches:', error);
    } finally {
      setLoading(false);
    }
  }, [currentCompetition]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  const createMatch = async (
    playerAId: string,
    playerBId: string,
    setsA: number,
    setsB: number,
    playedAt?: Date,
    notes?: string,
    setDetails?: SetDetail[]
  ): Promise<Match | null> => {
    if (!currentCompetition) return null;

    // Validate
    if (playerAId === playerBId) {
      toast.error('Jogadores devem ser diferentes!');
      return null;
    }

    if (!isValidSets(setsA, setsB)) {
      toast.error('Placar inválido! Use: 2-0, 1-0, 1-1 (e inversos)');
      return null;
    }

    const playerA = players.find(p => p.id === playerAId);
    const playerB = players.find(p => p.id === playerBId);

    if (!playerA || !playerB) {
      toast.error('Jogadores não encontrados!');
      return null;
    }

    // Calculate ELO using sets
    const { ratingAfterA, ratingAfterB, deltaA, expectedA } = calculateNewRatingsFromSets(
      playerA.current_rating,
      playerB.current_rating,
      setsA,
      setsB,
      currentCompetition.k_factor
    );

    try {
      // Insert match
      const { data: matchData, error: matchError } = await supabase
        .from('matches')
        .insert({
          competition_id: currentCompetition.id,
          player_a_id: playerAId,
          player_b_id: playerBId,
          score_a: setsA, // Keep score_a/score_b for backward compatibility
          score_b: setsB,
          sets_a: setsA,
          sets_b: setsB,
          set_details: setDetails && setDetails.length > 0 ? (setDetails as unknown as Json) : null,
          notes: notes || null,
          played_at: (playedAt || new Date()).toISOString(),
          rating_before_a: playerA.current_rating,
          rating_before_b: playerB.current_rating,
          expected_a: expectedA,
          delta_a: deltaA,
          rating_after_a: ratingAfterA,
          rating_after_b: ratingAfterB,
        })
        .select()
        .single();

      if (matchError) throw matchError;

      // Update player ratings
      await Promise.all([
        updatePlayerRating(playerAId, ratingAfterA),
        updatePlayerRating(playerBId, ratingAfterB),
      ]);

      await fetchMatches();
      
      const result = getMatchResultFromSets(setsA, setsB);
      const resultText = result === 'draw' ? 'Empate!' : 
        result === 'win' ? `${playerA.profile.display_name} venceu!` : `${playerB.profile.display_name} venceu!`;
      
      toast.success(resultText);
      return {
        ...matchData,
        set_details: setDetails || null,
      } as Match;
    } catch (error: any) {
      toast.error('Erro ao registrar partida: ' + error.message);
      return null;
    }
  };

  const updateMatch = async (
    matchId: string,
    setsA: number,
    setsB: number,
    notes?: string,
    setDetails?: SetDetail[]
  ): Promise<boolean> => {
    if (!currentCompetition) return false;

    if (!isValidSets(setsA, setsB)) {
      toast.error('Placar inválido! Use: 2-0, 2-1, 1-0, 1-1 (e inversos)');
      return false;
    }

    try {
      // Update match with new score (keep same players and dates)
      const { error: matchError } = await supabase
        .from('matches')
        .update({
          score_a: setsA,
          score_b: setsB,
          sets_a: setsA,
          sets_b: setsB,
          set_details: setDetails && setDetails.length > 0 ? (setDetails as unknown as Json) : null,
          notes: notes || null,
        })
        .eq('id', matchId);

      if (matchError) throw matchError;

      // Recalculate all ratings from scratch
      await recalculateAllRatings();
      
      toast.success('Partida atualizada!');
      return true;
    } catch (error: any) {
      toast.error('Erro ao atualizar partida: ' + error.message);
      return false;
    }
  };

  const deleteMatch = async (matchId: string) => {
    if (!currentCompetition) return;

    try {
      // Find the match to get delta info before deleting
      const matchToDelete = matches.find(m => m.id === matchId);
      
      // Delete the match
      const { error } = await supabase
        .from('matches')
        .delete()
        .eq('id', matchId);

      if (error) throw error;

      // Instead of full recalculation (which rewrites all historical match records),
      // just reverse the delta on the two players' current ratings.
      if (matchToDelete && !matchToDelete.is_legacy) {
        const delta = matchToDelete.delta_a;
        const playerAId = matchToDelete.player_a_id;
        const playerBId = matchToDelete.player_b_id;

        // Get current ratings for both players
        const { data: playerAData } = await supabase
          .from('competition_players')
          .select('current_rating')
          .eq('id', playerAId)
          .single();
        const { data: playerBData } = await supabase
          .from('competition_players')
          .select('current_rating')
          .eq('id', playerBId)
          .single();

        if (playerAData && playerBData) {
          // Player A gained delta_a, so subtract it. Player B lost delta_a, so add it back.
          await Promise.all([
            supabase
              .from('competition_players')
              .update({ current_rating: playerAData.current_rating - delta })
              .eq('id', playerAId),
            supabase
              .from('competition_players')
              .update({ current_rating: playerBData.current_rating + delta })
              .eq('id', playerBId),
          ]);
        }
      }

      // Refresh data
      await Promise.all([fetchMatches(), refreshPlayers()]);
      
      toast.success('Partida removida!');
    } catch (error: any) {
      toast.error('Erro ao remover partida: ' + error.message);
    }
  };

  const recalculateAllRatings = async () => {
    if (!currentCompetition) return;

    try {
      // Get all matches ordered by date
      const { data: allMatches, error: matchError } = await supabase
        .from('matches')
        .select('*')
        .eq('competition_id', currentCompetition.id)
        .order('played_at', { ascending: true });

      if (matchError) throw matchError;

      // Get all competition players with their initial ratings
      const { data: allPlayers, error: playerError } = await supabase
        .from('competition_players')
        .select('id, initial_rating')
        .eq('competition_id', currentCompetition.id);

      if (playerError) throw playerError;

      // Track ratings in memory - start from initial_rating for each player
      const ratings: Record<string, number> = {};
      for (const p of allPlayers) {
        ratings[p.id] = p.initial_rating;
      }

      // Replay all matches
      for (const match of allMatches || []) {
        const ratingA = ratings[match.player_a_id] || currentCompetition.initial_rating;
        const ratingB = ratings[match.player_b_id] || currentCompetition.initial_rating;

        // Use sets if available, otherwise fall back to score for legacy matches
        const setsA = match.sets_a ?? match.score_a;
        const setsB = match.sets_b ?? match.score_b;

        const { ratingAfterA, ratingAfterB, deltaA, expectedA } = calculateNewRatingsFromSets(
          ratingA,
          ratingB,
          setsA,
          setsB,
          currentCompetition.k_factor
        );

        ratings[match.player_a_id] = ratingAfterA;
        ratings[match.player_b_id] = ratingAfterB;

        // Update match with recalculated values
        await supabase
          .from('matches')
          .update({
            rating_before_a: ratingA,
            rating_before_b: ratingB,
            expected_a: expectedA,
            delta_a: deltaA,
            rating_after_a: ratingAfterA,
            rating_after_b: ratingAfterB,
          })
          .eq('id', match.id);
      }

      // Update all player ratings
      for (const playerId of Object.keys(ratings)) {
        await supabase
          .from('competition_players')
          .update({ current_rating: ratings[playerId] })
          .eq('id', playerId);
      }

      // Refresh data
      await Promise.all([fetchMatches(), refreshPlayers()]);
    } catch (error: any) {
      console.error('Error recalculating ratings:', error);
      toast.error('Erro ao recalcular ratings');
    }
  };

  const getPlayerMatches = (playerId: string) => {
    return matches.filter(m => m.player_a_id === playerId || m.player_b_id === playerId);
  };

  const getPlayerStats = (playerId: string) => {
    const playerMatches = getPlayerMatches(playerId);
    let wins = 0, losses = 0, draws = 0;

    for (const match of playerMatches) {
      const isPlayerA = match.player_a_id === playerId;
      const result = getMatchResult(match.score_a, match.score_b);

      if (result === 'draw') {
        draws++;
      } else if ((result === 'win' && isPlayerA) || (result === 'loss' && !isPlayerA)) {
        wins++;
      } else {
        losses++;
      }
    }

    return { wins, losses, draws, games: playerMatches.length };
  };

  const getPlayerRatingHistory = (playerId: string, initialRating: number) => {
    // Filter out legacy matches — they store initial_rating as rating_after,
    // which would create misleading jumps in the rating chart.
    const playerMatches = [...matches]
      .filter(m => !m.is_legacy && (m.player_a_id === playerId || m.player_b_id === playerId))
      .sort((a, b) => new Date(a.played_at).getTime() - new Date(b.played_at).getTime());

    if (playerMatches.length === 0) return [];

    const history: { date: string; rating: number }[] = [
      { date: 'Início', rating: initialRating }
    ];

    for (const match of playerMatches) {
      const isPlayerA = match.player_a_id === playerId;
      history.push({
        date: match.played_at,
        rating: isPlayerA ? match.rating_after_a : match.rating_after_b,
      });
    }

    return history;
  };

  // Calculate how many weeks a player has been in a specific position (1st or last)
  const getWeeksAtPosition = (
    playerId: string, 
    position: 'first' | 'last',
    allPlayers: CompetitionPlayerWithProfile[]
  ): number => {
    if (!currentCompetition || allPlayers.length < 2) return 0;

    // Get all matches ordered by date (oldest first)
    const sortedMatches = [...matches].sort(
      (a, b) => new Date(a.played_at).getTime() - new Date(b.played_at).getTime()
    );

    if (sortedMatches.length === 0) return 0;

    // Build rating history for all players
    const playerRatings: Record<string, number> = {};
    for (const player of allPlayers) {
      playerRatings[player.id] = player.initial_rating;
    }

    // Track when the current leader/last became that position
    let positionStartDate: Date | null = null;
    
    // Check initial state (before any matches)
    const getPositionHolder = (ratings: Record<string, number>) => {
      const entries = Object.entries(ratings);
      if (entries.length === 0) return null;
      
      entries.sort((a, b) => b[1] - a[1]); // Sort by rating descending
      
      if (position === 'first') {
        return entries[0][0];
      } else {
        return entries[entries.length - 1][0];
      }
    };

    let currentPositionHolder = getPositionHolder(playerRatings);
    
    // If the player was already in position at the start
    if (currentPositionHolder === playerId) {
      // Use competition creation or first match as start
      positionStartDate = sortedMatches.length > 0 
        ? new Date(sortedMatches[0].played_at)
        : new Date();
    }

    // Replay all matches to track position changes
    for (const match of sortedMatches) {
      // Update ratings after this match
      if (playerRatings[match.player_a_id] !== undefined) {
        playerRatings[match.player_a_id] = match.rating_after_a;
      }
      if (playerRatings[match.player_b_id] !== undefined) {
        playerRatings[match.player_b_id] = match.rating_after_b;
      }

      const newPositionHolder = getPositionHolder(playerRatings);
      
      if (newPositionHolder === playerId && currentPositionHolder !== playerId) {
        // Player just took the position
        positionStartDate = new Date(match.played_at);
      } else if (newPositionHolder !== playerId && currentPositionHolder === playerId) {
        // Player lost the position
        positionStartDate = null;
      }
      
      currentPositionHolder = newPositionHolder;
    }

    // If player is currently in the position, calculate weeks
    if (positionStartDate && currentPositionHolder === playerId) {
      const now = new Date();
      const diffMs = now.getTime() - positionStartDate.getTime();
      const diffWeeks = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7));
      return diffWeeks;
    }

    return 0;
  };

  return {
    matches,
    loading,
    createMatch,
    updateMatch,
    deleteMatch,
    recalculateAllRatings,
    getPlayerMatches,
    getPlayerStats,
    getPlayerRatingHistory,
    getWeeksAtPosition,
    refreshMatches: fetchMatches,
  };
}
