import * as fc from 'fast-check';
import { routeModel } from './auto-router';

const CODING_KEYWORDS    = ['function', 'class', 'bug', 'error', 'typescript', 'python', 'algorithm', 'debug', 'compile', 'syntax'];
const NEWS_KEYWORDS      = ['news', 'today', 'latest', 'trending', 'current events', 'breaking', 'stock', 'weather'];
const LONGDOC_KEYWORDS   = ['summarize', 'analyze', 'document', 'essay', 'policy', 'legal', 'ethics', 'nuanced', 'review'];
const MULTIMODAL_KEYWORDS = ['image', 'photo', 'video', 'multimodal', 'google', 'youtube', 'search'];

const VALID_MODELS = ['GPT-4o', 'Gemini 1.5 Pro', 'Grok-2', 'Claude 3.5 Sonnet'] as const;

// Feature: smart-chat-interface, Property 1: Auto routing is total
describe('Property 1: Auto routing is total', () => {
  it('routeModel never returns Auto, null, or undefined for any string input', () => {
    // Validates: Requirements 4.1, 4.6
    fc.assert(
      fc.property(fc.string(), (prompt) => {
        const result = routeModel(prompt);
        expect(result).toBeDefined();
        expect(result).not.toBeNull();
        expect(result).not.toBe('Auto');
        expect(VALID_MODELS).toContain(result);
      }),
      { numRuns: 100 }
    );
  });
});

// Feature: smart-chat-interface, Property 2: Coding signals → GPT-4o
describe('Property 2: Coding signals select GPT-4o', () => {
  it('returns GPT-4o when a coding keyword is present', () => {
    // Validates: Requirements 4.2
    const codingKeyword = fc.constantFrom(...CODING_KEYWORDS);
    // Build a prompt that contains a coding keyword but no higher-priority keywords
    // (coding is highest priority, so any prompt with a coding keyword should route to GPT-4o)
    const promptWithCodingKeyword = fc.tuple(fc.string(), codingKeyword, fc.string()).map(
      ([prefix, kw, suffix]) => `${prefix} ${kw} ${suffix}`
    );

    fc.assert(
      fc.property(promptWithCodingKeyword, (prompt) => {
        expect(routeModel(prompt)).toBe('GPT-4o');
      }),
      { numRuns: 100 }
    );
  });
});

// Feature: smart-chat-interface, Property 3: News signals → Grok-2
describe('Property 3: News signals select Grok-2', () => {
  it('returns Grok-2 when a news keyword is present and no coding keyword is present', () => {
    // Validates: Requirements 4.3
    const newsKeyword = fc.constantFrom(...NEWS_KEYWORDS);

    // Generate strings that don't contain any coding keywords
    const safeString = fc.string().filter(
      (s) => !CODING_KEYWORDS.some((kw) => s.toLowerCase().includes(kw))
    );

    const promptWithNewsKeyword = fc.tuple(safeString, newsKeyword, safeString).map(
      ([prefix, kw, suffix]) => `${prefix} ${kw} ${suffix}`
    );

    fc.assert(
      fc.property(promptWithNewsKeyword, (prompt) => {
        expect(routeModel(prompt)).toBe('Grok-2');
      }),
      { numRuns: 100 }
    );
  });
});

// Feature: smart-chat-interface, Property 4: Long-doc signals → Claude
describe('Property 4: Long-doc signals select Claude 3.5 Sonnet', () => {
  it('returns Claude 3.5 Sonnet when a long-doc keyword is present and no higher-priority keywords', () => {
    // Validates: Requirements 4.4
    const longDocKeyword = fc.constantFrom(...LONGDOC_KEYWORDS);

    const higherPriorityKeywords = [...CODING_KEYWORDS, ...NEWS_KEYWORDS];

    // Generate strings free of coding and news keywords
    const safeString = fc.string().filter(
      (s) => !higherPriorityKeywords.some((kw) => s.toLowerCase().includes(kw))
    );

    const promptWithLongDocKeyword = fc.tuple(safeString, longDocKeyword, safeString).map(
      ([prefix, kw, suffix]) => `${prefix} ${kw} ${suffix}`
    );

    fc.assert(
      fc.property(promptWithLongDocKeyword, (prompt) => {
        expect(routeModel(prompt)).toBe('Claude 3.5 Sonnet');
      }),
      { numRuns: 100 }
    );
  });
});

// Feature: smart-chat-interface, Property 5: Multimodal signals → Gemini
describe('Property 5: Multimodal signals select Gemini 1.5 Pro', () => {
  it('returns Gemini 1.5 Pro when a multimodal keyword is present and no higher-priority keywords', () => {
    // Validates: Requirements 4.5
    const multimodalKeyword = fc.constantFrom(...MULTIMODAL_KEYWORDS);

    const higherPriorityKeywords = [...CODING_KEYWORDS, ...NEWS_KEYWORDS, ...LONGDOC_KEYWORDS];

    // Generate strings free of all higher-priority keywords
    const safeString = fc.string().filter(
      (s) => !higherPriorityKeywords.some((kw) => s.toLowerCase().includes(kw))
    );

    const promptWithMultimodalKeyword = fc.tuple(safeString, multimodalKeyword, safeString).map(
      ([prefix, kw, suffix]) => `${prefix} ${kw} ${suffix}`
    );

    fc.assert(
      fc.property(promptWithMultimodalKeyword, (prompt) => {
        expect(routeModel(prompt)).toBe('Gemini 1.5 Pro');
      }),
      { numRuns: 100 }
    );
  });
});
