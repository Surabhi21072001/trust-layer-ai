import { describe, it, expect } from 'vitest';
import { detectPhones } from './phone';

describe('detectPhones', () => {
  // --- Positive patterns ---
  it('detects a plain 10-digit number', () => {
    const findings = detectPhones('1234567890');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      category: 'phone',
      start: 0,
      end: 10,
      matchedText: '1234567890',
    });
  });

  it('detects a dash-separated phone number', () => {
    const findings = detectPhones('123-456-7890');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('123-456-7890');
    expect(findings[0].start).toBe(0);
    expect(findings[0].end).toBe(12);
  });

  it('detects a dot-separated phone number', () => {
    const findings = detectPhones('123.456.7890');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('123.456.7890');
  });

  it('detects a space-separated phone number', () => {
    const findings = detectPhones('123 456 7890');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('123 456 7890');
  });

  it('detects a phone number embedded in surrounding text', () => {
    const prompt = 'Call me at 555-867-5309 anytime.';
    const findings = detectPhones(prompt);
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('555-867-5309');
    expect(findings[0].start).toBe(11);
    expect(findings[0].end).toBe(23);
  });

  it('detects multiple phone numbers in one prompt', () => {
    const prompt = 'Home: 111-222-3333, Work: 444.555.6666';
    const findings = detectPhones(prompt);
    expect(findings).toHaveLength(2);
    expect(findings[0].matchedText).toBe('111-222-3333');
    expect(findings[1].matchedText).toBe('444.555.6666');
  });

  it('detects mixed-separator phone number (dash then dot)', () => {
    // The regex allows each separator independently, so 123-456.7890 matches
    const findings = detectPhones('123-456.7890');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('123-456.7890');
  });

  // --- Negative patterns ---
  it('returns empty for a prompt with no phone number', () => {
    expect(detectPhones('Hello, world!')).toHaveLength(0);
  });

  it('returns empty for an empty string', () => {
    expect(detectPhones('')).toHaveLength(0);
  });

  it('does not match a 9-digit number', () => {
    expect(detectPhones('123456789')).toHaveLength(0);
  });

  it('does not match an 11-digit number as a single phone', () => {
    // 11 digits: the regex will match the first 10 digits as a phone
    const findings = detectPhones('12345678901');
    // It may match a 10-digit substring — that's acceptable regex behavior
    // but the full 11-digit string should not be returned as one finding
    for (const f of findings) {
      expect(f.matchedText.replace(/[-.\s]/g, '')).toHaveLength(10);
    }
  });

  it('returns empty for whitespace-only input', () => {
    expect(detectPhones('   ')).toHaveLength(0);
  });

  // --- Edge cases ---
  it('returns correct span bounds (start inclusive, end exclusive)', () => {
    const prompt = 'reach me: 800-555-1234 thanks';
    const findings = detectPhones(prompt);
    expect(findings).toHaveLength(1);
    const f = findings[0];
    expect(prompt.slice(f.start, f.end)).toBe(f.matchedText);
  });

  it('matchedText always equals prompt.slice(start, end)', () => {
    const prompt = 'a: 111-222-3333 b: 444-555-6666';
    const findings = detectPhones(prompt);
    for (const f of findings) {
      expect(prompt.slice(f.start, f.end)).toBe(f.matchedText);
    }
  });

  it('all finding bounds satisfy 0 <= start < end <= prompt.length', () => {
    const prompt = 'Call 123-456-7890 or 098-765-4321';
    const findings = detectPhones(prompt);
    for (const f of findings) {
      expect(f.start).toBeGreaterThanOrEqual(0);
      expect(f.end).toBeGreaterThan(f.start);
      expect(f.end).toBeLessThanOrEqual(prompt.length);
    }
  });

  it('handles special characters and emoji without throwing', () => {
    expect(() => detectPhones('📞 123-456-7890 🎉')).not.toThrow();
    const findings = detectPhones('📞 123-456-7890 🎉');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('123-456-7890');
  });

  it('detects phone at the very start of the string', () => {
    const findings = detectPhones('1234567890 is my number');
    expect(findings).toHaveLength(1);
    expect(findings[0].start).toBe(0);
  });

  it('detects phone at the very end of the string', () => {
    const findings = detectPhones('my number is 1234567890');
    expect(findings).toHaveLength(1);
    expect(findings[0].end).toBe('my number is 1234567890'.length);
  });
});
