import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface InactivityCardProps {
  totalPenalty: number;
  baseRating: number;
  effectiveRating: number;
  reversalCount: number;
  maxReversals: number;
  remainingReversals: number;
  isAdmin: boolean;
  onAddReversal: () => void;
}

export function InactivityCard({
  totalPenalty,
  baseRating,
  effectiveRating,
  reversalCount,
  maxReversals,
  remainingReversals,
  isAdmin,
  onAddReversal,
}: InactivityCardProps) {
  if (totalPenalty === 0) return null;

  return (
    <div className="rounded-2xl bg-loss/5 border border-loss/20 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-loss" />
        <span className="text-sm font-bold text-loss">Penalidade de inatividade: -{totalPenalty} pts</span>
      </div>

      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Rating base: <strong className="text-foreground">{baseRating}</strong></span>
        <span className="text-muted-foreground">Efetivo: <strong className="text-foreground">{effectiveRating}</strong></span>
      </div>

      {isAdmin && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-muted-foreground">
            Reversals: {reversalCount}/{maxReversals}
          </span>
          {remainingReversals > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 h-8 text-xs"
              onClick={onAddReversal}
            >
              <RotateCcw className="h-3 w-3" />
              Reverter (-20 pts)
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
