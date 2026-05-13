export type ModelOption = 'GPT-4o' | 'Gemini 1.5 Pro' | 'Grok-2' | 'Claude 3.5 Sonnet' | 'Auto';

export const MODEL_URLS: Record<Exclude<ModelOption, 'Auto'>, string> = {
  'GPT-4o':            'https://chat.openai.com/?q=',
  'Gemini 1.5 Pro':    'https://gemini.google.com/app?q=',
  'Grok-2':            'https://grok.x.ai/?q=',
  'Claude 3.5 Sonnet': 'https://claude.ai/new?q=',
};

const CODING_KEYWORDS = ['function', 'class', 'bug', 'error', 'typescript', 'python', 'algorithm', 'debug', 'compile', 'syntax'];
const NEWS_KEYWORDS   = ['news', 'today', 'latest', 'trending', 'current events', 'breaking', 'stock', 'weather'];
const LONGDOC_KEYWORDS = ['summarize', 'analyze', 'document', 'essay', 'policy', 'legal', 'ethics', 'nuanced', 'review'];
const MULTIMODAL_KEYWORDS = ['image', 'photo', 'video', 'multimodal', 'google', 'youtube', 'search'];

function hasKeyword(prompt: string, keywords: string[]): boolean {
  const lower = prompt.toLowerCase();
  return keywords.some(kw => lower.includes(kw));
}

export function routeModel(prompt: string): Exclude<ModelOption, 'Auto'> {
  if (hasKeyword(prompt, CODING_KEYWORDS))    return 'GPT-4o';
  if (hasKeyword(prompt, NEWS_KEYWORDS))      return 'Grok-2';
  if (hasKeyword(prompt, LONGDOC_KEYWORDS))   return 'Claude 3.5 Sonnet';
  if (hasKeyword(prompt, MULTIMODAL_KEYWORDS)) return 'Gemini 1.5 Pro';
  return 'GPT-4o';
}
