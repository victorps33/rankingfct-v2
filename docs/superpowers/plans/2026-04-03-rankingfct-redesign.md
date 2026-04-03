# RankingFCT Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign completo mobile-first do RankingFCT com nova identidade visual (Clean Court), bottom tab bar, bottom sheet para nova partida, e migracao Lovable para Vercel.

**Architecture:** SPA React com Vite, Supabase como backend. Redesign focado em componentes de layout (BottomTabBar, Header, NewMatchSheet) e refatoracao de pages para usar cards em vez de tabelas. Logica de negocio (ELO, inatividade, hooks) permanece intacta.

**Tech Stack:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Supabase, Recharts, Framer Motion, vaul (bottom sheet)

**Spec:** `docs/superpowers/specs/2026-04-03-rankingfct-redesign.md`

---

## File Structure

### New files
- `src/components/layout/BottomTabBar.tsx` - Bottom tab bar com 5 tabs + FAB
- `src/components/layout/Header.tsx` - Header compacto (logo, competition selector, avatar)
- `src/components/ranking/PlayerRankCard.tsx` - Card de jogador no leaderboard
- `src/components/matches/MatchCard.tsx` - Card de partida no historico
- `src/components/matches/NewMatchSheet.tsx` - Bottom sheet 3 passos (vaul Drawer)
- `src/components/matches/ScoreChips.tsx` - Grid de chips de sets
- `src/components/matches/EloPreview.tsx` - Preview de delta ELO
- `src/components/players/PlayerGridCard.tsx` - Card de jogador no grid
- `src/components/players/InactivityCard.tsx` - Card de penalidade + reversals
- `src/components/highlights/PeriodSelector.tsx` - Chips de periodo (7d/14d/30d/all)
- `src/pages/MoreMenu.tsx` - Tab "Mais"
- `vercel.json` - Rewrites SPA
- `.env.example` - Template de variaveis

### Modified files
- `src/index.css` - Nova paleta Clean Court
- `tailwind.config.ts` - Atualizar cores e remover font mono
- `src/components/layout/AppLayout.tsx` - Refazer com Header + BottomTabBar
- `src/App.tsx` - Atualizar rotas (adicionar MoreMenu, remover /highlights da nav principal)
- `src/pages/Leaderboard.tsx` - Cards em vez de tabela
- `src/pages/Matches.tsx` - Novo layout de match cards + integrar NewMatchSheet
- `src/pages/Players.tsx` - Grid 2 colunas
- `src/pages/PlayerDetail.tsx` - Adicionar InactivityCard
- `src/pages/WeeklyHighlights.tsx` - Redesenhar com PeriodSelector chips
- `src/pages/Settings.tsx` - Remover SnapshotsSection e LegacyMatchesSection
- `src/pages/Auth.tsx` - Remover OAuth Lovable
- `vite.config.ts` - Remover componentTagger
- `package.json` - Remover deps Lovable
- `.gitignore` - Adicionar .superpowers/

### Deleted files
- `src/integrations/lovable/` - Diretorio inteiro
- `src/components/settings/SnapshotsSection.tsx`
- `src/components/settings/LegacyMatchesSection.tsx`
- `src/hooks/useRatingSnapshots.ts`

---

## Task 1: Migracao Lovable - Remover dependencias

**Files:**
- Modify: `vite.config.ts`
- Modify: `src/pages/Auth.tsx`
- Modify: `package.json`
- Delete: `src/integrations/lovable/index.ts`
- Modify: `.gitignore`

- [ ] **Step 1: Remover lovable-tagger do vite.config.ts**

```typescript
// vite.config.ts - arquivo completo
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

- [ ] **Step 2: Remover import e botao OAuth Lovable do Auth.tsx**

No arquivo `src/pages/Auth.tsx`, remover:
1. A linha `import { lovable } from '@/integrations/lovable/index';` (linha 13)
2. O bloco do botao Google OAuth (o `<Button>` com `onClick` que chama `lovable.auth.signInWithOAuth`) - aproximadamente linhas 194-224. Remover o `<Button type="button" variant="outline"...>Entrar com Google</Button>` inteiro e o separador visual ("ou") acima dele, se existir.

- [ ] **Step 3: Deletar diretorio lovable**

```bash
rm -rf src/integrations/lovable/
```

- [ ] **Step 4: Remover deps do package.json e reinstalar**

```bash
cd /Users/victorsundfeld/rankingfct
npm uninstall @lovable.dev/cloud-auth-js lovable-tagger
```

- [ ] **Step 5: Adicionar .superpowers/ e .env.example ao .gitignore**

Adicionar ao final do `.gitignore`:

```
.superpowers/
.env
```

- [ ] **Step 6: Criar .env.example**

```
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

- [ ] **Step 7: Criar vercel.json**

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

- [ ] **Step 8: Verificar build**

```bash
npm run build
```

Expected: Build completa sem erros.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: remove Lovable dependencies, add Vercel config"
```

---

## Task 2: Nova paleta de cores Clean Court

**Files:**
- Modify: `src/index.css`
- Modify: `tailwind.config.ts`

- [ ] **Step 1: Substituir variaveis CSS light theme**

Em `src/index.css`, substituir todo o bloco `:root` por:

```css
:root {
    --background: 210 20% 98%;
    --foreground: 222 47% 11%;

    --card: 0 0% 100%;
    --card-foreground: 222 47% 11%;

    --popover: 0 0% 100%;
    --popover-foreground: 222 47% 11%;

    --primary: 142 76% 36%;
    --primary-foreground: 0 0% 100%;

    --secondary: 210 40% 96%;
    --secondary-foreground: 222 47% 11%;

    --muted: 210 40% 96%;
    --muted-foreground: 215 16% 47%;

    --accent: 142 76% 36%;
    --accent-foreground: 0 0% 100%;

    --destructive: 0 84% 60%;
    --destructive-foreground: 0 0% 100%;

    --border: 214 32% 91%;
    --input: 214 32% 91%;
    --ring: 142 76% 36%;

    --radius: 0.875rem;

    /* Game colors */
    --win: 142 76% 36%;
    --win-foreground: 0 0% 100%;
    --loss: 0 84% 60%;
    --loss-foreground: 0 0% 100%;
    --draw: 38 92% 50%;
    --draw-foreground: 38 92% 10%;

    /* Medal colors */
    --gold: 48 96% 53%;
    --gold-bg: 48 100% 95%;
    --silver: 215 16% 47%;
    --silver-bg: 220 20% 94%;
    --bronze: 25 95% 53%;
    --bronze-bg: 25 80% 93%;

    /* Rating badge */
    --rating-badge: 142 76% 92%;
    --rating-badge-foreground: 142 76% 25%;

    /* Gradients */
    --gradient-primary: linear-gradient(135deg, hsl(142 76% 36%) 0%, hsl(142 76% 30%) 100%);
    --gradient-gold: linear-gradient(135deg, hsl(50 100% 60%) 0%, hsl(48 96% 53%) 100%);
    --gradient-silver: linear-gradient(135deg, hsl(220 20% 65%) 0%, hsl(215 16% 47%) 100%);
    --gradient-bronze: linear-gradient(135deg, hsl(25 100% 60%) 0%, hsl(25 95% 53%) 100%);

    /* Shadows */
    --shadow-card: 0 1px 4px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.02);
    --shadow-elevated: 0 4px 16px rgba(0, 0, 0, 0.08);

    --sidebar-background: 0 0% 100%;
    --sidebar-foreground: 222 47% 11%;
    --sidebar-primary: 142 76% 36%;
    --sidebar-primary-foreground: 0 0% 100%;
    --sidebar-accent: 210 40% 96%;
    --sidebar-accent-foreground: 222 47% 11%;
    --sidebar-border: 214 32% 91%;
    --sidebar-ring: 142 76% 36%;
  }
```

- [ ] **Step 2: Atualizar dark theme**

Substituir o bloco `.dark` por:

```css
.dark {
    --background: 222 47% 6%;
    --foreground: 210 40% 98%;

    --card: 222 47% 9%;
    --card-foreground: 210 40% 98%;

    --popover: 222 47% 10%;
    --popover-foreground: 210 40% 98%;

    --primary: 142 71% 45%;
    --primary-foreground: 210 40% 98%;

    --secondary: 222 47% 14%;
    --secondary-foreground: 210 40% 98%;

    --muted: 222 30% 18%;
    --muted-foreground: 215 20% 55%;

    --accent: 142 71% 45%;
    --accent-foreground: 210 40% 98%;

    --destructive: 0 84% 60%;
    --destructive-foreground: 210 40% 98%;

    --border: 222 30% 18%;
    --input: 222 30% 18%;
    --ring: 142 71% 45%;
  }
```

- [ ] **Step 3: Remover classes .glass e .glow-primary, atualizar .shadow-card**

No `src/index.css`, encontrar e remover a classe `.glass` (que usa backdrop-blur). Remover `.glow-primary`. Remover `.gradient-dark` e `.gradient-card`. Atualizar `.shadow-card`:

```css
.shadow-card {
  box-shadow: var(--shadow-card);
}

.shadow-elevated {
  box-shadow: var(--shadow-elevated);
}
```

Manter `.text-win`, `.text-loss`, `.text-draw`, `.bg-win`, `.bg-loss`, `.bg-draw`, `.text-gold`, `.text-silver`, `.text-bronze` e suas variacoes `/10`, `/20`.

- [ ] **Step 4: Remover Google Fonts import do JetBrains Mono**

No `src/index.css`, alterar a linha de import de fonts:

De:
```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500;700&display=swap');
```

Para:
```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
```

- [ ] **Step 5: Remover font mono do tailwind.config.ts**

Em `tailwind.config.ts`, remover a entrada `mono` do `fontFamily`:

```typescript
fontFamily: {
  sans: ['Inter', 'system-ui', 'sans-serif'],
},
```

- [ ] **Step 6: Verificar build e visual**

```bash
npm run build
```

Expected: Build sem erros. Cores teal substituidas por verde quadra.

- [ ] **Step 7: Commit**

```bash
git add src/index.css tailwind.config.ts
git commit -m "style: apply Clean Court color palette"
```

---

## Task 3: Componentes de layout - Header e BottomTabBar

**Files:**
- Create: `src/components/layout/Header.tsx`
- Create: `src/components/layout/BottomTabBar.tsx`
- Modify: `src/components/layout/AppLayout.tsx`

- [ ] **Step 1: Criar Header.tsx**

```tsx
// src/components/layout/Header.tsx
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
```

- [ ] **Step 2: Criar BottomTabBar.tsx**

```tsx
// src/components/layout/BottomTabBar.tsx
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
```

- [ ] **Step 3: Refazer AppLayout.tsx**

```tsx
// src/components/layout/AppLayout.tsx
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
```

Nota: `NewMatchSheet` sera criado na Task 6. Por enquanto, criar um placeholder:

```tsx
// src/components/matches/NewMatchSheet.tsx (placeholder)
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';

interface NewMatchSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewMatchSheet({ open, onOpenChange }: NewMatchSheetProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Nova Partida</DrawerTitle>
        </DrawerHeader>
        <div className="p-4 text-center text-muted-foreground">
          Em construcao...
        </div>
      </DrawerContent>
    </Drawer>
  );
}
```

- [ ] **Step 4: Garantir que o componente Drawer (vaul) existe**

O `vaul` ja esta instalado no package.json. Verificar se o componente shadcn/ui drawer existe:

```bash
ls src/components/ui/drawer.tsx 2>/dev/null && echo "exists" || echo "missing"
```

Se nao existir, criar com:
```bash
cd /Users/victorsundfeld/rankingfct && npx shadcn@latest add drawer
```

- [ ] **Step 5: Verificar build**

```bash
npm run build
```

Expected: Build sem erros. Layout com header compacto e bottom tab bar.

- [ ] **Step 6: Commit**

```bash
git add src/components/layout/ src/components/matches/NewMatchSheet.tsx
git commit -m "feat: add Header, BottomTabBar layout components"
```

---

## Task 4: Atualizar rotas e adicionar pagina MoreMenu

**Files:**
- Create: `src/pages/MoreMenu.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Criar MoreMenu.tsx**

```tsx
// src/pages/MoreMenu.tsx
import { Link } from 'react-router-dom';
import { Award, Settings, Users, LogOut, ChevronRight } from 'lucide-react';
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
        {visibleItems.map((item, index) => (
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
```

- [ ] **Step 2: Atualizar App.tsx com nova rota**

Em `src/App.tsx`, adicionar import e rota para MoreMenu:

Adicionar import:
```typescript
import MoreMenu from './pages/MoreMenu';
```

Adicionar rota dentro do `<Routes>`, junto com as outras rotas protegidas:
```tsx
<Route path="/more" element={<ProtectedRoute><MoreMenu /></ProtectedRoute>} />
```

- [ ] **Step 3: Verificar build e navegar**

```bash
npm run build
```

Expected: Build sem erros. Rota `/more` acessivel.

- [ ] **Step 4: Commit**

```bash
git add src/pages/MoreMenu.tsx src/App.tsx
git commit -m "feat: add MoreMenu page and /more route"
```

---

## Task 5: Redesenhar Leaderboard com PlayerRankCard

**Files:**
- Create: `src/components/ranking/PlayerRankCard.tsx`
- Modify: `src/pages/Leaderboard.tsx`

- [ ] **Step 1: Criar PlayerRankCard.tsx**

```tsx
// src/components/ranking/PlayerRankCard.tsx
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
  const medalColor = position === 1 ? 'gold' : position === 2 ? 'silver' : 'bronze';

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 p-3.5 rounded-2xl bg-card transition-all text-left',
        'shadow-card hover:shadow-elevated active:scale-[0.99]',
        isTop3 && `border-l-[3px] border-l-${medalColor}`,
        position === 1 && 'bg-gold/5',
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
          isTop3 ? `text-${medalColor}` : 'text-foreground'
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
```

- [ ] **Step 2: Refazer Leaderboard.tsx**

Reescrever `src/pages/Leaderboard.tsx` completamente. Manter toda a logica de hooks e calculos (useCompetitionPlayers, useNewMatches, playerInactivityPenalty, playerRatingChanges, getEffectiveRating, sortedPlayers, filteredPlayers). Substituir apenas o JSX de retorno.

A parte do JSX (dentro do `return`) deve mudar de `<Table>` para lista de `<PlayerRankCard>`:

Substituir o bloco `<Card className="glass overflow-hidden"><Table>...</Table></Card>` por:

```tsx
{/* Player Cards */}
<div className="space-y-2">
  {filteredPlayers.map((player) => {
    const position = sortedPlayers.indexOf(player) + 1;
    const stats = getPlayerStats(player.id);
    const ratingChange = playerRatingChanges[player.id] || 0;
    const effectiveRating = getEffectiveRating(player);
    const winRate = stats.games > 0 ? Math.round((stats.wins / stats.games) * 100) : 0;

    return (
      <PlayerRankCard
        key={player.id}
        position={position}
        name={player.profile?.display_name || 'Jogador'}
        rating={effectiveRating}
        ratingChange={ratingChange}
        wins={stats.wins}
        losses={stats.losses}
        winRate={winRate}
        onClick={() => navigate(`/players/${player.id}`)}
      />
    );
  })}
</div>
```

Tambem substituir o header `<h1>` para um estilo mais compacto:

```tsx
<div className="space-y-4">
  <div>
    <h1 className="text-2xl font-bold">Ranking</h1>
    <p className="text-sm text-muted-foreground">
      {players.filter(p => p.is_active !== false).length} jogadores
    </p>
  </div>
  
  {/* Search */}
  <div className="relative">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
    <Input
      placeholder="Buscar jogadores..."
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      className="pl-10"
    />
  </div>
```

Remover o botao "Adicionar Jogador" do header do leaderboard (fica so na pagina Players).

Remover as colunas de tabela que nao existem mais: "Semanas no topo", "Ultimo Jogo", "Jogos". Esses dados ficam no PlayerDetail.

Adicionar import do PlayerRankCard:
```typescript
import { PlayerRankCard } from '@/components/ranking/PlayerRankCard';
```

Remover imports nao mais usados: `Table`, `TableBody`, `TableCell`, `TableHead`, `TableHeader`, `TableRow`, `Tooltip`, `TooltipContent`, `TooltipProvider`, `TooltipTrigger`, `formatDistanceToNow`, `ptBR`, `Crown`, `ChevronRight`, `Plus`, `Card`, `CardContent`, `AnimatePresence`, `motion`.

- [ ] **Step 3: Verificar build**

```bash
npm run build
```

Expected: Build sem erros.

- [ ] **Step 4: Commit**

```bash
git add src/components/ranking/ src/pages/Leaderboard.tsx
git commit -m "feat: redesign leaderboard with PlayerRankCard"
```

---

## Task 6: NewMatchSheet - Bottom sheet completo

**Files:**
- Modify: `src/components/matches/NewMatchSheet.tsx` (substituir placeholder)
- Create: `src/components/matches/ScoreChips.tsx`
- Create: `src/components/matches/EloPreview.tsx`

- [ ] **Step 1: Criar ScoreChips.tsx**

```tsx
// src/components/matches/ScoreChips.tsx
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
```

- [ ] **Step 2: Criar EloPreview.tsx**

```tsx
// src/components/matches/EloPreview.tsx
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
```

- [ ] **Step 3: Implementar NewMatchSheet.tsx completo**

```tsx
// src/components/matches/NewMatchSheet.tsx
import { useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCompetitionPlayers, CompetitionPlayerWithProfile } from '@/hooks/useCompetitionPlayers';
import { useNewMatches } from '@/hooks/useNewMatches';
import { useCompetition } from '@/contexts/CompetitionContext';
import { ScoreChips } from './ScoreChips';
import { EloPreview } from './EloPreview';
import { cn } from '@/lib/utils';

interface NewMatchSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Step = 'players' | 'score' | 'done';

export function NewMatchSheet({ open, onOpenChange }: NewMatchSheetProps) {
  const { players } = useCompetitionPlayers();
  const { createMatch } = useNewMatches();
  const { currentCompetition } = useCompetition();

  const [step, setStep] = useState<Step>('players');
  const [playerA, setPlayerA] = useState<CompetitionPlayerWithProfile | null>(null);
  const [playerB, setPlayerB] = useState<CompetitionPlayerWithProfile | null>(null);
  const [setsScore, setSetsScore] = useState('2-0');
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ deltaA: number; deltaB: number } | null>(null);

  const activePlayers = players.filter(p => p.is_active !== false);
  const filteredPlayers = search.trim()
    ? activePlayers.filter(p => p.profile?.display_name?.toLowerCase().includes(search.toLowerCase()))
    : activePlayers;

  const reset = () => {
    setStep('players');
    setPlayerA(null);
    setPlayerB(null);
    setSetsScore('2-0');
    setSearch('');
    setResult(null);
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) reset();
    onOpenChange(isOpen);
  };

  const handleSelectPlayer = (player: CompetitionPlayerWithProfile) => {
    if (!playerA) {
      setPlayerA(player);
    } else if (!playerB && player.id !== playerA.id) {
      setPlayerB(player);
    }
  };

  const handleSubmit = async () => {
    if (!playerA || !playerB) return;
    setSubmitting(true);

    const [setsA, setsB] = setsScore.split('-').map(Number);
    const match = await createMatch(playerA.id, playerB.id, setsA, setsB, new Date());

    if (match) {
      setResult({ deltaA: match.delta_a, deltaB: -match.delta_a });
      setStep('done');
    }
    setSubmitting(false);
  };

  const nameA = playerA?.profile?.display_name || '';
  const nameB = playerB?.profile?.display_name || '';
  const [setsA, setsB] = setsScore.split('-').map(Number);

  return (
    <Drawer open={open} onOpenChange={handleClose}>
      <DrawerContent className="max-h-[85vh]">
        <DrawerHeader className="pb-2">
          <DrawerTitle className="text-xl font-extrabold">
            {step === 'players' && 'Nova Partida'}
            {step === 'score' && 'Placar'}
            {step === 'done' && 'Registrada!'}
          </DrawerTitle>
        </DrawerHeader>

        <div className="px-4 pb-6 overflow-y-auto">
          {/* STEP 1: Players */}
          {step === 'players' && (
            <div className="space-y-4">
              {/* Selected player A */}
              {playerA && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/20">
                  <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
                    {nameA.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-sm">{nameA}</div>
                    <div className="text-xs text-muted-foreground">{playerA.current_rating}</div>
                  </div>
                  <Check className="h-4 w-4 text-primary" />
                </div>
              )}

              {/* VS divider */}
              {playerA && (
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs font-bold text-muted-foreground tracking-widest">VS</span>
                  <div className="flex-1 h-px bg-border" />
                </div>
              )}

              {/* Selected player B or search */}
              {playerB ? (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/20">
                  <div className="w-9 h-9 rounded-lg bg-blue-500 text-white flex items-center justify-center text-xs font-bold">
                    {nameB.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-sm">{nameB}</div>
                    <div className="text-xs text-muted-foreground">{playerB.current_rating}</div>
                  </div>
                  <Check className="h-4 w-4 text-primary" />
                </div>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    {playerA ? 'Selecione o adversario' : 'Selecione os jogadores'}
                  </p>

                  {activePlayers.length > 8 && (
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="pl-10 h-9"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5 max-h-[40vh] overflow-y-auto">
                    {filteredPlayers
                      .filter(p => p.id !== playerA?.id)
                      .map(player => (
                        <button
                          key={player.id}
                          onClick={() => handleSelectPlayer(player)}
                          className="w-full flex items-center gap-3 p-3 rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-all text-left"
                        >
                          <div className="w-9 h-9 rounded-lg bg-secondary text-secondary-foreground flex items-center justify-center text-xs font-bold">
                            {(player.profile?.display_name || '??').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <div className="font-semibold text-sm">{player.profile?.display_name || 'Jogador'}</div>
                          </div>
                          <span className="text-xs text-muted-foreground font-semibold">{player.current_rating}</span>
                        </button>
                      ))}
                  </div>
                </>
              )}

              <Button
                className="w-full h-12 text-base font-bold rounded-xl"
                disabled={!playerA || !playerB}
                onClick={() => setStep('score')}
              >
                Proximo
              </Button>
            </div>
          )}

          {/* STEP 2: Score */}
          {step === 'score' && playerA && playerB && (
            <div className="space-y-5">
              {/* Mini matchup */}
              <div className="flex items-center justify-center gap-5 p-3 rounded-xl bg-secondary/50">
                <div className="text-center">
                  <div className="w-10 h-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold mx-auto">
                    {nameA.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-xs font-semibold mt-1">{nameA.split(' ')[0]}</div>
                  <div className="text-[10px] text-muted-foreground">{playerA.current_rating}</div>
                </div>
                <span className="text-sm font-extrabold text-muted-foreground">VS</span>
                <div className="text-center">
                  <div className="w-10 h-10 rounded-lg bg-blue-500 text-white flex items-center justify-center text-xs font-bold mx-auto">
                    {nameB.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-xs font-semibold mt-1">{nameB.split(' ')[0]}</div>
                  <div className="text-[10px] text-muted-foreground">{playerB.current_rating}</div>
                </div>
              </div>

              {/* Score chips */}
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Resultado (Sets)
                </label>
                <div className="mt-2">
                  <ScoreChips value={setsScore} onChange={setSetsScore} />
                </div>
              </div>

              {/* Set details (optional) */}
              <Collapsible>
                <CollapsibleTrigger className="text-xs font-semibold text-primary">
                  Detalhar sets (opcional)
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2 space-y-2">
                  {Array.from({ length: setsA + setsB }).map((_, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <span className="text-xs text-muted-foreground w-12">Set {i + 1}</span>
                      <Input type="number" className="w-16 h-8 text-center" placeholder="0" />
                      <span className="text-muted-foreground">-</span>
                      <Input type="number" className="w-16 h-8 text-center" placeholder="0" />
                    </div>
                  ))}
                </CollapsibleContent>
              </Collapsible>

              {/* ELO Preview */}
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Impacto no Rating
                </label>
                <div className="mt-2">
                  <EloPreview
                    playerAName={nameA.split(' ')[0]}
                    playerBName={nameB.split(' ')[0]}
                    ratingA={playerA.current_rating}
                    ratingB={playerB.current_rating}
                    setsA={setsA}
                    setsB={setsB}
                    kFactor={currentCompetition?.k_factor || 64}
                  />
                </div>
              </div>

              <Button
                className="w-full h-12 text-base font-bold rounded-xl"
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting ? 'Registrando...' : 'Registrar Partida'}
              </Button>
            </div>
          )}

          {/* STEP 3: Done */}
          {step === 'done' && playerA && playerB && result && (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-win/10 border border-win/20 text-center">
                <div className="text-3xl mb-2">&#10003;</div>
                <div className="font-extrabold text-lg">Partida Registrada!</div>
                <div className="text-sm text-muted-foreground">Ranking atualizado</div>
              </div>

              <div className="flex items-center justify-center gap-4">
                <div className="text-center">
                  <div className="w-11 h-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold mx-auto">
                    {nameA.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-xs font-bold mt-1.5">{nameA.split(' ')[0]}</div>
                  <div className={cn(
                    'text-sm font-extrabold mt-0.5',
                    result.deltaA >= 0 ? 'text-win' : 'text-loss'
                  )}>
                    {result.deltaA >= 0 ? '+' : ''}{result.deltaA}
                  </div>
                </div>

                <div className="text-2xl font-black tracking-wider">{setsScore}</div>

                <div className="text-center">
                  <div className="w-11 h-11 rounded-xl bg-blue-500 text-white flex items-center justify-center text-sm font-bold mx-auto">
                    {nameB.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="text-xs font-bold mt-1.5">{nameB.split(' ')[0]}</div>
                  <div className={cn(
                    'text-sm font-extrabold mt-0.5',
                    result.deltaB >= 0 ? 'text-win' : 'text-loss'
                  )}>
                    {result.deltaB >= 0 ? '+' : ''}{result.deltaB}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 h-12 rounded-xl font-bold"
                  onClick={reset}
                >
                  Nova Partida
                </Button>
                <Button
                  className="flex-1 h-12 rounded-xl font-bold"
                  onClick={() => handleClose(false)}
                >
                  Ver Ranking
                </Button>
              </div>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
```

- [ ] **Step 4: Verificar build**

```bash
npm run build
```

Expected: Build sem erros. FAB abre bottom sheet funcional.

- [ ] **Step 5: Commit**

```bash
git add src/components/matches/
git commit -m "feat: implement NewMatchSheet with 3-step flow"
```

---

## Task 7: Redesenhar pagina de Partidas com MatchCard

**Files:**
- Create: `src/components/matches/MatchCard.tsx`
- Modify: `src/pages/Matches.tsx`

- [ ] **Step 1: Criar MatchCard.tsx**

```tsx
// src/components/matches/MatchCard.tsx
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MatchCardProps {
  playerAName: string;
  playerBName: string;
  setsA: number;
  setsB: number;
  deltaA: number;
  playedAt: string;
  isAdmin: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function MatchCard({
  playerAName,
  playerBName,
  setsA,
  setsB,
  deltaA,
  playedAt,
  isAdmin,
  onEdit,
  onDelete,
}: MatchCardProps) {
  const deltaB = -deltaA;
  const aWon = setsA > setsB;
  const bWon = setsB > setsA;

  return (
    <div className="bg-card rounded-2xl p-4 shadow-card">
      <div className="flex items-center gap-3">
        {/* Player A */}
        <div className="flex-1 text-left">
          <div className={cn('text-sm font-bold truncate', aWon && 'text-win')}>
            {playerAName}
          </div>
          <div className={cn(
            'text-xs font-semibold mt-0.5',
            deltaA >= 0 ? 'text-win' : 'text-loss'
          )}>
            {deltaA >= 0 ? '+' : ''}{deltaA}
          </div>
        </div>

        {/* Score */}
        <div className="text-center flex-shrink-0">
          <div className="text-lg font-black tracking-wider">
            <span className={cn(aWon && 'text-win')}>{setsA}</span>
            <span className="text-muted-foreground mx-1">-</span>
            <span className={cn(bWon && 'text-win')}>{setsB}</span>
          </div>
        </div>

        {/* Player B */}
        <div className="flex-1 text-right">
          <div className={cn('text-sm font-bold truncate', bWon && 'text-win')}>
            {playerBName}
          </div>
          <div className={cn(
            'text-xs font-semibold mt-0.5',
            deltaB >= 0 ? 'text-win' : 'text-loss'
          )}>
            {deltaB >= 0 ? '+' : ''}{deltaB}
          </div>
        </div>
      </div>

      {/* Footer: date + admin actions */}
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-border">
        <span className="text-[11px] text-muted-foreground">
          {format(new Date(playedAt), "d MMM yyyy", { locale: ptBR })}
        </span>
        {isAdmin && (
          <div className="flex gap-1">
            {onEdit && (
              <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            )}
            {onDelete && (
              <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors">
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Refazer Matches.tsx**

Reescrever a secao de listagem em `src/pages/Matches.tsx`. Manter toda a logica existente de hooks, state, handlers (createMatch, updateMatch, deleteMatch, filteredMatches, dialogs de edicao/confirmacao de delete). Remover o botao/dialog de "Nova Partida" da pagina (agora e o FAB no BottomTabBar).

Substituir o JSX da lista de partidas para usar `<MatchCard>`:

Adicionar import:
```typescript
import { MatchCard } from '@/components/matches/MatchCard';
```

O header da pagina deve ser simplificado:
```tsx
<div className="space-y-4 pt-4">
  <div className="flex items-center justify-between">
    <div>
      <h1 className="text-2xl font-bold">Partidas</h1>
      <p className="text-sm text-muted-foreground">{matches.length} partidas</p>
    </div>
  </div>

  {/* Filter */}
  <Select value={filterPlayerId} onValueChange={setFilterPlayerId}>
    <SelectTrigger className="w-full">
      <SelectValue placeholder="Todos os jogadores" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">Todos os jogadores</SelectItem>
      {players.filter(p => p.is_active !== false).map(p => (
        <SelectItem key={p.id} value={p.id}>
          {p.profile?.display_name || 'Jogador'}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>

  {/* Match list */}
  <div className="space-y-2">
    {filteredMatches.map(match => {
      const playerAName = match.player_a?.display_name || 'Desconhecido';
      const playerBName = match.player_b?.display_name || 'Desconhecido';
      
      return (
        <MatchCard
          key={match.id}
          playerAName={playerAName}
          playerBName={playerBName}
          setsA={match.sets_a ?? match.score_a ?? 0}
          setsB={match.sets_b ?? match.score_b ?? 0}
          deltaA={match.delta_a}
          playedAt={match.played_at}
          isAdmin={isAdmin}
          onEdit={() => {/* abrir dialog de edicao existente */}}
          onDelete={() => {/* abrir dialog de delete existente */}}
        />
      );
    })}
  </div>
</div>
```

Manter os dialogs de edicao e delete existentes (Dialog, AlertDialog). Apenas a listagem muda para MatchCard.

Remover o Dialog de criar nova partida (substituido pelo NewMatchSheet).

- [ ] **Step 3: Verificar build**

```bash
npm run build
```

- [ ] **Step 4: Commit**

```bash
git add src/components/matches/MatchCard.tsx src/pages/Matches.tsx
git commit -m "feat: redesign matches page with MatchCard"
```

---

## Task 8: Redesenhar pagina de Jogadores com grid

**Files:**
- Create: `src/components/players/PlayerGridCard.tsx`
- Modify: `src/pages/Players.tsx`

- [ ] **Step 1: Criar PlayerGridCard.tsx**

```tsx
// src/components/players/PlayerGridCard.tsx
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
```

- [ ] **Step 2: Atualizar Players.tsx**

Em `src/pages/Players.tsx`, substituir o uso de `<PlayerCard>` pelo novo `<PlayerGridCard>` em um grid 2 colunas.

Adicionar import:
```typescript
import { PlayerGridCard } from '@/components/players/PlayerGridCard';
```

Substituir a listagem de jogadores por:
```tsx
<div className="grid grid-cols-2 gap-3">
  {players
    .filter(p => p.is_active !== false)
    .filter(p => !playerSearch || p.profile?.display_name?.toLowerCase().includes(playerSearch.toLowerCase()))
    .map(player => {
      const stats = getPlayerStats(player.id);
      return (
        <PlayerGridCard
          key={player.id}
          id={player.id}
          name={player.profile?.display_name || 'Jogador'}
          rating={player.current_rating}
          games={stats.games}
        />
      );
    })}
</div>
```

Simplificar o header:
```tsx
<div className="space-y-4 pt-4">
  <div className="flex items-center justify-between">
    <h1 className="text-2xl font-bold">Jogadores</h1>
    {isAdmin && (
      <Button size="sm" onClick={() => setDialogOpen(true)} className="gap-1.5">
        <Plus className="h-4 w-4" />
        Adicionar
      </Button>
    )}
  </div>

  <div className="relative">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
    <Input placeholder="Buscar..." className="pl-10" value={playerSearch} onChange={e => setPlayerSearch(e.target.value)} />
  </div>
```

Adicionar state `playerSearch` se nao existir (verificar se a pagina ja tem busca).

Manter todos os dialogs existentes de adicionar/criar jogador.

- [ ] **Step 3: Verificar build**

```bash
npm run build
```

- [ ] **Step 4: Commit**

```bash
git add src/components/players/PlayerGridCard.tsx src/pages/Players.tsx
git commit -m "feat: redesign players page with grid layout"
```

---

## Task 9: InactivityCard e ajustes no PlayerDetail

**Files:**
- Create: `src/components/players/InactivityCard.tsx`
- Modify: `src/pages/PlayerDetail.tsx`

- [ ] **Step 1: Criar InactivityCard.tsx**

```tsx
// src/components/players/InactivityCard.tsx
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
```

- [ ] **Step 2: Integrar InactivityCard no PlayerDetail.tsx**

Em `src/pages/PlayerDetail.tsx`, adicionar import:
```typescript
import { InactivityCard } from '@/components/players/InactivityCard';
```

Encontrar o trecho onde a penalidade de inatividade e exibida e substituir pelo componente:
```tsx
<InactivityCard
  totalPenalty={totalInactivityPenalty}
  baseRating={player.current_rating}
  effectiveRating={player.current_rating - totalInactivityPenalty}
  reversalCount={reversalCount}
  maxReversals={maxReversals}
  remainingReversals={remainingReversals}
  isAdmin={isAdmin}
  onAddReversal={async () => {
    if (id) {
      const result = await addReversal(id);
      if (result) toast.success('Reversal adicionado');
    }
  }}
/>
```

- [ ] **Step 3: Verificar build**

```bash
npm run build
```

- [ ] **Step 4: Commit**

```bash
git add src/components/players/InactivityCard.tsx src/pages/PlayerDetail.tsx
git commit -m "feat: add InactivityCard component to PlayerDetail"
```

---

## Task 10: Redesenhar WeeklyHighlights com PeriodSelector

**Files:**
- Create: `src/components/highlights/PeriodSelector.tsx`
- Modify: `src/pages/WeeklyHighlights.tsx`

- [ ] **Step 1: Criar PeriodSelector.tsx**

```tsx
// src/components/highlights/PeriodSelector.tsx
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
```

- [ ] **Step 2: Atualizar WeeklyHighlights.tsx**

Em `src/pages/WeeklyHighlights.tsx`:

Adicionar import:
```typescript
import { PeriodSelector } from '@/components/highlights/PeriodSelector';
```

Substituir o `<Select>` de periodo pelo `<PeriodSelector>`:
```tsx
<PeriodSelector value={periodDays} onChange={setPeriodDays} />
```

Simplificar o header:
```tsx
<div className="space-y-4 pt-4">
  <div className="flex items-center justify-between">
    <h1 className="text-2xl font-bold">Destaques</h1>
    <PeriodSelector value={periodDays} onChange={setPeriodDays} />
  </div>
```

Atualizar os cards de destaque para usar o design system novo (remover `glass`, usar `rounded-2xl bg-card shadow-card`).

- [ ] **Step 3: Verificar build**

```bash
npm run build
```

- [ ] **Step 4: Commit**

```bash
git add src/components/highlights/ src/pages/WeeklyHighlights.tsx
git commit -m "feat: redesign WeeklyHighlights with PeriodSelector"
```

---

## Task 11: Simplificar Settings e remover features cortadas

**Files:**
- Modify: `src/pages/Settings.tsx`
- Delete: `src/components/settings/SnapshotsSection.tsx`
- Delete: `src/components/settings/LegacyMatchesSection.tsx`
- Delete: `src/hooks/useRatingSnapshots.ts`

- [ ] **Step 1: Remover imports e componentes cortados do Settings.tsx**

Em `src/pages/Settings.tsx`, remover as linhas:
```typescript
import { SnapshotsSection } from '@/components/settings/SnapshotsSection';
import { LegacyMatchesSection } from '@/components/settings/LegacyMatchesSection';
```

No JSX, remover os blocos `<SnapshotsSection ... />` e `<LegacyMatchesSection ... />`.

- [ ] **Step 2: Deletar arquivos**

```bash
rm src/components/settings/SnapshotsSection.tsx
rm src/components/settings/LegacyMatchesSection.tsx
rm src/hooks/useRatingSnapshots.ts
```

- [ ] **Step 3: Atualizar estilo dos cards no Settings**

Substituir `className="glass"` por `className="rounded-2xl shadow-card"` nos Card components.

- [ ] **Step 4: Verificar build**

```bash
npm run build
```

Expected: Build sem erros. Nenhuma referencia pendente aos arquivos deletados.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: remove snapshots and legacy matches features, simplify settings"
```

---

## Task 12: Limpeza final - remover glass, atualizar estilos residuais

**Files:**
- Busca global por `glass` e `glow-primary` em todos os arquivos `.tsx`

- [ ] **Step 1: Buscar e substituir className="glass"**

Buscar em todo o `src/` por usos de `glass` como className:

```bash
cd /Users/victorsundfeld/rankingfct && grep -rn "glass" src/ --include="*.tsx"
```

Para cada ocorrencia, substituir `glass` por `bg-card` ou remover se o elemento ja tem bg-card.

- [ ] **Step 2: Buscar e remover glow-primary**

```bash
grep -rn "glow-primary" src/ --include="*.tsx"
```

Remover todas as ocorrencias de `glow-primary` das classNames.

- [ ] **Step 3: Remover import do NavLink se nao usado**

Verificar se `src/components/NavLink.tsx` e `src/components/players/PlayerCard.tsx` ainda sao importados em algum lugar. Se nao, deletar.

- [ ] **Step 4: Verificar build final**

```bash
npm run build
```

- [ ] **Step 5: Rodar testes existentes**

```bash
npm test
```

Expected: Testes de ELO passam. Outros testes passam ou sao irrelevantes ao redesign.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: final cleanup - remove glass, glow-primary, unused components"
```

---

## Task 13: Testar fluxo completo e verificar build para deploy

- [ ] **Step 1: Build de producao**

```bash
cd /Users/victorsundfeld/rankingfct && npm run build
```

Expected: Build sem erros nem warnings relevantes.

- [ ] **Step 2: Preview local**

```bash
npm run preview
```

Verificar manualmente:
- [ ] Login funciona (email/password)
- [ ] Leaderboard mostra cards de jogadores
- [ ] Bottom tab bar navega entre todas as tabs
- [ ] FAB (+) abre bottom sheet de nova partida
- [ ] Selecao de jogadores funciona no sheet
- [ ] Score chips funcionam
- [ ] ELO preview mostra deltas
- [ ] Partida registrada com sucesso
- [ ] Pagina de Partidas mostra MatchCards
- [ ] Grid de jogadores funciona
- [ ] Player Detail com grafico e InactivityCard
- [ ] Weekly Highlights com PeriodSelector
- [ ] MoreMenu lista opcoes corretas
- [ ] Settings simplificado (sem snapshots/legacy)
- [ ] Selector de competicao no header funciona
- [ ] Responsividade: testar em viewport 375px (iPhone)

- [ ] **Step 3: Commit final se necessario**

```bash
git add -A
git commit -m "chore: final verification pass"
```
