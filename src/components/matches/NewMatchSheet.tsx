import { useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCompetitionPlayers, CompetitionPlayerWithProfile } from '@/hooks/useCompetitionPlayers';
import { useNewMatches } from '@/hooks/useNewMatches';
import { useCompetition } from '@/contexts/CompetitionContext';
import { ScoreChips } from './ScoreChips';
import { EloPreview } from './EloPreview';
import { cn } from '@/lib/utils';

interface NewMatchSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Step = 'players' | 'score' | 'done';

export function NewMatchSheet({ open, onOpenChange }: NewMatchSheetProps) {
  const { players } = useCompetitionPlayers();
  const { createMatch } = useNewMatches();
  const { currentCompetition } = useCompetition();

  const [step, setStep] = useState<Step>('players');
  const [playerA, setPlayerA] = useState<CompetitionPlayerWithProfile | null>(null);
  const [playerB, setPlayerB] = useState<CompetitionPlayerWithProfile | null>(null);
  const [setsScore, setSetsScore] = useState('2-0');
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ deltaA: number; deltaB: number } | null>(null);

  const activePlayers = players.filter(p => p.is_active !== false);
  const filteredPlayers = search.trim()
    ? activePlayers.filter(p => p.profile?.display_name?.toLowerCase().includes(search.toLowerCase()))
    : activePlayers;

  const reset = () => {
    setStep('players');
    setPlayerA(null);
    setPlayerB(null);
    setSetsScore('2-0');
    setSearch('');
    setResult(null);
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) reset();
    onOpenChange(isOpen);
  };

  const handleSelectPlayer = (player: CompetitionPlayerWithProfile) => {
    if (!playerA) {
      setPlayerA(player);
    } else if (!playerB && player.id !== playerA.id) {
      setPlayerB(player);
    }
  };

  const handleSubmit = async () => {
    if (!playerA || !playerB) return;
    setSubmitting(true);

    const [setsA, setsB] = setsScore.split('-').map(Number);
    const match = await createMatch(playerA.id, playerB.id, setsA, setsB, new Date());

    if (match) {
      setResult({ deltaA: match.delta_a, deltaB: -match.delta_a });
      setStep('done');
    }
    setSubmitting(false);
  };

  const nameA = playerA?.profile?.display_name || '';
  const nameB = playerB?.profile?.display_name || '';
  const [setsA, setsB] = setsScore.split('-').map(Number);

  return (
    <Drawer open={open} onOpenChange={handleClose}>
      <DrawerContent className="max-h-[85vh]">
        <DrawerHeader className="pb-2">
          <DrawerTitle className="text-xl font-extrabold">
            {step === 'players' && 'Nova Partida'}
            {step === 'score' && 'Placar'}
            {step === 'done' && 'Registrada!'}
          </DrawerTitle>
        </DrawerHeader>

        <div className="px-4 pb-6 overflow-y-auto">
          {/* STEP 1: Players */}
          {step === 'players' && (
            <div className="space-y-4">
              {playerA && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/20">
                  <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
                    {nameA.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-sm">{nameA}</div>
                    <div className="text-xs text-muted-foreground">{playerA.current_rating}</div>
                  </div>
                  <Check className="h-4 w-4 text-primary" />
                </div>
              )}

              {playerA && (
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs font-bold text-muted-foreground tracking-widest">VS</span>
                  <div className="flex-1 h-px bg-border" />
                </div>
              )}

              {playerB ? (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/20">
                  <div className="w-9 h-9 rounded-lg bg-blue-500 text-white flex items-center justify-center text-xs font-bold">
                    {nameB.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-sm">{nameB}</div>
                    <div className="text-xs text-muted-foreground">{playerB.current_rating}</div>
                  </div>
                  <Check className="h-4 w-4 text-primary" />
                </div>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    {playerA ? 'Selecione o adversario' : 'Selecione os jogadores'}
                  </p>

                  {activePlayers.length > 8 && (
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="pl-10 h-9"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5 max-h-[40vh] overflow-y-auto">
                    {filteredPlayers
                      .filter(p => p.id !== playerA?.id)
                      .map(player => (
                        <button
                          key={player.id}
                          onClick={() => handleSelectPlayer(player)}
                          className="w-full flex items-center gap-3 p-3 rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-all text-left"
                        >
                          <div className="w-9 h-9 rounded-lg bg-secondary text-secondary-foreground flex items-center justify-center text-xs font-bold">
                            {(player.profile?.display_name || '??').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{player.profile?.display_name || 'Jogador'}</div>
                          </div>
                          <span className="text-xs text-muted-foreground font-semibold">{player.current_rating}</span>
                        </button>
                      ))}
                  </div>
                </>
              )}

              <Button
                className="w-full h-12 text-base font-bold rounded-xl"
                disabled={!playerA || !playerB}
                onClick={() => setStep('score')}
              >
                Proximo
              </Button>
            </div>
          )}

          {/* STEP 2: Score */}
          {step === 'score' && playerA && playerB && (
            <div className="space-y-5">
              <div className="flex items-center justify-center gap-5 p-3 rounded-xl bg-secondary/50">
                <div className="text-center">
                  <div className="w-10 h-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold mx-auto">
                    {nameA.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-xs font-semibold mt-1">{nameA.split(' ')[0]}</div>
                  <div className="text-[10px] text-muted-foreground">{playerA.current_rating}</div>
                </div>
                <span className="text-sm font-extrabold text-muted-foreground">VS</span>
                <div className="text-center">
                  <div className="w-10 h-10 rounded-lg bg-blue-500 text-white flex items-center justify-center text-xs font-bold mx-auto">
                    {nameB.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-xs font-semibold mt-1">{nameB.split(' ')[0]}</div>
                  <div className="text-[10px] text-muted-foreground">{playerB.current_rating}</div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Resultado (Sets)
                </label>
                <div className="mt-2">
                  <ScoreChips value={setsScore} onChange={setSetsScore} />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Impacto no Rating
                </label>
                <div className="mt-2">
                  <EloPreview
                    playerAName={nameA.split(' ')[0]}
                    playerBName={nameB.split(' ')[0]}
                    ratingA={playerA.current_rating}
                    ratingB={playerB.current_rating}
                    setsA={setsA}
                    setsB={setsB}
                    kFactor={currentCompetition?.k_factor || 64}
                  />
                </div>
              </div>

              <Button
                className="w-full h-12 text-base font-bold rounded-xl"
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting ? 'Registrando...' : 'Registrar Partida'}
              </Button>
            </div>
          )}

          {/* STEP 3: Done */}
          {step === 'done' && playerA && playerB && result && (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-win/10 border border-win/20 text-center">
                <div className="text-3xl mb-2">&#10003;</div>
                <div className="font-extrabold text-lg">Partida Registrada!</div>
                <div className="text-sm text-muted-foreground">Ranking atualizado</div>
              </div>

              <div className="flex items-center justify-center gap-4">
                <div className="text-center">
                  <div className="w-11 h-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold mx-auto">
                    {nameA.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-xs font-bold mt-1.5">{nameA.split(' ')[0]}</div>
                  <div className={cn(
                    'text-sm font-extrabold mt-0.5',
                    result.deltaA >= 0 ? 'text-win' : 'text-loss'
                  )}>
                    {result.deltaA >= 0 ? '+' : ''}{result.deltaA}
                  </div>
                </div>

                <div className="text-2xl font-black tracking-wider">{setsScore}</div>

                <div className="text-center">
                  <div className="w-11 h-11 rounded-xl bg-blue-500 text-white flex items-center justify-center text-sm font-bold mx-auto">
                    {nameB.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-xs font-bold mt-1.5">{nameB.split(' ')[0]}</div>
                  <div className={cn(
                    'text-sm font-extrabold mt-0.5',
                    result.deltaB >= 0 ? 'text-win' : 'text-loss'
                  )}>
                    {result.deltaB >= 0 ? '+' : ''}{result.deltaB}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 h-12 rounded-xl font-bold"
                  onClick={reset}
                >
                  Nova Partida
                </Button>
                <Button
                  className="flex-1 h-12 rounded-xl font-bold"
                  onClick={() => handleClose(false)}
                >
                  Ver Ranking
                </Button>
              </div>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
