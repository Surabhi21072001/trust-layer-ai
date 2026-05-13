import { describe, it, expect } from 'vitest';
import { detectApiKeys } from './apiKey';

describe('detectApiKeys', () => {
  // --- Positive patterns ---
  it('detects a simple API key', () => {
    const findings = detectApiKeys('sk-abc123');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      category: 'api-key',
      start: 0,
      end: 9,
      matchedText: 'sk-abc123',
    });
  });

  it('detects an API key embedded in surrounding text', () => {
    const prompt = 'Use key sk-XYZ789 for auth';
    const findings = detectApiKeys(prompt);
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('sk-XYZ789');
    expect(findings[0].start).toBe(8);
    expect(findings[0].end).toBe(17);
  });

  it('detects multiple API keys in one prompt', () => {
    const prompt = 'key1=sk-aaa111 key2=sk-bbb222';
    const findings = detectApiKeys(prompt);
    expect(findings).toHaveLength(2);
    expect(findings[0].matchedText).toBe('sk-aaa111');
    expect(findings[1].matchedText).toBe('sk-bbb222');
  });

  it('detects API key with only letters after sk-', () => {
    const findings = detectApiKeys('sk-abcDEF');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('sk-abcDEF');
  });

  it('detects API key with only digits after sk-', () => {
    const findings = detectApiKeys('sk-123456');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('sk-123456');
  });

  it('detects a long API key', () => {
    const key = 'sk-' + 'a'.repeat(50);
    const findings = detectApiKeys(key);
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe(key);
  });

  // --- Negative patterns ---
  it('returns empty for a prompt with no API key', () => {
    expect(detectApiKeys('Hello, world!')).toHaveLength(0);
  });

  it('returns empty for an empty string', () => {
    expect(detectApiKeys('')).toHaveLength(0);
  });

  it('does not match "sk-" with no alphanumeric characters after it', () => {
    expect(detectApiKeys('sk- nothing')).toHaveLength(0);
    expect(detectApiKeys('sk-')).toHaveLength(0);
  });

  it('does not match "sk-" followed only by special characters', () => {
    expect(detectApiKeys('sk-!@#$')).toHaveLength(0);
  });

  it('does not match partial prefix "s-abc123"', () => {
    expect(detectApiKeys('s-abc123')).toHaveLength(0);
  });

  it('does not match "SK-abc123" (case-sensitive prefix)', () => {
    // The regex is case-sensitive for the "sk-" prefix
    expect(detectApiKeys('SK-abc123')).toHaveLength(0);
  });

  // --- Edge cases ---
  it('returns correct span bounds (start inclusive, end exclusive)', () => {
    const prompt = 'prefix sk-key1 suffix';
    const findings = detectApiKeys(prompt);
    expect(findings).toHaveLength(1);
    const f = findings[0];
    expect(prompt.slice(f.start, f.end)).toBe(f.matchedText);
  });

  it('handles a prompt that is only whitespace', () => {
    expect(detectApiKeys('   ')).toHaveLength(0);
  });

  it('handles special characters and emoji without throwing', () => {
    expect(() => detectApiKeys('🔑 sk-emoji123 🎉')).not.toThrow();
    const findings = detectApiKeys('🔑 sk-emoji123 🎉');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('sk-emoji123');
  });

  it('matchedText always equals prompt.slice(start, end)', () => {
    const prompt = 'a sk-test1 b sk-test2 c';
    const findings = detectApiKeys(prompt);
    for (const f of findings) {
      expect(prompt.slice(f.start, f.end)).toBe(f.matchedText);
    }
  });

  it('all finding bounds satisfy 0 <= start < end <= prompt.length', () => {
    const prompt = 'sk-first and sk-second';
    const findings = detectApiKeys(prompt);
    for (const f of findings) {
      expect(f.start).toBeGreaterThanOrEqual(0);
      expect(f.end).toBeGreaterThan(f.start);
      expect(f.end).toBeLessThanOrEqual(prompt.length);
    }
  });
});
