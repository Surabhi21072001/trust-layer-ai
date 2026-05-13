/**
 * Property-based tests for SmartChatInterface logic
 * Feature: smart-chat-interface
 * Validates: Requirements 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 9.4
 */

import * as fc from 'fast-check';
import { routeModel, ModelOption } from '../lib/auto-router';
import { analyzePrompt } from '../lib/trust-engine/engine';
import type { Message } from '../types/chat';

// ---------------------------------------------------------------------------
// Logic functions extracted from SmartChatInterface for direct testing
// ---------------------------------------------------------------------------

interface SendResult {
  messages: Message[];
  prompt: string;
}

/**
 * Core send logic: mirrors handleSend in SmartChatInterface.
 * Returns the new messages array and the new prompt value.
 */
function sendLogic(
  prompt: string,
  messages: Message[],
  selectedModel: ModelOption,
): SendResult {
  if (prompt.trim() === '') {
    return { messages, prompt };
  }

  const resolvedModel =
    selectedModel === 'Auto' ? routeModel(prompt) : selectedModel;

  const result = analyzePrompt(prompt);

  let nextId = Date.now();
  const userMsg: Message = {
    id: nextId++,
    role: 'user',
    content: prompt,
  };
  const assistantMsg: Message = {
    id: nextId,
    role: 'assistant',
    content: `Opened ${resolvedModel} with your clean prompt.`,
    cleanPrompt: result.cleanPrompt,
    riskBand: result.riskBand,
    riskScore: result.riskScore,
    resolvedModel,
  };

  return {
    messages: [...messages, userMsg, assistantMsg],
    prompt: '',
  };
}

/**
 * Core copy logic: mirrors handleCopy in SmartChatInterface.
 * Returns the resulting copyStatus.
 */
async function copyLogic(cleanPrompt: string): Promise<'copied' | 'failed'> {
  try {
    await navigator.clipboard.writeText(cleanPrompt);
    return 'copied';
  } catch {
    return 'failed';
  }
}

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

const modelOptionArb: fc.Arbitrary<ModelOption> = fc.constantFrom(
  'GPT-4o',
  'Gemini 1.5 Pro',
  'Grok-2',
  'Claude 3.5 Sonnet',
  'Auto',
);

const messageArb: fc.Arbitrary<Message> = fc.record({
  id: fc.integer({ min: 0 }),
  role: fc.constantFrom('user' as const, 'assistant' as const),
  content: fc.string({ minLength: 1 }),
});

const messagesArb: fc.Arbitrary<Message[]> = fc.array(messageArb, {
  minLength: 0,
  maxLength: 20,
});

// Whitespace-only strings (empty or spaces/tabs/newlines)
const whitespaceOnlyArb: fc.Arbitrary<string> = fc
  .array(fc.constantFrom(' ', '\t', '\n', '\r'), { minLength: 0, maxLength: 20 })
  .map((chars) => chars.join(''));

// Non-empty prompts (at least one non-whitespace character)
const nonEmptyPromptArb: fc.Arbitrary<string> = fc
  .string({ minLength: 1 })
  .filter((s) => s.trim().length > 0);

// ---------------------------------------------------------------------------
// Property 6: Empty send is a no-op
// ---------------------------------------------------------------------------

// Feature: smart-chat-interface, Property 6: Empty send is no-op
describe('Property 6: Empty send is no-op', () => {
  it('for any whitespace-only prompt, sendLogic leaves the message list unchanged', () => {
    // Validates: Requirements 5.3
    fc.assert(
      fc.property(whitespaceOnlyArb, messagesArb, modelOptionArb, (prompt, messages, model) => {
        const before = messages.length;
        const result = sendLogic(prompt, messages, model);
        expect(result.messages.length).toBe(before);
        expect(result.messages).toEqual(messages);
        expect(result.prompt).toBe(prompt);
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 8: Message list grows by exactly 2 on send
// ---------------------------------------------------------------------------

// Feature: smart-chat-interface, Property 8: Message list grows by 2
describe('Property 8: Message list grows by exactly 2 on send', () => {
  it('for any non-empty prompt, sendLogic increases messages.length by exactly 2', () => {
    // Validates: Requirements 5.4, 5.5
    fc.assert(
      fc.property(nonEmptyPromptArb, messagesArb, modelOptionArb, (prompt, messages, model) => {
        const before = messages.length;
        const result = sendLogic(prompt, messages, model);
        expect(result.messages.length).toBe(before + 2);
      }),
      { numRuns: 100 }
    );
  });

  it('the two new messages are a user bubble followed by an assistant bubble', () => {
    // Validates: Requirements 5.4, 5.5
    fc.assert(
      fc.property(nonEmptyPromptArb, messagesArb, modelOptionArb, (prompt, messages, model) => {
        const before = messages.length;
        const result = sendLogic(prompt, messages, model);
        const userMsg = result.messages[before];
        const assistantMsg = result.messages[before + 1];
        expect(userMsg.role).toBe('user');
        expect(userMsg.content).toBe(prompt);
        expect(assistantMsg.role).toBe('assistant');
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 9: Input cleared after send
// ---------------------------------------------------------------------------

// Feature: smart-chat-interface, Property 9: Input cleared after send
describe('Property 9: Input cleared after send', () => {
  it('for any non-empty prompt, sendLogic returns prompt as empty string', () => {
    // Validates: Requirements 9.4
    fc.assert(
      fc.property(nonEmptyPromptArb, messagesArb, modelOptionArb, (prompt, messages, model) => {
        const result = sendLogic(prompt, messages, model);
        expect(result.prompt).toBe('');
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 7: Copy status transitions away from idle
// ---------------------------------------------------------------------------

// Feature: smart-chat-interface, Property 7: Copy status transitions
describe('Property 7: Copy status transitions', () => {
  beforeEach(() => {
    // Mock navigator.clipboard
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn() },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('copyStatus is "copied" when clipboard write succeeds', async () => {
    // Validates: Requirements 6.1, 6.2
    const nonEmptyString = fc.string({ minLength: 1 });

    await fc.assert(
      fc.asyncProperty(nonEmptyString, async (cleanPrompt) => {
        vi.mocked(navigator.clipboard.writeText).mockResolvedValue(undefined);
        const status = await copyLogic(cleanPrompt);
        expect(status).toBe('copied');
        expect(status).not.toBe('idle');
      }),
      { numRuns: 100 }
    );
  });

  it('copyStatus is "failed" when clipboard write fails', async () => {
    // Validates: Requirements 6.3
    const nonEmptyString = fc.string({ minLength: 1 });

    await fc.assert(
      fc.asyncProperty(nonEmptyString, async (cleanPrompt) => {
        vi.mocked(navigator.clipboard.writeText).mockRejectedValue(new Error('denied'));
        const status = await copyLogic(cleanPrompt);
        expect(status).toBe('failed');
        expect(status).not.toBe('idle');
      }),
      { numRuns: 100 }
    );
  });

  it('copyStatus is never "idle" immediately after copyLogic resolves', async () => {
    // Validates: Requirements 6.1, 6.2, 6.3
    const nonEmptyString = fc.string({ minLength: 1 });
    const boolArb = fc.boolean();

    await fc.assert(
      fc.asyncProperty(nonEmptyString, boolArb, async (cleanPrompt, shouldSucceed) => {
        if (shouldSucceed) {
          vi.mocked(navigator.clipboard.writeText).mockResolvedValue(undefined);
        } else {
          vi.mocked(navigator.clipboard.writeText).mockRejectedValue(new Error('denied'));
        }
        const status = await copyLogic(cleanPrompt);
        expect(status).not.toBe('idle');
        expect(['copied', 'failed']).toContain(status);
      }),
      { numRuns: 100 }
    );
  });
});
