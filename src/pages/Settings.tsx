import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Plus, Trash2, Save, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionMembers } from '@/hooks/useCompetitionMembers';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Separator } from '@/components/ui/separator';
import { InvitesSection } from '@/components/settings/InvitesSection';
import { MembersSection } from '@/components/settings/MembersSection';
import { SnapshotsSection } from '@/components/settings/SnapshotsSection';
import { LegacyMatchesSection } from '@/components/settings/LegacyMatchesSection';

export default function Settings() {
  const { user, signOut } = useAuth();
  const {
    competitions,
    currentCompetition,
    createCompetition,
    updateCompetition,
    deleteCompetition,
  } = useCompetition();
  const { isAdmin } = useCompetitionMembers();

  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newInitialRating, setNewInitialRating] = useState(1000);
  const [newKFactor, setNewKFactor] = useState(64);
  const [submitting, setSubmitting] = useState(false);

  const [editName, setEditName] = useState(currentCompetition?.name || '');
  const [editInitialRating, setEditInitialRating] = useState(currentCompetition?.initial_rating || 1000);
  const [editKFactor, setEditKFactor] = useState(currentCompetition?.k_factor || 64);

  // Sync edit fields when competition changes
  useEffect(() => {
    if (currentCompetition) {
      setEditName(currentCompetition.name);
      setEditInitialRating(currentCompetition.initial_rating);
      setEditKFactor(currentCompetition.k_factor);
    }
  }, [currentCompetition]);

  const handleCreateCompetition = async () => {
    if (!newName.trim()) return;
    setSubmitting(true);
    
    await createCompetition(newName.trim(), newInitialRating, newKFactor);
    
    setNewName('');
    setNewInitialRating(1000);
    setNewKFactor(64);
    setNewDialogOpen(false);
    setSubmitting(false);
  };

  const handleSaveSettings = async () => {
    if (!currentCompetition || !editName.trim()) return;
    
    await updateCompetition(currentCompetition.id, {
      name: editName.trim(),
      initial_rating: editInitialRating,
      k_factor: editKFactor,
    });
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <SettingsIcon className="h-8 w-8 text-primary" />
          Configurações
        </h1>
        <p className="text-muted-foreground mt-1">Gerencie suas competições e conta</p>
      </div>

      {/* New Competition */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="glass">
          <CardHeader>
            <CardTitle>Competições</CardTitle>
            <CardDescription>
              Você tem {competitions.length} competição(ões) ativa(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Dialog open={newDialogOpen} onOpenChange={setNewDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full gap-2 glow-primary">
                  <Plus className="h-4 w-4" />
                  Nova Competição
                </Button>
              </DialogTrigger>
              <DialogContent className="glass">
                <DialogHeader>
                  <DialogTitle>Criar Competição</DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="comp-name">Nome da Competição *</Label>
                    <Input
                      id="comp-name"
                      value={newName}
                      onChange={e => setNewName(e.target.value)}
                      placeholder="Ex: Campeonato de Futmesa 2024"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="initial-rating">Rating Inicial</Label>
                    <Input
                      id="initial-rating"
                      type="number"
                      value={newInitialRating}
                      onChange={e => setNewInitialRating(parseInt(e.target.value) || 1000)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Rating que novos jogadores começam (padrão: 1000)
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="k-factor">K-Factor</Label>
                    <Input
                      id="k-factor"
                      type="number"
                      value={newKFactor}
                      onChange={e => setNewKFactor(parseInt(e.target.value) || 64)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Volatilidade do rating. Maior = mais pontos por partida (padrão: 64)
                    </p>
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="ghost" onClick={() => setNewDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleCreateCompetition}
                    disabled={!newName.trim() || submitting}
                    className="glow-primary"
                  >
                    Criar
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </motion.div>

      {/* Current Competition Settings */}
      {currentCompetition && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="glass">
            <CardHeader>
              <CardTitle>Configurações da Competição</CardTitle>
              <CardDescription>
                Editando: {currentCompetition.name}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nome</Label>
                <Input
                  id="edit-name"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-initial">Rating Inicial</Label>
                  <Input
                    id="edit-initial"
                    type="number"
                    value={editInitialRating}
                    onChange={e => setEditInitialRating(parseInt(e.target.value) || 1000)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-k">K-Factor</Label>
                  <Input
                    id="edit-k"
                    type="number"
                    value={editKFactor}
                    onChange={e => setEditKFactor(parseInt(e.target.value) || 64)}
                  />
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Alterações no rating inicial e K-Factor só afetam novas partidas.
              </p>

              <div className="flex gap-2 pt-2">
                <Button
                  onClick={handleSaveSettings}
                  className="flex-1 gap-2"
                >
                  <Save className="h-4 w-4" />
                  Salvar Alterações
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="icon">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="glass">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir competição?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Todos os jogadores e partidas serão excluídos permanentemente.
                        Esta ação não pode ser desfeita.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => deleteCompetition(currentCompetition.id)}
                        className="bg-destructive text-destructive-foreground"
                      >
                        Excluir
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
        </Card>
        </motion.div>
      )}

      {/* Invites Section - only for admins */}
      {currentCompetition && isAdmin && <InvitesSection />}

      {/* Members Section */}
      {currentCompetition && <MembersSection />}

      {/* Snapshots Section - only for admins */}
      {currentCompetition && isAdmin && <SnapshotsSection />}

      {/* Legacy Matches Section - only for admins */}
      {currentCompetition && isAdmin && <LegacyMatchesSection />}

      <Separator />

      {/* Account */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card className="glass">
          <CardHeader>
            <CardTitle>Conta</CardTitle>
            <CardDescription>{user?.email}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              className="w-full gap-2"
              onClick={() => signOut()}
            >
              <LogOut className="h-4 w-4" />
              Sair da Conta
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="glass">
          <CardHeader>
            <CardTitle>Sobre o Sistema de Ranking</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              <strong>Fórmula:</strong> E = 1 / (1 + 10^((Rb - Ra)/400))
            </p>
            <p>
              <strong>Delta:</strong> Δ = K × (Resultado - Expectativa)
            </p>
            <p>
              <strong>Empates:</strong> Não alteram o rating (Δ = 0)
            </p>
            <p>
              <strong>Placares válidos:</strong> 1-0, 0-1, 2-0, 0-2, 2-1, 1-2, 1-1
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
