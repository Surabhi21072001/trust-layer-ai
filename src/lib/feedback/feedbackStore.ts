/**
 * Layer 4: User Feedback Storage
 *
 * Uses localStorage as a lightweight, demo-ready persistent store.
 * All writes are non-blocking (fire-and-forget).
 * No authentication required.
 */

export interface FeedbackSignals {
  prompt_risk: string;
  narrative_risk: string;
  verifiability: string;
  perspective: string;
}

export interface FeedbackEntry {
  prompt: string;
  response: string;
  trust_score: number;
  signals: FeedbackSignals;
  feedback: {
    agreement: 'agree' | 'disagree';
    issues: string[];
    comment: string;
  };
  timestamp: string;
}

export interface FeedbackStats {
  total: number;
  agreed: number;
  disagreed: number;
  agreementRatio: number;       // 0–1
  highDisagreement: boolean;    // true when disagreement rate > 60%
}

const STORAGE_KEY = 'trust_engine_feedback_v1';

function readAll(): FeedbackEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as FeedbackEntry[]) : [];
  } catch {
    return [];
  }
}

function writeAll(entries: FeedbackEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage quota exceeded or unavailable — silently ignore
  }
}

/**
 * Persist a feedback entry. Non-blocking — never throws.
 */
export function submitFeedback(entry: FeedbackEntry): void {
  try {
    const existing = readAll();
    writeAll([...existing, entry]);
  } catch {
    // Silently ignore
  }
}

/**
 * Calculate agreement stats for a given prompt string.
 * Returns null when fewer than 5 entries exist (not enough data to display).
 */
export function getFeedbackStats(prompt: string): FeedbackStats | null {
  const all = readAll().filter((e) => e.prompt === prompt);
  if (all.length < 5) return null;

  const agreed = all.filter((e) => e.feedback.agreement === 'agree').length;
  const disagreed = all.length - agreed;
  const agreementRatio = agreed / all.length;

  return {
    total: all.length,
    agreed,
    disagreed,
    agreementRatio,
    highDisagreement: agreementRatio < 0.4,   // >60% disagreement
  };
}
