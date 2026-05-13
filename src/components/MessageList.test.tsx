import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import MessageList from './MessageList';
import type { Message } from '../types/chat';

// jsdom doesn't implement scrollIntoView — stub it out
beforeAll(() => {
  HTMLElement.prototype.scrollIntoView = () => {};
});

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

const messages: Message[] = [
  { id: 1, role: 'user', content: 'Hello' },
  { id: 2, role: 'assistant', content: 'Hi there' },
  { id: 3, role: 'user', content: 'How are you?' },
];

describe('MessageList', () => {
  it('renders a scrollable container', () => {
    render(<MessageList messages={[]} />);
    const list = container.querySelector('[data-testid="message-list"]') as HTMLElement;
    expect(list).not.toBeNull();
    expect(list.style.overflowY).toBe('auto');
  });

  it('renders one MessageBubble per message', () => {
    render(<MessageList messages={messages} />);
    const wrappers = container.querySelectorAll('[data-testid="bubble-wrapper"]');
    expect(wrappers.length).toBe(3);
  });

  it('renders an empty list with no bubbles', () => {
    render(<MessageList messages={[]} />);
    const wrappers = container.querySelectorAll('[data-testid="bubble-wrapper"]');
    expect(wrappers.length).toBe(0);
  });

  it('renders message content in order', () => {
    render(<MessageList messages={messages} />);
    const text = container.textContent ?? '';
    const helloIdx = text.indexOf('Hello');
    const hiIdx = text.indexOf('Hi there');
    const howIdx = text.indexOf('How are you?');
    expect(helloIdx).toBeLessThan(hiIdx);
    expect(hiIdx).toBeLessThan(howIdx);
  });

  it('includes a sentinel div at the bottom for scroll anchoring', () => {
    render(<MessageList messages={messages} />);
    const list = container.querySelector('[data-testid="message-list"]') as HTMLElement;
    const lastChild = list.lastElementChild as HTMLElement;
    // The sentinel is an empty div after all bubbles
    expect(lastChild.tagName).toBe('DIV');
    expect(lastChild.childElementCount).toBe(0);
  });
});
