import React, { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import type {
  OutputTrustResult, ClaimType, RiskLevel, TrustLevel, TrustScoreBreakdown,
  Layer3VerifiabilityResult,
} from '../lib/output-trust-engine/types';
import { FeedbackWidget } from './FeedbackWidget';

interface TrustAnalysisPanelProps {
  result: OutputTrustResult;
  onClose: () => void;
  layer3?: Layer3VerifiabilityResult;
  /** Original prompt text — used for feedback attribution */
  promptText?: string;
  /** Original LLM response text — stored with feedback */
  responseText?: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const TRUST_LEVEL_COLOR: Record<TrustLevel, string> = {
  High:   '#2e7d32',
  Medium: '#e65100',
  Low:    '#c62828',
};

const RISK_LEVEL_COLOR: Record<RiskLevel, string> = {
  low:    '#2e7d32',
  medium: '#e65100',
  high:   '#c62828',
};

const CLAIM_TYPE_LABEL: Record<ClaimType, string> = {
  fact:           'Fact',
  interpretation: 'Interpretation',
  opinion:        'Opinion',
  generalization: 'Generalization',
  speculation:    'Speculation',
};

const CLAIM_TYPE_COLOR: Record<ClaimType, string> = {
  fact:           '#1565c0',
  interpretation: '#6a1b9a',
  opinion:        '#e65100',
  generalization: '#c62828',
  speculation:    '#558b2f',
};

const BREAKDOWN_LABELS: Record<keyof TrustScoreBreakdown, string> = {
  prompt_risk:    'Prompt Framing',
  narrative_risk: 'Narrative Risk',
  verifiability:  'Verifiability',
  perspective:    'Perspective',
  uncertainty:    'Uncertainty',
};

// ─── Helper: Key Issues ───────────────────────────────────────────────────────

interface KeyIssue {
  label: string;
  color: string;
}

function deriveKeyIssues(result: OutputTrustResult): KeyIssue[] {
  const issues: KeyIssue[] = [];

  if (result.prompt_risk.level !== 'low') {
    issues.push({ label: 'Biased prompt framing', color: RISK_LEVEL_COLOR['medium'] });
  }
  if (result.narrative_risk === 'high') {
    issues.push({ label: 'Strong narrative bias detected', color: RISK_LEVEL_COLOR['high'] });
  } else if (result.narrative_risk === 'medium') {
    issues.push({ label: 'Moderate narrative bias detected', color: RISK_LEVEL_COLOR['medium'] });
  }
  if (result.verifiability === 'low') {
    issues.push({ label: 'Low verifiability (mostly interpretive claims)', color: RISK_LEVEL_COLOR['high'] });
  } else if (result.verifiability === 'medium') {
    issues.push({ label: 'Partial verifiability — mix of fact and opinion', color: RISK_LEVEL_COLOR['medium'] });
  }
  if (result.perspective === 'one-sided') {
    issues.push({ label: 'One-sided perspective', color: RISK_LEVEL_COLOR['medium'] });
  }
  if (result.uncertainty === 'high') {
    issues.push({ label: 'High uncertainty in claims', color: RISK_LEVEL_COLOR['medium'] });
  }

  return issues.slice(0, 3);
}

// ─── Helper: Claim Summary ────────────────────────────────────────────────────

interface ClaimSummary {
  interpretation: number;
  speculation: number;
  generalization: number;
  opinion: number;
  fact: number;
}

function buildClaimSummary(result: OutputTrustResult): ClaimSummary {
  const summary: ClaimSummary = { interpretation: 0, speculation: 0, generalization: 0, opinion: 0, fact: 0 };
  for (const claim of result.claims) {
    if (claim.type in summary) summary[claim.type as keyof ClaimSummary]++;
  }
  return summary;
}

function formatClaimSummary(summary: ClaimSummary): string {
  const parts: string[] = [];
  if (summary.interpretation > 0) parts.push(`${summary.interpretation} interpretation${summary.interpretation > 1 ? 's' : ''}`);
  if (summary.speculation > 0)    parts.push(`${summary.speculation} speculative`);
  if (summary.generalization > 0) parts.push(`${summary.generalization} generalization${summary.generalization > 1 ? 's' : ''}`);
  if (summary.opinion > 0)        parts.push(`${summary.opinion} opinion${summary.opinion > 1 ? 's' : ''}`);
  if (summary.fact > 0)           parts.push(`${summary.fact} fact${summary.fact > 1 ? 's' : ''}`);
  return parts.length > 0 ? parts.join(', ') : 'No claims detected';
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function RiskBadge({ level }: { level: RiskLevel }) {
  return (
    <span style={{
      display: 'inline-block', padding: '0.15rem 0.55rem', borderRadius: '1rem',
      background: RISK_LEVEL_COLOR[level], color: '#fff', fontWeight: 700,
      fontSize: '0.75rem', textTransform: 'capitalize',
    }}>
      {level}
    </span>
  );
}

function Divider() {
  return <div style={{ borderTop: '1px solid #e8e8e8', margin: '0.1rem 0' }} />;
}

// ─── Collapsible Section ──────────────────────────────────────────────────────

interface CollapsibleProps {
  label: string;
  children: React.ReactNode;
}

function Collapsible({ label, children }: CollapsibleProps) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          width: '100%', background: 'none', border: '1px solid #e0e0e0',
          borderRadius: '6px', padding: '0.5rem 0.75rem', cursor: 'pointer',
          fontSize: '0.82rem', fontWeight: 600, color: '#444',
          transition: 'background 150ms ease',
        }}
        aria-expanded={open}
      >
        <span>{label}</span>
        <span style={{
          display: 'inline-block',
          transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          transition: 'transform 180ms ease',
          fontSize: '0.7rem',
        }}>▼</span>
      </button>

      <div style={{
        overflow: 'hidden',
        maxHeight: open ? '2000px' : '0',
        opacity: open ? 1 : 0,
        transition: 'max-height 200ms ease, opacity 180ms ease',
      }}>
        <div style={{
          padding: '0.75rem 0.1rem 0.1rem',
          display: 'flex', flexDirection: 'column', gap: '0.75rem',
        }}>
          {children}
        </div>
      </div>
    </div>
  );
}

// ─── Score Tooltip ────────────────────────────────────────────────────────────

function ScoreTooltip({ score, level, breakdown }: { score: number; level: TrustLevel; breakdown: TrustScoreBreakdown }) {
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, below: false });
  const badgeRef = useRef<HTMLSpanElement>(null);
  const TOOLTIP_HEIGHT = 180;
  const GAP = 10;

  const updatePosition = useCallback(() => {
    if (!badgeRef.current) return;
    const rect = badgeRef.current.getBoundingClientRect();
    const below = rect.top < TOOLTIP_HEIGHT + GAP;
    setPos({ top: below ? rect.bottom + GAP : rect.top - GAP, left: rect.left + rect.width / 2, below });
  }, []);

  const tooltipContent = (
    <div role="tooltip" style={{
      position: 'fixed', top: pos.top, left: pos.left,
      transform: pos.below ? 'translateX(-50%)' : 'translate(-50%, -100%)',
      background: '#1a1a2e', color: '#f0f0f0', borderRadius: '8px',
      padding: '0.75rem 1rem', width: '260px',
      boxShadow: '0 6px 24px rgba(0,0,0,0.4)', zIndex: 99999,
      pointerEvents: 'none', opacity: visible ? 1 : 0,
      transition: 'opacity 160ms ease', fontSize: '0.82rem', lineHeight: 1.7,
    }}>
      <div style={{ fontWeight: 700, marginBottom: '0.45rem', borderBottom: '1px solid rgba(255,255,255,0.15)', paddingBottom: '0.35rem', fontSize: '0.85rem' }}>
        Trust Score Breakdown
      </div>
      {(Object.keys(BREAKDOWN_LABELS) as Array<keyof TrustScoreBreakdown>).map((key, idx) => {
        const val = breakdown[key];
        const isPositive = val > 0;
        const isNeutral = val === 0;
        return (
          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.75rem', marginBottom: '0.2rem' }}>
            <span style={{ color: '#ccc', whiteSpace: 'nowrap' }}>{BREAKDOWN_LABELS[key]}</span>
            <span style={{ fontWeight: 600, whiteSpace: 'nowrap', color: isNeutral ? '#888' : isPositive ? '#81c784' : '#ef9a9a' }}>
              {isPositive ? `+${val}` : isNeutral ? '0' : val}
              <span style={{ fontWeight: 400, fontSize: '0.72rem', marginLeft: '0.3rem', color: '#aaa' }}>
                {isNeutral ? '' : isPositive ? 'balanced' : 'risk'}
              </span>
            </span>
          </div>
        );
      })}
      <div style={{
        position: 'absolute',
        ...(pos.below ? { top: '-7px', borderBottom: '7px solid #1a1a2e', borderTop: 'none' } : { bottom: '-7px', borderTop: '7px solid #1a1a2e', borderBottom: 'none' }),
        left: '50%', transform: 'translateX(-50%)',
        width: 0, height: 0, borderLeft: '7px solid transparent', borderRight: '7px solid transparent',
      }} />
    </div>
  );

  return (
    <div style={{ display: 'inline-block' }}>
      <span
        ref={badgeRef}
        onMouseEnter={() => { updatePosition(); setVisible(true); }}
        onMouseLeave={() => setVisible(false)}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
          padding: '0.35rem 1rem', borderRadius: '1rem',
          background: TRUST_LEVEL_COLOR[level], color: '#fff',
          fontWeight: 700, fontSize: '1.05rem', cursor: 'default', userSelect: 'none',
        }}
        aria-label={`Trust score ${score}, level ${level}. Hover for breakdown.`}
      >
        {score} — {level}
        <span style={{ fontSize: '0.75rem', opacity: 0.75 }}>ⓘ</span>
      </span>
      {typeof document !== 'undefined' && createPortal(tooltipContent, document.body)}
    </div>
  );
}

// ─── Detailed Analysis Content ────────────────────────────────────────────────

function DetailedAnalysis({ result, layer3 }: { result: OutputTrustResult; layer3?: Layer3VerifiabilityResult }) {
  return (
    <>
      {/* Prompt Risk */}
      {result.prompt_risk && (
        <div>
          <p style={{ margin: '0 0 0.3rem', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: '#666' }}>Prompt Risk</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <RiskBadge level={result.prompt_risk.level} />
            {(result.prompt_risk as any).total_score !== undefined && (
              <span style={{ fontSize: '0.78rem', color: '#888' }}>score: {(result.prompt_risk as any).total_score}</span>
            )}
          </div>
          {(result.prompt_risk as any).structured_triggers?.length > 0 && (
            <ul style={{ margin: '0.3rem 0 0', paddingLeft: '1rem' }}>
              {(result.prompt_risk as any).structured_triggers.map((t: any, i: number) => (
                <li key={i} style={{ fontSize: '0.82rem', marginBottom: '0.15rem' }}>
                  <span style={{ fontWeight: 600 }}>{t.type.replace(/_/g, ' ')}</span>
                  {t.matched_text && <span style={{ color: '#777' }}> — "{t.matched_text}"</span>}
                  <span style={{ color: '#bbb', marginLeft: '0.25rem' }}>(+{t.weight})</span>
                </li>
              ))}
            </ul>
          )}
          {(result.prompt_risk as any).explanation && (result.prompt_risk as any).explanation !== 'No prompt provided.' && (
            <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', color: '#666', fontStyle: 'italic' }}>
              {(result.prompt_risk as any).explanation}
            </p>
          )}
        </div>
      )}

      <Divider />

      {/* Narrative Risk */}
      <div>
        <p style={{ margin: '0 0 0.3rem', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: '#666' }}>Narrative Risk</p>
        <RiskBadge level={result.narrative_risk} />
        {result.triggers.length > 0 && (
          <ul style={{ margin: '0.3rem 0 0', paddingLeft: '1rem' }}>
            {result.triggers.map((t, i) => <li key={i} style={{ fontSize: '0.82rem' }}>{t}</li>)}
          </ul>
        )}
        {result.narrative_reasons?.length > 0 && (
          <ul style={{ margin: '0.2rem 0 0', paddingLeft: '1rem', color: '#666' }}>
            {result.narrative_reasons.map((r, i) => <li key={i} style={{ fontSize: '0.8rem' }}>{r}</li>)}
          </ul>
        )}
      </div>

      <Divider />

      {/* Verifiability */}
      <div>
        <p style={{ margin: '0 0 0.3rem', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: '#666' }}>Verifiability</p>
        <RiskBadge level={result.verifiability} />
        <p style={{ margin: '0.3rem 0 0', fontSize: '0.82rem', color: '#555' }}>{result.verifiability_reason}</p>
      </div>

      <Divider />

      {/* Uncertainty */}
      <div>
        <p style={{ margin: '0 0 0.3rem', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: '#666' }}>Uncertainty</p>
        <RiskBadge level={result.uncertainty} />
      </div>

      <Divider />

      {/* Perspective */}
      <div>
        <p style={{ margin: '0 0 0.3rem', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: '#666' }}>Perspective</p>
        <span style={{ textTransform: 'capitalize', fontWeight: 500, fontSize: '0.9rem' }}>{result.perspective}</span>
      </div>

      <Divider />

      {/* Narrative Impact */}
      <div>
        <p style={{ margin: '0 0 0.3rem', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: '#666' }}>Narrative Impact</p>
        {result.narrative_impact.risk_type === 'none' ? (
          <p style={{ margin: 0, color: '#888', fontSize: '0.82rem' }}>No significant narrative impact detected.</p>
        ) : (
          <>
            <p style={{ margin: '0 0 0.15rem', fontSize: '0.82rem' }}><strong>Type:</strong> {result.narrative_impact.risk_type}</p>
            <p style={{ margin: '0 0 0.15rem', fontSize: '0.82rem' }}><strong>Affected domain:</strong> {result.narrative_impact.domain}</p>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#555' }}>{result.narrative_impact.description}</p>
          </>
        )}
      </div>

      {/* Layer 3: Claim Verification */}
      {layer3 && (
        <>
          <Divider />
          <div>
            <p style={{ margin: '0 0 0.3rem', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: '#666' }}>
              Claim Verification <span style={{ fontWeight: 400, fontSize: '0.72rem', color: '#aaa', textTransform: 'none' }}>(Layer 3)</span>
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <RiskBadge level={layer3.level} />
              <span style={{ fontSize: '0.82rem', color: '#555' }}>{layer3.summary}</span>
            </div>
            {layer3.claim_breakdown.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.4rem' }}>
                {layer3.claim_breakdown.slice(0, 3).map((vc, i) => {
                  const verColor = vc.verification === 'high' ? '#2e7d32' : vc.verification === 'medium' ? '#e65100' : '#c62828';
                  return (
                    <div key={i} style={{ padding: '0.45rem 0.6rem', borderRadius: '6px', background: '#f8f8f8', borderLeft: `3px solid ${verColor}` }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.1rem 0.35rem', borderRadius: '0.25rem', background: verColor, color: '#fff', textTransform: 'uppercase' }}>
                          {vc.verification}
                        </span>
                        <span style={{ fontSize: '0.68rem', color: '#999', textTransform: 'capitalize' }}>{vc.claim_type}</span>
                      </div>
                      <p style={{ margin: '0 0 0.15rem', fontSize: '0.8rem', color: '#333', lineHeight: 1.4 }}>"{vc.text}"</p>
                      <p style={{ margin: 0, fontSize: '0.77rem', color: '#666', fontStyle: 'italic' }}>{vc.reasoning}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}

// ─── Claims Analysis Content ──────────────────────────────────────────────────

function ClaimsAnalysis({ result }: { result: OutputTrustResult }) {
  if (result.claims.length === 0) {
    return <p style={{ margin: 0, color: '#888', fontSize: '0.82rem' }}>No claims detected.</p>;
  }
  return (
    <ul style={{ margin: 0, paddingLeft: '1rem' }}>
      {result.claims.map((claim, i) => (
        <li key={i} style={{ marginBottom: '0.4rem', fontSize: '0.82rem', lineHeight: 1.5 }}>
          <span style={{
            display: 'inline-block', fontSize: '0.68rem', fontWeight: 700,
            padding: '0.1rem 0.35rem', borderRadius: '0.25rem',
            background: CLAIM_TYPE_COLOR[claim.type], color: '#fff',
            marginRight: '0.4rem', textTransform: 'uppercase', verticalAlign: 'middle',
          }}>
            {CLAIM_TYPE_LABEL[claim.type]}
          </span>
          {claim.text}
        </li>
      ))}
    </ul>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export function TrustAnalysisPanel({ result, onClose, layer3, promptText = '', responseText = '' }: TrustAnalysisPanelProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const keyIssues = deriveKeyIssues(result);
  const claimSummary = buildClaimSummary(result);
  const claimSummaryText = formatClaimSummary(claimSummary);

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: '1rem',
      padding: '1rem', overflowY: 'auto', fontSize: '14px', color: '#1a1a1a',
    }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Trust Analysis</h2>
        <button onClick={onClose} aria-label="Close trust analysis panel"
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem', color: '#777' }}>
          ✕
        </button>
      </div>

      {/* ── PRIMARY VIEW ── */}

      {/* A. Trust Score */}
      <section>
        <p style={{ margin: '0 0 0.4rem', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: '#888', letterSpacing: '0.04em' }}>Trust Score</p>
        <ScoreTooltip score={result.trust_score} level={result.trust_level} breakdown={result.score_breakdown} />
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#aaa' }}>Hover to see score breakdown</p>
      </section>

      <Divider />

      {/* B. Key Issues */}
      {keyIssues.length > 0 && (
        <section>
          <p style={{ margin: '0 0 0.45rem', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: '#888', letterSpacing: '0.04em' }}>Key Issues</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {keyIssues.map((issue, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.35rem 0.6rem', borderRadius: '6px',
                background: '#fafafa', border: `1px solid ${issue.color}22`,
              }}>
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: issue.color, flexShrink: 0 }} />
                <span style={{ fontSize: '0.83rem', color: '#333' }}>{issue.label}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <Divider />

      {/* C. Explanation */}
      <section>
        <p style={{ margin: '0 0 0.35rem', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: '#888', letterSpacing: '0.04em' }}>Explanation</p>
        <p style={{ margin: 0, lineHeight: 1.6, fontSize: '0.88rem', color: '#333' }}>{result.explanation}</p>
      </section>

      <Divider />

      {/* D. Suggestions */}
      <section>
        <p style={{ margin: '0 0 0.35rem', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: '#888', letterSpacing: '0.04em' }}>Suggestions</p>
        {result.suggestion === 'No changes needed.' ? (
          <p style={{ margin: 0, lineHeight: 1.6, fontSize: '0.88rem', color: '#555' }}>{result.suggestion}</p>
        ) : (
          <ol style={{ margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {result.suggestion.split('\n\n').filter(Boolean).map((s, i) => (
              <li key={i} style={{ lineHeight: 1.6, fontSize: '0.88rem', color: '#333' }}>{s}</li>
            ))}
          </ol>
        )}
      </section>

      <Divider />

      {/* ── EXPANDABLE: Detailed Analysis ── */}
      <Collapsible label="View Detailed Analysis">
        <DetailedAnalysis result={result} layer3={layer3} />
      </Collapsible>

      {/* ── EXPANDABLE: Claims Analysis ── */}
      {result.claims.length > 0 && (
        <Collapsible label={`View Claims Analysis — ${claimSummaryText}`}>
          <ClaimsAnalysis result={result} />
        </Collapsible>
      )}

      {/* ── Layer 4: Feedback ── */}
      <FeedbackWidget
        prompt={promptText}
        response={responseText}
        trustScore={result.trust_score}
        signals={{
          prompt_risk: result.prompt_risk.level,
          narrative_risk: result.narrative_risk,
          verifiability: result.verifiability,
          perspective: result.perspective,
        }}
      />

    </div>
  );
}

export default TrustAnalysisPanel;
