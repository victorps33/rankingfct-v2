import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, TrendingUp, Swords, ChevronDown, Pencil } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { CompetitionPlayerWithProfile } from '@/hooks/useCompetitionPlayers';
import { MatchWithPlayers } from '@/hooks/useNewMatches';
import { getMatchResult, formatDelta } from '@/lib/elo';

interface PlayerStats {
  wins: number;
  losses: number;
  draws: number;
  games: number;
}

interface MostPlayed {
  name: string;
  count: number;
}

interface PlayerCardProps {
  player: CompetitionPlayerWithProfile;
  stats: PlayerStats;
  mostPlayed: MostPlayed | null;
  playerMatches: MatchWithPlayers[];
  index: number;
  isAdmin: boolean;
  onRemove: (playerId: string) => void;
  onUpdateProfile?: (profileId: string, displayName: string) => Promise<boolean>;
  onUpdateRating?: (playerId: string, newRating: number) => Promise<boolean>;
}

export function PlayerCard({
  player,
  stats,
  mostPlayed,
  playerMatches,
  index,
  isAdmin,
  onRemove,
  onUpdateProfile,
  onUpdateRating,
}: PlayerCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editName, setEditName] = useState(player.profile?.display_name || '');
  const [editRating, setEditRating] = useState(player.current_rating);
  const [saving, setSaving] = useState(false);
  
  const winRate = stats.games > 0 
    ? Math.round((stats.wins / stats.games) * 100) 
    : 0;

  const handleSavePlayer = async () => {
    if (!editName.trim()) return;
    setSaving(true);
    
    let success = true;
    
    // Update profile name if changed
    if (onUpdateProfile && editName.trim() !== player.profile?.display_name) {
      success = await onUpdateProfile(player.profile_id, editName.trim());
    }
    
    // Update rating if changed
    if (success && onUpdateRating && editRating !== player.current_rating) {
      success = await onUpdateRating(player.id, editRating);
    }
    
    setSaving(false);
    if (success) {
      setEditDialogOpen(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.05 }}
    >
      <Card className={cn(
        "glass transition-all",
        isExpanded ? "border-primary/50" : "hover:border-primary/30"
      )}>
        <CardContent className="p-4">
          {/* Header - Clickable to expand */}
          <div 
            className="cursor-pointer"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3 flex-1">
                <div className="min-w-0 flex-1">
                  <Link 
                    to={`/players/${player.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold truncate hover:text-primary transition-colors block"
                  >
                    {player.profile?.display_name || 'Jogador'}
                  </Link>
                  <div className="rating-badge bg-rating-badge text-rating-badge-foreground inline-block mt-1">
                    {player.current_rating}
                  </div>
                </div>
                <ChevronDown 
                  className={cn(
                    "h-5 w-5 text-muted-foreground transition-transform",
                    isExpanded && "rotate-180"
                  )} 
                />
              </div>

              {isAdmin && (
                <div 
                  className="flex gap-1 ml-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-primary"
                    onClick={() => {
                      setEditName(player.profile?.display_name || '');
                      setEditRating(player.current_rating);
                      setEditDialogOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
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
                          O jogador será removido da competição.
                          O perfil global será mantido.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => onRemove(player.id)}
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

            {/* Stats Grid */}
            <div className="pt-3 border-t border-border/50">
              <div className="grid grid-cols-4 gap-3">
                {/* Games */}
                <div className="text-center p-2 rounded-lg bg-secondary/50">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Swords className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <div className="font-bold text-lg">{stats.games}</div>
                  <div className="text-xs text-muted-foreground">Jogos</div>
                </div>

                {/* Wins */}
                <div className="text-center p-2 rounded-lg bg-win/10">
                  <div className="font-bold text-lg text-win">{stats.wins}</div>
                  <div className="text-xs text-muted-foreground">Vitórias</div>
                </div>

                {/* Losses */}
                <div className="text-center p-2 rounded-lg bg-loss/10">
                  <div className="font-bold text-lg text-loss">{stats.losses}</div>
                  <div className="text-xs text-muted-foreground">Derrotas</div>
                </div>

                {/* Win Rate */}
                <div className="text-center p-2 rounded-lg bg-primary/10">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <TrendingUp className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div className={cn(
                    "font-bold text-lg",
                    winRate >= 50 ? "text-primary" : "text-muted-foreground"
                  )}>
                    {winRate}%
                  </div>
                  <div className="text-xs text-muted-foreground">Aprov.</div>
                </div>
              </div>

              {/* Additional info row */}
              <div className="flex items-center justify-between mt-3 text-sm">
                {stats.draws > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-draw/10 text-draw">
                    {stats.draws} empate{stats.draws > 1 ? 's' : ''}
                  </span>
                )}
                {mostPlayed && (
                  <span className="text-muted-foreground text-xs ml-auto">
                    Rival + jogado: <span className="font-medium text-foreground">{mostPlayed.name}</span> ({mostPlayed.count}x)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Expanded Matches Section */}
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="pt-4 mt-4 border-t border-border">
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Swords className="h-4 w-4 text-primary" />
                    Histórico de Partidas
                  </h4>
                  
                  {playerMatches.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Nenhuma partida registrada
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                      {playerMatches.slice(0, 10).map((match) => (
                        <MatchItem 
                          key={match.id} 
                          match={match} 
                          playerId={player.id} 
                        />
                      ))}
                      {playerMatches.length > 10 && (
                        <Link 
                          to={`/players/${player.id}`}
                          className="block text-center text-sm text-primary hover:underline py-2"
                        >
                          Ver todas as {playerMatches.length} partidas
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Edit Profile Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="glass max-w-sm">
          <DialogHeader>
            <DialogTitle>Editar Jogador</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nome</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Nome do jogador"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-rating">Rating Atual</Label>
              <Input
                id="edit-rating"
                type="number"
                value={editRating}
                onChange={(e) => setEditRating(parseInt(e.target.value) || 0)}
              />
              <p className="text-xs text-muted-foreground">
                Rating inicial: {player.initial_rating}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditDialogOpen(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleSavePlayer}
              disabled={!editName.trim() || saving}
              className="glow-primary"
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

function MatchItem({ match, playerId }: { match: MatchWithPlayers; playerId: string }) {
  const isPlayerA = match.player_a_id === playerId;
  const opponent = isPlayerA ? match.player_b : match.player_a;
  const playerScore = isPlayerA ? match.score_a : match.score_b;
  const opponentScore = isPlayerA ? match.score_b : match.score_a;
  const ratingBefore = isPlayerA ? match.rating_before_a : match.rating_before_b;
  const ratingAfter = isPlayerA ? match.rating_after_a : match.rating_after_b;
  const delta = isPlayerA ? match.delta_a : -match.delta_a;
  
  const result = getMatchResult(match.score_a, match.score_b);
  const playerResult = isPlayerA ? result : (result === 'win' ? 'loss' : result === 'loss' ? 'win' : 'draw');
  const deltaFormatted = formatDelta(delta);

  return (
    <div className={cn(
      "flex items-center gap-3 p-2 rounded-lg bg-secondary/50 text-sm",
      playerResult === 'win' && "border-l-2 border-win",
      playerResult === 'loss' && "border-l-2 border-loss",
      playerResult === 'draw' && "border-l-2 border-draw"
    )}>
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span className={cn(
          "font-bold text-base",
          playerResult === 'win' && "text-win",
          playerResult === 'loss' && "text-loss",
          playerResult === 'draw' && "text-draw"
        )}>
          {playerScore}-{opponentScore}
        </span>
        <span className="text-muted-foreground">vs</span>
        <span className="font-medium truncate">
          {opponent.profile?.display_name || 'Jogador'}
        </span>
      </div>
      
      <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
        <span>{ratingBefore} → {ratingAfter}</span>
        <span className={deltaFormatted.colorClass}>({deltaFormatted.text})</span>
      </div>
      
      <div className="text-xs text-muted-foreground shrink-0 hidden sm:block">
        {format(new Date(match.played_at), 'dd/MM', { locale: ptBR })}
      </div>
    </div>
  );
}
