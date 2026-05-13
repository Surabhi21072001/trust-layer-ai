import type { Finding } from '../types';

// password=xyz, pwd=xyz, passwd=xyz (case-insensitive, value up to next whitespace/quote)
const PASSWORD_REGEX = /(?:password|passwd|pwd)\s*=\s*["']?([^\s"'&]+)["']?/gi;

// Bearer tokens and JWT (three base64url segments separated by dots)
const TOKEN_REGEX = /Bearer\s+[A-Za-z0-9\-_]+(?:\.[A-Za-z0-9\-_]+){2}|Bearer\s+[A-Za-z0-9\-_.+/]{20,}/gi;

// PEM private key blocks (multiline)
const PRIVATE_KEY_REGEX = /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/gi;

function findAll(prompt: string, regex: RegExp, category: Finding['category']): Finding[] {
  const findings: Finding[] = [];
  const re = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g');
  let match: RegExpExecArray | null;
  while ((match = re.exec(prompt)) !== null) {
    findings.push({ category, start: match.index, end: match.index + match[0].length, matchedText: match[0] });
  }
  return findings;
}

export function detectPasswords(prompt: string): Finding[] {
  try { return findAll(prompt, PASSWORD_REGEX, 'password'); } catch { return []; }
}

export function detectTokens(prompt: string): Finding[] {
  try { return findAll(prompt, TOKEN_REGEX, 'token'); } catch { return []; }
}

export function detectPrivateKeys(prompt: string): Finding[] {
  try { return findAll(prompt, PRIVATE_KEY_REGEX, 'private-key'); } catch { return []; }
}
