# RankingFCT - Redesign Completo + Migracao Vercel

**Data:** 2026-04-03
**Status:** Aprovado
**Escopo:** Redesign completo (identidade, UX mobile-first, simplificacao) + migracao Lovable → Vercel

---

## 1. Contexto

RankingFCT e um sistema de ranking ELO para tenis, usado por clube/comunidade competitiva. Atualmente hospedado no Lovable com dependencias proprietarias (`@lovable.dev/cloud-auth-js`, `lovable-tagger`). A experiencia mobile e precaria (tabelas de 8 colunas, menu hamburger, formularios pesados em dialog).

**Objetivo:** Redesign mobile-first com nova identidade visual, simplificacao de features, e migracao para Vercel.

---

## 2. Identidade Visual - Clean Court

**Direcao:** Fundo claro, verde quadra como primary. Legibilidade ao sol na quadra, estetica Stripe (espacamento preciso, hierarquia tipografica, sombras sutis, minimalismo sofisticado).

### Paleta de cores

| Token | Valor | Uso |
|-------|-------|-----|
| `--primary` | `#16a34a` (green-600) | Botoes, links, elementos ativos |
| `--primary-dark` | `#15803d` (green-700) | Gradientes, hover states |
| `--background` | `#f8fafb` | Fundo geral |
| `--card` | `#ffffff` | Cards, sheets |
| `--foreground` | `#0f172a` (slate-900) | Texto principal |
| `--muted` | `#64748b` (slate-500) | Texto secundario |
| `--border` | `#e2e8f0` (slate-200) | Bordas, divisores |
| `--win` | `#16a34a` | Vitoria, positivo |
| `--loss` | `#ef4444` | Derrota, negativo |
| `--gold` | `#eab308` | 1o lugar |
| `--silver` | `#94a3b8` | 2o lugar |
| `--draw` | `#f59e0b` (amber-500) | Empate |
| `--bronze` | `#d97706` | 3o lugar |

### Tipografia

- **Font:** Inter (ja utilizada)
- **Weights:** 400 (body), 600 (labels), 700 (headings), 800-900 (numeros/ratings)
- **Rating numbers:** Font-weight 800, gradient text (`primary` → `primary-dark`)
- Remover JetBrains Mono (nao necessario)

### Principios visuais

- Cards com `border-radius: 14-16px`, sombra sutil (`0 1px 4px rgba(0,0,0,0.04)`)
- Top 3 do ranking com borda lateral colorida (gold, silver, bronze)
- Gradientes sutis apenas em elementos de destaque (FAB, avatares, badges de posicao)
- Sem glassmorphism/backdrop-blur (heavy no mobile, ruim ao sol)
- Dark mode: manter suporte, mas nao e prioridade no redesign

---

## 3. Navegacao - Bottom Tab Bar

### Estrutura

```
Bottom Tab Bar (fixo):
  [Ranking] [Partidas] [+Nova] [Jogadores] [Mais]
```

- **Ranking** - Leaderboard principal
- **Partidas** - Historico de partidas
- **+Nova** - FAB centralizado (botao circular verde elevado), abre bottom sheet
- **Jogadores** - Grid de jogadores
- **Mais** - Config, membros/convites, highlights, logout

### Header (compacto)

```
[Logo R] Copa FCT 2026 ▾        [Avatar]
```

- Logo: quadrado arredondado verde com "R" em branco
- Selector de competicao inline (dropdown)
- Avatar do usuario (acesso ao perfil/logout)
- Sem titulo de pagina no header (a tab ativa ja indica)

### Navegacao de detalhe

- Player Detail: push navigation com back arrow
- Weekly Highlights: acessivel via tab "Mais"
- Join Competition: tela standalone (pre-auth)

---

## 4. Paginas e Componentes

### 4.1 Ranking (tab principal)

**Layout:** Lista vertical de player cards (nao tabela).

**Player Card:**
```
[Pos] [Nome           ] [Rating]
      [xV yD | z%  ▊▊▊] [delta ]
```

- Posicao: numero grande (800 weight), cor por posicao (gold/silver/bronze/muted)
- Nome: font-weight 700
- Stats inline: vitorias, derrotas, win rate com mini progress bar
- Rating: font-weight 800, gradient text para top 3
- Delta 7d: verde/vermelho com seta
- Top 3: borda lateral colorida + background sutil
- Click: navega para Player Detail

**Busca:** Input com icone, debounce 300ms (manter comportamento atual).

**Stats footer:** Rating medio e total de partidas (manter).

### 4.2 Partidas (tab)

**Layout:** Lista cronologica de match cards.

**Match Card:**
```
[Avatar CS] Carlos  2-0  Pedro [Avatar PS]
            1842 +18     1795 -18
            12 Mar 2026
```

- Dois jogadores lado a lado com score centralizado
- Deltas de rating abaixo dos nomes
- Data discreta
- Filtro por jogador (dropdown no topo)

**Admin:** Icones de edit/delete vissiveis apenas para admins, dentro do card.

### 4.3 Nova Partida (bottom sheet - 3 passos)

Acionado pelo FAB (+) na bottom tab bar. Abre como bottom sheet sobre a tela atual.

**Passo 1 - Jogadores:**
- Lista de jogadores como cards selecionaveis
- Toque para selecionar jogador A, divisor "VS", toque para jogador B
- Busca inline se >8 jogadores
- Botao "Proximo" habilitado quando ambos selecionados

**Passo 2 - Placar:**
- Mini card com os dois jogadores selecionados (avatar, nome, rating)
- Grid de chips de sets: `2-0`, `2-1`, `1-0`, `1-1`, `0-1`, `0-2`, `1-2`
- Selecao com 1 toque (chip fica verde)
- **Preview ELO em tempo real:** mostra delta estimado antes de confirmar
- **Set details (opcional):** toggle "Detalhar sets" que expande campos de games por set. Mantido para quem quer registrar placar detalhado (6-4, 7-6), mas escondido por padrao
- Campo de notas: colapsado, abre ao tocar "Adicionar nota"
- Botao "Registrar Partida"

**Passo 3 - Confirmacao:**
- Card verde com checkmark
- Matchup visual: Avatar A [Score] Avatar B
- Rating antigo → novo para cada jogador
- Dois botoes: "Nova Partida" (reseta sheet) e "Ver Ranking" (fecha sheet)

### 4.4 Jogadores (tab)

**Layout:** Grid 2 colunas de player cards.

**Player Card (grid):**
```
[Avatar]
Nome
Rating | x jogos
```

- Avatar com iniciais e cor gradiente
- Click: navega para Player Detail

**Admin actions:** Botao "Adicionar Jogador" no topo (busca perfis existentes ou criar novo).

### 4.5 Player Detail (tela de detalhe)

**Header:** Back arrow + nome do jogador + rating grande.

**Stat Cards (grid 2x2):**
- Jogos | Vitorias | Derrotas | Win Rate

**Grafico de Rating:** Line chart (Recharts) com historico. Manter implementacao atual.

**Historico de Partidas:** Lista de match cards filtrados por esse jogador.

**Inatividade:** Se houver penalidade, card informativo:
```
Penalidade de inatividade: -40 pts
Rating base: 1880 | Efetivo: 1840
[Reversals disponiveis: 1/3]  [Reverter]
```

Reversals gerenciados por admin diretamente nesta tela.

### 4.6 Weekly Highlights (via tab "Mais")

Manter conteudo atual, redesenhar layout:
- Period selector (7d/14d/30d/all) como chips no topo
- Secoes como cards: top gainers, mais ativos, maiores sequencias, melhores win rates, matchups mais jogados
- Cada secao e um card colapsavel

### 4.7 Mais (tab)

Menu de opcoes:

```
[Destaques da Semana    →]
[Configuracoes          →]
[Membros e Convites     →]
[Sair                    ]
```

**Configuracoes:** Nome da competicao, rating inicial, K-factor. Delete competition.
**Membros e Convites:** Lista de membros com roles + gerar link de convite (com share WhatsApp).

### 4.8 Auth

- Login com email/password via Supabase Auth nativo
- Signup com display name
- Remover integracao OAuth do Lovable
- Opcional futuro: Google OAuth direto via Supabase

### 4.9 Join Competition

- Tela standalone acessivel via token no URL (`/join/:token`)
- Manter fluxo atual: criar jogador ou usar perfil existente
- Redirect para ranking apos sucesso

---

## 5. Migracao Tecnica

### Remover

| Dependencia | Motivo |
|-------------|--------|
| `@lovable.dev/cloud-auth-js` | OAuth proprietario Lovable |
| `lovable-tagger` (dev) | Component tagging Lovable |
| `src/integrations/lovable/` | Diretorio inteiro |

### Alterar

| Arquivo | Mudanca |
|---------|---------|
| `vite.config.ts` | Remover `componentTagger` plugin |
| `src/contexts/AuthContext.tsx` | Remover referencia a Lovable OAuth |
| `src/pages/Auth.tsx` | Remover botoes OAuth Lovable |
| `package.json` | Remover deps, limpar scripts |

### Adicionar

| Arquivo | Conteudo |
|---------|---------|
| `vercel.json` | Rewrites SPA (`"rewrites": [{"source": "/(.*)", "destination": "/index.html"}]`) |
| `.env.example` | Template de variaveis (sem valores) |
| `.gitignore` | Adicionar `.superpowers/` |

### Variaveis de ambiente

Mover de `.env` commitado para Vercel Environment Variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Remover `.env` do repositorio (contem chaves).

### Deploy

- Conectar repo GitHub ao Vercel
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Node version: 18+

---

## 6. Features Removidas

| Feature | Motivo |
|---------|--------|
| Rating Snapshots manuais | Grafico de rating ja cumpre esse papel |
| Legacy Matches import | Ferramenta de migracao, nao feature de produto |
| Glassmorphism/backdrop-blur | Heavy no mobile, ruim com luz solar |

**Arquivos a remover:**
- `src/components/settings/SnapshotsSection.tsx`
- `src/components/settings/LegacyMatchesSection.tsx`
- `src/hooks/useRatingSnapshots.ts`
- Remover imports correspondentes de `Settings.tsx`

---

## 7. Features Mantidas (sem mudanca de logica)

- Calculo ELO (`src/lib/elo.ts`) - manter intacto
- Inatividade com janelas de 15 dias (`src/lib/inactivity.ts`) - manter intacto
- Inactivity Reversals (`src/hooks/useInactivityReversals.ts`) - manter, mover UI para Player Detail
- Set details com tiebreak - manter como opcao colapsavel no fluxo de nova partida
- Multi-competicao - manter, selector no header
- Sistema de convites com token - manter
- React Query para data fetching - manter
- Supabase como backend - manter, sem mudancas no schema

---

## 8. Estrutura de Componentes Proposta

```
src/
  components/
    layout/
      AppLayout.tsx        (header + bottom tab bar + content area)
      BottomTabBar.tsx      (5 tabs com FAB)
      Header.tsx            (logo, competition selector, avatar)
    ranking/
      PlayerRankCard.tsx    (card individual no leaderboard)
      RankingList.tsx       (lista de cards)
    matches/
      MatchCard.tsx         (card de partida no historico)
      NewMatchSheet.tsx     (bottom sheet 3 passos)
      ScoreChips.tsx        (grid de chips de sets)
      SetDetailsForm.tsx    (detalhe de sets, colapsavel)
      EloPreview.tsx        (preview de delta antes de confirmar)
    players/
      PlayerGridCard.tsx    (card no grid de jogadores)
      PlayerStats.tsx       (stat cards 2x2)
      InactivityCard.tsx    (penalidade + reversals)
    highlights/
      HighlightSection.tsx  (secao colapsavel de destaque)
      PeriodSelector.tsx    (chips 7d/14d/30d/all)
    settings/
      CompetitionForm.tsx   (nome, rating inicial, k-factor)
      MembersSection.tsx    (membros + convites unificado)
    ui/
      ... (shadcn/ui - manter)
  contexts/
    AuthContext.tsx         (manter, remover Lovable)
    CompetitionContext.tsx  (manter)
  hooks/
    useNewMatches.ts       (manter)
    useCompetitionPlayers.ts (manter)
    useCompetitionMembers.ts (manter)
    useCompetitionInvites.ts (manter)
    useLeaderStreak.ts     (manter)
    useInactivityReversals.ts (manter)
    use-mobile.tsx         (manter)
  lib/
    elo.ts                 (manter)
    inactivity.ts          (manter)
    utils.ts               (manter)
  pages/
    Auth.tsx
    Leaderboard.tsx
    Matches.tsx
    Players.tsx
    PlayerDetail.tsx
    WeeklyHighlights.tsx
    Settings.tsx
    JoinCompetition.tsx
    MoreMenu.tsx           (novo - tab "Mais")
    NotFound.tsx
```

---

## 9. Fora de escopo

- PWA / Service Worker / Push Notifications (fase 2)
- Google OAuth direto via Supabase (opcional futuro)
- Mudancas no schema do Supabase
- Novas migracoes SQL
- Testes automatizados (manter os existentes, nao adicionar novos neste escopo)
- Dark mode refinado (manter suporte basico, nao otimizar)
