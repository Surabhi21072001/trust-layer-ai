import React, { useRef, useState } from 'react';
import type { Finding, FindingCategory } from '../lib/trust-engine/types';
import './PromptInput.css';

// CSS class per finding category
const CATEGORY_CLASS: Record<FindingCategory, string> = {
  'api-key':      'highlight-api-key',
  'email':        'highlight-email',
  'phone':        'highlight-phone',
  'keyword':      'highlight-keyword',
  'identity':     'highlight-identity',
  'password':     'highlight-password',
  'token':        'highlight-token',
  'private-key':  'highlight-private-key',
  'credit-card':  'highlight-credit-card',
  'env-var':      'highlight-env-var',
  'file-path':    'highlight-file-path',
  'confidential': 'highlight-confidential',
};

// Tooltip text per finding category
const CATEGORY_TOOLTIP: Record<FindingCategory, string> = {
  'api-key':      'API Key detected – will be redacted',
  'email':        'Email detected – will be redacted',
  'phone':        'Phone number detected – will be redacted',
  'keyword':      'Sensitive keyword detected – will be redacted',
  'identity':     'Person detected – consent may be required',
  'password':     'Password detected – will be redacted',
  'token':        'Auth token / Bearer token detected – will be redacted',
  'private-key':  'Private key detected – will be redacted',
  'credit-card':  'Credit card number detected – will be redacted',
  'env-var':      'Environment variable detected – will be redacted',
  'file-path':    'File path detected – will be redacted',
  'confidential': 'Confidential content marker detected',
};

interface TooltipState {
  text: string;
  x: number;
  y: number;
}

interface PromptInputProps {
  value: string;
  findings: Finding[];
  onChange: (text: string) => void;
  onReplace: (text: string) => void;
}

/**
 * Builds an array of React nodes from `text` by injecting <mark> spans
 * at each finding position. Findings must not overlap.
 */
function buildHighlightedContent(
  text: string,
  findings: Finding[],
  onMarkEnter: (tooltip: string, e: React.MouseEvent) => void,
  onMarkLeave: () => void,
): React.ReactNode[] {
  if (findings.length === 0) return [text];

  const sorted = [...findings].sort((a, b) => a.start - b.start);
  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  for (const finding of sorted) {
    if (finding.start < cursor || finding.end > text.length) continue;

    if (finding.start > cursor) {
      nodes.push(text.slice(cursor, finding.start));
    }

    const cls = CATEGORY_CLASS[finding.category];
    const tooltip = CATEGORY_TOOLTIP[finding.category];
    const key = `${finding.category}-${finding.start}`;

    nodes.push(
      <mark
        key={key}
        className={cls}
        style={{ pointerEvents: 'auto' }}
        onMouseEnter={(e) => onMarkEnter(tooltip, e)}
        onMouseLeave={onMarkLeave}
      >
        {text.slice(finding.start, finding.end)}
      </mark>
    );

    cursor = finding.end;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return nodes;
}

export function PromptInput({ value, findings, onChange }: PromptInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  function handleMarkEnter(text: string, e: React.MouseEvent) {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    setTooltip({
      text,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top - 32,
    });
  }

  function handleMarkLeave() {
    setTooltip(null);
  }

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      {/* Overlay: renders highlighted text behind the textarea */}
      <div
        aria-hidden="true"
        className="prompt-overlay"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          overflowWrap: 'break-word',
          overflow: 'hidden',
          font: 'inherit',
          fontSize: '1rem',
          fontFamily: 'inherit',
          lineHeight: '1.5',
          padding: '0.5rem',
          margin: 0,
          border: '1px solid transparent',
          boxSizing: 'border-box',
          color: 'transparent',
          // pointer-events enabled so marks receive hover events
          pointerEvents: 'none',
          zIndex: 0,
        }}
      >
        {buildHighlightedContent(value, findings, handleMarkEnter, handleMarkLeave)}
      </div>

      {/* Textarea: sits above the visual overlay; transparent text lets highlights show through */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={8}
        style={{
          position: 'relative',
          display: 'block',
          width: '100%',
          resize: 'vertical',
          background: 'transparent',
          color: '#ececec',
          caretColor: '#ececec',
          font: 'inherit',
          fontSize: '1rem',
          fontFamily: 'inherit',
          lineHeight: '1.5',
          padding: '0.5rem',
          margin: 0,
          border: '1px solid #555',
          boxSizing: 'border-box',
          outline: 'none',
          zIndex: 2,
        }}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
      />

      {/* Event overlay: pointer-events none on the container, auto only on <mark> elements */}
      <div
        aria-hidden="true"
        className="prompt-overlay-events"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          overflowWrap: 'break-word',
          overflow: 'hidden',
          font: 'inherit',
          fontSize: '1rem',
          fontFamily: 'inherit',
          lineHeight: '1.5',
          padding: '0.5rem',
          margin: 0,
          border: '1px solid transparent',
          boxSizing: 'border-box',
          color: 'transparent',
          pointerEvents: 'none',
          zIndex: 3,
        }}
      >
        {buildHighlightedContent(value, findings, handleMarkEnter, handleMarkLeave)}
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          role="tooltip"
          className="prompt-tooltip"
          style={{
            position: 'absolute',
            left: tooltip.x,
            top: tooltip.y,
            zIndex: 10,
            pointerEvents: 'none',
          }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}

export default PromptInput;
