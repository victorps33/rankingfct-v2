import { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Plus, Edit2, Trash2, User } from 'lucide-react';
import { usePlayers, Player } from '@/hooks/usePlayers';
import { useCompetition } from '@/contexts/CompetitionContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';

export default function Players() {
  const { currentCompetition } = useCompetition();
  const { players, loading, createPlayer, updatePlayer, deletePlayer } = usePlayers();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setName('');
    setNickname('');
    setEditingPlayer(null);
  };

  const openEdit = (player: Player) => {
    setEditingPlayer(player);
    setName(player.name);
    setNickname(player.nickname || '');
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setSubmitting(true);

    if (editingPlayer) {
      await updatePlayer(editingPlayer.id, {
        name: name.trim(),
        nickname: nickname.trim() || null,
      });
    } else {
      await createPlayer(name.trim(), nickname.trim());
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
            <Skeleton key={i} className="h-24" />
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
          <p className="text-muted-foreground mt-1">{players.length} jogadores cadastrados</p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="glow-primary gap-2">
              <Plus className="h-4 w-4" />
              Novo Jogador
            </Button>
          </DialogTrigger>
          <DialogContent className="glass">
            <DialogHeader>
              <DialogTitle>
                {editingPlayer ? 'Editar Jogador' : 'Novo Jogador'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="player-name">Nome *</Label>
                <Input
                  id="player-name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Nome do jogador"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="player-nickname">Apelido (opcional)</Label>
                <Input
                  id="player-nickname"
                  value={nickname}
                  onChange={e => setNickname(e.target.value)}
                  placeholder="Apelido"
                />
              </div>

              {!editingPlayer && (
                <p className="text-sm text-muted-foreground">
                  Rating inicial: {currentCompetition.initial_rating}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={!name.trim() || submitting}
                className="glow-primary"
              >
                {editingPlayer ? 'Salvar' : 'Adicionar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Players Grid */}
      {players.length === 0 ? (
        <Card className="glass">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhum jogador cadastrado</p>
            <Button
              onClick={() => setDialogOpen(true)}
              variant="outline"
              className="mt-4"
            >
              Adicionar Primeiro Jogador
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {players.map((player, index) => (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="glass hover:border-primary/50 transition-all group">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <Link to={`/players/${player.id}`} className="flex items-center gap-3 flex-1">
                      <div className="h-12 w-12 rounded-xl bg-secondary flex items-center justify-center">
                        <User className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold truncate group-hover:text-primary transition-colors">
                          {player.name}
                        </h3>
                        {player.nickname && (
                          <p className="text-sm text-muted-foreground truncate">
                            {player.nickname}
                          </p>
                        )}
                        <div className="rating-badge bg-secondary inline-block mt-1">
                          {player.current_rating}
                        </div>
                      </div>
                    </Link>

                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(player)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      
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
                              O jogador e todas as suas partidas serão removidos.
                              Esta ação não pode ser desfeita.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deletePlayer(player.id)}
                              className="bg-destructive text-destructive-foreground"
                            >
                              Remover
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
