import { Link } from 'react-router-dom';
import { Award, Settings, LogOut, ChevronRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCompetitionMembers } from '@/hooks/useCompetitionMembers';

const menuItems = [
  { path: '/highlights', label: 'Destaques da Semana', icon: Award },
  { path: '/settings', label: 'Configuracoes', icon: Settings, adminOnly: true },
];

export default function MoreMenu() {
  const { signOut, user } = useAuth();
  const { isAdmin } = useCompetitionMembers();

  const visibleItems = menuItems.filter(item => !item.adminOnly || isAdmin);

  return (
    <div className="space-y-6 pt-4">
      <div>
        <h1 className="text-2xl font-bold">Mais</h1>
        <p className="text-sm text-muted-foreground mt-1">{user?.email}</p>
      </div>

      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        {visibleItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className="flex items-center gap-3 px-4 py-3.5 hover:bg-secondary/50 transition-colors"
          >
            <item.icon className="h-5 w-5 text-muted-foreground" />
            <span className="flex-1 font-medium text-sm">{item.label}</span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        ))}
      </div>

      <button
        onClick={() => signOut()}
        className="flex items-center gap-3 px-4 py-3.5 w-full bg-card rounded-2xl border border-border hover:bg-secondary/50 transition-colors"
      >
        <LogOut className="h-5 w-5 text-destructive" />
        <span className="font-medium text-sm text-destructive">Sair</span>
      </button>
    </div>
  );
}
