import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';

export interface Competition {
  id: string;
  name: string;
  owner_user_id: string;
  initial_rating: number;
  k_factor: number;
  created_at: string;
}

interface CompetitionContextType {
  competitions: Competition[];
  currentCompetition: Competition | null;
  loading: boolean;
  setCurrentCompetition: (competition: Competition | null) => void;
  createCompetition: (name: string, initialRating?: number, kFactor?: number) => Promise<Competition | null>;
  updateCompetition: (id: string, updates: Partial<Competition>) => Promise<void>;
  deleteCompetition: (id: string) => Promise<void>;
  refreshCompetitions: () => Promise<void>;
}

const CompetitionContext = createContext<CompetitionContextType | undefined>(undefined);

export function CompetitionProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [currentCompetition, setCurrentCompetition] = useState<Competition | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshCompetitions = async () => {
    if (!user) {
      setCompetitions([]);
      setCurrentCompetition(null);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('competitions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const comps = data as Competition[];
      setCompetitions(comps);

      // Auto-select first competition if none selected
      if (comps.length > 0 && !currentCompetition) {
        setCurrentCompetition(comps[0]);
      } else if (comps.length === 0) {
        setCurrentCompetition(null);
      }
    } catch (error) {
      console.error('Error fetching competitions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshCompetitions();
  }, [user]);

  const createCompetition = async (
    name: string,
    initialRating = 1000,
    kFactor = 64
  ): Promise<Competition | null> => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from('competitions')
        .insert({
          name,
          owner_user_id: user.id,
          initial_rating: initialRating,
          k_factor: kFactor,
        })
        .select()
        .single();

      if (error) throw error;

      const newComp = data as Competition;
      setCompetitions(prev => [newComp, ...prev]);
      setCurrentCompetition(newComp);
      toast.success('Competição criada!');
      return newComp;
    } catch (error: any) {
      toast.error('Erro ao criar competição: ' + error.message);
      return null;
    }
  };

  const updateCompetition = async (id: string, updates: Partial<Competition>) => {
    try {
      const { error } = await supabase
        .from('competitions')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      setCompetitions(prev =>
        prev.map(c => (c.id === id ? { ...c, ...updates } : c))
      );

      if (currentCompetition?.id === id) {
        setCurrentCompetition(prev => (prev ? { ...prev, ...updates } : null));
      }

      toast.success('Configurações atualizadas!');
    } catch (error: any) {
      toast.error('Erro ao atualizar: ' + error.message);
    }
  };

  const deleteCompetition = async (id: string) => {
    try {
      const { error } = await supabase
        .from('competitions')
        .delete()
        .eq('id', id);

      if (error) throw error;

      const remaining = competitions.filter(c => c.id !== id);
      setCompetitions(remaining);

      if (currentCompetition?.id === id) {
        setCurrentCompetition(remaining[0] || null);
      }

      toast.success('Competição excluída!');
    } catch (error: any) {
      toast.error('Erro ao excluir: ' + error.message);
    }
  };

  return (
    <CompetitionContext.Provider
      value={{
        competitions,
        currentCompetition,
        loading,
        setCurrentCompetition,
        createCompetition,
        updateCompetition,
        deleteCompetition,
        refreshCompetitions,
      }}
    >
      {children}
    </CompetitionContext.Provider>
  );
}

export function useCompetition() {
  const context = useContext(CompetitionContext);
  if (context === undefined) {
    throw new Error('useCompetition must be used within a CompetitionProvider');
  }
  return context;
}
