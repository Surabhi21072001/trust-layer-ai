import React, { useState } from 'react';
import type { AnalysisResult, Finding, FindingCategory } from '../lib/trust-engine/types';

interface AnalysisPanelProps {
  result: AnalysisResult;
  onReplacePrompt: (text: string) => void;
}

const CATEGORY_LABEL: Record<FindingCategory, string> = {
  'api-key':  'API Key',
  'email':    'Email',
  'phone':    'Phone Number',
  'keyword':  'Sensitive Keyword',
  'identity': 'Person',
};

const BAND_COLOR: Record<'Low' | 'Medium' | 'High', string> = {
  Low:    '#2e7d32',
  Medium: '#e65100',
  High:   '#c62828',
};

function SensitiveDataSection({ findings }: { findings: Finding[] }) {
  const sensitive = findings.filter(f =>
    ['api-key', 'email', 'phone', 'keyword'].includes(f.category)
  );
  if (sensitive.length === 0) return null;
  return (
    <section>
      <h3 style={{ margin: '0 0 0.4rem' }}>Sensitive Data</h3>
      <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
        {sensitive.map((f, i) => (
          <li key={i}>
            <strong>{CATEGORY_LABEL[f.category]}</strong>: <code>{f.matchedText}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}

function IdentitySection({ findings }: { findings: Finding[] }) {
  const identities = findings.filter(f => f.category === 'identity');
  if (identities.length === 0) return null;
  return (
    <section>
      <h3 style={{ margin: '0 0 0.4rem' }}>Identities</h3>
      <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
        {identities.map((f, i) => (
          <li key={i}>{f.matchedText}</li>
        ))}
      </ul>
    </section>
  );
}

export function AnalysisPanel({ result, onReplacePrompt }: AnalysisPanelProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(result.cleanPrompt);
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      setCopyStatus('failed');
      setTimeout(() => setCopyStatus('idle'), 2000);
    }
  }

  function handleReplace() {
    onReplacePrompt(result.cleanPrompt);
  }

  const isEmpty = result.findings.length === 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem' }}>
      {/* Risk Score Badge */}
      <section>
        <h3 style={{ margin: '0 0 0.4rem' }}>Risk Score</h3>
        <span
          style={{
            display: 'inline-block',
            padding: '0.25rem 0.75rem',
            borderRadius: '1rem',
            background: BAND_COLOR[result.riskBand],
            color: '#fff',
            fontWeight: 'bold',
            fontSize: '1rem',
          }}
        >
          {result.riskScore} — {result.riskBand}
        </span>
      </section>

      {/* Empty state */}
      {isEmpty ? (
        <p style={{ color: '#2e7d32', margin: 0 }}>✓ No sensitive data detected. This prompt appears safe.</p>
      ) : (
        <>
          <SensitiveDataSection findings={result.findings} />
          <IdentitySection findings={result.findings} />
        </>
      )}

      {/* Explanation */}
      <section>
        <h3 style={{ margin: '0 0 0.4rem' }}>Explanation</h3>
        <p style={{ margin: 0 }}>{result.explanation}</p>
      </section>

      {/* Clean Prompt */}
      <section>
        <h3 style={{ margin: '0 0 0.4rem' }}>Clean Prompt</h3>
        <textarea
          readOnly
          value={result.cleanPrompt}
          rows={5}
          style={{ width: '100%', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
          aria-label="Clean prompt output"
        />
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
          <button onClick={handleCopy}>
            {copyStatus === 'copied' ? 'Copied!' : copyStatus === 'failed' ? 'Failed to copy' : 'Copy'}
          </button>
          <button onClick={handleReplace}>Replace in input</button>
        </div>
      </section>
    </div>
  );
}

export default AnalysisPanel;
