import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import MessageBubble from './MessageBubble';
import type { Message } from '../types/chat';

let container: HTMLDivElement;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
});

afterEach(() => {
  document.body.removeChild(container);
});

function render(ui: React.ReactElement) {
  act(() => {
    createRoot(container).render(ui);
  });
}

describe('MessageBubble', () => {
  it('user bubble is right-aligned', () => {
    const msg: Message = { id: 1, role: 'user', content: 'Hello' };
    render(<MessageBubble message={msg} />);
    const wrapper = container.querySelector('[data-testid="bubble-wrapper"]') as HTMLElement;
    expect(wrapper.getAttribute('style')).toContain('flex-end');
  });

  it('assistant bubble is left-aligned', () => {
    const msg: Message = { id: 2, role: 'assistant', content: 'Hi there' };
    render(<MessageBubble message={msg} />);
    const wrapper = container.querySelector('[data-testid="bubble-wrapper"]') as HTMLElement;
    expect(wrapper.getAttribute('style')).toContain('flex-start');
  });

  it('user bubble has blue background', () => {
    const msg: Message = { id: 1, role: 'user', content: 'Hello' };
    render(<MessageBubble message={msg} />);
    const bubble = container.querySelector('[data-testid="bubble-inner"]') as HTMLElement;
    expect(bubble.getAttribute('style')).toContain('rgb(47, 111, 235)');
  });

  it('assistant bubble has dark background', () => {
    const msg: Message = { id: 2, role: 'assistant', content: 'Hi' };
    render(<MessageBubble message={msg} />);
    const bubble = container.querySelector('[data-testid="bubble-inner"]') as HTMLElement;
    expect(bubble.getAttribute('style')).toContain('rgb(46, 46, 46)');
  });

  it('renders message content', () => {
    const msg: Message = { id: 1, role: 'user', content: 'Test message' };
    render(<MessageBubble message={msg} />);
    expect(container.textContent).toContain('Test message');
  });

  it('shows clean prompt code block when cleanPrompt differs from content', () => {
    const msg: Message = {
      id: 2,
      role: 'assistant',
      content: 'Sent to GPT-4o',
      cleanPrompt: 'My email is [EMAIL]',
    };
    render(<MessageBubble message={msg} />);
    const code = container.querySelector('code');
    expect(code).not.toBeNull();
    expect(code!.textContent).toBe('My email is [EMAIL]');
  });

  it('does not show clean prompt block when cleanPrompt equals content', () => {
    const msg: Message = {
      id: 2,
      role: 'assistant',
      content: 'No redactions here',
      cleanPrompt: 'No redactions here',
    };
    render(<MessageBubble message={msg} />);
    const code = container.querySelector('code');
    expect(code).toBeNull();
  });

  it('does not show clean prompt block for user messages', () => {
    const msg: Message = {
      id: 1,
      role: 'user',
      content: 'Hello',
      cleanPrompt: 'Hello clean',
    };
    render(<MessageBubble message={msg} />);
    const code = container.querySelector('code');
    expect(code).toBeNull();
  });

  it('shows risk band and score in footer when both are present', () => {
    const msg: Message = {
      id: 2,
      role: 'assistant',
      content: 'Analysis done',
      riskBand: 'High',
      riskScore: 85,
    };
    render(<MessageBubble message={msg} />);
    expect(container.textContent).toContain('High');
    expect(container.textContent).toContain('85');
  });

  it('does not show risk footer when riskBand is missing', () => {
    const msg: Message = {
      id: 2,
      role: 'assistant',
      content: 'Analysis done',
      riskScore: 85,
    };
    render(<MessageBubble message={msg} />);
    expect(container.textContent).not.toContain('Risk:');
  });

  it('does not show risk footer when riskScore is missing', () => {
    const msg: Message = {
      id: 2,
      role: 'assistant',
      content: 'Analysis done',
      riskBand: 'Low',
    };
    render(<MessageBubble message={msg} />);
    expect(container.textContent).not.toContain('Score:');
  });
});
