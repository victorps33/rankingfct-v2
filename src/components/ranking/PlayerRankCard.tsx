import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PlayerRankCardProps {
  position: number;
  name: string;
  rating: number;
  ratingChange: number;
  wins: number;
  losses: number;
  winRate: number;
  onClick: () => void;
}

export function PlayerRankCard({
  position,
  name,
  rating,
  ratingChange,
  wins,
  losses,
  winRate,
  onClick,
}: PlayerRankCardProps) {
  const isTop3 = position <= 3;

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 p-3.5 rounded-2xl bg-card transition-all text-left',
        'shadow-card hover:shadow-elevated active:scale-[0.99]',
        isTop3 && 'border-l-[3px]',
        position === 1 && 'border-l-gold bg-gold/5',
        position === 2 && 'border-l-silver',
        position === 3 && 'border-l-bronze',
        !isTop3 && 'border-l-[3px] border-l-transparent'
      )}
    >
      {/* Position */}
      <span
        className={cn(
          'text-xl font-black w-7 text-center',
          position === 1 && 'text-gold',
          position === 2 && 'text-silver',
          position === 3 && 'text-bronze',
          !isTop3 && 'text-muted-foreground'
        )}
      >
        {position}
      </span>

      {/* Player info */}
      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm truncate">{name}</div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-muted-foreground">
            <span className="text-win font-semibold">{wins}V</span>
            {' '}
            <span className="text-loss font-semibold">{losses}D</span>
          </span>
          <div className="w-10 h-1 rounded-full bg-border overflow-hidden">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${winRate}%` }}
            />
          </div>
          <span className="text-xs text-muted-foreground">{winRate}%</span>
        </div>
      </div>

      {/* Rating + delta */}
      <div className="text-right flex-shrink-0">
        <div className={cn(
          'text-lg font-extrabold',
          position === 1 && 'text-gold',
          position === 2 && 'text-silver',
          position === 3 && 'text-bronze',
          !isTop3 && 'text-foreground'
        )}>
          {rating}
        </div>
        <div className="flex items-center justify-end gap-0.5">
          {ratingChange > 0 ? (
            <span className="text-xs font-semibold text-win flex items-center gap-0.5">
              <TrendingUp className="h-3 w-3" />+{ratingChange}
            </span>
          ) : ratingChange < 0 ? (
            <span className="text-xs font-semibold text-loss flex items-center gap-0.5">
              <TrendingDown className="h-3 w-3" />{ratingChange}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground flex items-center gap-0.5">
              <Minus className="h-3 w-3" />0
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
