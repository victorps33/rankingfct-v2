import { cn } from '@/lib/utils';
import { ALLOWED_SETS } from '@/lib/elo';

interface ScoreChipsProps {
  value: string;
  onChange: (value: string) => void;
}

export function ScoreChips({ value, onChange }: ScoreChipsProps) {
  const options = ALLOWED_SETS.map(s => `${s.a}-${s.b}`);

  return (
    <div className="flex flex-wrap gap-2">
      {options.map(option => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn(
            'px-4 py-2.5 rounded-xl text-sm font-bold transition-all',
            'border-[1.5px]',
            value === option
              ? 'bg-primary border-primary text-primary-foreground shadow-sm shadow-primary/25'
              : 'bg-card border-border text-foreground hover:border-primary/50'
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
