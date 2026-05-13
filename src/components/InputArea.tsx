import React, { useCallback } from 'react';
import type { Finding } from '../lib/trust-engine/types';
import type { ModelOption } from '../lib/auto-router';
import { PromptInput } from './PromptInput';
import { ModelSelector } from './ModelSelector';

interface InputAreaProps {
  prompt: string;
  findings: Finding[];
  selectedModel: ModelOption;
  copyStatus: 'idle' | 'copied' | 'failed';
  onChange: (text: string) => void;
  onModelChange: (m: ModelOption) => void;
  onSend: () => void;
  onCopy: () => void;
}

const COPY_LABELS: Record<InputAreaProps['copyStatus'], string> = {
  idle:   'Copy Clean Prompt',
  copied: '✓ Copied!',
  failed: 'Failed',
};

export function InputArea({
  prompt,
  findings,
  selectedModel,
  copyStatus,
  onChange,
  onModelChange,
  onSend,
  onCopy,
}: InputAreaProps) {
  const isEmpty = prompt.trim() === '';

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!isEmpty) onSend();
      }
    },
    [isEmpty, onSend],
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        padding: '0.75rem',
        borderTop: '1px solid #333',
        background: '#1a1a1a',
      }}
    >
      {/* Wrap PromptInput to intercept keydown bubbling from the textarea */}
      <div onKeyDown={handleKeyDown as React.KeyboardEventHandler}>
        <PromptInput
          value={prompt}
          findings={findings}
          onChange={onChange}
          onReplace={onChange}
        />
      </div>

      {/* Toolbar row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap',
        }}
      >
        <ModelSelector value={selectedModel} onChange={onModelChange} />

        <div style={{ flex: 1 }} />

        <button
          onClick={onCopy}
          disabled={isEmpty}
          style={{
            background: isEmpty ? '#2a2a2a' : '#333',
            color: isEmpty ? '#666' : '#ececec',
            border: '1px solid #555',
            borderRadius: '0.4rem',
            padding: '0.35rem 0.75rem',
            fontSize: '0.8rem',
            cursor: isEmpty ? 'not-allowed' : 'pointer',
          }}
        >
          {COPY_LABELS[copyStatus]}
        </button>

        <button
          onClick={onSend}
          disabled={isEmpty}
          style={{
            background: isEmpty ? '#2a2a2a' : '#2563eb',
            color: isEmpty ? '#666' : '#fff',
            border: 'none',
            borderRadius: '0.4rem',
            padding: '0.35rem 0.75rem',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: isEmpty ? 'not-allowed' : 'pointer',
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}

export default InputArea;
