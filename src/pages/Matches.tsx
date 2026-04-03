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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { MatchCard } from '@/components/matches/MatchCard';

// Valid set combinations for dropdown
const SET_OPTIONS = ALLOWED_SETS.map(s => `${s.a}-${s.b}`);

export default function Matches() {
  const { currentCompetition } = useCompetition();
  const { players, loading: playersLoading } = useCompetitionPlayers();
  const { matches, loading: matchesLoading, createMatch, updateMatch, deleteMatch } = useNewMatches();
  const { isAdmin } = useCompetitionMembers();
  
  const [filterPlayerId, setFilterPlayerId] = useState<string>('all');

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
    <div className="space-y-4 pt-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Partidas</h1>
        <p className="text-sm text-muted-foreground">{matches.length} partidas</p>
      </div>

      {/* Filter by player */}
      <Select value={filterPlayerId} onValueChange={setFilterPlayerId}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Todos os jogadores" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os jogadores</SelectItem>
          {players.filter(p => p.is_active !== false).map(p => (
            <SelectItem key={p.id} value={p.id}>
              {p.profile?.display_name || 'Jogador'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Match list using MatchCard */}
      {players.length < 2 ? (
        <Card className="bg-card rounded-2xl shadow-card">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Swords className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Adicione pelo menos 2 jogadores</p>
            <Link to="/players" className="mt-4">
              <Button>Adicionar Jogadores</Button>
            </Link>
          </CardContent>
        </Card>
      ) : filteredMatches.length === 0 ? (
        <Card className="bg-card rounded-2xl shadow-card">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Swords className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhuma partida registrada</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredMatches.map((match, index) => (
            <MatchItem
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

function MatchItem({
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
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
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
    <>
      <MatchCard
        playerAName={match.player_a?.profile?.display_name || 'Desconhecido'}
        playerBName={match.player_b?.profile?.display_name || 'Desconhecido'}
        setsA={setsA}
        setsB={setsB}
        deltaA={match.delta_a}
        playedAt={match.played_at}
        isAdmin={isAdmin}
        onEdit={openEditDialog}
        onDelete={() => setDeleteDialogOpen(true)}
      />

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-card rounded-2xl max-w-md max-h-[90vh] overflow-y-auto">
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
              className=""
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-card rounded-2xl shadow-card">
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
    </>
  );
}
