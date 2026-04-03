import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, ChevronDown, Pencil, Trophy, X, Minus, Power } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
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
  onToggleActive?: (playerId: string, isActive: boolean) => Promise<boolean>;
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
  onToggleActive,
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
    
    if (onUpdateProfile && editName.trim() !== player.profile?.display_name) {
      success = await onUpdateProfile(player.profile_id, editName.trim());
    }
    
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
      transition={{ delay: index * 0.03 }}
    >
      <Card 
        className={cn(
          "bg-card rounded-2xl shadow-card transition-all cursor-pointer",
          !player.is_active && "opacity-50",
          isExpanded ? "border-primary/50" : "hover:border-primary/30"
        )}
        onClick={(e) => {
          // Don't toggle if clicking on interactive elements
          const target = e.target as HTMLElement;
          if (target.closest('a, button, [role="button"], [data-radix-collection-item]')) {
            return;
          }
          if (playerMatches.length > 0) {
            setIsExpanded(!isExpanded);
          }
        }}
      >
        <CardContent className="p-3">
          {/* Compact Header */}
          <div className="flex items-center gap-3">
            {/* Player Info */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Link 
                  to={`/players/${player.id}`}
                  className="font-semibold truncate hover:text-primary transition-colors"
                >
                  {player.profile?.display_name || 'Jogador'}
                </Link>
                <span className="rating-badge bg-rating-badge text-rating-badge-foreground text-xs shrink-0">
                  {player.current_rating}
                </span>
              </div>
              
              {/* Compact Stats Row */}
              <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Trophy className="h-3 w-3 text-win" />
                  <span className="text-win font-medium">{stats.wins}</span>
                  <span className="text-muted-foreground/60">/</span>
                  <span className="text-loss font-medium">{stats.losses}</span>
                  {stats.draws > 0 && (
                    <>
                      <span className="text-muted-foreground/60">/</span>
                      <span className="text-draw font-medium">{stats.draws}</span>
                    </>
                  )}
                </span>
                <span className="text-muted-foreground/60">•</span>
                <span>{stats.games} jogos</span>
                <span className="text-muted-foreground/60">•</span>
                <span className={cn(
                  winRate >= 50 ? "text-primary font-medium" : ""
                )}>
                  {winRate}%
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 shrink-0">
              {isAdmin && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-primary"
                    onClick={() => {
                      setEditName(player.profile?.display_name || '');
                      setEditRating(player.current_rating);
                      setEditDialogOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  {onToggleActive && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn(
                            "h-7 w-7",
                            player.is_active 
                              ? "text-muted-foreground hover:text-destructive" 
                              : "text-muted-foreground hover:text-primary"
                          )}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-card rounded-2xl shadow-card">
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            {player.is_active ? 'Desativar jogador?' : 'Reativar jogador?'}
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            {player.is_active 
                              ? 'O jogador será removido do ranking e não poderá jogar, mas todo o histórico de partidas será mantido.'
                              : 'O jogador voltará ao ranking e poderá jogar novamente.'}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => onToggleActive(player.id, !player.is_active)}
                            className={player.is_active ? "bg-destructive text-destructive-foreground" : ""}
                          >
                            {player.is_active ? 'Desativar' : 'Reativar'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                  {/* Only show delete for players without matches */}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-card rounded-2xl shadow-card">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remover jogador?</AlertDialogTitle>
                        <AlertDialogDescription>
                          O jogador será removido da competição. Só é possível se não houver partidas registradas.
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
                </>
              )}
              
              {/* Expand Button */}
              {playerMatches.length > 0 && (
                <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    >
                      <ChevronDown className={cn(
                        "h-4 w-4 transition-transform",
                        isExpanded && "rotate-180"
                      )} />
                    </Button>
                  </CollapsibleTrigger>
                </Collapsible>
              )}
            </div>
          </div>

          {/* Expanded History Section */}
          <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
            <CollapsibleContent>
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="mt-3 pt-3 border-t border-border/50"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        Histórico de Partidas
                      </span>
                      {mostPlayed && (
                        <span className="text-xs text-muted-foreground">
                          Rival: <span className="text-foreground font-medium">{mostPlayed.name}</span> ({mostPlayed.count}x)
                        </span>
                      )}
                    </div>
                    
                    <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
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
                          className="block text-center text-xs text-primary hover:underline py-1.5"
                        >
                          Ver todas ({playerMatches.length})
                        </Link>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>

      {/* Edit Profile Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-card rounded-2xl max-w-sm">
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
              className=""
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
  const delta = isPlayerA ? match.delta_a : -match.delta_a;
  
  const result = getMatchResult(match.score_a, match.score_b);
  const playerResult = isPlayerA ? result : (result === 'win' ? 'loss' : result === 'loss' ? 'win' : 'draw');
  const deltaFormatted = formatDelta(delta);

  const ResultIcon = playerResult === 'win' ? Trophy : playerResult === 'loss' ? X : Minus;

  return (
    <div className={cn(
      "flex items-center gap-2 py-1.5 px-2 rounded text-xs bg-secondary/30",
      playerResult === 'win' && "border-l-2 border-win",
      playerResult === 'loss' && "border-l-2 border-loss",
      playerResult === 'draw' && "border-l-2 border-draw"
    )}>
      <ResultIcon className={cn(
        "h-3 w-3 shrink-0",
        playerResult === 'win' && "text-win",
        playerResult === 'loss' && "text-loss",
        playerResult === 'draw' && "text-draw"
      )} />
      
      <span className={cn(
        "font-bold",
        playerResult === 'win' && "text-win",
        playerResult === 'loss' && "text-loss",
        playerResult === 'draw' && "text-draw"
      )}>
        {playerScore}-{opponentScore}
      </span>
      
      <span className="text-muted-foreground truncate flex-1">
        vs {opponent.profile?.display_name || 'Jogador'}
      </span>
      
      <span className={cn("shrink-0 font-medium", deltaFormatted.colorClass)}>
        {deltaFormatted.text}
      </span>
      
      <span className="text-muted-foreground shrink-0">
        {format(new Date(match.played_at), 'dd/MM', { locale: ptBR })}
      </span>
    </div>
  );
}
