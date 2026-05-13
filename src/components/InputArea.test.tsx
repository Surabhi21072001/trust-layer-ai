import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { InputArea } from './InputArea';

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  act(() => {
    root = createRoot(container);
  });
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  document.body.removeChild(container);
});

function render(ui: React.ReactElement) {
  act(() => {
    root.render(ui);
  });
}

const defaultProps = {
  prompt: '',
  findings: [],
  selectedModel: 'Auto' as const,
  copyStatus: 'idle' as const,
  onChange: () => {},
  onModelChange: () => {},
  onSend: () => {},
  onCopy: () => {},
};

function getSendButton(): HTMLButtonElement {
  const buttons = Array.from(container.querySelectorAll('button')) as HTMLButtonElement[];
  return buttons.find((b) => b.textContent?.trim() === 'Send')!;
}

function getCopyButton(): HTMLButtonElement {
  const buttons = Array.from(container.querySelectorAll('button')) as HTMLButtonElement[];
  return buttons.find((b) => b.textContent?.includes('Copy') || b.textContent?.includes('Copied') || b.textContent?.includes('Failed'))!;
}

function getTextarea(): HTMLTextAreaElement {
  return container.querySelector('textarea')!;
}

describe('InputArea', () => {
  describe('Send button', () => {
    it('is disabled when prompt is empty', () => {
      render(<InputArea {...defaultProps} prompt="" />);
      expect(getSendButton().disabled).toBe(true);
    });

    it('is disabled when prompt is whitespace only', () => {
      render(<InputArea {...defaultProps} prompt="   " />);
      expect(getSendButton().disabled).toBe(true);
    });

    it('is enabled when prompt has content', () => {
      render(<InputArea {...defaultProps} prompt="Hello world" />);
      expect(getSendButton().disabled).toBe(false);
    });
  });

  describe('Copy button', () => {
    it('is disabled when prompt is empty', () => {
      render(<InputArea {...defaultProps} prompt="" />);
      expect(getCopyButton().disabled).toBe(true);
    });

    it('is disabled when prompt is whitespace only', () => {
      render(<InputArea {...defaultProps} prompt="   " />);
      expect(getCopyButton().disabled).toBe(true);
    });

    it('is enabled when prompt has content', () => {
      render(<InputArea {...defaultProps} prompt="Hello world" />);
      expect(getCopyButton().disabled).toBe(false);
    });
  });

  describe('Keyboard shortcuts', () => {
    it('Ctrl+Enter triggers onSend when prompt is non-empty', () => {
      const onSend = vi.fn();
      render(<InputArea {...defaultProps} prompt="Hello" onSend={onSend} />);
      const textarea = getTextarea();

      act(() => {
        textarea.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }),
        );
      });

      expect(onSend).toHaveBeenCalledOnce();
    });

    it('Cmd+Enter triggers onSend when prompt is non-empty', () => {
      const onSend = vi.fn();
      render(<InputArea {...defaultProps} prompt="Hello" onSend={onSend} />);
      const textarea = getTextarea();

      act(() => {
        textarea.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', metaKey: true, bubbles: true }),
        );
      });

      expect(onSend).toHaveBeenCalledOnce();
    });

    it('Ctrl+Enter does NOT trigger onSend when prompt is empty', () => {
      const onSend = vi.fn();
      render(<InputArea {...defaultProps} prompt="" onSend={onSend} />);
      const textarea = getTextarea();

      act(() => {
        textarea.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }),
        );
      });

      expect(onSend).not.toHaveBeenCalled();
    });

    it('Cmd+Enter does NOT trigger onSend when prompt is empty', () => {
      const onSend = vi.fn();
      render(<InputArea {...defaultProps} prompt="" onSend={onSend} />);
      const textarea = getTextarea();

      act(() => {
        textarea.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', metaKey: true, bubbles: true }),
        );
      });

      expect(onSend).not.toHaveBeenCalled();
    });
  });

  describe('Copy button label transitions', () => {
    it('shows "Copy Clean Prompt" when copyStatus is idle', () => {
      render(<InputArea {...defaultProps} prompt="Hello" copyStatus="idle" />);
      expect(getCopyButton().textContent?.trim()).toBe('Copy Clean Prompt');
    });

    it('shows "✓ Copied!" when copyStatus is copied', () => {
      render(<InputArea {...defaultProps} prompt="Hello" copyStatus="copied" />);
      expect(getCopyButton().textContent?.trim()).toBe('✓ Copied!');
    });

    it('shows "Failed" when copyStatus is failed', () => {
      render(<InputArea {...defaultProps} prompt="Hello" copyStatus="failed" />);
      expect(getCopyButton().textContent?.trim()).toBe('Failed');
    });

    it('transitions from idle to copied label when copyStatus prop changes', () => {
      render(<InputArea {...defaultProps} prompt="Hello" copyStatus="idle" />);
      expect(getCopyButton().textContent?.trim()).toBe('Copy Clean Prompt');

      render(<InputArea {...defaultProps} prompt="Hello" copyStatus="copied" />);
      expect(getCopyButton().textContent?.trim()).toBe('✓ Copied!');

      render(<InputArea {...defaultProps} prompt="Hello" copyStatus="idle" />);
      expect(getCopyButton().textContent?.trim()).toBe('Copy Clean Prompt');
    });
  });
});
