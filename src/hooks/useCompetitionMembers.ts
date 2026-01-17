import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export type MemberRole = 'owner' | 'admin' | 'member';

export interface CompetitionMember {
  id: string;
  competition_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
  profile?: {
    display_name: string | null;
    email: string | null;
  };
}

export function useCompetitionMembers() {
  const { currentCompetition } = useCompetition();
  const { user } = useAuth();
  const [members, setMembers] = useState<CompetitionMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserRole, setCurrentUserRole] = useState<MemberRole | null>(null);

  const fetchMembers = useCallback(async () => {
    if (!currentCompetition) {
      setMembers([]);
      setCurrentUserRole(null);
      setLoading(false);
      return;
    }

    try {
      // Fetch members first
      const { data: membersData, error: membersError } = await supabase
        .from('competition_members')
        .select('*')
        .eq('competition_id', currentCompetition.id)
        .order('created_at', { ascending: true });

      if (membersError) throw membersError;

      // Fetch profiles from the public view (excludes email for privacy)
      const userIds = membersData.map(m => m.user_id);
      const { data: profiles, error: profilesError } = await (supabase
        .from('profiles_public') as any)
        .select('user_id, display_name')
        .in('user_id', userIds);

      if (profilesError) throw profilesError;

      // Map profiles to members (without email for privacy)
      const profileMap = new Map((profiles || []).map((p: any) => [p.user_id, p]));
      const enrichedMembers: CompetitionMember[] = membersData.map(m => ({
        ...m,
        profile: profileMap.get(m.user_id) as { display_name: string | null; email: string | null } | undefined
      }));

      setMembers(enrichedMembers);

      // Set current user's role
      const currentMember = enrichedMembers.find(m => m.user_id === user?.id);
      setCurrentUserRole(currentMember?.role || null);
    } catch (error) {
      console.error('Error fetching members:', error);
    } finally {
      setLoading(false);
    }
  }, [currentCompetition, user?.id]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const isAdmin = currentUserRole === 'owner' || currentUserRole === 'admin';
  const isOwner = currentUserRole === 'owner';

  const updateMemberRole = async (memberId: string, newRole: MemberRole) => {
    if (!isOwner) {
      toast.error('Apenas o dono pode alterar papéis');
      return;
    }

    try {
      const { error } = await supabase
        .from('competition_members')
        .update({ role: newRole })
        .eq('id', memberId);

      if (error) throw error;

      setMembers(prev =>
        prev.map(m => (m.id === memberId ? { ...m, role: newRole } : m))
      );

      toast.success('Papel atualizado!');
    } catch (error: any) {
      toast.error('Erro ao atualizar papel: ' + error.message);
    }
  };

  const removeMember = async (memberId: string) => {
    if (!isAdmin) {
      toast.error('Sem permissão');
      return;
    }

    const member = members.find(m => m.id === memberId);
    if (member?.role === 'owner') {
      toast.error('Não é possível remover o dono');
      return;
    }

    try {
      const { error } = await supabase
        .from('competition_members')
        .delete()
        .eq('id', memberId);

      if (error) throw error;

      setMembers(prev => prev.filter(m => m.id !== memberId));
      toast.success('Membro removido!');
    } catch (error: any) {
      toast.error('Erro ao remover membro: ' + error.message);
    }
  };

  return {
    members,
    loading,
    currentUserRole,
    isAdmin,
    isOwner,
    updateMemberRole,
    removeMember,
    refreshMembers: fetchMembers,
  };
}
