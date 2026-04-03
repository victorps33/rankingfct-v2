import { cn } from '@/lib/utils';

type Period = 7 | 14 | 30 | 'all';

interface PeriodSelectorProps {
  value: Period;
  onChange: (value: Period) => void;
}

const options: { value: Period; label: string }[] = [
  { value: 7, label: '7d' },
  { value: 14, label: '14d' },
  { value: 30, label: '30d' },
  { value: 'all', label: 'Tudo' },
];

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  return (
    <div className="flex gap-2">
      {options.map(opt => (
        <button
          key={String(opt.value)}
          onClick={() => onChange(opt.value)}
          className={cn(
            'px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all',
            value === opt.value
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-secondary text-muted-foreground hover:text-foreground'
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
