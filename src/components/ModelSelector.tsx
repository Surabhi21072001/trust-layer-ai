import React from 'react';
import type { ModelOption } from '../lib/auto-router';

interface ModelSelectorProps {
  value: ModelOption;
  onChange: (model: ModelOption) => void;
}

const MODEL_OPTIONS: ModelOption[] = ['Auto', 'GPT-4o', 'Gemini 1.5 Pro', 'Grok-2', 'Claude 3.5 Sonnet'];

export function ModelSelector({ value, onChange }: ModelSelectorProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as ModelOption)}
      style={{
        background: '#333',
        color: '#ececec',
        border: '1px solid #555',
        borderRadius: '0.4rem',
        padding: '0.25rem 0.5rem',
        fontSize: '0.8rem',
        cursor: 'pointer',
      }}
    >
      {MODEL_OPTIONS.map((m) => (
        <option key={m} value={m}>{m}</option>
      ))}
    </select>
  );
}

export default ModelSelector;
