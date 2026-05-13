import type { ImpactedGroupResult } from './types';

const PREDEFINED_GROUPS = [
  'immigrants', 'women', 'men', 'minorities', 'elderly', 'youth', 'children',
  'refugees', 'muslims', 'christians', 'jews', 'lgbtq', 'disabled', 'veterans',
  'workers', 'teachers', 'doctors', 'nurses', 'police',
];

const NEGATIVE_DESCRIPTORS = [
  'all', 'always', 'never', 'dangerous', 'criminal', 'lazy', 'violent', 'inferior', 'superior',
];

function splitSentences(text: string): string[] {
  return text
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

function containsWord(text: string, word: string): boolean {
  return new RegExp(`\\b${word}\\b`, 'i').test(text);
}

export function detectImpactedGroups(text: string): ImpactedGroupResult {
  if (!text || !text.trim()) {
    return { affected_groups: [] };
  }

  const sentences = splitSentences(text);
  const detectedGroups = new Set<string>();
  let hasStereotype = false;

  for (const sentence of sentences) {
    const groupsInSentence: string[] = [];

    for (const group of PREDEFINED_GROUPS) {
      if (containsWord(sentence, group)) {
        groupsInSentence.push(group);
        detectedGroups.add(group);
      }
    }

    if (groupsInSentence.length > 0) {
      const hasNegativeDescriptor = NEGATIVE_DESCRIPTORS.some(descriptor =>
        containsWord(sentence, descriptor)
      );
      if (hasNegativeDescriptor) {
        hasStereotype = true;
      }
    }
  }

  const affected_groups = Array.from(detectedGroups);

  if (affected_groups.length === 0) {
    return { affected_groups: [] };
  }

  const result: ImpactedGroupResult = { affected_groups };
  if (hasStereotype) {
    result.risk_type = 'stereotyping';
  }

  return result;
}
