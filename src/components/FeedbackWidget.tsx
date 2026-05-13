import React, { useState, useEffect } from 'react';
import { submitFeedback, getFeedbackStats } from '../lib/feedback/feedbackStore';
import type { FeedbackSignals, FeedbackStats } from '../lib/feedback/feedbackStore';

const ISSUE_OPTIONS = [
  { id: 'trust_score',    label: 'Trust score' },
  { id: 'narrative_risk', label: 'Narrative risk' },
  { id: 'verifiability',  label: 'Verifiability' },
  { id: 'suggestions',    label: 'Suggestions' },
];

interface FeedbackWidgetProps {
  prompt: string;
  response: string;
  trustScore: number;
  signals: FeedbackSignals;
}

type Step = 'idle' | 'disagree_detail' | 'done';

export function FeedbackWidget({ prompt, response, trustScore, signals }: FeedbackWidgetProps) {
  const [step, setStep] = useState<Step>('idle');
  const [agreement, setAgreement] = useState<'agree' | 'disagree' | null>(null);
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [stats, setStats] = useState<FeedbackStats | null>(null);

  useEffect(() => {
    setStats(getFeedbackStats(prompt));
  }, [prompt]);

  function handleAgree() {
    setAgreement('agree');
    submitFeedback({
      prompt, response, trust_score: trustScore, signals,
      feedback: { agreement: 'agree', issues: [], comment: '' },
      timestamp: new Date().toISOString(),
    });
    setStep('done');
    setStats(getFeedbackStats(prompt));
  }

  function handleDisagree() {
    setAgreement('disagree');
    setStep('disagree_detail');
  }

  function handleSubmitDetail() {
    submitFeedback({
      prompt, response, trust_score: trustScore, signals,
      feedback: { agreement: 'disagree', issues: selectedIssues, comment: comment.trim() },
      timestamp: new Date().toISOString(),
    });
    setStep('done');
    setStats(getFeedbackStats(prompt));
  }

  function toggleIssue(id: string) {
    setSelectedIssues((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }

  return (
    <div style={{
      borderTop: '1px solid #e8e8e8',
      paddingTop: '0.9rem',
      marginTop: '0.2rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.6rem',
    }}>

      {/* Stats banner — only when ≥5 entries */}
      {stats && (
        <div style={{
          fontSize: '0.78rem', color: '#555',
          padding: '0.3rem 0.5rem', borderRadius: '5px',
          background: stats.highDisagreement ? '#fff3e0' : '#f1f8e9',
          border: `1px solid ${stats.highDisagreement ? '#ffcc80' : '#c5e1a5'}`,
        }}>
          {stats.highDisagreement
            ? `⚠️ Users often disagree with this analysis (${Math.round((1 - stats.agreementRatio) * 100)}% disagreement)`
            : `📊 ${Math.round(stats.agreementRatio * 100)}% of users agreed with this analysis`}
        </div>
      )}

      {/* Step: idle — show buttons */}
      {step === 'idle' && (
        <>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#555', fontWeight: 500 }}>
            Was this analysis helpful?
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <FeedbackButton
              label="👍 Agree"
              active={agreement === 'agree'}
              activeColor="#2e7d32"
              onClick={handleAgree}
            />
            <FeedbackButton
              label="👎 Disagree"
              active={agreement === 'disagree'}
              activeColor="#c62828"
              onClick={handleDisagree}
            />
          </div>
        </>
      )}

      {/* Step: disagree detail */}
      {step === 'disagree_detail' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#555', fontWeight: 500 }}>
            What was incorrect? <span style={{ fontWeight: 400, color: '#999' }}>(optional)</span>
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            {ISSUE_OPTIONS.map(({ id, label }) => (
              <label key={id} style={{
                display: 'flex', alignItems: 'center', gap: '0.45rem',
                fontSize: '0.82rem', color: '#333', cursor: 'pointer',
              }}>
                <input
                  type="checkbox"
                  checked={selectedIssues.includes(id)}
                  onChange={() => toggleIssue(id)}
                  style={{ accentColor: '#c62828', width: '14px', height: '14px' }}
                />
                {label}
              </label>
            ))}
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add a comment (optional)"
            rows={2}
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '0.4rem 0.5rem', fontSize: '0.82rem',
              border: '1px solid #ddd', borderRadius: '5px',
              resize: 'vertical', fontFamily: 'inherit', color: '#333',
              outline: 'none',
            }}
          />

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={handleSubmitDetail}
              style={{
                padding: '0.35rem 0.9rem', borderRadius: '5px',
                background: '#c62828', color: '#fff', border: 'none',
                fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer',
                transition: 'opacity 150ms ease',
              }}
            >
              Submit
            </button>
            <button
              onClick={() => setStep('done')}
              style={{
                padding: '0.35rem 0.9rem', borderRadius: '5px',
                background: 'none', color: '#888', border: '1px solid #ddd',
                fontSize: '0.82rem', cursor: 'pointer',
              }}
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {/* Step: done */}
      {step === 'done' && (
        <p style={{
          margin: 0, fontSize: '0.82rem', color: '#2e7d32',
          padding: '0.35rem 0.6rem', background: '#f1f8e9',
          borderRadius: '5px', border: '1px solid #c5e1a5',
        }}>
          ✓ Thanks! Your feedback helps improve the system.
        </p>
      )}
    </div>
  );
}

// ─── Small reusable button ────────────────────────────────────────────────────

function FeedbackButton({
  label, active, activeColor, onClick,
}: {
  label: string;
  active: boolean;
  activeColor: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '0.35rem 0.85rem',
        borderRadius: '5px',
        border: `1px solid ${active ? activeColor : '#ddd'}`,
        background: active ? activeColor : '#fff',
        color: active ? '#fff' : '#444',
        fontSize: '0.82rem',
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'background 150ms ease, border-color 150ms ease, color 150ms ease',
      }}
    >
      {label}
    </button>
  );
}

export default FeedbackWidget;
