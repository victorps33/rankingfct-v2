/**
 * Inactivity penalty system — Fixed 15-day windows
 *
 * Rules:
 * - Starting from INACTIVITY_RULE_START (01/03/2026), fixed 15-day windows begin.
 * - Exception: if a player joins AFTER the start date, windows begin from their join date.
 * - Each completed window where the player had ZERO matches = -20 points penalty.
 * - Windows: [start, start+15), [start+15, start+30), etc.
 */

export const INACTIVITY_RULE_START = new Date('2026-03-01T00:00:00');
export const INACTIVITY_PERIOD_DAYS = 15;
export const INACTIVITY_PENALTY_PER_PERIOD = 20;

export interface InactivityPenaltyEntry {
  windowStart: Date;
  windowEnd: Date;
  penalty: number;
}

interface MatchDate {
  played_at: string;
}

/**
 * Calculate inactivity penalty entries for a player using fixed windows.
 *
 * @param playerCreatedAt - When the player was created/joined
 * @param playerMatches - All matches for this player (need played_at)
 * @returns Array of penalty entries for windows without matches
 */
export function getInactivityPenaltyEntries(
  playerCreatedAt: Date,
  playerMatches: MatchDate[]
): InactivityPenaltyEntry[] {
  const now = new Date();
  if (now < INACTIVITY_RULE_START) return [];

  // Window start: max(INACTIVITY_RULE_START, playerCreatedAt)
  const windowStart = playerCreatedAt > INACTIVITY_RULE_START
    ? playerCreatedAt
    : INACTIVITY_RULE_START;

  const entries: InactivityPenaltyEntry[] = [];
  let currentStart = new Date(windowStart);

  while (true) {
    const currentEnd = new Date(currentStart);
    currentEnd.setDate(currentEnd.getDate() + INACTIVITY_PERIOD_DAYS);

    // Only count completed windows
    if (currentEnd > now) break;

    // Check if player had at least 1 match in this window
    const hasMatch = playerMatches.some(m => {
      const matchDate = new Date(m.played_at);
      return matchDate >= currentStart && matchDate < currentEnd;
    });

    if (!hasMatch) {
      entries.push({
        windowStart: new Date(currentStart),
        windowEnd: new Date(currentEnd),
        penalty: INACTIVITY_PENALTY_PER_PERIOD,
      });
    }

    currentStart = currentEnd;
  }

  return entries;
}

/**
 * Calculate total inactivity penalty for a player.
 */
export function getTotalInactivityPenalty(
  playerCreatedAt: Date,
  playerMatches: MatchDate[]
): number {
  return getInactivityPenaltyEntries(playerCreatedAt, playerMatches)
    .reduce((sum, e) => sum + e.penalty, 0);
}
