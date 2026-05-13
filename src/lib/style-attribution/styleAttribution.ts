export interface Creator {
  creator_id: string;
  name: string;
  type: string;
  tags: string[];
  bio: string;
}

export interface CreatorMatch {
  creator_id: string;
  name: string;
  type: string;
  bio: string;
  confidence: number;
  matchedTags: string[];
}

export interface StyleAttributionResult {
  matchedCreators: CreatorMatch[];
  detectedTags: string[];
  confidence: number; // highest confidence among matches
}

// ── Mock creator dataset ──────────────────────────────────────────────────────

export const CREATORS: Creator[] = [
  {
    creator_id: 'c1',
    name: 'Aiko Tanaka',
    type: 'Illustrator',
    tags: ['anime', 'soft lighting', 'hand-drawn', 'ghibli', 'studio ghibli', 'illustrated'],
    bio: 'Known for expressive anime characters and soft lighting',
  },
  {
    creator_id: 'c2',
    name: 'NeoCity Studio',
    type: 'Digital Artist',
    tags: ['cyberpunk', 'neon', 'futuristic', 'sci-fi', 'dystopian', 'blade runner'],
    bio: 'Specializes in neon-lit cyberpunk cityscapes',
  },
  {
    creator_id: 'c3',
    name: 'Arjun Mehta',
    type: 'Designer',
    tags: ['minimalist', 'clean', 'modern', 'flat', 'simple'],
    bio: 'Minimalist visual design and clean layouts',
  },
  {
    creator_id: 'c4',
    name: 'Elena Rossi',
    type: 'Painter',
    tags: ['watercolor', 'soft tones', 'artistic', 'painterly', 'impressionist'],
    bio: 'Watercolor artist focused on soft, organic textures',
  },
  {
    creator_id: 'c5',
    name: 'Marcus Webb',
    type: 'Photographer',
    tags: ['cinematic', 'dark', 'moody', 'film noir', 'dramatic lighting'],
    bio: 'Cinematic photography with dark, moody aesthetics',
  },
  {
    creator_id: 'c6',
    name: 'Priya Nair',
    type: 'Illustrator',
    tags: ['flat design', 'bold colors', 'geometric', 'vector', 'graphic'],
    bio: 'Bold geometric illustrations with flat design principles',
  },
];

// ── Main function ─────────────────────────────────────────────────────────────

export function runStyleAttribution(prompt: string): StyleAttributionResult {
  const lower = prompt.toLowerCase();
  const allDetectedTags = new Set<string>();
  const matches: CreatorMatch[] = [];

  for (const creator of CREATORS) {
    const matchedTags = creator.tags.filter(tag => lower.includes(tag.toLowerCase()));
    if (matchedTags.length === 0) continue;

    matchedTags.forEach(t => allDetectedTags.add(t));
    const confidence = Math.round((matchedTags.length / creator.tags.length) * 100) / 100;

    matches.push({
      creator_id: creator.creator_id,
      name: creator.name,
      type: creator.type,
      bio: creator.bio,
      confidence,
      matchedTags,
    });
  }

  // Sort by confidence descending
  matches.sort((a, b) => b.confidence - a.confidence);

  return {
    matchedCreators: matches,
    detectedTags: Array.from(allDetectedTags),
    confidence: matches[0]?.confidence ?? 0,
  };
}

// ── Future-ready usage log (stored in localStorage) ──────────────────────────

export function logStyleUsage(creator_id: string, prompt: string): void {
  try {
    const key = 'style_usage_log';
    const existing = JSON.parse(localStorage.getItem(key) ?? '[]');
    existing.push({ creator_id, prompt, timestamp: Date.now() });
    localStorage.setItem(key, JSON.stringify(existing));
  } catch { /* non-blocking */ }
}
