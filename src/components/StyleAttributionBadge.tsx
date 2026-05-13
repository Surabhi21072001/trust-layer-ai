'use client';

import { useState } from 'react';
import type { StyleAttributionResult } from '@/lib/style-attribution/styleAttribution';

interface Props {
  result: StyleAttributionResult;
}

export default function StyleAttributionBadge({ result }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (result.matchedCreators.length === 0) return null;

  const { matchedCreators } = result;
  const single = matchedCreators.length === 1;

  return (
    <div style={{
      marginTop: 8,
      padding: '8px 12px',
      borderRadius: 8,
      background: '#1e1b4b',
      border: '1px solid #3730a3',
      fontSize: 12,
      color: '#c7d2fe',
      display: 'inline-block',
      maxWidth: '100%',
    }}>
      <div
        style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
        onClick={() => setExpanded(e => !e)}
      >
        <span>🎨</span>
        <span style={{ fontWeight: 600 }}>
          Inspired by:{' '}
          {single
            ? matchedCreators[0].name
            : matchedCreators.map(c => c.name).join(', ')}
        </span>
        <span style={{ opacity: 0.6, fontSize: 10 }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {expanded && (
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 11, color: '#a5b4fc', marginBottom: 2 }}>
            ⚠️ This output may be influenced by registered creative styles.
          </div>
          {matchedCreators.map(c => (
            <div key={c.creator_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <span style={{ fontWeight: 600, color: '#e0e7ff' }}>{c.name}</span>
                <span style={{ color: '#818cf8', marginLeft: 6 }}>· {c.type}</span>
                <div style={{ color: '#94a3b8', fontSize: 11, marginTop: 2 }}>{c.bio}</div>
                <div style={{ marginTop: 3, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {c.matchedTags.map(tag => (
                    <span key={tag} style={{ background: '#312e81', color: '#c7d2fe', padding: '1px 6px', borderRadius: 10, fontSize: 10 }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div style={{ fontSize: 11, color: '#818cf8', whiteSpace: 'nowrap' }}>
                {Math.round(c.confidence * 100)}% match
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
