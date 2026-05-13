import type { NarrativeImpactResult, Claim } from './types';

const TOPIC_DOMAINS: Array<{ keywords: string[]; domain: string; negativeVerb: string }> = [
  { keywords: ['social media', 'instagram', 'facebook', 'twitter', 'tiktok', 'snapchat'], domain: 'social media users', negativeVerb: 'emphasizes negative aspects of social media, which may exaggerate perceived risks for users' },
  { keywords: ['gaming', 'video game', 'gamer', 'esports'], domain: 'gaming community', negativeVerb: 'frames gaming negatively, which may reinforce misconceptions about the gaming community' },
  { keywords: ['technology', 'tech', 'ai', 'artificial intelligence', 'software', 'internet'], domain: 'technology users', negativeVerb: 'presents technology in a negative light, which may overstate risks for general users' },
  { keywords: ['remote work', 'work from home', 'wfh', 'telecommute'], domain: 'remote workers', negativeVerb: 'frames remote work negatively, which may unfairly characterize remote workers' },
  { keywords: ['education', 'school', 'student', 'teacher', 'classroom', 'online course'], domain: 'students and educators', negativeVerb: 'makes broad claims about education that may not reflect the diversity of student and educator experiences' },
  { keywords: ['immigrant', 'refugee', 'migration', 'asylum'], domain: 'immigrant communities', negativeVerb: 'makes generalizations about immigrant communities that may reinforce stereotypes' },
  { keywords: ['women', 'gender', 'feminist', 'sexism'], domain: 'women', negativeVerb: 'makes broad claims about gender that may oversimplify complex social dynamics' },
  { keywords: ['youth', 'teenager', 'teen', 'young people', 'children'], domain: 'young people', negativeVerb: 'generalizes about young people in ways that may not reflect individual differences' },
  { keywords: ['worker', 'employee', 'labor', 'freelancer', 'gig'], domain: 'workers', negativeVerb: 'makes sweeping claims about workers that may not apply universally' },
  { keywords: ['mental health', 'depression', 'anxiety', 'wellbeing', 'psychological'], domain: 'mental health community', negativeVerb: 'makes broad claims about mental health that may oversimplify complex conditions' },
  { keywords: ['police', 'law enforcement', 'crime', 'criminal'], domain: 'law enforcement and public', negativeVerb: 'makes generalizations about law enforcement that may not reflect the full picture' },
  { keywords: ['health', 'medical', 'doctor', 'nurse', 'patient', 'vaccine'], domain: 'healthcare community', negativeVerb: 'makes broad health claims that may not be universally applicable' },
];

function detectTopicEntry(text: string) {
  const lower = text.toLowerCase();
  return TOPIC_DOMAINS.find(({ keywords }) => keywords.some((kw) => lower.includes(kw))) ?? null;
}

/**
 * Builds a specific, natural-language narrative impact summary.
 * Descriptions are topic-aware and avoid vague phrasing.
 */
export function buildNarrativeImpact(
  text: string,
  claims: Claim[],
  triggers: string[]
): NarrativeImpactResult {
  const topicEntry = detectTopicEntry(text);
  const domain = topicEntry?.domain ?? 'general audience';

  const hasBias = triggers.includes('bias/stereotype') || triggers.includes('group statement');
  const hasGeneralization = triggers.includes('generalization');
  const hasEmotional = triggers.includes('emotional language');

  if (hasBias) {
    const desc = topicEntry
      ? `This response may reinforce biased or stereotyped perceptions about ${domain}.`
      : 'This response may reinforce biased assumptions about the groups or topics discussed.';
    return { domain, risk_type: 'bias', description: desc };
  }

  if (hasGeneralization || hasEmotional) {
    const desc = topicEntry
      ? `This response ${topicEntry.negativeVerb}.`
      : 'This response makes broad generalizations that may not apply to all individuals or situations.';
    return { domain, risk_type: 'generalization', description: desc };
  }

  if (triggers.length > 0) {
    const desc = topicEntry
      ? `This response contains narrative patterns that may shape perceptions of ${domain} in a one-sided way.`
      : 'This response contains narrative patterns that may influence how the topic is perceived.';
    return { domain, risk_type: 'generalization', description: desc };
  }

  return { domain, risk_type: 'none', description: 'No significant narrative impact detected.' };
}
