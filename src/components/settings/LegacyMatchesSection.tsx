import { useState } from 'react';
import { motion } from 'framer-motion';
import { History, Plus, Calendar, ArrowRightLeft } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionPlayers } from '@/hooks/useCompetitionPlayers';
import { isValidSets, ALLOWED_SETS } from '@/lib/elo';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';

const SET_OPTIONS = ALLOWED_SETS.map(s => `${s.a}-${s.b}`);

export function LegacyMatchesSection() {
  const { currentCompetition } = useCompetition();
  const { players, refreshPlayers } = useCompetitionPlayers();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [playerAId, setPlayerAId] = useState('');
  const [playerBId, setPlayerBId] = useState('');
  const [setsScore, setSetsScore] = useState('2-0');
  const [playedAt, setPlayedAt] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setPlayerAId('');
    setPlayerBId('');
    setSetsScore('2-0');
    setPlayedAt('');
    setNotes('');
  };

  const handleSubmit = async () => {
    if (!currentCompetition || !playerAId || !playerBId || !playedAt) return;
    
    if (playerAId === playerBId) {
      toast.error('Jogadores devem ser diferentes!');
      return;
    }

    const [setsA, setsB] = setsScore.split('-').map(Number);
    
    if (!isValidSets(setsA, setsB)) {
      toast.error('Placar inválido!');
      return;
    }

    const playerA = players.find(p => p.id === playerAId);
    const playerB = players.find(p => p.id === playerBId);

    if (!playerA || !playerB) {
      toast.error('Jogadores não encontrados!');
      return;
    }

    setSubmitting(true);

    try {
      // For legacy matches:
      // - delta_a = 0 (no rating change)
      // - rating_before = rating_after (no change)
      // - Use initial_rating as the "snapshot" rating at that time
      // - is_legacy = true
      const { error } = await supabase
        .from('matches')
        .insert({
          competition_id: currentCompetition.id,
          player_a_id: playerAId,
          player_b_id: playerBId,
          score_a: setsA,
          score_b: setsB,
          sets_a: setsA,
          sets_b: setsB,
          played_at: new Date(playedAt).toISOString(),
          notes: notes ? `[LEGADO] ${notes}` : '[LEGADO]',
          // Legacy matches don't affect rating
          rating_before_a: playerA.initial_rating,
          rating_before_b: playerB.initial_rating,
          expected_a: 0.5, // Neutral expectation
          delta_a: 0, // No rating change
          rating_after_a: playerA.initial_rating,
          rating_after_b: playerB.initial_rating,
          is_legacy: true,
        });

      if (error) throw error;

      toast.success('Partida legada registrada! Estatísticas atualizadas.');
      resetForm();
      setDialogOpen(false);
      
      // Refresh players to update stats
      await refreshPlayers();
    } catch (error: any) {
      toast.error('Erro ao registrar partida: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!currentCompetition) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
    >
      <Card className="glass border-l-4 border-l-draw">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-draw" />
            Partidas Legadas
          </CardTitle>
          <CardDescription>
            Adicione partidas históricas anteriores ao sistema. 
            Elas contam para estatísticas (vitórias, derrotas) mas <strong>não afetam o ranking</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                variant="outline" 
                className="w-full gap-2 border-draw/50 hover:bg-draw/10"
                disabled={players.length < 2}
              >
                <Plus className="h-4 w-4" />
                Adicionar Partida Legada
              </Button>
            </DialogTrigger>
            <DialogContent className="glass max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <History className="h-5 w-5 text-draw" />
                  Registrar Partida Legada
                </DialogTitle>
                <DialogDescription>
                  Esta partida será registrada apenas para estatísticas. 
                  O ranking atual não será alterado.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                {/* Date - Required for legacy matches */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Data da Partida *
                  </Label>
                  <Input
                    type="datetime-local"
                    value={playedAt}
                    onChange={e => setPlayedAt(e.target.value)}
                    max={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
                  />
                </div>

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

                {/* Sets Score */}
                <div className="space-y-2">
                  <Label>Placar (Sets)</Label>
                  <Select value={setsScore} onValueChange={setSetsScore}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SET_OPTIONS.map(option => (
                        <SelectItem key={option} value={option}>
                          {option.replace('-', ' × ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label>Notas (opcional)</Label>
                  <Textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Observações sobre a partida histórica..."
                    className="resize-none"
                  />
                </div>

                {/* Warning */}
                <div className="p-3 rounded-lg bg-draw/10 border border-draw/30 text-sm text-draw">
                  ⚠️ Partidas legadas não alteram o ranking. Use apenas para histórico anterior ao sistema.
                </div>
              </div>

              <DialogFooter>
                <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!playerAId || !playerBId || !playedAt || submitting}
                  className="bg-draw hover:bg-draw/90 text-primary-foreground"
                >
                  {submitting ? 'Registrando...' : 'Registrar Legado'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {players.length < 2 && (
            <p className="text-sm text-muted-foreground mt-2">
              Adicione pelo menos 2 jogadores para registrar partidas.
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
