// ELO Rating Calculation Functions

/**
 * Set detail structure for storing game scores within a set
 */
export interface SetDetail {
  setNumber: number;
  gamesA: number;
  gamesB: number;
  tiebreakA?: number | null;
  tiebreakB?: number | null;
}

/**
 * Allowed sets combinations for matches
 * Valid: 2-0, 0-2, 1-0, 0-1, 1-1
 */
export const ALLOWED_SETS = [
  { a: 2, b: 0 },
  { a: 0, b: 2 },
  { a: 2, b: 1 },
  { a: 1, b: 2 },
  { a: 1, b: 0 },
  { a: 0, b: 1 },
  { a: 1, b: 1 }, // Draw
];

/**
 * Legacy allowed scores (kept for backward compatibility)
 */
export const ALLOWED_SCORES = [
  { a: 0, b: 0 },
  { a: 1, b: 1 },
  { a: 1, b: 0 },
  { a: 0, b: 1 },
  { a: 2, b: 1 },
  { a: 1, b: 2 },
  { a: 2, b: 0 },
  { a: 0, b: 2 },
];

/**
 * Check if sets combination is valid
 */
export function isValidSets(setsA: number, setsB: number): boolean {
  return ALLOWED_SETS.some(s => s.a === setsA && s.b === setsB);
}

/**
 * Check if score is valid (legacy)
 */
export function isValidScore(scoreA: number, scoreB: number): boolean {
  return ALLOWED_SCORES.some(s => s.a === scoreA && s.b === scoreB);
}

/**
 * Calculate expected score for player A
 * E = 1 / (1 + 10^((Rb - Ra)/400))
 */
export function calculateExpectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

/**
 * Determine match result from sets
 */
export function getMatchResultFromSets(setsA: number, setsB: number): 'win' | 'loss' | 'draw' {
  if (setsA > setsB) return 'win';
  if (setsA < setsB) return 'loss';
  return 'draw';
}

/**
 * Determine match result from scores (legacy)
 */
export function getMatchResult(scoreA: number, scoreB: number): 'win' | 'loss' | 'draw' {
  if (scoreA > scoreB) return 'win';
  if (scoreA < scoreB) return 'loss';
  return 'draw';
}

/**
 * Calculate rating delta from sets
 * Sa = 1 if win, 0 if loss
 * ΔA = round(K * (Sa - E))
 * If draw (1-1), delta = 0
 */
export function calculateDeltaFromSets(
  ratingA: number,
  ratingB: number,
  setsA: number,
  setsB: number,
  kFactor: number
): { delta: number; expected: number } {
  const expected = calculateExpectedScore(ratingA, ratingB);
  const result = getMatchResultFromSets(setsA, setsB);
  
  if (result === 'draw') {
    return { delta: 0, expected };
  }
  
  const actualScore = result === 'win' ? 1 : 0;
  const delta = Math.round(kFactor * (actualScore - expected));
  
  return { delta, expected };
}

/**
 * Calculate rating delta (legacy - for backward compatibility)
 */
export function calculateDelta(
  ratingA: number,
  ratingB: number,
  scoreA: number,
  scoreB: number,
  kFactor: number
): { delta: number; expected: number } {
  const expected = calculateExpectedScore(ratingA, ratingB);
  const result = getMatchResult(scoreA, scoreB);
  
  if (result === 'draw') {
    return { delta: 0, expected };
  }
  
  const actualScore = result === 'win' ? 1 : 0;
  const delta = Math.round(kFactor * (actualScore - expected));
  
  return { delta, expected };
}

/**
 * Calculate new ratings after a match using sets
 */
export function calculateNewRatingsFromSets(
  ratingA: number,
  ratingB: number,
  setsA: number,
  setsB: number,
  kFactor: number
): {
  ratingAfterA: number;
  ratingAfterB: number;
  deltaA: number;
  expectedA: number;
} {
  const { delta, expected } = calculateDeltaFromSets(ratingA, ratingB, setsA, setsB, kFactor);
  
  return {
    ratingAfterA: ratingA + delta,
    ratingAfterB: ratingB - delta,
    deltaA: delta,
    expectedA: expected,
  };
}

/**
 * Calculate new ratings after a match (legacy)
 */
export function calculateNewRatings(
  ratingA: number,
  ratingB: number,
  scoreA: number,
  scoreB: number,
  kFactor: number
): {
  ratingAfterA: number;
  ratingAfterB: number;
  deltaA: number;
  expectedA: number;
} {
  const { delta, expected } = calculateDelta(ratingA, ratingB, scoreA, scoreB, kFactor);
  
  return {
    ratingAfterA: ratingA + delta,
    ratingAfterB: ratingB - delta,
    deltaA: delta,
    expectedA: expected,
  };
}

/**
 * Format delta with sign and color class
 */
export function formatDelta(delta: number): { text: string; colorClass: string } {
  if (delta > 0) {
    return { text: `+${delta}`, colorClass: 'text-win' };
  } else if (delta < 0) {
    return { text: `${delta}`, colorClass: 'text-loss' };
  }
  return { text: '0', colorClass: 'text-draw' };
}

/**
 * Get display text for match result from sets
 */
export function getResultTextFromSets(setsA: number, setsB: number): string {
  const result = getMatchResultFromSets(setsA, setsB);
  if (result === 'win') return 'Vitória';
  if (result === 'loss') return 'Derrota';
  return 'Empate';
}

/**
 * Get display text for match result (legacy)
 */
export function getResultText(scoreA: number, scoreB: number): string {
  const result = getMatchResult(scoreA, scoreB);
  if (result === 'win') return 'Vitória';
  if (result === 'loss') return 'Derrota';
  return 'Empate';
}

/**
 * Format set details as a compact string
 * Example: "6-4, 7-6(7-5)"
 */
export function formatSetDetails(setDetails: SetDetail[] | null | undefined): string {
  if (!setDetails || setDetails.length === 0) return '';
  
  return setDetails
    .sort((a, b) => a.setNumber - b.setNumber)
    .map(set => {
      const baseScore = `${set.gamesA}-${set.gamesB}`;
      if (set.tiebreakA != null && set.tiebreakB != null) {
        return `${baseScore}(${set.tiebreakA}-${set.tiebreakB})`;
      }
      return baseScore;
    })
    .join(', ');
}
