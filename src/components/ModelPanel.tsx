'use client';
import React from 'react';

const MODELS = [
  {
    name: 'ChatGPT',
    description: 'OpenAI\'s flagship model. Great for reasoning, coding, and creative tasks.',
    url: 'https://chat.openai.com',
    color: '#10a37f',
    logo: '🤖',
  },
  {
    name: 'Gemini',
    description: 'Google\'s multimodal AI. Strong at analysis, search, and long context.',
    url: 'https://gemini.google.com',
    color: '#4285f4',
    logo: '✨',
  },
  {
    name: 'Grok',
    description: 'xAI\'s model with real-time web access and a direct, witty style.',
    url: 'https://grok.x.ai',
    color: '#1da1f2',
    logo: '⚡',
  },
  {
    name: 'Claude',
    description: 'Anthropic\'s model focused on safety, nuance, and long-document analysis.',
    url: 'https://claude.ai',
    color: '#d4a574',
    logo: '🧡',
  },
];

export function ModelPanel() {
  return (
    <aside style={{
      width: '240px',
      minWidth: '220px',
      background: '#1a1a2e',
      color: '#e0e0e0',
      display: 'flex',
      flexDirection: 'column',
      padding: '1.25rem 0.875rem',
      gap: '1rem',
      height: '100vh',
      boxSizing: 'border-box',
      overflowY: 'auto',
      borderLeft: '1px solid #1f2937',
    }}>
      <div>
        <h2 style={{ margin: '0 0 0.2rem', fontSize: '0.75rem', color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Models we offer
        </h2>
        <p style={{ margin: 0, fontSize: '0.7rem', color: '#555' }}>
          Open any model directly
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {MODELS.map((model) => (
          <a
            key={model.name}
            href={model.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'block',
              background: '#16213e',
              border: `1px solid ${model.color}33`,
              borderRadius: '0.65rem',
              padding: '0.75rem',
              textDecoration: 'none',
              color: 'inherit',
              transition: 'border-color 0.2s, background 0.2s',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLAnchorElement).style.borderColor = model.color;
              (e.currentTarget as HTMLAnchorElement).style.background = '#1e2a4a';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLAnchorElement).style.borderColor = `${model.color}33`;
              (e.currentTarget as HTMLAnchorElement).style.background = '#16213e';
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
              <span style={{ fontSize: '1.1rem' }}>{model.logo}</span>
              <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#fff' }}>{model.name}</span>
              <span style={{ marginLeft: 'auto', fontSize: '0.65rem', color: model.color }}>↗</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.7rem', color: '#888', lineHeight: '1.4' }}>
              {model.description}
            </p>
          </a>
        ))}
      </div>

      <div style={{ marginTop: 'auto', fontSize: '0.65rem', color: '#333', textAlign: 'center' }}>
        Prompt Trust Engine v2.0
      </div>
    </aside>
  );
}

export default ModelPanel;
