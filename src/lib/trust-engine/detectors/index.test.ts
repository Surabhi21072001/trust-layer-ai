import { describe, it, expect } from 'vitest';
import { runDetectors, ALL_DETECTORS } from './index';
import { detectApiKeys } from './apiKey';
import { detectEmails } from './email';
import { detectPhones } from './phone';
import { detectKeywords } from './keyword';
import { detectIdentities } from './identity';

describe('runDetectors', () => {
  it('returns empty array for an empty prompt', () => {
    expect(runDetectors('', ALL_DETECTORS)).toEqual([]);
  });

  it('returns empty array when no detectors are provided', () => {
    expect(runDetectors('sk-abc123 test@example.com', [])).toEqual([]);
  });

  it('detects a single API key', () => {
    const findings = runDetectors('my key is sk-abc123', ALL_DETECTORS);
    expect(findings.some(f => f.category === 'api-key' && f.matchedText === 'sk-abc123')).toBe(true);
  });

  it('detects multiple categories in a single prompt', () => {
    const prompt = 'sk-abc123 test@example.com 555-867-5309 password Elon Musk';
    const findings = runDetectors(prompt, ALL_DETECTORS);

    const categories = findings.map(f => f.category);
    expect(categories).toContain('api-key');
    expect(categories).toContain('email');
    expect(categories).toContain('phone');
    expect(categories).toContain('keyword');
    expect(categories).toContain('identity');
  });

  it('does not omit any category when multiple are present', () => {
    const prompt = 'sk-key1 user@example.com 123-456-7890 secret Barack Obama';
    const findings = runDetectors(prompt, ALL_DETECTORS);

    expect(findings.filter(f => f.category === 'api-key')).toHaveLength(1);
    expect(findings.filter(f => f.category === 'email')).toHaveLength(1);
    expect(findings.filter(f => f.category === 'phone')).toHaveLength(1);
    expect(findings.filter(f => f.category === 'keyword')).toHaveLength(1);
    expect(findings.filter(f => f.category === 'identity')).toHaveLength(1);
  });

  it('composes a subset of detectors correctly', () => {
    const prompt = 'sk-abc123 test@example.com';
    const findings = runDetectors(prompt, [detectApiKeys, detectEmails]);

    expect(findings.some(f => f.category === 'api-key')).toBe(true);
    expect(findings.some(f => f.category === 'email')).toBe(true);
    expect(findings.every(f => f.category === 'api-key' || f.category === 'email')).toBe(true);
  });

  it('result equals union of individual detector results', () => {
    const prompt = 'sk-abc123 test@example.com 555-867-5309 password Elon Musk';

    const combined = runDetectors(prompt, ALL_DETECTORS);
    const union = [
      ...detectApiKeys(prompt),
      ...detectEmails(prompt),
      ...detectPhones(prompt),
      ...detectKeywords(prompt),
      ...detectIdentities(prompt),
    ];

    expect(combined).toHaveLength(union.length);
    // Each finding in combined should exist in union (by matchedText + category)
    for (const f of combined) {
      expect(union.some(u => u.category === f.category && u.matchedText === f.matchedText && u.start === f.start)).toBe(true);
    }
  });

  it('handles a prompt with no sensitive content', () => {
    const findings = runDetectors('Hello, how are you today?', ALL_DETECTORS);
    expect(findings).toEqual([]);
  });

  it('handles special characters without throwing', () => {
    expect(() => runDetectors('🎉 <script>alert("xss")</script> \0 null', ALL_DETECTORS)).not.toThrow();
  });
});
