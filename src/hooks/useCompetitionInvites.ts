import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface CompetitionInvite {
  id: string;
  competition_id: string;
  token: string;
  created_by_user_id: string;
  expires_at: string | null;
  max_uses: number | null;
  uses: number;
  created_at: string;
}

function generateToken(): string {
  // Use cryptographically secure random generation with 256 bits of entropy
  const array = new Uint8Array(32); // 32 bytes = 256 bits
  crypto.getRandomValues(array);
  // Convert to base64url-safe string (no +, /, or =)
  const base64 = btoa(String.fromCharCode(...array));
  return base64
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

export function useCompetitionInvites() {
  const { currentCompetition } = useCompetition();
  const { user } = useAuth();
  const [invites, setInvites] = useState<CompetitionInvite[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchInvites = useCallback(async () => {
    if (!currentCompetition) {
      setInvites([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('competition_invites')
        .select('*')
        .eq('competition_id', currentCompetition.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setInvites(data as CompetitionInvite[]);
    } catch (error) {
      console.error('Error fetching invites:', error);
    } finally {
      setLoading(false);
    }
  }, [currentCompetition]);

  useEffect(() => {
    fetchInvites();
  }, [fetchInvites]);

  const createInvite = async (
    maxUses?: number,
    expiresInDays?: number
  ): Promise<CompetitionInvite | null> => {
    if (!currentCompetition || !user) return null;

    const token = generateToken();
    const expiresAt = expiresInDays
      ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

    try {
      const { data, error } = await supabase
        .from('competition_invites')
        .insert({
          competition_id: currentCompetition.id,
          token,
          created_by_user_id: user.id,
          max_uses: maxUses || null,
          expires_at: expiresAt,
        })
        .select()
        .single();

      if (error) throw error;

      const newInvite = data as CompetitionInvite;
      setInvites(prev => [newInvite, ...prev]);
      toast.success('Convite criado!');
      return newInvite;
    } catch (error: any) {
      toast.error('Erro ao criar convite: ' + error.message);
      return null;
    }
  };

  const deleteInvite = async (inviteId: string) => {
    try {
      const { error } = await supabase
        .from('competition_invites')
        .delete()
        .eq('id', inviteId);

      if (error) throw error;

      setInvites(prev => prev.filter(i => i.id !== inviteId));
      toast.success('Convite removido!');
    } catch (error: any) {
      toast.error('Erro ao remover convite: ' + error.message);
    }
  };

  const getInviteUrl = (token: string): string => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/join/${token}`;
  };

  const getWhatsAppShareUrl = (token: string, competitionName: string): string => {
    const inviteUrl = getInviteUrl(token);
    const message = encodeURIComponent(
      `🏆 Entre na competição "${competitionName}"!\n\nClique no link para participar:\n${inviteUrl}`
    );
    return `https://wa.me/?text=${message}`;
  };

  return {
    invites,
    loading,
    createInvite,
    deleteInvite,
    getInviteUrl,
    getWhatsAppShareUrl,
    refreshInvites: fetchInvites,
  };
}
