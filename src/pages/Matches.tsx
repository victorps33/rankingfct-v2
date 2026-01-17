import { useState } from 'react';
import { motion } from 'framer-motion';
import { Swords, Plus, Calendar, Trash2, ArrowRightLeft } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useNewMatches, MatchWithPlayers } from '@/hooks/useNewMatches';
import { useCompetitionPlayers } from '@/hooks/useCompetitionPlayers';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionMembers } from '@/hooks/useCompetitionMembers';
import { getMatchResult, formatDelta } from '@/lib/elo';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

export default function Matches() {
  const { currentCompetition } = useCompetition();
  const { players, loading: playersLoading } = useCompetitionPlayers();
  const { matches, loading: matchesLoading, createMatch, deleteMatch } = useNewMatches();
  const { isAdmin } = useCompetitionMembers();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [playerAId, setPlayerAId] = useState('');
  const [playerBId, setPlayerBId] = useState('');
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filterPlayerId, setFilterPlayerId] = useState<string>('all');

  const resetForm = () => {
    setPlayerAId('');
    setPlayerBId('');
    setScoreA(0);
    setScoreB(0);
    setNotes('');
  };

  const handleSubmit = async () => {
    if (!playerAId || !playerBId) return;
    setSubmitting(true);
    
    const result = await createMatch(playerAId, playerBId, scoreA, scoreB, new Date(), notes);
    
    if (result) {
      resetForm();
      setDialogOpen(false);
    }
    setSubmitting(false);
  };

  const filteredMatches = filterPlayerId === 'all'
    ? matches
    : matches.filter(m => m.player_a_id === filterPlayerId || m.player_b_id === filterPlayerId);

  const loading = playersLoading || matchesLoading;

  if (!currentCompetition) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Swords className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Nenhuma competição</h2>
        <p className="text-muted-foreground">Crie uma competição para registrar partidas</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-24 w-full" />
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
            <Swords className="h-8 w-8 text-primary" />
            Partidas
          </h1>
          <p className="text-muted-foreground mt-1">{matches.length} partidas registradas</p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="glow-primary gap-2" disabled={players.length < 2}>
              <Plus className="h-4 w-4" />
              Nova Partida
            </Button>
          </DialogTrigger>
          <DialogContent className="glass max-w-md">
            <DialogHeader>
              <DialogTitle>Registrar Partida</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Players Selection */}
              <div className="grid grid-cols-5 gap-2 items-end">
                <div className="col-span-2 space-y-2">
                  <Label>Jogador A</Label>
                  <Select value={playerAId} onValueChange={setPlayerAId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar" />
                    </SelectTrigger>
                    <SelectContent>
                      {players.filter(p => p.id !== playerBId).map(player => (
                        <SelectItem key={player.id} value={player.id}>
                          {player.profile?.display_name || 'Jogador'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex justify-center">
                  <ArrowRightLeft className="h-5 w-5 text-muted-foreground" />
                </div>

                <div className="col-span-2 space-y-2">
                  <Label>Jogador B</Label>
                  <Select value={playerBId} onValueChange={setPlayerBId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar" />
                    </SelectTrigger>
                    <SelectContent>
                      {players.filter(p => p.id !== playerAId).map(player => (
                        <SelectItem key={player.id} value={player.id}>
                          {player.profile?.display_name || 'Jogador'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Score */}
              <div className="space-y-2">
                <Label>Placar</Label>
                <div className="grid grid-cols-3 gap-2 items-center">
                  <Select value={scoreA.toString()} onValueChange={v => setScoreA(parseInt(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[0, 1, 2].map(n => (
                        <SelectItem key={n} value={n.toString()}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="text-center font-bold text-2xl text-muted-foreground">×</div>
                  <Select value={scoreB.toString()} onValueChange={v => setScoreB(parseInt(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[0, 1, 2].map(n => (
                        <SelectItem key={n} value={n.toString()}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-xs text-muted-foreground">
                  Placares válidos: 1-0, 2-0, 2-1, 1-1 (e inversos)
                </p>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label>Notas (opcional)</Label>
                <Textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Observações sobre a partida..."
                  className="resize-none"
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={!playerAId || !playerBId || submitting}
                className="glow-primary"
              >
                Registrar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filter */}
      {matches.length > 0 && (
        <div className="flex gap-2 items-center">
          <Label className="text-muted-foreground">Filtrar por:</Label>
          <Select value={filterPlayerId} onValueChange={setFilterPlayerId}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {players.map(player => (
                <SelectItem key={player.id} value={player.id}>
                  {player.profile?.display_name || 'Jogador'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Matches List */}
      {players.length < 2 ? (
        <Card className="glass">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Swords className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Adicione pelo menos 2 jogadores</p>
            <Link to="/players" className="mt-4">
              <Button>Adicionar Jogadores</Button>
            </Link>
          </CardContent>
        </Card>
      ) : filteredMatches.length === 0 ? (
        <Card className="glass">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Swords className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhuma partida registrada</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredMatches.map((match, index) => (
            <MatchCard key={match.id} match={match} index={index} onDelete={deleteMatch} isAdmin={isAdmin} />
          ))}
        </div>
      )}
    </div>
  );
}

function MatchCard({
  match,
  index,
  onDelete,
  isAdmin,
}: {
  match: MatchWithPlayers;
  index: number;
  onDelete: (id: string) => Promise<void>;
  isAdmin: boolean;
}) {
  const result = getMatchResult(match.score_a, match.score_b);
  const deltaA = formatDelta(match.delta_a);
  const deltaB = formatDelta(-match.delta_a);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
    >
      <Card className="glass hover:border-primary/30 transition-colors">
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-4">
            {/* Date */}
            <div className="hidden sm:flex flex-col items-center text-center min-w-[80px]">
              <Calendar className="h-4 w-4 text-muted-foreground mb-1" />
              <span className="text-sm text-muted-foreground">
                {format(new Date(match.played_at), 'dd/MM', { locale: ptBR })}
              </span>
              <span className="text-xs text-muted-foreground">
                {format(new Date(match.played_at), 'HH:mm')}
              </span>
            </div>

            {/* Match Info */}
            <div className="flex-1 flex items-center justify-center gap-3">
              {/* Player A */}
              <div className="flex-1 text-right">
                <Link
                  to={`/players/${match.player_a.id}`}
                  className="font-semibold hover:text-primary transition-colors"
                >
                  {match.player_a.profile?.display_name || 'Jogador'}
                </Link>
                <div className="text-sm text-muted-foreground">
                  {match.rating_before_a} → {match.rating_after_a}
                  <span className={cn('ml-1', deltaA.colorClass)}>({deltaA.text})</span>
                </div>
              </div>

              {/* Score */}
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'score-display',
                    result === 'win' && 'text-win',
                    result === 'loss' && 'text-loss',
                    result === 'draw' && 'text-draw'
                  )}
                >
                  {match.score_a}
                </span>
                <span className="text-muted-foreground text-2xl">:</span>
                <span
                  className={cn(
                    'score-display',
                    result === 'loss' && 'text-win',
                    result === 'win' && 'text-loss',
                    result === 'draw' && 'text-draw'
                  )}
                >
                  {match.score_b}
                </span>
              </div>

              {/* Player B */}
              <div className="flex-1 text-left">
                <Link
                  to={`/players/${match.player_b.id}`}
                  className="font-semibold hover:text-primary transition-colors"
                >
                  {match.player_b.profile?.display_name || 'Jogador'}
                </Link>
                <div className="text-sm text-muted-foreground">
                  {match.rating_before_b} → {match.rating_after_b}
                  <span className={cn('ml-1', deltaB.colorClass)}>({deltaB.text})</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            {isAdmin && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="glass">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Excluir partida?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Os ratings de todos os jogadores serão recalculados com base no histórico.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => onDelete(match.id)}
                      className="bg-destructive text-destructive-foreground"
                    >
                      Excluir
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>

          {/* Notes */}
          {match.notes && (
            <p className="text-sm text-muted-foreground mt-3 pt-3 border-t border-border">
              {match.notes}
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
