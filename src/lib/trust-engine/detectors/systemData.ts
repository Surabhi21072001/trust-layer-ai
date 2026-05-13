import type { Finding } from '../types';

// ENV vars: API_KEY=value, SECRET=value, TOKEN=value, PASSWORD=value (uppercase, value up to whitespace/quote)
const ENV_VAR_REGEX = /\b(?:API_KEY|SECRET|TOKEN|PASSWORD|DATABASE_URL|DB_PASSWORD|PRIVATE_KEY|ACCESS_KEY|AUTH_TOKEN)\s*=\s*["']?([^\s"'&\n]+)["']?/gi;

// Windows paths: C:\Users\... or \\server\share
const WIN_PATH_REGEX = /(?:[A-Za-z]:\\|\\\\)(?:[^\s"'<>|*?\n\\]+\\)*[^\s"'<>|*?\n\\]*/g;

// Unix paths: /home/..., /etc/..., /var/..., /usr/..., /tmp/..., ~/.something
const UNIX_PATH_REGEX = /(?:\/(?:home|etc|var|usr|tmp|root|opt|srv|proc|sys|dev|mnt|run|bin|sbin|lib|lib64)|~)(?:\/[^\s"'<>|*?\n]*)*/g;

function findAll(prompt: string, regex: RegExp, category: Finding['category']): Finding[] {
  const findings: Finding[] = [];
  const re = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g');
  let match: RegExpExecArray | null;
  while ((match = re.exec(prompt)) !== null) {
    if (match[0].trim().length > 1) {
      findings.push({ category, start: match.index, end: match.index + match[0].length, matchedText: match[0] });
    }
  }
  return findings;
}

export function detectEnvVars(prompt: string): Finding[] {
  try { return findAll(prompt, ENV_VAR_REGEX, 'env-var'); } catch { return []; }
}

export function detectFilePaths(prompt: string): Finding[] {
  try {
    return [
      ...findAll(prompt, WIN_PATH_REGEX, 'file-path'),
      ...findAll(prompt, UNIX_PATH_REGEX, 'file-path'),
    ];
  } catch { return []; }
}
