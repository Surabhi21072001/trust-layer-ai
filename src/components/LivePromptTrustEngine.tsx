'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { AnalysisResult } from '../lib/trust-engine/types';
import { analyzePrompt } from '../lib/trust-engine/engine';
import { PromptInput } from './PromptInput';
import { AnalysisPanel } from './AnalysisPanel';
import { Sidebar } from './Sidebar';
import { ChatWindow } from './ChatWindow';

const DEBOUNCE_MS = 150;

export function LivePromptTrustEngine() {
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState<AnalysisResult>(() => analyzePrompt(''));
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runAnalysis = useCallback((text: string) => {
    setResult(analyzePrompt(text));
  }, []);

  function handleChange(text: string) {
    setPrompt(text);
    if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => runAnalysis(text), DEBOUNCE_MS);
  }

  function handleReplace(cleanText: string) {
    setPrompt(cleanText);
    runAnalysis(cleanText);
  }

  async function handleCopyClean() {
    try {
      await navigator.clipboard.writeText(result.cleanPrompt);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
    setTimeout(() => setCopyStatus('idle'), 2000);
  }

  useEffect(() => {
    return () => {
      if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
    };
  }, []);

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', fontFamily: 'system-ui, sans-serif' }}>
      {/* Left sidebar: model links */}
      <Sidebar />

      {/* Center: prompt input + analysis */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        background: '#181818',
        overflowY: 'auto',
        padding: '1.5rem',
        gap: '1rem',
        color: '#ececec',
      }}>
        <h2 style={{ margin: '0 0 0.5rem', fontSize: '1rem', color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          Prompt Input
        </h2>
        <PromptInput
          value={prompt}
          findings={result.findings}
          onChange={handleChange}
          onReplace={handleReplace}
        />
        <div style={{ border: '1px solid #333', borderRadius: '0.75rem', background: '#1e1e1e' }}>
          <AnalysisPanel result={result} onReplacePrompt={handleReplace} />
        </div>
      </div>

      {/* Right: chat window */}
      <ChatWindow
        prompt={prompt}
        result={result}
        onCopyClean={handleCopyClean}
        copyStatus={copyStatus}
      />
    </div>
  );
}

export default LivePromptTrustEngine;
