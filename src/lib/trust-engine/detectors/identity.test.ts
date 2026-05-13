import { describe, it, expect } from 'vitest';
import { detectIdentities, KNOWN_IDENTITIES } from './identity';

describe('detectIdentities', () => {
  // --- Exports ---

  it('exports KNOWN_IDENTITIES as a non-empty array', () => {
    expect(Array.isArray(KNOWN_IDENTITIES)).toBe(true);
    expect(KNOWN_IDENTITIES.length).toBeGreaterThanOrEqual(2);
    expect(KNOWN_IDENTITIES).toContain('Elon Musk');
    expect(KNOWN_IDENTITIES).toContain('Barack Obama');
  });

  // --- Positive patterns (exact case) ---

  it('detects "Elon Musk" in a prompt', () => {
    const findings = detectIdentities('Ask Elon Musk about SpaceX');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      category: 'identity',
      start: 4,
      end: 13,
      matchedText: 'Elon Musk',
    });
  });

  it('detects "Barack Obama" in a prompt', () => {
    const findings = detectIdentities('Barack Obama was the 44th president');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      category: 'identity',
      start: 0,
      end: 12,
      matchedText: 'Barack Obama',
    });
  });

  // --- Case variants ---

  it('detects "elon musk" (all lowercase)', () => {
    const findings = detectIdentities('elon musk said something');
    expect(findings).toHaveLength(1);
    expect(findings[0].category).toBe('identity');
    expect(findings[0].matchedText).toBe('elon musk');
  });

  it('detects "ELON MUSK" (all uppercase)', () => {
    const findings = detectIdentities('ELON MUSK tweeted');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('ELON MUSK');
  });

  it('detects "Elon musk" (mixed case)', () => {
    const findings = detectIdentities('Elon musk is a CEO');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('Elon musk');
  });

  it('detects "barack obama" (all lowercase)', () => {
    const findings = detectIdentities('quote from barack obama');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('barack obama');
  });

  it('detects "BARACK OBAMA" (all uppercase)', () => {
    const findings = detectIdentities('BARACK OBAMA speech');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('BARACK OBAMA');
  });

  it('detects "Barack obama" (mixed case)', () => {
    const findings = detectIdentities('I read about Barack obama today');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('Barack obama');
  });

  // --- Multiple identities in one prompt ---

  it('detects both identities when both appear in the same prompt', () => {
    const findings = detectIdentities('Elon Musk and Barack Obama are both famous');
    expect(findings).toHaveLength(2);
    const texts = findings.map((f) => f.matchedText);
    expect(texts).toContain('Elon Musk');
    expect(texts).toContain('Barack Obama');
  });

  it('detects multiple occurrences of the same name', () => {
    const findings = detectIdentities('Elon Musk met Elon Musk in a dream');
    expect(findings).toHaveLength(2);
  });

  // --- Span correctness ---

  it('returns correct start/end indices for "Elon Musk"', () => {
    const prompt = 'Hello Elon Musk!';
    const findings = detectIdentities(prompt);
    expect(findings).toHaveLength(1);
    const { start, end, matchedText } = findings[0];
    expect(prompt.slice(start, end)).toBe(matchedText);
  });

  it('returns correct start/end indices for "Barack Obama"', () => {
    const prompt = 'President Barack Obama spoke';
    const findings = detectIdentities(prompt);
    expect(findings).toHaveLength(1);
    const { start, end, matchedText } = findings[0];
    expect(prompt.slice(start, end)).toBe(matchedText);
  });

  it('start < end for every finding', () => {
    const findings = detectIdentities('Elon Musk and Barack Obama');
    for (const f of findings) {
      expect(f.start).toBeGreaterThanOrEqual(0);
      expect(f.end).toBeGreaterThan(f.start);
    }
  });

  it('end <= prompt.length for every finding', () => {
    const prompt = 'Elon Musk';
    const findings = detectIdentities(prompt);
    for (const f of findings) {
      expect(f.end).toBeLessThanOrEqual(prompt.length);
    }
  });

  it('findings are sorted by start index', () => {
    const findings = detectIdentities('Barack Obama and Elon Musk');
    expect(findings[0].start).toBeLessThan(findings[1].start);
  });

  // --- Negative patterns ---

  it('returns empty array for a prompt with no known identities', () => {
    expect(detectIdentities('hello world')).toHaveLength(0);
  });

  it('returns empty array for an empty string', () => {
    expect(detectIdentities('')).toHaveLength(0);
  });

  it('does NOT match partial first name "Elon" alone', () => {
    // "Elon" without "Musk" should not match
    const findings = detectIdentities('Elon is a name');
    expect(findings).toHaveLength(0);
  });

  it('does NOT match partial last name "Musk" alone', () => {
    const findings = detectIdentities('Musk is a scent');
    expect(findings).toHaveLength(0);
  });

  it('does NOT match partial name "Obama" alone', () => {
    const findings = detectIdentities('Obama is a surname');
    expect(findings).toHaveLength(0);
  });

  it('does NOT match unrelated names', () => {
    expect(detectIdentities('John Smith visited the office')).toHaveLength(0);
  });

  // --- Edge cases ---

  it('handles a prompt that is exactly the name "Elon Musk"', () => {
    const findings = detectIdentities('Elon Musk');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ start: 0, end: 9, matchedText: 'Elon Musk' });
  });

  it('handles a prompt that is exactly the name "Barack Obama"', () => {
    const findings = detectIdentities('Barack Obama');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ start: 0, end: 12, matchedText: 'Barack Obama' });
  });

  it('handles special characters surrounding the name', () => {
    const findings = detectIdentities('(Elon Musk)');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('Elon Musk');
  });

  it('handles newlines and tabs in the prompt', () => {
    const findings = detectIdentities('line1\nElon Musk\tBarack Obama\nline2');
    expect(findings).toHaveLength(2);
  });

  it('handles a very long prompt without throwing', () => {
    const long = 'a'.repeat(10_000) + ' Elon Musk ' + 'b'.repeat(10_000);
    expect(() => detectIdentities(long)).not.toThrow();
    expect(detectIdentities(long)).toHaveLength(1);
  });

  it('handles emoji and unicode without throwing', () => {
    expect(() => detectIdentities('🚀 Elon Musk 🇺🇸 Barack Obama')).not.toThrow();
    expect(detectIdentities('🚀 Elon Musk 🇺🇸 Barack Obama')).toHaveLength(2);
  });

  it('handles whitespace-only prompt without throwing', () => {
    expect(() => detectIdentities('   ')).not.toThrow();
    expect(detectIdentities('   ')).toHaveLength(0);
  });
});
