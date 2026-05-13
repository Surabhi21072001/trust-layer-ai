'use client';
import React from 'react';
import type { Conversation } from '../types/conversation';
import SessionWidget from './SessionWidget';
import type { RegisteredUser } from '@/lib/consent-engine/userStore';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onSessionChange: (user: RegisteredUser | null) => void;
}

export function Sidebar({ conversations, activeId, onSelect, onNew, onSessionChange }: SidebarProps) {
  return (
    <aside style={{
      width: '260px',
      minWidth: '220px',
      background: '#111827',
      color: '#e0e0e0',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      boxSizing: 'border-box',
      borderRight: '1px solid #1f2937',
    }}>
      {/* Header */}
      <div style={{ padding: '1rem', borderBottom: '1px solid #1f2937' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fff', marginBottom: '0.75rem', letterSpacing: '0.04em' }}>
          🛡️ Prompt Trust
        </div>
        <button
          onClick={onNew}
          style={{
            width: '100%',
            padding: '0.5rem',
            background: '#1f2937',
            color: '#e0e0e0',
            border: '1px solid #374151',
            borderRadius: '0.5rem',
            cursor: 'pointer',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
        >
          <span style={{ fontSize: '1rem' }}>＋</span> New chat
        </button>
      </div>

      {/* Conversation list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}>
        {conversations.length === 0 && (
          <p style={{ fontSize: '0.75rem', color: '#4b5563', padding: '0.5rem', margin: 0 }}>
            No conversations yet
          </p>
        )}
        {conversations.map(conv => (
          <button
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '0.6rem 0.75rem',
              background: conv.id === activeId ? '#1f2937' : 'transparent',
              color: conv.id === activeId ? '#fff' : '#9ca3af',
              border: 'none',
              borderRadius: '0.4rem',
              cursor: 'pointer',
              fontSize: '0.8rem',
              marginBottom: '0.1rem',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: 'block',
            }}
          >
            💬 {conv.title}
          </button>
        ))}
      </div>

      <div style={{ padding: '0.75rem', borderTop: '1px solid #1f2937', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <a href="/profile" style={{ fontSize: '0.78rem', color: '#9ca3af', textDecoration: 'none', padding: '0.4rem 0.5rem', borderRadius: '0.4rem', display: 'flex', alignItems: 'center', gap: 6 }}
          onMouseEnter={e => (e.currentTarget.style.background = '#1f2937')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
        >
          🪪 Consent Profiles
        </a>
        <a href="/register" style={{ fontSize: '0.78rem', color: '#9ca3af', textDecoration: 'none', padding: '0.4rem 0.5rem', borderRadius: '0.4rem', display: 'flex', alignItems: 'center', gap: 6 }}
          onMouseEnter={e => (e.currentTarget.style.background = '#1f2937')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
        >
          ＋ Register Identity
        </a>
        <div style={{ fontSize: '0.65rem', color: '#374151', textAlign: 'center', paddingTop: 4 }}>
          Prompt Trust Engine v2.0
        </div>
      </div>
      <SessionWidget onSessionChange={onSessionChange} />
    </aside>
  );
}

export default Sidebar;
