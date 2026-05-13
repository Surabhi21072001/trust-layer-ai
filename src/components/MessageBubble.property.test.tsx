/**
 * Property-based tests for MessageBubble component
 * Feature: smart-chat-interface
 * Validates: Requirements 7.1, 7.2, 7.3, 7.4
 */

import React from 'react';
import * as fc from 'fast-check';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import MessageBubble from './MessageBubble';
import type { Message } from '../types/chat';

// Helper: render a MessageBubble into a fresh container and return it
function renderBubble(message: Message): HTMLElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  act(() => {
    createRoot(container).render(<MessageBubble message={message} />);
  });
  return container;
}

// Arbitraries
const nonEmptyString = fc.string({ minLength: 1 });

const riskBand = fc.constantFrom('Low', 'Medium', 'High') as fc.Arbitrary<'Low' | 'Medium' | 'High'>;

// A user message: role='user', no cleanPrompt/riskBand/riskScore needed
const userMessageArb: fc.Arbitrary<Message> = fc.record({
  id: fc.integer({ min: 0 }),
  role: fc.constant('user' as const),
  content: nonEmptyString,
});

// An assistant message where cleanPrompt differs from content
const assistantWithCleanPromptArb: fc.Arbitrary<Message> = fc
  .record({
    id: fc.integer({ min: 0 }),
    role: fc.constant('assistant' as const),
    content: nonEmptyString,
    cleanPrompt: nonEmptyString,
  })
  .filter((m) => m.cleanPrompt !== m.content);

// An assistant message with riskBand and riskScore
const assistantWithRiskArb: fc.Arbitrary<Message> = fc.record({
  id: fc.integer({ min: 0 }),
  role: fc.constant('assistant' as const),
  content: nonEmptyString,
  riskBand,
  riskScore: fc.integer({ min: 0, max: 100 }),
});

// Feature: smart-chat-interface, Property 8 (partial): User bubble is right-aligned
describe('Property 8 (partial): User bubble is right-aligned', () => {
  it('for any user message, the bubble wrapper has justifyContent flex-end', () => {
    // Validates: Requirements 7.1
    fc.assert(
      fc.property(userMessageArb, (message) => {
        const container = renderBubble(message);
        const wrapper = container.querySelector('[data-testid="bubble-wrapper"]') as HTMLElement;
        expect(wrapper).not.toBeNull();
        expect(wrapper.style.justifyContent).toBe('flex-end');
        document.body.removeChild(container);
      }),
      { numRuns: 100 }
    );
  });
});

// Feature: smart-chat-interface, Property 7.3: Clean prompt code block
describe('Property 7.3: Clean prompt code block', () => {
  it('for any assistant message where cleanPrompt !== content, a <code> element with the clean prompt text is rendered', () => {
    // Validates: Requirements 7.3
    fc.assert(
      fc.property(assistantWithCleanPromptArb, (message) => {
        const container = renderBubble(message);
        const codeEl = container.querySelector('code');
        expect(codeEl).not.toBeNull();
        expect(codeEl!.textContent).toBe(message.cleanPrompt);
        document.body.removeChild(container);
      }),
      { numRuns: 100 }
    );
  });
});

// Feature: smart-chat-interface, Property 7.4: Risk info present
describe('Property 7.4: Risk info present', () => {
  it('for any assistant message with riskBand and riskScore, both values appear in the rendered output', () => {
    // Validates: Requirements 7.4
    fc.assert(
      fc.property(assistantWithRiskArb, (message) => {
        const container = renderBubble(message);
        const text = container.textContent ?? '';
        expect(text).toContain(message.riskBand);
        expect(text).toContain(String(message.riskScore));
        document.body.removeChild(container);
      }),
      { numRuns: 100 }
    );
  });
});
