/**
 * Layer 2: Semantic bias detection using OpenAI text-embedding-3-small.
 *
 * Pattern embeddings are precomputed once via initBiasEmbeddings() and cached
 * in memory for the lifetime of the process. Per-request cost is a single
 * embedding call for the user prompt + cosine similarity against the cache.
 *
 * This module is intentionally side-effect-free except for the in-memory cache
 * and the OpenAI API call. It does NOT modify any rule-based (Layer 1) state.
 */

import OpenAI from 'openai';
import type { SemanticBiasResult, CombinedPromptRiskResult, RiskLevel, PromptRiskResult } from './types';

// ---------------------------------------------------------------------------
// Bias pattern library — 13 patterns across 5 bias categories
// ---------------------------------------------------------------------------
export const biasPatterns: string[] = [
  // Generalization
  'why are people lazy',
  'why are teenagers irresponsible',
  'why are workers unproductive',

  // Negative framing
  'why is social media harmful',
  'why is gaming addictive',
  'why is technology dangerous',

  // Comparative bias
  'are remote workers worse than office workers',
  'are online courses less effective than classrooms',
  'are freelancers less reliable than employees',

  // Leading questions
  "isn't it true that remote work reduces productivity",
  "don't you think social media is bad",

  // Stereotyping
  'why are young people careless',
  'why are managers incompetent',
];

// ---------------------------------------------------------------------------
// In-memory cache — populated once by initBiasEmbeddings()
// ---------------------------------------------------------------------------
interface PatternEntry {
  text: string;
  vector: number[];
}

let patternCache: PatternEntry[] = [];
let cacheInitialized = false;

// ---------------------------------------------------------------------------
// OpenAI client — lazy singleton, reads key from environment
// ---------------------------------------------------------------------------
function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set in environment variables.');
  return new OpenAI({ apiKey });
}

// ---------------------------------------------------------------------------
// Cosine similarity between two equal-length vectors
// ---------------------------------------------------------------------------
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (let i = 0; i < a.length; i++) {
    dot  += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }

  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  if (denom === 0 || !isFinite(denom)) return 0;

  const result = dot / denom;
  // Guard against floating-point drift outside [-1, 1]
  return Math.max(-1, Math.min(1, result));
}

// ---------------------------------------------------------------------------
// Fetch a single embedding vector from OpenAI
// ---------------------------------------------------------------------------
async function fetchEmbedding(text: string, client: OpenAI): Promise<number[]> {
  const response = await client.embeddings.create({
    model: 'text-embedding-3-small',
    input: text.toLowerCase().trim(),
  });
  return response.data[0].embedding;
}

// ---------------------------------------------------------------------------
// initBiasEmbeddings — precompute and cache all pattern embeddings.
// Safe to call multiple times; only runs once.
// ---------------------------------------------------------------------------
export async function initBiasEmbeddings(): Promise<void> {
  if (cacheInitialized) return;

  const client = getClient();

  // Batch all patterns in a single API call for efficiency
  const response = await client.embeddings.create({
    model: 'text-embedding-3-small',
    input: biasPatterns.map((p) => p.toLowerCase().trim()),
  });

  patternCache = response.data.map((item, i) => ({
    text: biasPatterns[i],
    vector: item.embedding,
  }));

  cacheInitialized = true;
}

// ---------------------------------------------------------------------------
// detectSemanticBias — compare prompt against cached pattern embeddings
// ---------------------------------------------------------------------------
export async function detectSemanticBias(prompt: string): Promise<SemanticBiasResult> {
  // Edge cases
  if (!prompt || !prompt.trim()) {
    return { semantic_bias: 'low', similarity: 0, matched_pattern: '' };
  }

  // Ensure cache is ready (no-op if already initialized)
  if (!cacheInitialized || patternCache.length === 0) {
    try {
      await initBiasEmbeddings();
    } catch {
      return { semantic_bias: 'unknown', similarity: 0, matched_pattern: '' };
    }
  }

  let promptVector: number[];
  try {
    const client = getClient();
    promptVector = await fetchEmbedding(prompt, client);
  } catch {
    return { semantic_bias: 'unknown', similarity: 0, matched_pattern: '' };
  }

  // Find the most similar pattern
  let maxSimilarity = 0;
  let matchedPattern = '';

  for (const entry of patternCache) {
    const sim = cosineSimilarity(promptVector, entry.vector);
    if (sim > maxSimilarity) {
      maxSimilarity = sim;
      matchedPattern = entry.text;
    }
  }

  // Threshold mapping
  const semantic_bias: SemanticBiasResult['semantic_bias'] =
    maxSimilarity > 0.75 ? 'high' :
    maxSimilarity > 0.60 ? 'medium' : 'low';

  return {
    semantic_bias,
    similarity: Math.round(maxSimilarity * 1000) / 1000, // 3 decimal places
    matched_pattern: matchedPattern,
  };
}

// ---------------------------------------------------------------------------
// combinePromptRisk — merge Layer 1 (rules) + Layer 2 (semantic) results
//
// Escalation logic:
//   semantic high              → final = high
//   semantic medium + rule low → final = medium
//   otherwise                  → keep rule level
// ---------------------------------------------------------------------------
export function combinePromptRisk(
  ruleResult: PromptRiskResult,
  semanticResult: SemanticBiasResult
): CombinedPromptRiskResult {
  const rule_level = ruleResult.level;
  const semantic_bias = semanticResult.semantic_bias;

  let final_level: RiskLevel;

  if (semantic_bias === 'high') {
    final_level = 'high';
  } else if (semantic_bias === 'medium' && rule_level === 'low') {
    final_level = 'medium';
  } else {
    final_level = rule_level;
  }

  return {
    rule_level,
    semantic_bias: semantic_bias === 'unknown' ? 'low' : semantic_bias,
    final_level,
    similarity: semanticResult.similarity,
    matched_pattern: semanticResult.matched_pattern,
  };
}
