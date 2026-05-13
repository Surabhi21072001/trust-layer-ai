import React, { useCallback } from 'react';
import type { AnalysisResult, Finding } from '../lib/trust-engine/types';
import type { ModelOption } from '../lib/auto-router';
import { PromptInput } from './PromptInput';
import { ModelSelector } from './ModelSelector';

interface InputAreaProps {
  prompt: string;
  analysis?: AnalysisResult;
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
  analysis,
  selectedModel,
  copyStatus,
  onChange,
  onModelChange,
  onSend,
  onCopy,
}: InputAreaProps) {
  const safeAnalysis = analysis ?? {
    findings: [] as Finding[],
    riskScore: 100,
    riskBand: 'Low' as const,
    cleanPrompt: prompt,
    explanation: 'This prompt appears safe.',
    repairSuggestions: [] as string[],
  };

  const { findings, riskBand, explanation, repairSuggestions } = safeAnalysis;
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
        gap: '0.75rem',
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

      <div
        style={{
          display: 'grid',
          gap: '0.5rem',
          color: '#ddd',
          fontSize: '0.85rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <span
            style={{
              padding: '0.25rem 0.6rem',
              borderRadius: 9999,
              fontWeight: 700,
              fontSize: '0.75rem',
              background:
                riskBand === 'High'
                  ? '#b91c1c'
                  : riskBand === 'Medium'
                  ? '#f59e0b'
                  : '#16a34a',
              color: '#fff',
            }}
          >
            {riskBand} risk
          </span>
          <span style={{ color: '#aaa', lineHeight: 1.4 }}>{explanation}</span>
        </div>

        {repairSuggestions.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <span style={{ color: '#aaa', fontWeight: 600, fontSize: '0.78rem' }}>
              Repair suggestions
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {repairSuggestions.map((suggestion, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#111',
                    border: '1px solid #333',
                    borderRadius: 10,
                    padding: '0.65rem 0.75rem',
                    gap: '0.75rem',
                  }}
                >
                  <span style={{ color: '#e5e7eb', fontSize: '0.88rem', flex: 1 }}>
                    {suggestion}
                  </span>
                  <button
                    onClick={() => onChange(suggestion)}
                    style={{
                      background: '#2563eb',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '0.35rem',
                      padding: '0.35rem 0.7rem',
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                    }}
                  >
                    Apply
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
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
