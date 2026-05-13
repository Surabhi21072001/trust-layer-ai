import { describe, it, expect } from 'vitest';
import { generateCleanPrompt, REDACTION_TOKENS } from './cleanPrompt';
import type { Finding } from './types';

function makeFinding(category: Finding['category'], start: number, end: number, matchedText: string): Finding {
  return { category, start, end, matchedText };
}

describe('generateCleanPrompt', () => {
  it('returns original prompt when there are no findings', () => {
    const prompt = 'Hello, this is a safe prompt.';
    expect(generateCleanPrompt(prompt, [])).toBe(prompt);
  });

  it('returns empty string unchanged when prompt is empty', () => {
    expect(generateCleanPrompt('', [])).toBe('');
  });

  it('redacts a single api-key finding', () => {
    const prompt = 'My key is sk-abc123 here.';
    const findings: Finding[] = [makeFinding('api-key', 10, 19, 'sk-abc123')];
    expect(generateCleanPrompt(prompt, findings)).toBe('My key is [REDACTED API KEY] here.');
  });

  it('redacts a single email finding', () => {
    const prompt = 'Contact user@example.com please.';
    const findings: Finding[] = [makeFinding('email', 8, 24, 'user@example.com')];
    expect(generateCleanPrompt(prompt, findings)).toBe('Contact [REDACTED EMAIL] please.');
  });

  it('redacts a single phone finding', () => {
    const prompt = 'Call 555-867-5309 now.';
    const findings: Finding[] = [makeFinding('phone', 5, 17, '555-867-5309')];
    expect(generateCleanPrompt(prompt, findings)).toBe('Call [REDACTED PHONE] now.');
  });

  it('redacts a single keyword finding', () => {
    const prompt = 'Enter your password below.';
    const findings: Finding[] = [makeFinding('keyword', 11, 19, 'password')];
    expect(generateCleanPrompt(prompt, findings)).toBe('Enter your [REDACTED] below.');
  });

  it('redacts a single identity finding', () => {
    const prompt = 'Elon Musk said something.';
    const findings: Finding[] = [makeFinding('identity', 0, 9, 'Elon Musk')];
    expect(generateCleanPrompt(prompt, findings)).toBe('[PERSON] said something.');
  });

  it('redacts multiple simultaneous findings of different types', () => {
    const prompt = 'Email user@example.com and key sk-abc123.';
    const findings: Finding[] = [
      makeFinding('email', 6, 22, 'user@example.com'),
      makeFinding('api-key', 31, 40, 'sk-abc123'),
    ];
    const result = generateCleanPrompt(prompt, findings);
    expect(result).toBe('Email [REDACTED EMAIL] and key [REDACTED API KEY].');
  });

  it('preserves surrounding text correctly with a mid-string finding', () => {
    const prompt = 'before secret after';
    const findings: Finding[] = [makeFinding('keyword', 7, 13, 'secret')];
    const result = generateCleanPrompt(prompt, findings);
    expect(result).toBe('before [REDACTED] after');
    expect(result.startsWith('before ')).toBe(true);
    expect(result.endsWith(' after')).toBe(true);
  });

  it('preserves surrounding text with finding at the start', () => {
    const prompt = 'sk-key123 is my key';
    const findings: Finding[] = [makeFinding('api-key', 0, 9, 'sk-key123')];
    expect(generateCleanPrompt(prompt, findings)).toBe('[REDACTED API KEY] is my key');
  });

  it('preserves surrounding text with finding at the end', () => {
    const prompt = 'my key is sk-key123';
    const findings: Finding[] = [makeFinding('api-key', 10, 19, 'sk-key123')];
    expect(generateCleanPrompt(prompt, findings)).toBe('my key is [REDACTED API KEY]');
  });

  it('handles multiple findings of the same type', () => {
    const prompt = 'password and secret are both bad';
    const findings: Finding[] = [
      makeFinding('keyword', 0, 8, 'password'),
      makeFinding('keyword', 13, 19, 'secret'),
    ];
    expect(generateCleanPrompt(prompt, findings)).toBe('[REDACTED] and [REDACTED] are both bad');
  });

  it('uses correct token for each category', () => {
    expect(REDACTION_TOKENS['api-key']).toBe('[REDACTED API KEY]');
    expect(REDACTION_TOKENS['email']).toBe('[REDACTED EMAIL]');
    expect(REDACTION_TOKENS['phone']).toBe('[REDACTED PHONE]');
    expect(REDACTION_TOKENS['keyword']).toBe('[REDACTED]');
    expect(REDACTION_TOKENS['identity']).toBe('[PERSON]');
  });
});
