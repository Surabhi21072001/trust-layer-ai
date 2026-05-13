import { describe, it, expect } from 'vitest';
import { detectEmails } from './email';

describe('detectEmails', () => {
  // --- Positive patterns ---
  it('detects a simple email address', () => {
    const findings = detectEmails('user@example.com');
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      category: 'email',
      start: 0,
      end: 16,
      matchedText: 'user@example.com',
    });
  });

  it('detects an email embedded in surrounding text', () => {
    const prompt = 'Contact me at hello@world.org for details';
    const findings = detectEmails(prompt);
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('hello@world.org');
    expect(findings[0].start).toBe(14);
    expect(findings[0].end).toBe(29);
  });

  it('detects multiple emails in one prompt', () => {
    const prompt = 'Send to alice@foo.com and bob@bar.net';
    const findings = detectEmails(prompt);
    expect(findings).toHaveLength(2);
    expect(findings[0].matchedText).toBe('alice@foo.com');
    expect(findings[1].matchedText).toBe('bob@bar.net');
  });

  it('detects email with dots in local part', () => {
    const findings = detectEmails('first.last@example.com');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('first.last@example.com');
  });

  it('detects email with plus sign in local part', () => {
    const findings = detectEmails('user+tag@example.com');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('user+tag@example.com');
  });

  it('detects email with underscores and hyphens in local part', () => {
    const findings = detectEmails('my_user-name@sub.domain.co');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('my_user-name@sub.domain.co');
  });

  it('detects email with subdomain', () => {
    const findings = detectEmails('user@mail.example.co.uk');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('user@mail.example.co.uk');
  });

  it('detects email with long TLD', () => {
    const findings = detectEmails('user@example.museum');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('user@example.museum');
  });

  it('detects uppercase email addresses', () => {
    const findings = detectEmails('USER@EXAMPLE.COM');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('USER@EXAMPLE.COM');
  });

  it('detects email with percent sign in local part', () => {
    const findings = detectEmails('user%tag@example.com');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('user%tag@example.com');
  });

  // --- Negative patterns ---
  it('returns empty for a prompt with no email', () => {
    expect(detectEmails('Hello, world!')).toHaveLength(0);
  });

  it('returns empty for an empty string', () => {
    expect(detectEmails('')).toHaveLength(0);
  });

  it('does not match a string missing the @ symbol', () => {
    expect(detectEmails('userexample.com')).toHaveLength(0);
  });

  it('does not match a string missing the domain', () => {
    expect(detectEmails('user@')).toHaveLength(0);
  });

  it('does not match a string missing the TLD', () => {
    expect(detectEmails('user@example')).toHaveLength(0);
  });

  it('does not match a single-character TLD', () => {
    expect(detectEmails('user@example.c')).toHaveLength(0);
  });

  it('does not match when local part is empty', () => {
    expect(detectEmails('@example.com')).toHaveLength(0);
  });

  it('returns empty for whitespace-only prompt', () => {
    expect(detectEmails('   ')).toHaveLength(0);
  });

  // --- Edge cases ---
  it('returns correct span bounds (start inclusive, end exclusive)', () => {
    const prompt = 'prefix user@test.io suffix';
    const findings = detectEmails(prompt);
    expect(findings).toHaveLength(1);
    const f = findings[0];
    expect(prompt.slice(f.start, f.end)).toBe(f.matchedText);
  });

  it('matchedText always equals prompt.slice(start, end)', () => {
    const prompt = 'a@b.com and c@d.org in one string';
    const findings = detectEmails(prompt);
    for (const f of findings) {
      expect(prompt.slice(f.start, f.end)).toBe(f.matchedText);
    }
  });

  it('all finding bounds satisfy 0 <= start < end <= prompt.length', () => {
    const prompt = 'first@one.com and second@two.net';
    const findings = detectEmails(prompt);
    for (const f of findings) {
      expect(f.start).toBeGreaterThanOrEqual(0);
      expect(f.end).toBeGreaterThan(f.start);
      expect(f.end).toBeLessThanOrEqual(prompt.length);
    }
  });

  it('handles special characters and emoji without throwing', () => {
    expect(() => detectEmails('📧 contact@emoji.com 🎉')).not.toThrow();
    const findings = detectEmails('📧 contact@emoji.com 🎉');
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe('contact@emoji.com');
  });

  it('handles a very long email-like string without throwing', () => {
    const local = 'a'.repeat(100);
    const domain = 'b'.repeat(50);
    const prompt = `${local}@${domain}.com`;
    expect(() => detectEmails(prompt)).not.toThrow();
    const findings = detectEmails(prompt);
    expect(findings).toHaveLength(1);
    expect(findings[0].matchedText).toBe(prompt);
  });

  it('all findings have category "email"', () => {
    const prompt = 'x@y.com and a@b.org';
    const findings = detectEmails(prompt);
    for (const f of findings) {
      expect(f.category).toBe('email');
    }
  });
});
