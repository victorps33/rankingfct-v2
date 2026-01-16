import { describe, it, expect } from 'vitest';
import {
  calculateExpectedScore,
  calculateDelta,
  calculateNewRatings,
  isValidScore,
  getMatchResult,
} from './elo';

describe('ELO Calculation Functions', () => {
  describe('calculateExpectedScore', () => {
    it('returns 0.5 for equal ratings', () => {
      const expected = calculateExpectedScore(1000, 1000);
      expect(expected).toBeCloseTo(0.5, 5);
    });

    it('returns higher value for higher rated player', () => {
      const expected = calculateExpectedScore(1200, 1000);
      expect(expected).toBeGreaterThan(0.5);
    });

    it('returns lower value for lower rated player', () => {
      const expected = calculateExpectedScore(1000, 1200);
      expect(expected).toBeLessThan(0.5);
    });

    it('returns ~0.76 for 200 rating difference', () => {
      const expected = calculateExpectedScore(1200, 1000);
      expect(expected).toBeCloseTo(0.76, 1);
    });
  });

  describe('getMatchResult', () => {
    it('returns win when player A wins', () => {
      expect(getMatchResult(2, 1)).toBe('win');
      expect(getMatchResult(1, 0)).toBe('win');
    });

    it('returns loss when player A loses', () => {
      expect(getMatchResult(0, 2)).toBe('loss');
      expect(getMatchResult(1, 2)).toBe('loss');
    });

    it('returns draw when scores are equal', () => {
      expect(getMatchResult(1, 1)).toBe('draw');
    });
  });

  describe('isValidScore', () => {
    it('accepts valid scores', () => {
      expect(isValidScore(1, 0)).toBe(true);
      expect(isValidScore(0, 1)).toBe(true);
      expect(isValidScore(2, 1)).toBe(true);
      expect(isValidScore(1, 2)).toBe(true);
      expect(isValidScore(2, 0)).toBe(true);
      expect(isValidScore(0, 2)).toBe(true);
      expect(isValidScore(1, 1)).toBe(true);
    });

    it('rejects invalid scores', () => {
      expect(isValidScore(3, 0)).toBe(false);
      expect(isValidScore(3, 2)).toBe(false);
      expect(isValidScore(5, 3)).toBe(false);
    });
  });

  describe('calculateDelta', () => {
    it('returns 0 delta for draws', () => {
      const { delta } = calculateDelta(1000, 1000, 1, 1, 64);
      expect(delta).toBe(0);
    });

    it('calculates positive delta for win', () => {
      const { delta } = calculateDelta(1000, 1000, 2, 1, 64);
      expect(delta).toBe(32); // K * (1 - 0.5) = 64 * 0.5 = 32
    });

    it('calculates negative delta for loss', () => {
      const { delta } = calculateDelta(1000, 1000, 0, 2, 64);
      expect(delta).toBe(-32); // K * (0 - 0.5) = 64 * -0.5 = -32
    });

    it('calculates smaller delta for favorite winning', () => {
      const { delta: favoriteWins } = calculateDelta(1200, 1000, 2, 0, 64);
      const { delta: equalWins } = calculateDelta(1000, 1000, 2, 0, 64);
      expect(favoriteWins).toBeLessThan(equalWins);
    });

    it('calculates larger delta for underdog winning', () => {
      const { delta: underdogWins } = calculateDelta(1000, 1200, 2, 0, 64);
      const { delta: equalWins } = calculateDelta(1000, 1000, 2, 0, 64);
      expect(underdogWins).toBeGreaterThan(equalWins);
    });
  });

  describe('calculateNewRatings', () => {
    it('maintains zero-sum for non-draw matches', () => {
      const { ratingAfterA, ratingAfterB, deltaA } = calculateNewRatings(
        1000,
        1000,
        2,
        1,
        64
      );
      expect(ratingAfterA - 1000).toBe(deltaA);
      expect(ratingAfterB - 1000).toBe(-deltaA);
      expect(ratingAfterA + ratingAfterB).toBe(2000);
    });

    it('does not change ratings for draws', () => {
      const { ratingAfterA, ratingAfterB, deltaA } = calculateNewRatings(
        1000,
        1100,
        1,
        1,
        64
      );
      expect(ratingAfterA).toBe(1000);
      expect(ratingAfterB).toBe(1100);
      expect(deltaA).toBe(0);
    });
  });
});
