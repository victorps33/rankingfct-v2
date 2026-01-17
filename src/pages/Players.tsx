import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Users, Plus, Search, User, Trash2, UserPlus, TrendingUp, Swords } from 'lucide-react';
import { useCompetitionPlayers, GlobalProfile, CompetitionPlayerWithProfile } from '@/hooks/useCompetitionPlayers';
import { useNewMatches } from '@/hooks/useNewMatches';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionMembers } from '@/hooks/useCompetitionMembers';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export default function Players() {
  const { currentCompetition } = useCompetition();
  const { 
    players, 
    loading, 
    searchProfiles, 
    createProfile, 
    addPlayerToCompetition, 
    removePlayerFromCompetition 
  } = useCompetitionPlayers();
  const { matches, getPlayerStats, getPlayerMatches } = useNewMatches();
  const { isAdmin } = useCompetitionMembers();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'search' | 'create'>('search');
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GlobalProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<GlobalProfile | null>(null);
  
  // Create state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  
  // Common state
  const [initialRating, setInitialRating] = useState(currentCompetition?.initial_rating || 1000);
  const [submitting, setSubmitting] = useState(false);

  // Update initial rating when competition changes
  useEffect(() => {
    if (currentCompetition) {
      setInitialRating(currentCompetition.initial_rating);
    }
  }, [currentCompetition]);

  // Search profiles with debounce
  useEffect(() => {
    if (activeTab !== 'search' || !searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      const results = await searchProfiles(searchQuery);
      // Filter out profiles already in competition
      const existingProfileIds = new Set(players.map(p => p.profile_id));
      setSearchResults(results.filter(r => !existingProfileIds.has(r.id)));
      setSearching(false);
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, activeTab, players]);

  // Calculate most played opponent for each player
  const getMostPlayedOpponent = useMemo(() => {
    return (playerId: string): { name: string; count: number } | null => {
      const playerMatches = getPlayerMatches(playerId);
      if (playerMatches.length === 0) return null;

      const opponentCounts: Record<string, number> = {};
      
      for (const match of playerMatches) {
        const opponentId = match.player_a_id === playerId ? match.player_b_id : match.player_a_id;
        opponentCounts[opponentId] = (opponentCounts[opponentId] || 0) + 1;
      }

      const mostPlayedId = Object.entries(opponentCounts).sort((a, b) => b[1] - a[1])[0];
      if (!mostPlayedId) return null;

      const opponent = players.find(p => p.id === mostPlayedId[0]);
      return {
        name: opponent?.profile?.display_name || 'Jogador',
        count: mostPlayedId[1]
      };
    };
  }, [matches, players, getPlayerMatches]);

  const resetForm = () => {
    setSearchQuery('');
    setSearchResults([]);
    setSelectedProfile(null);
    setNewName('');
    setNewPhone('');
    setInitialRating(currentCompetition?.initial_rating || 1000);
    setActiveTab('search');
  };

  const handleAddExistingProfile = async () => {
    if (!selectedProfile) return;
    setSubmitting(true);
    
    await addPlayerToCompetition(selectedProfile.id, initialRating);
    
    resetForm();
    setDialogOpen(false);
    setSubmitting(false);
  };

  const handleCreateAndAdd = async () => {
    if (!newName.trim()) return;
    setSubmitting(true);
    
    const profile = await createProfile(newName.trim(), newPhone.trim() || undefined);
    if (profile) {
      await addPlayerToCompetition(profile.id, initialRating);
    }
    
    resetForm();
    setDialogOpen(false);
    setSubmitting(false);
  };

  if (!currentCompetition) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Users className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Nenhuma competição</h2>
        <p className="text-muted-foreground">Crie uma competição para adicionar jogadores</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Users className="h-8 w-8 text-primary" />
            Jogadores
          </h1>
          <p className="text-muted-foreground mt-1">{players.length} jogadores na competição</p>
        </div>

        {isAdmin && (
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button className="glow-primary gap-2">
                <Plus className="h-4 w-4" />
                Adicionar Jogador
              </Button>
            </DialogTrigger>
            <DialogContent className="glass max-w-md">
              <DialogHeader>
                <DialogTitle>Adicionar Jogador</DialogTitle>
              </DialogHeader>

              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'search' | 'create')}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="search" className="gap-2">
                    <Search className="h-4 w-4" />
                    Buscar Existente
                  </TabsTrigger>
                  <TabsTrigger value="create" className="gap-2">
                    <UserPlus className="h-4 w-4" />
                    Criar Novo
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="search" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="search-profile">Buscar por nome</Label>
                    <Input
                      id="search-profile"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Digite o nome do jogador..."
                    />
                  </div>

                  {searching && (
                    <div className="text-sm text-muted-foreground text-center py-4">
                      Buscando...
                    </div>
                  )}

                  {!searching && searchQuery && searchResults.length === 0 && (
                    <div className="text-sm text-muted-foreground text-center py-4">
                      Nenhum perfil encontrado. Tente criar um novo.
                    </div>
                  )}

                  {searchResults.length > 0 && (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {searchResults.map(profile => (
                        <div
                          key={profile.id}
                          onClick={() => setSelectedProfile(profile)}
                          className={`p-3 rounded-lg cursor-pointer transition-colors ${
                            selectedProfile?.id === profile.id
                              ? 'bg-primary/20 border border-primary'
                              : 'bg-secondary/50 hover:bg-secondary'
                          }`}
                        >
                          <p className="font-medium">{profile.display_name}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedProfile && (
                    <div className="space-y-2 pt-2 border-t">
                      <Label htmlFor="initial-rating-search">Rating Inicial</Label>
                      <Input
                        id="initial-rating-search"
                        type="number"
                        value={initialRating}
                        onChange={e => setInitialRating(parseInt(e.target.value) || 1000)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Padrão da competição: {currentCompetition.initial_rating}
                      </p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="create" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-name">Nome *</Label>
                    <Input
                      id="new-name"
                      value={newName}
                      onChange={e => setNewName(e.target.value)}
                      placeholder="Nome do jogador"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="new-phone">Telefone (opcional)</Label>
                    <Input
                      id="new-phone"
                      value={newPhone}
                      onChange={e => setNewPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="initial-rating-create">Rating Inicial</Label>
                    <Input
                      id="initial-rating-create"
                      type="number"
                      value={initialRating}
                      onChange={e => setInitialRating(parseInt(e.target.value) || 1000)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Padrão da competição: {currentCompetition.initial_rating}
                    </p>
                  </div>
                </TabsContent>
              </Tabs>

              <DialogFooter className="mt-4">
                <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                {activeTab === 'search' ? (
                  <Button
                    onClick={handleAddExistingProfile}
                    disabled={!selectedProfile || submitting}
                    className="glow-primary"
                  >
                    Adicionar
                  </Button>
                ) : (
                  <Button
                    onClick={handleCreateAndAdd}
                    disabled={!newName.trim() || submitting}
                    className="glow-primary"
                  >
                    Criar e Adicionar
                  </Button>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Players Grid */}
      {players.length === 0 ? (
        <Card className="glass">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhum jogador na competição</p>
            {isAdmin && (
              <Button
                onClick={() => setDialogOpen(true)}
                variant="outline"
                className="mt-4"
              >
                Adicionar Primeiro Jogador
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {players.filter(p => p.profile).map((player, index) => {
            const stats = getPlayerStats(player.id);
            const mostPlayed = getMostPlayedOpponent(player.id);
            const winRate = stats.games > 0 
              ? Math.round((stats.wins / stats.games) * 100) 
              : 0;

            return (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="glass hover:border-primary/50 transition-all group">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <Link to={`/players/${player.id}`} className="flex items-center gap-3 flex-1">
                        <div className="h-12 w-12 rounded-xl bg-secondary flex items-center justify-center">
                          <User className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold truncate group-hover:text-primary transition-colors">
                            {player.profile?.display_name || 'Jogador'}
                          </h3>
                          <div className="rating-badge bg-secondary inline-block">
                            {player.current_rating}
                          </div>
                        </div>
                      </Link>

                      {isAdmin && (
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="glass">
                              <AlertDialogHeader>
                                <AlertDialogTitle>Remover jogador?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  O jogador será removido da competição.
                                  O perfil global será mantido.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => removePlayerFromCompetition(player.id)}
                                  className="bg-destructive text-destructive-foreground"
                                >
                                  Remover
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      )}
                    </div>

                    {/* Stats */}
                    <div className="pt-3 border-t border-border/50 space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Swords className="h-3.5 w-3.5" />
                          Jogos
                        </span>
                        <span className="font-medium">{stats.games}</span>
                      </div>
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">V/D/E</span>
                        <div className="flex gap-2">
                          <span className="text-win font-medium">{stats.wins}</span>
                          <span className="text-muted-foreground">/</span>
                          <span className="text-loss font-medium">{stats.losses}</span>
                          <span className="text-muted-foreground">/</span>
                          <span className="text-draw font-medium">{stats.draws}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground flex items-center gap-1">
                          <TrendingUp className="h-3.5 w-3.5" />
                          Taxa de vitória
                        </span>
                        <span className={cn(
                          "font-medium",
                          winRate >= 50 ? "text-win" : winRate > 0 ? "text-loss" : "text-muted-foreground"
                        )}>
                          {winRate}%
                        </span>
                      </div>

                      {mostPlayed && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Mais jogado</span>
                          <span className="font-medium truncate max-w-[120px]">
                            {mostPlayed.name} ({mostPlayed.count}x)
                          </span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
