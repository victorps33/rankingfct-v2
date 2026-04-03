import { useLocation, Link } from 'react-router-dom';
import { Trophy, Scroll, Users, MoreHorizontal, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

const tabs = [
  { path: '/leaderboard', label: 'Ranking', icon: Trophy },
  { path: '/matches', label: 'Partidas', icon: Scroll },
  { path: '__fab__', label: 'Nova', icon: Plus },
  { path: '/players', label: 'Jogadores', icon: Users },
  { path: '/more', label: 'Mais', icon: MoreHorizontal },
];

interface BottomTabBarProps {
  onNewMatch: () => void;
}

export function BottomTabBar({ onNewMatch }: BottomTabBarProps) {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border pb-[env(safe-area-inset-bottom)]">
      <div className="flex justify-around items-end h-16 px-2">
        {tabs.map(tab => {
          if (tab.path === '__fab__') {
            return (
              <button
                key="fab"
                onClick={onNewMatch}
                className="flex flex-col items-center gap-1 -mt-4"
              >
                <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/30">
                  <Plus className="h-6 w-6" />
                </div>
                <span className="text-[10px] font-semibold text-primary">
                  {tab.label}
                </span>
              </button>
            );
          }

          const isActive = location.pathname === tab.path ||
            (tab.path === '/more' && ['/more', '/highlights', '/settings'].includes(location.pathname));

          return (
            <Link
              key={tab.path}
              to={tab.path}
              className="flex flex-col items-center gap-1 py-2 px-3"
            >
              <tab.icon
                className={cn(
                  'h-5 w-5',
                  isActive ? 'text-primary' : 'text-muted-foreground'
                )}
              />
              <span
                className={cn(
                  'text-[10px] font-semibold',
                  isActive ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
