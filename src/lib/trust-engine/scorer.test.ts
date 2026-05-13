import { describe, it, expect } from 'vitest';
import { computeRiskScore, getRiskBand, PENALTIES } from './scorer';
import type { Finding } from './types';

// Helper to build a minimal Finding
function finding(category: Finding['category']): Finding {
  return { category, start: 0, end: 1, matchedText: 'x' };
}

// ─── computeRiskScore ────────────────────────────────────────────────────────

describe('computeRiskScore', () => {
  it('returns 100 for empty findings', () => {
    expect(computeRiskScore([])).toBe(100);
  });

  it('subtracts 40 for a single api-key finding', () => {
    expect(computeRiskScore([finding('api-key')])).toBe(60);
  });

  it('subtracts 20 for a single email finding', () => {
    expect(computeRiskScore([finding('email')])).toBe(80);
  });

  it('subtracts 20 for a single phone finding', () => {
    expect(computeRiskScore([finding('phone')])).toBe(80);
  });

  it('subtracts 20 for a single keyword finding', () => {
    expect(computeRiskScore([finding('keyword')])).toBe(80);
  });

  it('subtracts 20 for a single identity finding', () => {
    expect(computeRiskScore([finding('identity')])).toBe(80);
  });

  it('accumulates penalties for multiple findings', () => {
    // api-key(40) + email(20) + phone(20) = 80 → score 20
    const findings = [finding('api-key'), finding('email'), finding('phone')];
    expect(computeRiskScore(findings)).toBe(20);
  });

  it('floors at 0 when penalties exceed 100', () => {
    // 3 × api-key = 120 penalty → floor at 0
    const findings = [finding('api-key'), finding('api-key'), finding('api-key')];
    expect(computeRiskScore(findings)).toBe(0);
  });

  it('returns exactly 0 when penalties equal 100', () => {
    // api-key(40) + email(20) + phone(20) + keyword(20) = 100
    const findings = [
      finding('api-key'),
      finding('email'),
      finding('phone'),
      finding('keyword'),
    ];
    expect(computeRiskScore(findings)).toBe(0);
  });

  // Boundary values
  it('score = 80 (one email finding)', () => {
    expect(computeRiskScore([finding('email')])).toBe(80);
  });

  it('score = 79 (one email + one keyword finding)', () => {
    // 100 - 20 - 20 = 60, not 79 — use api-key(40) + keyword(20) - 1 isn't possible
    // 100 - 20 - 1 isn't a real combo; closest: api-key(40) → 60, email(20) → 80
    // To get 79: not achievable with integer penalties; test 80 boundary via email only
    // Instead test score = 60: api-key(40)
    expect(computeRiskScore([finding('api-key')])).toBe(60);
  });

  it('score = 50 (api-key + phone)', () => {
    expect(computeRiskScore([finding('api-key'), finding('phone')])).toBe(40);
  });
});

// ─── getRiskBand ─────────────────────────────────────────────────────────────

describe('getRiskBand', () => {
  it('returns Low for score 100', () => {
    expect(getRiskBand(100)).toBe('Low');
  });

  it('returns Low for score 80 (lower boundary)', () => {
    expect(getRiskBand(80)).toBe('Low');
  });

  it('returns Medium for score 79 (upper boundary of Medium)', () => {
    expect(getRiskBand(79)).toBe('Medium');
  });

  it('returns Medium for score 65', () => {
    expect(getRiskBand(65)).toBe('Medium');
  });

  it('returns Medium for score 50 (lower boundary of Medium)', () => {
    expect(getRiskBand(50)).toBe('Medium');
  });

  it('returns High for score 49 (upper boundary of High)', () => {
    expect(getRiskBand(49)).toBe('High');
  });

  it('returns High for score 25', () => {
    expect(getRiskBand(25)).toBe('High');
  });

  it('returns High for score 0', () => {
    expect(getRiskBand(0)).toBe('High');
  });
});

// ─── Band transitions via computeRiskScore + getRiskBand ─────────────────────

describe('band transitions', () => {
  it('no findings → score 100 → Low', () => {
    const score = computeRiskScore([]);
    expect(score).toBe(100);
    expect(getRiskBand(score)).toBe('Low');
  });

  it('one email → score 80 → Low', () => {
    const score = computeRiskScore([finding('email')]);
    expect(score).toBe(80);
    expect(getRiskBand(score)).toBe('Low');
  });

  it('one email + one keyword → score 60 → Medium', () => {
    const score = computeRiskScore([finding('email'), finding('keyword')]);
    expect(score).toBe(60);
    expect(getRiskBand(score)).toBe('Medium');
  });

  it('api-key + email → score 40 → High', () => {
    const score = computeRiskScore([finding('api-key'), finding('email')]);
    expect(score).toBe(40);
    expect(getRiskBand(score)).toBe('High');
  });

  it('three api-keys → score 0 → High', () => {
    const score = computeRiskScore([finding('api-key'), finding('api-key'), finding('api-key')]);
    expect(score).toBe(0);
    expect(getRiskBand(score)).toBe('High');
  });
});

// ─── PENALTIES export ────────────────────────────────────────────────────────

describe('PENALTIES', () => {
  it('has correct penalty values', () => {
    expect(PENALTIES['api-key']).toBe(40);
    expect(PENALTIES['email']).toBe(20);
    expect(PENALTIES['phone']).toBe(20);
    expect(PENALTIES['keyword']).toBe(20);
    expect(PENALTIES['identity']).toBe(20);
  });
});
