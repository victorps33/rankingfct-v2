import { calculateExpectedScore } from '@/lib/elo';

interface EloPreviewProps {
  playerAName: string;
  playerBName: string;
  ratingA: number;
  ratingB: number;
  setsA: number;
  setsB: number;
  kFactor: number;
}

export function EloPreview({
  playerAName,
  playerBName,
  ratingA,
  ratingB,
  setsA,
  setsB,
  kFactor,
}: EloPreviewProps) {
  const expectedA = calculateExpectedScore(ratingA, ratingB);
  const totalSets = setsA + setsB;
  if (totalSets === 0) return null;

  const scoreA = setsA > setsB ? 1 : setsA < setsB ? 0 : 0.5;
  const deltaA = Math.round(kFactor * (scoreA - expectedA));
  const deltaB = -deltaA;

  return (
    <div className="flex justify-between items-center p-3 rounded-xl bg-secondary/50 border border-border">
      <div>
        <div className="text-xs text-muted-foreground">{playerAName}</div>
        <div className={`text-base font-extrabold ${deltaA >= 0 ? 'text-win' : 'text-loss'}`}>
          {deltaA >= 0 ? '+' : ''}{deltaA}
        </div>
      </div>
      <div className="text-right">
        <div className="text-xs text-muted-foreground">{playerBName}</div>
        <div className={`text-base font-extrabold ${deltaB >= 0 ? 'text-win' : 'text-loss'}`}>
          {deltaB >= 0 ? '+' : ''}{deltaB}
        </div>
      </div>
    </div>
  );
}
