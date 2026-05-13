import type { Finding } from '../types';

// Credit card: 13–16 digits, optional spaces or dashes between groups
// Uses a word boundary to avoid matching longer digit strings
const CREDIT_CARD_REGEX = /\b(?:\d{4}[-\s]?){3}\d{1,4}\b/g;

/** Basic Luhn check to reduce false positives */
function luhn(num: string): boolean {
  const digits = num.replace(/\D/g, '');
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function detectCreditCards(prompt: string): Finding[] {
  try {
    const findings: Finding[] = [];
    const re = new RegExp(CREDIT_CARD_REGEX.source, 'g');
    let match: RegExpExecArray | null;
    while ((match = re.exec(prompt)) !== null) {
      const digits = match[0].replace(/\D/g, '');
      if (digits.length >= 13 && digits.length <= 16 && luhn(digits)) {
        findings.push({ category: 'credit-card', start: match.index, end: match.index + match[0].length, matchedText: match[0] });
      }
    }
    return findings;
  } catch { return []; }
}
