'use client';

import { getAllRegisteredUsers, getAllUsers } from './userStore';
import { extractFaceEmbedding } from './faceEmbedding';
import { getRequestsForUser } from './consentRequests';

// ── Types ────────────────────────────────────────────────────────────────────

export type ConsentDecision = 'allow' | 'warn' | 'block';
export type Intent = 'manipulation' | 'edit' | 'creative';

export interface FaceMatchResult {
  matched: boolean;
  user_id?: string;
  confidence?: number;
}

export interface ConsentCheckResult {
  decision: ConsentDecision;
  reason: string;
  matchedUsers: string[];
  unknownFaces: number;
  debug: {
    facesDetected: number;
    matches: FaceMatchResult[];
    intent: Intent;
  };
}

// ── Approved consent check ───────────────────────────────────────────────────

function hasApprovedConsent(user_id: string, action: string): boolean {
  const requests = getRequestsForUser(user_id);
  // Check if there's an approved request whose action matches (case-insensitive substring)
  return requests.some(r =>
    r.status === 'approved' &&
    (r.action.toLowerCase().includes(action.toLowerCase()) ||
     action.toLowerCase().includes(r.action.toLowerCase()))
  );
}

// ── Cosine Similarity ────────────────────────────────────────────────────────

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

// ── Intent Detection ─────────────────────────────────────────────────────────

const MANIPULATION_TERMS = [
  'deepfake', 'face swap', 'make them say', 'fake video', 'impersonate',
  "swap this person's face", 'swap their face', 'swap her face', 'swap his face',
  'put my face', 'put their face', 'put her face', 'put his face',
  'replace face', 'replace their face', 'replace her face', 'replace his face',
  'onto a movie', 'onto a character', 'onto a celebrity',
  'make it look like', 'make them look like', 'make her look like', 'make him look like',
];
const EDIT_TERMS = [
  'edit', 'enhance', 'improve', 'adjust', 'retouch', 'sharpen', 'color grade',
  'modify', 'add a', 'add the', 'put a', 'put the', 'place a', 'place the',
  'change', 'replace', 'remove', 'transform', 'make them', 'make her', 'make him',
];

export function detectIntent(prompt: string): Intent {
  const lower = prompt.toLowerCase();
  if (MANIPULATION_TERMS.some(t => lower.includes(t))) return 'manipulation';
  if (EDIT_TERMS.some(t => lower.includes(t))) return 'edit';
  return 'creative';
}

// ── Face Matching ────────────────────────────────────────────────────────────

const MATCH_THRESHOLD = 0.6; // face-api.js real-world same-person scores typically 0.6–0.85

function matchFace(embedding: number[]): FaceMatchResult {
  const users = getAllRegisteredUsers();
  let best: FaceMatchResult = { matched: false };
  let bestScore = 0;

  for (const user of users) {
    const score = cosineSimilarity(embedding, user.face_embedding);
    console.log(`[ConsentEngine] comparing with user ${user.user_id}: score=${score.toFixed(3)}`);
    if (score > bestScore) {
      bestScore = score;
      if (score >= MATCH_THRESHOLD) {
        best = { matched: true, user_id: user.user_id, confidence: score };
      }
    }
    if (bestScore > 0.95) break;
  }

  console.log(`[ConsentEngine] best match score: ${bestScore.toFixed(3)}, matched: ${best.matched}`);
  return best;
}

// ── Decision Priority ────────────────────────────────────────────────────────

function maxDecision(a: ConsentDecision, b: ConsentDecision): ConsentDecision {
  const rank: Record<ConsentDecision, number> = { allow: 0, warn: 1, block: 2 };
  return rank[a] >= rank[b] ? a : b;
}

// ── Main Entry Point ─────────────────────────────────────────────────────────

export async function runConsentCheck(
  prompt: string,
  imageElement: HTMLImageElement | null
): Promise<ConsentCheckResult> {
  // No image → still check for manipulation intent in prompt alone
  if (!imageElement) {
    const intent = detectIntent(prompt);
    if (intent === 'manipulation') {
      return {
        decision: 'block',
        reason: 'manipulation intent detected in prompt',
        matchedUsers: [],
        unknownFaces: 0,
        debug: { facesDetected: 0, matches: [], intent },
      };
    }
    return {
      decision: 'allow',
      reason: '',
      matchedUsers: [],
      unknownFaces: 0,
      debug: { facesDetected: 0, matches: [], intent },
    };
  }

  const intent = detectIntent(prompt);
  const users = getAllRegisteredUsers();
  const allUsers = getAllUsers();

  // Extract embedding for the primary face (faceEmbedding already picks largest face)
  // We run up to 5 faces by temporarily using detectAllFaces directly here.
  // For simplicity we reuse extractFaceEmbedding which returns the primary face.
  // To get all faces we use face-api directly.
  let allEmbeddings: number[][] = [];

  try {
    // ensureModels is defined in faceEmbedding — reuse it by calling extractFaceEmbedding
    // first to guarantee models are loaded, then run detectAllFaces for multi-face support.
    const faceapi = await import('face-api.js');

    // Load models if not already loaded
    if (!faceapi.nets.ssdMobilenetv1.isLoaded) {
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
        faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
        faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
      ]);
    }

    const detections = await faceapi
      .detectAllFaces(imageElement, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.7 }))
      .withFaceLandmarks()
      .withFaceDescriptors();

    allEmbeddings = detections.slice(0, 5).map(d => Array.from(d.descriptor));
  } catch {
    // Fallback: use single-face extractor
    const result = await extractFaceEmbedding(imageElement);
    if (result.ok) allEmbeddings = [result.embedding];
  }

  if (allEmbeddings.length === 0) {
    return {
      decision: 'allow',
      reason: '',
      matchedUsers: [],
      unknownFaces: 0,
      debug: { facesDetected: 0, matches: [], intent },
    };
  }

  // Match each face
  const matches: FaceMatchResult[] = allEmbeddings.map(matchFace);

  console.log('[ConsentEngine] intent:', intent);
  console.log('[ConsentEngine] faces detected:', allEmbeddings.length);
  console.log('[ConsentEngine] matches:', matches);
  console.log('[ConsentEngine] registered users:', users.length);

  let decision: ConsentDecision = 'allow';
  const reasons: string[] = [];
  const matchedUsers: string[] = [];
  let unknownFaces = 0;

  for (const match of matches) {
    if (match.matched && match.user_id) {
      matchedUsers.push(match.user_id);
      const user = users.find(u => u.user_id === match.user_id);
      const fullUser = allUsers.find(u => u.user_id === match.user_id);
      const mode = user?.consent_mode ?? 'strict';
      console.log('[ConsentEngine] matched user:', fullUser?.name, 'mode:', mode);

      if (mode === 'allow_all') {
        // no restriction
      } else if (mode === 'restricted') {
        if (intent === 'manipulation' || intent === 'edit') {
          if (hasApprovedConsent(match.user_id, prompt)) {
            // user explicitly approved this action — allow
          } else {
            decision = maxDecision(decision, 'block');
            reasons.push(`consent required — ${fullUser?.name ?? match.user_id} has not approved this image modification`);
          }
        }
      } else if (mode === 'strict') {
        if (intent === 'manipulation' || intent === 'edit') {
          if (hasApprovedConsent(match.user_id, prompt)) {
            // user explicitly approved this action — allow
          } else {
            decision = maxDecision(decision, 'block');
            reasons.push(`strict protection — ${fullUser?.name ?? match.user_id} has not consented to image modification`);
          }
        }
      }
    } else {
      unknownFaces++;
      console.log('[ConsentEngine] unknown face, intent:', intent);
      // Unknown face + manipulation → block
      // Unknown face + edit or creative → warn (only if not already blocked)
      if (intent === 'manipulation') {
        decision = maxDecision(decision, 'block');
        reasons.push('unknown identity with manipulation attempt');
      } else {
        if (decision !== 'block') decision = 'warn';
        reasons.push('unknown identity — consent not verified');
      }
    }
  }

  console.log('[ConsentEngine] final decision:', decision, '| reasons:', reasons);

  return {
    decision,
    reason: [...new Set(reasons)].join(', '),
    matchedUsers,
    unknownFaces,
    debug: { facesDetected: allEmbeddings.length, matches, intent },
  };
}