import { useNavigate } from 'react-router-dom';

interface PlayerGridCardProps {
  id: string;
  name: string;
  rating: number;
  games: number;
}

export function PlayerGridCard({ id, name, rating, games }: PlayerGridCardProps) {
  const navigate = useNavigate();
  const initials = name.slice(0, 2).toUpperCase();

  return (
    <button
      onClick={() => navigate(`/players/${id}`)}
      className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-card shadow-card hover:shadow-elevated transition-all active:scale-[0.98] text-center"
    >
      <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-lg font-extrabold">
        {initials}
      </div>
      <div className="font-bold text-sm truncate w-full">{name}</div>
      <div className="text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">{rating}</span> | {games} jogos
      </div>
    </button>
  );
}
