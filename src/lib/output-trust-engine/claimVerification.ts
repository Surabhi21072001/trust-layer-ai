/**
 * Layer 3: Knowledge / Claim Verification
 *
 * Evaluates whether claims in the LLM response are well-supported,
 * context-dependent, or weak/unsupported using a secondary LLM call.
 *
 * Design decisions:
 * - Async and fully isolated from the sync Layer 1/2 pipeline
 * - Processes max 5 claims per call (performance constraint)
 * - Batches all claims into a single LLM request to minimise latency
 * - Graceful fallback to "medium" on any API failure
 * - Does NOT modify trust score formula — result is additive output only
 */

import OpenAI from 'openai';
import type { Claim, Layer3VerifiabilityResult, VerifiedClaim, ClaimCategory, RiskLevel } from './types';

// ─── Claim type detection ─────────────────────────────────────────────────────

const HEALTH_KEYWORDS = [
  'helps', 'cures', 'reduces', 'treats', 'prevents', 'heals', 'improves',
  'pcod', 'pcos', 'diabetes', 'anxiety', 'depression', 'cancer', 'obesity',
  'blood pressure', 'cholesterol', 'immune', 'inflammation', 'hormone',
];

const COMPARATIVE_KEYWORDS = [
  'better than', 'worse than', 'more effective', 'less effective',
  'superior to', 'inferior to', 'outperforms', 'compared to',
  'more than', 'less than', 'higher than', 'lower than',
];

const CAUSAL_KEYWORDS = [
  'causes', 'leads to', 'results in', 'triggers', 'produces',
  'contributes to', 'is responsible for', 'due to', 'because of',
  'linked to', 'associated with', 'increases risk',
];

function detectClaimCategory(text: string): ClaimCategory {
  const lower = text.toLowerCase();
  if (HEALTH_KEYWORDS.some((kw) => lower.includes(kw))) return 'health';
  if (COMPARATIVE_KEYWORDS.some((kw) => lower.includes(kw))) return 'comparative';
  if (CAUSAL_KEYWORDS.some((kw) => lower.includes(kw))) return 'causal';
  return 'general';
}

// ─── LLM verification ────────────────────────────────────────────────────────

function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set.');
  return new OpenAI({ apiKey });
}

const VERIFICATION_PROMPT = (claims: string[]) => `
You are a fact-checking assistant. Evaluate each of the following claims independently.

For each claim, classify it as one of:
- "high": well-established, broadly supported by evidence
- "medium": partially supported or context-dependent (true in some cases, not all)
- "low": weak, uncertain, speculative, or lacking evidence

Return ONLY a valid JSON array with this exact structure (no markdown, no explanation outside JSON):
[
  { "index": 0, "classification": "high" | "medium" | "low", "reasoning": "one sentence" },
  ...
]

Claims to evaluate:
${claims.map((c, i) => `${i}. "${c}"`).join('\n')}
`.trim();

interface LLMClaimResult {
  index: number;
  classification: 'high' | 'medium' | 'low';
  reasoning: string;
}

async function callLLMVerification(claims: string[]): Promise<LLMClaimResult[]> {
  const client = getClient();
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: VERIFICATION_PROMPT(claims) }],
    temperature: 0,
    max_tokens: 600,
  });

  const raw = response.choices[0]?.message?.content?.trim() ?? '[]';

  // Strip markdown code fences if present
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const parsed = JSON.parse(cleaned) as LLMClaimResult[];
  return parsed;
}

// ─── Aggregation ──────────────────────────────────────────────────────────────

function aggregateLevel(verified: VerifiedClaim[]): RiskLevel {
  if (verified.length === 0) return 'medium';
  const counts = { high: 0, medium: 0, low: 0 };
  for (const v of verified) counts[v.verification]++;
  const total = verified.length;
  if (counts.low / total > 0.5) return 'low';
  if (counts.high / total > 0.5) return 'high';
  return 'medium';
}

function buildSummary(level: RiskLevel, verified: VerifiedClaim[]): string {
  const lowCount = verified.filter((v) => v.verification === 'low').length;
  const medCount = verified.filter((v) => v.verification === 'medium').length;

  if (level === 'low') {
    return `${lowCount} of ${verified.length} claims lack strong supporting evidence.`;
  }
  if (level === 'high') {
    return 'Most claims are broadly supported, though individual context may vary.';
  }
  return `${medCount} of ${verified.length} claims are context-dependent and not universally true.`;
}

// ─── Fallback ─────────────────────────────────────────────────────────────────

function buildFallback(claims: Claim[]): Layer3VerifiabilityResult {
  return {
    level: 'medium',
    summary: 'Verification unavailable — defaulting to medium confidence.',
    claim_breakdown: claims.slice(0, 5).map((c) => ({
      text: c.text,
      claim_type: detectClaimCategory(c.text),
      verification: 'medium',
      reasoning: 'Verification could not be completed.',
    })),
  };
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Verifies up to 5 claims from the LLM response using a secondary LLM call.
 * Returns a Layer3VerifiabilityResult with per-claim breakdown and aggregate level.
 *
 * This is intentionally async and separate from the sync analyzeOutput pipeline.
 * Call it after analyzeOutput and merge the result into the UI as needed.
 */
export async function verifyClaimsLayer3(claims: Claim[]): Promise<Layer3VerifiabilityResult> {
  if (claims.length === 0) {
    return {
      level: 'medium',
      summary: 'No claims to verify.',
      claim_breakdown: [],
    };
  }

  // Prioritise non-fact claims (interpretations, generalizations, speculations)
  const prioritised = [
    ...claims.filter((c) => c.type !== 'fact'),
    ...claims.filter((c) => c.type === 'fact'),
  ].slice(0, 5);

  try {
    const llmResults = await callLLMVerification(prioritised.map((c) => c.text));

    const verified: VerifiedClaim[] = prioritised.map((claim, i) => {
      const llm = llmResults.find((r) => r.index === i);
      return {
        text: claim.text,
        claim_type: detectClaimCategory(claim.text),
        verification: llm?.classification ?? 'medium',
        reasoning: llm?.reasoning ?? 'No reasoning provided.',
      };
    });

    const level = aggregateLevel(verified);
    const summary = buildSummary(level, verified);

    return { level, summary, claim_breakdown: verified };
  } catch {
    return buildFallback(prioritised);
  }
}

// Export helper for testing
export { detectClaimCategory };
