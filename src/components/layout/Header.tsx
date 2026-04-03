import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCompetition } from '@/contexts/CompetitionContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export function Header() {
  const { user } = useAuth();
  const { competitions, currentCompetition, setCurrentCompetition } = useCompetition();

  const initials = user?.email?.slice(0, 2).toUpperCase() || '?';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-card border-b border-border">
      <div className="flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <Link to="/leaderboard" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[10px] bg-primary text-primary-foreground flex items-center justify-center text-sm font-extrabold shadow-sm">
              R
            </div>
          </Link>

          {competitions.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-1.5 px-2 h-8">
                  <span className="max-w-[160px] truncate font-semibold text-sm">
                    {currentCompetition?.name || 'Selecionar'}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {competitions.map(comp => (
                  <DropdownMenuItem
                    key={comp.id}
                    onClick={() => setCurrentCompetition(comp)}
                    className={cn(
                      currentCompetition?.id === comp.id && 'bg-accent'
                    )}
                  >
                    {comp.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <Link to="/settings">
          <div className="w-8 h-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-xs font-semibold">
            {initials}
          </div>
        </Link>
      </div>
    </header>
  );
}
