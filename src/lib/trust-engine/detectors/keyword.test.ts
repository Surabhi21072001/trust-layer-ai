import { describe, it, expect } from 'vitest';
import { detectKeywords } from './keyword';

describe('detectKeywords', () => {
  // --- Positive patterns ---

  it('detects lowercase "password"', () => {
    const findings = detectKeywords('my password is 123');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      category: 'keyword',
      start: 3,
      end: 11,
      matchedText: 'password',
    });
  });

  it('detects lowercase "secret"', () => {
    const findings = detectKeywords('keep this secret');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      category: 'keyword',
      start: 10,
      end: 16,
      matchedText: 'secret',
    });
  });

  // Case variants
  it('detects "PASSWORD" (all caps)', () => {
    const findings = detectKeywords('PASSWORD=abc');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('PASSWORD');
  });

  it('detects "Password" (title case)', () => {
    const findings = detectKeywords('Password: hunter2');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('Password');
  });

  it('detects "SECRET" (all caps)', () => {
    const findings = detectKeywords('my SECRET key');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('SECRET');
  });

  it('detects "Secret" (title case)', () => {
    const findings = detectKeywords('Secret agent');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('Secret');
  });

  it('detects mixed case "pAsSwOrD"', () => {
    const findings = detectKeywords('pAsSwOrD');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('pAsSwOrD');
  });

  it('detects both keywords in the same prompt', () => {
    const findings = detectKeywords('password and secret are both here');
    expect(findings).toHaveLength(2);
    const categories = findings.map((f) => f.category);
    expect(categories).toEqual(['keyword', 'keyword']);
    const texts = findings.map((f) => f.matchedText);
    expect(texts).toContain('password');
    expect(texts).toContain('secret');
  });

  it('detects multiple occurrences of the same keyword', () => {
    const findings = detectKeywords('password reset password');
    expect(findings).toHaveLength(2);
  });

  // --- Span correctness ---

  it('returns correct start/end indices', () => {
    const prompt = 'enter your password now';
    const findings = detectKeywords(prompt);
    expect(findings).toHaveLength(1);
    const { start, end, matchedText } = findings[0];
    expect(prompt.slice(start, end)).toBe(matchedText);
    expect(matchedText).toBe('password');
  });

  it('start < end for every finding', () => {
    const findings = detectKeywords('password secret');
    for (const f of findings) {
      expect(f.start).toBeGreaterThanOrEqual(0);
      expect(f.end).toBeGreaterThan(f.start);
    }
  });

  it('end <= prompt.length for every finding', () => {
    const prompt = 'secret';
    const findings = detectKeywords(prompt);
    for (const f of findings) {
      expect(f.end).toBeLessThanOrEqual(prompt.length);
    }
  });

  // --- Negative patterns ---

  it('returns empty array for a prompt with no keywords', () => {
    expect(detectKeywords('hello world')).toHaveLength(0);
  });

  it('returns empty array for an empty string', () => {
    expect(detectKeywords('')).toHaveLength(0);
  });

  it('does NOT match "passwords" (word boundary prevents partial match)', () => {
    // \b ensures we only match whole words
    const findings = detectKeywords('passwords are bad');
    expect(findings).toHaveLength(0);
  });

  it('does NOT match "supersecret" (word boundary prevents partial match)', () => {
    const findings = detectKeywords('supersecret');
    expect(findings).toHaveLength(0);
  });

  it('does NOT match unrelated words like "pass" or "sec"', () => {
    expect(detectKeywords('pass the sec test')).toHaveLength(0);
  });

  // --- Edge cases ---

  it('handles a prompt that is only the keyword "password"', () => {
    const findings = detectKeywords('password');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ start: 0, end: 8, matchedText: 'password' });
  });

  it('handles a prompt that is only the keyword "secret"', () => {
    const findings = detectKeywords('secret');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ start: 0, end: 6, matchedText: 'secret' });
  });

  it('handles special characters surrounding the keyword', () => {
    const findings = detectKeywords('(password)');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('password');
  });

  it('handles newlines and tabs in the prompt', () => {
    const findings = detectKeywords('line1\npassword\tsecret\nline2');
    expect(findings).toHaveLength(2);
  });

  it('handles a very long prompt without throwing', () => {
    const long = 'a'.repeat(10_000) + ' password ' + 'b'.repeat(10_000);
    expect(() => detectKeywords(long)).not.toThrow();
    expect(detectKeywords(long)).toHaveLength(1);
  });

  it('handles emoji and unicode without throwing', () => {
    expect(() => detectKeywords('🔑 password 🤫 secret')).not.toThrow();
    expect(detectKeywords('🔑 password 🤫 secret')).toHaveLength(2);
  });
});
