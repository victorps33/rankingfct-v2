import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Swords, Plus, Calendar, Trash2, ArrowRightLeft, ChevronDown, Pencil, TrendingUp, TrendingDown, Percent, History } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useNewMatches, MatchWithPlayers } from '@/hooks/useNewMatches';
import { useCompetitionPlayers, CompetitionPlayerWithProfile } from '@/hooks/useCompetitionPlayers';
import { useCompetition } from '@/contexts/CompetitionContext';
import { useCompetitionMembers } from '@/hooks/useCompetitionMembers';
import { getMatchResultFromSets, getMatchResult, formatDelta, formatSetDetails, SetDetail, ALLOWED_SETS, calculateExpectedScore, calculateNewRatingsFromSets } from '@/lib/elo';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

// Valid set combinations for dropdown
const SET_OPTIONS = ALLOWED_SETS.map(s => `${s.a}-${s.b}`);

export default function Matches() {
  const { currentCompetition } = useCompetition();
  const { players, loading: playersLoading } = useCompetitionPlayers();
  const { matches, loading: matchesLoading, createMatch, updateMatch, deleteMatch } = useNewMatches();
  const { isAdmin } = useCompetitionMembers();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [playerAId, setPlayerAId] = useState('');
  const [playerBId, setPlayerBId] = useState('');
  const [setsScore, setSetsScore] = useState('2-0');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filterPlayerId, setFilterPlayerId] = useState<string>('all');
  
  // Set details state
  const [showSetDetails, setShowSetDetails] = useState(false);
  const [setDetails, setSetDetails] = useState<SetDetail[]>([]);

  const resetForm = () => {
    setPlayerAId('');
    setPlayerBId('');
    setSetsScore('2-0');
    setNotes('');
    setShowSetDetails(false);
    setSetDetails([]);
  };

  const handleSetsScoreChange = (value: string) => {
    setSetsScore(value);
    // Update set details based on the new score
    const [a, b] = value.split('-').map(Number);
    const totalSets = a + b;
    
    // Resize set details array
    const newDetails: SetDetail[] = [];
    for (let i = 0; i < totalSets; i++) {
      newDetails.push(setDetails[i] || {
        setNumber: i + 1,
        gamesA: 0,
        gamesB: 0,
        tiebreakA: null,
        tiebreakB: null,
      });
    }
    setSetDetails(newDetails);
  };

  const updateSetDetail = (index: number, field: keyof SetDetail, value: number | null) => {
    const newDetails = [...setDetails];
    newDetails[index] = { ...newDetails[index], [field]: value };
    setSetDetails(newDetails);
  };

  const handleSubmit = async () => {
    if (!playerAId || !playerBId) return;
    setSubmitting(true);
    
    const [setsA, setsB] = setsScore.split('-').map(Number);
    const details = showSetDetails && setDetails.length > 0 ? setDetails : undefined;
    
    const result = await createMatch(playerAId, playerBId, setsA, setsB, new Date(), notes, details);
    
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

  const [currentSetsA, currentSetsB] = setsScore.split('-').map(Number);
  const totalSets = currentSetsA + currentSetsB;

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
          <DialogContent className="glass max-w-md max-h-[90vh] overflow-y-auto">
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
                      {players.filter(p => p.id !== playerBId && p.is_active !== false).map(player => (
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
                      {players.filter(p => p.id !== playerAId && p.is_active !== false).map(player => (
                        <SelectItem key={player.id} value={player.id}>
                          {player.profile?.display_name || 'Jogador'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Match Simulation Preview */}
              {playerAId && playerBId && (
                <MatchSimulationPreview
                  playerA={players.find(p => p.id === playerAId)!}
                  playerB={players.find(p => p.id === playerBId)!}
                  kFactor={currentCompetition?.k_factor || 64}
                  allPlayers={players}
                />
              )}

              {/* Sets Score */}
              <div className="space-y-2">
                <Label>Placar (Sets)</Label>
                <Select value={setsScore} onValueChange={handleSetsScoreChange}>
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
                <p className="text-xs text-muted-foreground">
                  {currentSetsA === currentSetsB ? 'Empate: rating não será alterado' : 
                    currentSetsA > currentSetsB ? 'Jogador A venceu' : 'Jogador B venceu'}
                </p>
              </div>

              {/* Set Details (Collapsible) */}
              <Collapsible open={showSetDetails} onOpenChange={setShowSetDetails}>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-between p-0 h-auto hover:bg-transparent">
                    <span className="text-sm text-muted-foreground">Detalhes dos sets (games)</span>
                    <ChevronDown className={cn(
                      "h-4 w-4 text-muted-foreground transition-transform",
                      showSetDetails && "rotate-180"
                    )} />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-3 pt-3">
                  {Array.from({ length: totalSets }, (_, i) => (
                    <SetDetailInput
                      key={i}
                      setNumber={i + 1}
                      detail={setDetails[i] || { setNumber: i + 1, gamesA: 0, gamesB: 0, tiebreakA: null, tiebreakB: null }}
                      onChange={(field, value) => updateSetDetail(i, field, value)}
                    />
                  ))}
                </CollapsibleContent>
              </Collapsible>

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
            <MatchCard 
              key={match.id} 
              match={match} 
              index={index} 
              onDelete={deleteMatch} 
              onUpdate={updateMatch}
              isAdmin={isAdmin} 
            />
          ))}
        </div>
      )}
    </div>
  );
}
function MatchSimulationPreview({
  playerA,
  playerB,
  kFactor,
  allPlayers,
}: {
  playerA: CompetitionPlayerWithProfile;
  playerB: CompetitionPlayerWithProfile;
  kFactor: number;
  allPlayers: CompetitionPlayerWithProfile[];
}) {
  const simulation = useMemo(() => {
    const ratingA = playerA.current_rating;
    const ratingB = playerB.current_rating;
    
    const expectedA = calculateExpectedScore(ratingA, ratingB);
    const expectedB = 1 - expectedA;
    
    const { deltaA: deltaAWin } = calculateNewRatingsFromSets(ratingA, ratingB, 2, 0, kFactor);
    const { deltaA: deltaALoss } = calculateNewRatingsFromSets(ratingA, ratingB, 0, 2, kFactor);
    
    // Calculate current ranking positions
    const sortedByRating = [...allPlayers].sort((a, b) => b.current_rating - a.current_rating);
    const currentRankA = sortedByRating.findIndex(p => p.id === playerA.id) + 1;
    const currentRankB = sortedByRating.findIndex(p => p.id === playerB.id) + 1;
    
    // Simulate rankings if A wins
    const ratingsIfAWins = allPlayers.map(p => ({
      id: p.id,
      rating: p.id === playerA.id ? ratingA + deltaAWin : p.id === playerB.id ? ratingB - deltaAWin : p.current_rating,
    }));
    ratingsIfAWins.sort((a, b) => b.rating - a.rating);
    const rankAIfAWins = ratingsIfAWins.findIndex(p => p.id === playerA.id) + 1;
    const rankBIfAWins = ratingsIfAWins.findIndex(p => p.id === playerB.id) + 1;
    
    // Simulate rankings if B wins
    const ratingsIfBWins = allPlayers.map(p => ({
      id: p.id,
      rating: p.id === playerA.id ? ratingA + deltaALoss : p.id === playerB.id ? ratingB - deltaALoss : p.current_rating,
    }));
    ratingsIfBWins.sort((a, b) => b.rating - a.rating);
    const rankAIfBWins = ratingsIfBWins.findIndex(p => p.id === playerA.id) + 1;
    const rankBIfBWins = ratingsIfBWins.findIndex(p => p.id === playerB.id) + 1;
    
    return {
      ratingA,
      ratingB,
      ratingDiff: ratingA - ratingB,
      probA: expectedA * 100,
      probB: expectedB * 100,
      pointsAWin: deltaAWin,
      pointsALoss: deltaALoss,
      pointsBWin: -deltaALoss,
      pointsBLoss: -deltaAWin,
      currentRankA,
      currentRankB,
      rankAIfAWins,
      rankBIfAWins,
      rankAIfBWins,
      rankBIfBWins,
      ratingAIfAWins: ratingA + deltaAWin,
      ratingBIfAWins: ratingB - deltaAWin,
      ratingAIfBWins: ratingA + deltaALoss,
      ratingBIfBWins: ratingB - deltaALoss,
    };
  }, [playerA, playerB, kFactor, allPlayers]);

  const nameA = playerA.profile?.display_name || 'Jogador A';
  const nameB = playerB.profile?.display_name || 'Jogador B';
  const shortNameA = nameA.split(' ')[0];
  const shortNameB = nameB.split(' ')[0];

  const formatRankChange = (current: number, next: number) => {
    const diff = current - next; // positive = moved up
    if (diff > 0) return <span className="text-win text-xs font-medium">▲{diff}</span>;
    if (diff < 0) return <span className="text-loss text-xs font-medium">▼{Math.abs(diff)}</span>;
    return <span className="text-muted-foreground text-xs">–</span>;
  };

  return (
    <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium text-primary">
        <Percent className="h-4 w-4" />
        Simulação do Confronto
      </div>
      
      {/* Ratings */}
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        <div>
          <div className="text-muted-foreground text-xs">Rating</div>
          <div className="font-bold">{simulation.ratingA}</div>
        </div>
        <div>
          <div className="text-muted-foreground text-xs">Diferença</div>
          <div className={cn(
            "font-bold",
            simulation.ratingDiff > 0 ? "text-win" : simulation.ratingDiff < 0 ? "text-loss" : ""
          )}>
            {simulation.ratingDiff > 0 ? '+' : ''}{simulation.ratingDiff}
          </div>
        </div>
        <div>
          <div className="text-muted-foreground text-xs">Rating</div>
          <div className="font-bold">{simulation.ratingB}</div>
        </div>
      </div>

      {/* Win Probability Bar */}
      <div className="space-y-1">
        <div className="text-xs text-muted-foreground text-center">Probabilidade de vitória</div>
        <div className="flex h-6 rounded-full overflow-hidden bg-muted">
          <div 
            className="bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground transition-all"
            style={{ width: `${simulation.probA}%` }}
          >
            {simulation.probA >= 15 && `${simulation.probA.toFixed(0)}%`}
          </div>
          <div 
            className="bg-secondary flex items-center justify-center text-xs font-bold text-secondary-foreground transition-all"
            style={{ width: `${simulation.probB}%` }}
          >
            {simulation.probB >= 15 && `${simulation.probB.toFixed(0)}%`}
          </div>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{nameA}</span>
          <span>{nameB}</span>
        </div>
      </div>

      {/* Scenario Preview */}
      <div className="grid grid-cols-2 gap-3">
        {/* If A wins */}
        <div className="p-3 rounded-md bg-win/10 border border-win/20 space-y-2">
          <div className="text-xs text-muted-foreground font-medium">Se {shortNameA} vencer</div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{shortNameA}</span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-win">{simulation.ratingAIfAWins}</span>
                <span className="text-xs text-win">(+{simulation.pointsAWin})</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{shortNameB}</span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-loss">{simulation.ratingBIfAWins}</span>
                <span className="text-xs text-loss">({-simulation.pointsAWin})</span>
              </div>
            </div>
            <div className="border-t border-win/20 pt-1.5 mt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Ranking</span>
                <div className="flex items-center gap-2">
                  <span>{shortNameA}: {simulation.rankAIfAWins}º {formatRankChange(simulation.currentRankA, simulation.rankAIfAWins)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span></span>
                <div className="flex items-center gap-2">
                  <span>{shortNameB}: {simulation.rankBIfAWins}º {formatRankChange(simulation.currentRankB, simulation.rankBIfAWins)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* If B wins */}
        <div className="p-3 rounded-md bg-win/10 border border-win/20 space-y-2">
          <div className="text-xs text-muted-foreground font-medium">Se {shortNameB} vencer</div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{shortNameB}</span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-win">{simulation.ratingBIfBWins}</span>
                <span className="text-xs text-win">(+{simulation.pointsBWin})</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{shortNameA}</span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-loss">{simulation.ratingAIfBWins}</span>
                <span className="text-xs text-loss">({simulation.pointsALoss})</span>
              </div>
            </div>
            <div className="border-t border-win/20 pt-1.5 mt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Ranking</span>
                <div className="flex items-center gap-2">
                  <span>{shortNameB}: {simulation.rankBIfBWins}º {formatRankChange(simulation.currentRankB, simulation.rankBIfBWins)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span></span>
                <div className="flex items-center gap-2">
                  <span>{shortNameA}: {simulation.rankAIfBWins}º {formatRankChange(simulation.currentRankA, simulation.rankAIfBWins)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


function SetDetailInput({
  setNumber,
  detail,
  onChange,
}: {
  setNumber: number;
  detail: SetDetail;
  onChange: (field: keyof SetDetail, value: number | null) => void;
}) {
  const [hasTiebreak, setHasTiebreak] = useState(detail.tiebreakA != null);

  const handleTiebreakToggle = (checked: boolean) => {
    setHasTiebreak(checked);
    if (!checked) {
      onChange('tiebreakA', null);
      onChange('tiebreakB', null);
    }
  };

  return (
    <div className="p-3 rounded-lg bg-muted/30 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Set {setNumber}</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Tie-break</span>
          <Switch checked={hasTiebreak} onCheckedChange={handleTiebreakToggle} />
        </div>
      </div>
      
      <div className="grid grid-cols-3 gap-2 items-center">
        <Input
          type="number"
          min={0}
          max={7}
          value={detail.gamesA === 0 ? '0' : (detail.gamesA || '')}
          onChange={e => onChange('gamesA', e.target.value === '' ? 0 : parseInt(e.target.value))}
          placeholder="Games A"
          className="text-center"
        />
        <span className="text-center text-muted-foreground">-</span>
        <Input
          type="number"
          min={0}
          max={7}
          value={detail.gamesB === 0 ? '0' : (detail.gamesB || '')}
          onChange={e => onChange('gamesB', e.target.value === '' ? 0 : parseInt(e.target.value))}
          placeholder="Games B"
          className="text-center"
        />
      </div>

      {hasTiebreak && (
        <div className="grid grid-cols-3 gap-2 items-center">
          <Input
            type="number"
            min={0}
            value={detail.tiebreakA ?? ''}
            onChange={e => onChange('tiebreakA', e.target.value ? parseInt(e.target.value) : null)}
            placeholder="TB A"
            className="text-center text-sm"
          />
          <span className="text-center text-xs text-muted-foreground">Tie-break</span>
          <Input
            type="number"
            min={0}
            value={detail.tiebreakB ?? ''}
            onChange={e => onChange('tiebreakB', e.target.value ? parseInt(e.target.value) : null)}
            placeholder="TB B"
            className="text-center text-sm"
          />
        </div>
      )}
    </div>
  );
}

function MatchCard({
  match,
  index,
  onDelete,
  onUpdate,
  isAdmin,
}: {
  match: MatchWithPlayers;
  index: number;
  onDelete: (id: string) => Promise<void>;
  onUpdate: (matchId: string, setsA: number, setsB: number, notes?: string, setDetails?: SetDetail[]) => Promise<boolean>;
  isAdmin: boolean;
}) {
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editSetsScore, setEditSetsScore] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editSetDetails, setEditSetDetails] = useState<SetDetail[]>([]);
  const [showEditSetDetails, setShowEditSetDetails] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Use sets if available, otherwise fall back to score for legacy matches
  const setsA = match.sets_a ?? match.score_a;
  const setsB = match.sets_b ?? match.score_b;
  const hasSets = match.sets_a != null && match.sets_b != null;
  
  const result = hasSets 
    ? getMatchResultFromSets(setsA, setsB)
    : getMatchResult(match.score_a, match.score_b);
  
  const deltaA = formatDelta(match.delta_a);
  const deltaB = formatDelta(-match.delta_a);
  
  const setDetailsStr = formatSetDetails(match.set_details);

  const openEditDialog = () => {
    setEditSetsScore(`${setsA}-${setsB}`);
    setEditNotes(match.notes || '');
    setEditSetDetails(match.set_details || []);
    setShowEditSetDetails(match.set_details && match.set_details.length > 0 ? true : false);
    setEditDialogOpen(true);
  };

  const handleEditSetsScoreChange = (value: string) => {
    setEditSetsScore(value);
    const [a, b] = value.split('-').map(Number);
    const totalSets = a + b;
    
    const newDetails: SetDetail[] = [];
    for (let i = 0; i < totalSets; i++) {
      newDetails.push(editSetDetails[i] || {
        setNumber: i + 1,
        gamesA: 0,
        gamesB: 0,
        tiebreakA: null,
        tiebreakB: null,
      });
    }
    setEditSetDetails(newDetails);
  };

  const updateEditSetDetail = (idx: number, field: keyof SetDetail, value: number | null) => {
    const newDetails = [...editSetDetails];
    newDetails[idx] = { ...newDetails[idx], [field]: value };
    setEditSetDetails(newDetails);
  };

  const handleEditSubmit = async () => {
    setSubmitting(true);
    const [newSetsA, newSetsB] = editSetsScore.split('-').map(Number);
    const details = showEditSetDetails && editSetDetails.length > 0 ? editSetDetails : undefined;
    
    const success = await onUpdate(match.id, newSetsA, newSetsB, editNotes, details);
    
    if (success) {
      setEditDialogOpen(false);
    }
    setSubmitting(false);
  };

  const [currentEditSetsA, currentEditSetsB] = editSetsScore ? editSetsScore.split('-').map(Number) : [0, 0];
  const totalEditSets = currentEditSetsA + currentEditSetsB;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
    >
      <Card className={cn(
        "glass hover:border-primary/30 transition-colors",
        match.is_legacy && "border-l-4 border-l-draw"
      )}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-4">
            {/* Date */}
            <div className="hidden sm:flex flex-col items-center text-center min-w-[80px]">
              {match.is_legacy ? (
                <History className="h-4 w-4 text-draw mb-1" />
              ) : (
                <Calendar className="h-4 w-4 text-muted-foreground mb-1" />
              )}
              <span className={cn("text-sm", match.is_legacy ? "text-draw" : "text-muted-foreground")}>
                {format(new Date(match.played_at), 'dd/MM', { locale: ptBR })}
              </span>
              <span className={cn("text-xs", match.is_legacy ? "text-draw/70" : "text-muted-foreground")}>
                {match.is_legacy ? 'Legado' : format(new Date(match.played_at), 'HH:mm')}
              </span>
            </div>

            {/* Match Info */}
            <div className="flex-1 flex flex-col items-center gap-1">
              <div className="flex items-center justify-center gap-3 w-full">
                {/* Player A */}
                <div className="flex-1 text-right">
                  <Link
                    to={`/players/${match.player_a.id}`}
                    className="font-semibold hover:text-primary transition-colors"
                  >
                    {match.player_a.profile?.display_name || 'Jogador'}
                  </Link>
                  {match.is_legacy ? (
                    <div className="text-xs text-draw">Legado (sem pontos)</div>
                  ) : (
                    <div className="text-sm text-muted-foreground">
                      {match.rating_before_a} → {match.rating_after_a}
                      <span className={cn('ml-1', deltaA.colorClass)}>({deltaA.text})</span>
                    </div>
                  )}
                </div>

                {/* Score (Sets) */}
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'score-display',
                      result === 'win' && 'text-win',
                      result === 'loss' && 'text-loss',
                      result === 'draw' && 'text-draw'
                    )}
                  >
                    {setsA}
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
                    {setsB}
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
                  {match.is_legacy ? (
                    <div className="text-xs text-draw">Legado (sem pontos)</div>
                  ) : (
                    <div className="text-sm text-muted-foreground">
                      {match.rating_before_b} → {match.rating_after_b}
                      <span className={cn('ml-1', deltaB.colorClass)}>({deltaB.text})</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Set Details (Games) */}
              {setDetailsStr && (
                <p className="text-xs text-muted-foreground">
                  Sets: {setDetailsStr}
                </p>
              )}
            </div>

            {/* Actions */}
            {isAdmin && (
              <div className="flex items-center gap-1">
                {/* Edit Button */}
                <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-muted-foreground hover:text-primary"
                      onClick={openEditDialog}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="glass max-w-md max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Editar Partida</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                      {/* Players (read-only) */}
                      <div className="grid grid-cols-5 gap-2 items-center">
                        <div className="col-span-2 text-center">
                          <Label className="text-muted-foreground text-xs">Jogador A</Label>
                          <p className="font-semibold">{match.player_a.profile?.display_name || 'Jogador'}</p>
                        </div>
                        <div className="flex justify-center">
                          <ArrowRightLeft className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="col-span-2 text-center">
                          <Label className="text-muted-foreground text-xs">Jogador B</Label>
                          <p className="font-semibold">{match.player_b.profile?.display_name || 'Jogador'}</p>
                        </div>
                      </div>

                      {/* Sets Score */}
                      <div className="space-y-2">
                        <Label>Placar (Sets)</Label>
                        <Select value={editSetsScore} onValueChange={handleEditSetsScoreChange}>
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
                        <p className="text-xs text-muted-foreground">
                          {currentEditSetsA === currentEditSetsB ? 'Empate: rating não será alterado' : 
                            currentEditSetsA > currentEditSetsB ? 'Jogador A venceu' : 'Jogador B venceu'}
                        </p>
                      </div>

                      {/* Set Details (Collapsible) */}
                      <Collapsible open={showEditSetDetails} onOpenChange={setShowEditSetDetails}>
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" className="w-full justify-between p-0 h-auto hover:bg-transparent">
                            <span className="text-sm text-muted-foreground">Detalhes dos sets (games)</span>
                            <ChevronDown className={cn(
                              "h-4 w-4 text-muted-foreground transition-transform",
                              showEditSetDetails && "rotate-180"
                            )} />
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="space-y-3 pt-3">
                          {Array.from({ length: totalEditSets }, (_, i) => (
                            <SetDetailInput
                              key={i}
                              setNumber={i + 1}
                              detail={editSetDetails[i] || { setNumber: i + 1, gamesA: 0, gamesB: 0, tiebreakA: null, tiebreakB: null }}
                              onChange={(field, value) => updateEditSetDetail(i, field, value)}
                            />
                          ))}
                        </CollapsibleContent>
                      </Collapsible>

                      {/* Notes */}
                      <div className="space-y-2">
                        <Label>Notas (opcional)</Label>
                        <Textarea
                          value={editNotes}
                          onChange={e => setEditNotes(e.target.value)}
                          placeholder="Observações sobre a partida..."
                          className="resize-none"
                        />
                      </div>
                    </div>

                    <DialogFooter>
                      <Button variant="ghost" onClick={() => setEditDialogOpen(false)}>
                        Cancelar
                      </Button>
                      <Button
                        onClick={handleEditSubmit}
                        disabled={submitting}
                        className="glow-primary"
                      >
                        Salvar
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                {/* Delete Button */}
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
              </div>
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
