import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MatchCardProps {
  playerAName: string;
  playerBName: string;
  setsA: number;
  setsB: number;
  deltaA: number;
  playedAt: string;
  isAdmin: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function MatchCard({
  playerAName,
  playerBName,
  setsA,
  setsB,
  deltaA,
  playedAt,
  isAdmin,
  onEdit,
  onDelete,
}: MatchCardProps) {
  const deltaB = -deltaA;
  const aWon = setsA > setsB;
  const bWon = setsB > setsA;

  return (
    <div className="bg-card rounded-2xl p-4 shadow-card">
      <div className="flex items-center gap-3">
        <div className="flex-1 text-left">
          <div className={cn('text-sm font-bold truncate', aWon && 'text-win')}>
            {playerAName}
          </div>
          <div className={cn(
            'text-xs font-semibold mt-0.5',
            deltaA >= 0 ? 'text-win' : 'text-loss'
          )}>
            {deltaA >= 0 ? '+' : ''}{deltaA}
          </div>
        </div>

        <div className="text-center flex-shrink-0">
          <div className="text-lg font-black tracking-wider">
            <span className={cn(aWon && 'text-win')}>{setsA}</span>
            <span className="text-muted-foreground mx-1">-</span>
            <span className={cn(bWon && 'text-win')}>{setsB}</span>
          </div>
        </div>

        <div className="flex-1 text-right">
          <div className={cn('text-sm font-bold truncate', bWon && 'text-win')}>
            {playerBName}
          </div>
          <div className={cn(
            'text-xs font-semibold mt-0.5',
            deltaB >= 0 ? 'text-win' : 'text-loss'
          )}>
            {deltaB >= 0 ? '+' : ''}{deltaB}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-2 pt-2 border-t border-border">
        <span className="text-[11px] text-muted-foreground">
          {format(new Date(playedAt), "d MMM yyyy", { locale: ptBR })}
        </span>
        {isAdmin && (
          <div className="flex gap-1">
            {onEdit && (
              <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            )}
            {onDelete && (
              <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors">
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
