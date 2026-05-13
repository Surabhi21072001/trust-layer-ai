import React from 'react';
import { Message } from '../types/chat';
import StyleAttributionBadge from './StyleAttributionBadge';

interface MessageBubbleProps {
  message: Message;
  onTrustAnalysis?: () => void;
}

/** Render plain text with basic code block support (```...```) */
function renderContent(text: string) {
  const parts = text.split(/(```[\s\S]*?```)/g);
  return parts.map((part, i) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      const code = part.slice(3, -3).replace(/^\w+\n/, ''); // strip language tag
      return (
        <pre key={i} style={{
          background: '#111', borderRadius: '6px', padding: '10px',
          fontSize: '12px', overflowX: 'auto', margin: '8px 0',
          whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#e0e0e0',
        }}>
          <code>{code}</code>
        </pre>
      );
    }
    // Render newlines as <br>
    return (
      <span key={i}>
        {part.split('\n').map((line, j, arr) => (
          <React.Fragment key={j}>{line}{j < arr.length - 1 && <br />}</React.Fragment>
        ))}
      </span>
    );
  });
}

export default function MessageBubble({ message, onTrustAnalysis }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const isLoading = message.content === '…';

  const wrapperStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: isUser ? 'flex-end' : 'flex-start',
    marginBottom: '12px',
  };

  const bubbleStyle: React.CSSProperties = {
    maxWidth: '75%',
    padding: '10px 14px',
    borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
    backgroundColor: isUser ? 'rgb(47, 111, 235)' : 'rgb(46, 46, 46)',
    color: '#fff',
    fontSize: '14px',
    lineHeight: '1.6',
    wordBreak: 'break-word',
  };

  const showCleanPrompt =
    !isUser &&
    message.cleanPrompt !== undefined &&
    message.cleanPrompt !== message.content;

  const showRiskFooter =
    message.riskBand !== undefined && message.riskScore !== undefined;

  return (
    <div style={wrapperStyle} data-testid="bubble-wrapper">
      {!isUser && (
        <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#374151', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', marginRight: '8px', flexShrink: 0, alignSelf: 'flex-end' }}>
          🛡️
        </div>
      )}
      <div style={bubbleStyle} data-testid="bubble-inner">
        {isLoading
          ? <span style={{ opacity: 0.5 }}>Thinking…</span>
          : message.imageUrl
            ? (
              <img
                src={message.imageUrl}
                alt="Generated image"
                style={{ maxWidth: '100%', borderRadius: 8, display: 'block' }}
              />
            )
            : renderContent(message.content)
        }
        {showCleanPrompt && (
          <pre style={{
            background: '#111', borderRadius: '6px', padding: '10px',
            fontSize: '12px', overflowX: 'auto', margin: '8px 0',
            whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#e0e0e0',
          }}>
            <code>{message.cleanPrompt}</code>
          </pre>
        )}
        {showRiskFooter && (
          <div style={{ marginTop: '6px', fontSize: '11px', color: '#9ca3af' }}>
            {message.riskBand} · {message.riskScore}
          </div>
        )}
        {message.resolvedModel && (
          <div style={{ marginTop: '6px', fontSize: '11px', color: '#6b7280' }}>
            via {message.resolvedModel}
          </div>
        )}
        {message.styleAttribution && message.styleAttribution.matchedCreators.length > 0 && (
          <StyleAttributionBadge result={message.styleAttribution} />
        )}
      </div>
      {!isUser && onTrustAnalysis && (
        <button
          aria-label="View trust analysis"
          onClick={onTrustAnalysis}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: '#6b7280',
            fontSize: '14px',
            padding: '2px 4px',
            alignSelf: 'flex-end',
            marginLeft: '4px',
            lineHeight: 1,
          }}
        >
          ⓘ
        </button>
      )}
    </div>
  );
}

