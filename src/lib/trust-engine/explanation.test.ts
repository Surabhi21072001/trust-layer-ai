import { describe, it, expect } from 'vitest';
import { generateExplanation } from './explanation';
import type { Finding } from './types';

function makeFinding(category: Finding['category']): Finding {
  return { category, start: 0, end: 5, matchedText: 'dummy' };
}

describe('generateExplanation', () => {
  it('returns safe message for empty findings', () => {
    expect(generateExplanation([])).toBe('This prompt appears safe.');
  });

  it('mentions sensitive credentials for api-key finding', () => {
    const result = generateExplanation([makeFinding('api-key')]);
    expect(result).toBe('This prompt contains sensitive credentials or personal data.');
  });

  it('mentions sensitive credentials for email finding', () => {
    const result = generateExplanation([makeFinding('email')]);
    expect(result).toBe('This prompt contains sensitive credentials or personal data.');
  });

  it('mentions sensitive credentials for phone finding', () => {
    const result = generateExplanation([makeFinding('phone')]);
    expect(result).toBe('This prompt contains sensitive credentials or personal data.');
  });

  it('mentions sensitive credentials for keyword finding', () => {
    const result = generateExplanation([makeFinding('keyword')]);
    expect(result).toBe('This prompt contains sensitive credentials or personal data.');
  });

  it('mentions identifiable individuals for identity finding', () => {
    const result = generateExplanation([makeFinding('identity')]);
    expect(result).toBe('This prompt contains identifiable individuals.');
  });

  it('mentions both parts for mixed sensitive and identity findings', () => {
    const result = generateExplanation([makeFinding('api-key'), makeFinding('identity')]);
    expect(result).toBe('This prompt contains sensitive credentials or personal data and identifiable individuals.');
  });

  it('handles all categories present', () => {
    const findings: Finding[] = [
      makeFinding('api-key'),
      makeFinding('email'),
      makeFinding('phone'),
      makeFinding('keyword'),
      makeFinding('identity'),
    ];
    const result = generateExplanation(findings);
    expect(result).toBe('This prompt contains sensitive credentials or personal data and identifiable individuals.');
  });

  it('handles multiple sensitive findings of the same type without duplicating parts', () => {
    const result = generateExplanation([makeFinding('email'), makeFinding('email')]);
    expect(result).toBe('This prompt contains sensitive credentials or personal data.');
  });
});
