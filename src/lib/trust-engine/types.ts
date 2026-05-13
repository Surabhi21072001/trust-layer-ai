/**
 * Categories of sensitive or risky content the detector pipeline can identify.
 */
export type FindingCategory =
  | 'api-key'
  | 'email'
  | 'phone'
  | 'keyword'
  | 'identity'
  | 'password'
  | 'token'
  | 'private-key'
  | 'credit-card'
  | 'env-var'
  | 'file-path'
  | 'confidential';

/**
 * A single detected span within a prompt string.
 * Invariant: 0 <= start < end <= prompt.length
 */
export interface Finding {
  category: FindingCategory;
  /** Inclusive start index into the prompt string */
  start: number;
  /** Exclusive end index into the prompt string */
  end: number;
  matchedText: string;
}

/**
 * Full output of one analysis pass over a prompt.
 */
export interface AnalysisResult {
  findings: Finding[];
  /** Numeric risk score in the range [0, 100] */
  riskScore: number;
  riskBand: 'Low' | 'Medium' | 'High';
  /** Prompt with all sensitive spans replaced by redaction tokens */
  cleanPrompt: string;
  /** Human-readable summary of detected issues */
  explanation: string;
  /** Suggestions for safer prompt phrasing or sanitization */
  repairSuggestions: string[];
}
