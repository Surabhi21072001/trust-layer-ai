import React, { useEffect, useRef, useState } from 'react';
import type { AnalysisResult } from '../lib/trust-engine/types';

const BAND_COLOR: Record<'Low' | 'Medium' | 'High', string> = {
  Low: '#2e7d32',
  Medium: '#e65100',
  High: '#c62828',
};

const MODELS = ['GPT-4o', 'Gemini 1.5 Pro', 'Grok-2', 'Claude 3.5 Sonnet'];

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  result?: AnalysisResult;
}

interface ChatWindowProps {
  prompt: string;
  result: AnalysisResult;
  onCopyClean: () => void;
  copyStatus: 'idle' | 'copied' | 'failed';
}

export function ChatWindow({ prompt, result, onCopyClean, copyStatus }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: 'assistant',
      content: 'Hello! Paste or type your prompt below. I\'ll analyze it for sensitive data in real time and show you a clean version ready to send to any LLM.',
    },
  ]);
  const [selectedModel, setSelectedModel] = useState(MODELS[0]);
  const [lastAnalyzed, setLastAnalyzed] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  // When the user submits a non-empty prompt, add it as a message + analysis reply
  function handleSubmit() {
    if (!prompt.trim()) return;
    const userMsg: Message = { id: Date.now(), role: 'user', content: prompt };
    const assistantMsg: Message = {
      id: Date.now() + 1,
      role: 'assistant',
      content: result.findings.length === 0
        ? '✓ No sensitive data detected. Your prompt looks clean and safe to send.'
        : `Found ${result.findings.length} issue(s). Risk: ${result.riskBand} (${result.riskScore}). See the clean version below.`,
      result,
    };
    setMessages(prev => [...prev, userMsg, assistantMsg]);
    setLastAnalyzed(prompt);
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      background: '#212121',
      color: '#ececec',
      boxSizing: 'border-box',
    }}>
      {/* Header */}
      <div style={{
        padding: '1rem 1.5rem',
        borderBottom: '1px solid #333',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        background: '#2a2a2a',
      }}>
        <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>Prompt Trust Engine</span>
        <span style={{
          marginLeft: 'auto',
          padding: '0.2rem 0.6rem',
          borderRadius: '1rem',
          background: BAND_COLOR[result.riskBand],
          color: '#fff',
          fontSize: '0.75rem',
          fontWeight: 600,
        }}>
          {result.riskBand} Risk · {result.riskScore}
        </span>
      </div>

      {/* Message history */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
      }}>
        {messages.map(msg => (
          <div key={msg.id} style={{
            display: 'flex',
            justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
          }}>
            <div style={{
              maxWidth: '75%',
              padding: '0.75rem 1rem',
              borderRadius: msg.role === 'user' ? '1.25rem 1.25rem 0.25rem 1.25rem' : '1.25rem 1.25rem 1.25rem 0.25rem',
              background: msg.role === 'user' ? '#2f6feb' : '#2e2e2e',
              fontSize: '0.9rem',
              lineHeight: '1.5',
            }}>
              {msg.content}
              {msg.result && msg.result.findings.length > 0 && (
                <div style={{ marginTop: '0.75rem', borderTop: '1px solid #444', paddingTop: '0.75rem' }}>
                  <div style={{ fontSize: '0.8rem', color: '#aaa', marginBottom: '0.4rem' }}>Clean prompt:</div>
                  <code style={{
                    display: 'block',
                    background: '#1a1a1a',
                    padding: '0.5rem',
                    borderRadius: '0.4rem',
                    fontSize: '0.8rem',
                    color: '#7ec8a0',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}>
                    {msg.result.cleanPrompt}
                  </code>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div style={{
        padding: '1rem 1.5rem',
        borderTop: '1px solid #333',
        background: '#2a2a2a',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
      }}>
        {/* Model selector row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.8rem', color: '#888' }}>Target model:</span>
          <select
            value={selectedModel}
            onChange={e => setSelectedModel(e.target.value)}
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
            {MODELS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>

        {/* Analyze + Copy row */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={handleSubmit}
            disabled={!prompt.trim()}
            style={{
              flex: 1,
              padding: '0.6rem 1rem',
              background: prompt.trim() ? '#2f6feb' : '#333',
              color: prompt.trim() ? '#fff' : '#666',
              border: 'none',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: prompt.trim() ? 'pointer' : 'not-allowed',
              transition: 'background 0.2s',
            }}
          >
            Analyze Prompt ↑
          </button>
          <button
            onClick={onCopyClean}
            style={{
              padding: '0.6rem 1rem',
              background: copyStatus === 'copied' ? '#2e7d32' : '#333',
              color: '#ececec',
              border: '1px solid #555',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              cursor: 'pointer',
              transition: 'background 0.2s',
              whiteSpace: 'nowrap',
            }}
          >
            {copyStatus === 'copied' ? '✓ Copied!' : copyStatus === 'failed' ? 'Failed' : 'Copy Clean Prompt'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ChatWindow;
