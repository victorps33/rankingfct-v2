import { ReactNode, useState } from 'react';
import { Header } from './Header';
import { BottomTabBar } from './BottomTabBar';
import { NewMatchSheet } from '@/components/matches/NewMatchSheet';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [matchSheetOpen, setMatchSheetOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-14 pb-20 px-4">
        {children}
      </main>
      <BottomTabBar onNewMatch={() => setMatchSheetOpen(true)} />
      <NewMatchSheet open={matchSheetOpen} onOpenChange={setMatchSheetOpen} />
    </div>
  );
}
