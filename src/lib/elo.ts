// ELO Rating Calculation Functions

/**
 * Allowed scores for matches
 * Valid: 1-1, 1-0, 2-1, 2-0 and inverses (0-1, 1-2, 0-2)
 */
export const ALLOWED_SCORES = [
  { a: 0, b: 0 }, // Draw (technically not in the list but empate é permitido)
  { a: 1, b: 1 }, // Draw
  { a: 1, b: 0 },
  { a: 0, b: 1 },
  { a: 2, b: 1 },
  { a: 1, b: 2 },
  { a: 2, b: 0 },
  { a: 0, b: 2 },
];

/**
 * Check if score is valid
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
 * Determine match result from scores
 */
export function getMatchResult(scoreA: number, scoreB: number): 'win' | 'loss' | 'draw' {
  if (scoreA > scoreB) return 'win';
  if (scoreA < scoreB) return 'loss';
  return 'draw';
}

/**
 * Calculate rating delta
 * Sa = 1 if win, 0 if loss
 * ΔA = round(K * (Sa - E))
 * If draw, delta = 0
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
 * Calculate new ratings after a match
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
 * Get display text for match result
 */
export function getResultText(scoreA: number, scoreB: number): string {
  const result = getMatchResult(scoreA, scoreB);
  if (result === 'win') return 'Vitória';
  if (result === 'loss') return 'Derrota';
  return 'Empate';
}
