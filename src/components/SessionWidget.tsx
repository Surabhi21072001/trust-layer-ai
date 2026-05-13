'use client';

import { useState, useEffect } from 'react';
import { loginByEmail, getSessionUser, logout } from '@/lib/consent-engine/session';
import type { RegisteredUser } from '@/lib/consent-engine/userStore';

interface Props {
  onSessionChange: (user: RegisteredUser | null) => void;
}

export default function SessionWidget({ onSessionChange }: Props) {
  const [user, setUser] = useState<RegisteredUser | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const u = getSessionUser();
    setUser(u);
    onSessionChange(u);
  }, []);

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const u = loginByEmail(email);
    if (!u) { setError('No account found with that email.'); return; }
    setUser(u);
    onSessionChange(u);
    setShowLogin(false);
    setEmail('');
    setError('');
  }

  function handleLogout() {
    logout();
    setUser(null);
    onSessionChange(null);
  }

  if (user) {
    return (
      <div style={{ padding: '8px 12px', borderTop: '1px solid #1f2937', fontSize: 12 }}>
        <div style={{ color: '#9ca3af', marginBottom: 4 }}>Logged in as</div>
        <div style={{ color: '#e0e0e0', fontWeight: 600, marginBottom: 6 }}>{user.name}</div>
        <button
          onClick={handleLogout}
          style={{ fontSize: 11, color: '#6b7280', background: 'none', border: '1px solid #374151', borderRadius: 4, padding: '3px 8px', cursor: 'pointer', width: '100%' }}
        >
          Sign out
        </button>
      </div>
    );
  }

  if (showLogin) {
    return (
      <div style={{ padding: '8px 12px', borderTop: '1px solid #1f2937' }}>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <input
            type="email"
            placeholder="your@email.com"
            value={email}
            onChange={e => { setEmail(e.target.value); setError(''); }}
            autoFocus
            style={{ padding: '6px 8px', borderRadius: 5, border: '1px solid #374151', background: '#1f2937', color: '#e0e0e0', fontSize: 12, outline: 'none' }}
          />
          {error && <div style={{ fontSize: 11, color: '#f87171' }}>{error}</div>}
          <div style={{ display: 'flex', gap: 4 }}>
            <button type="submit" style={{ flex: 1, padding: '5px', borderRadius: 5, border: 'none', background: '#2563eb', color: '#fff', fontSize: 11, cursor: 'pointer' }}>
              Sign in
            </button>
            <button type="button" onClick={() => setShowLogin(false)} style={{ padding: '5px 8px', borderRadius: 5, border: '1px solid #374151', background: 'none', color: '#9ca3af', fontSize: 11, cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div style={{ padding: '8px 12px', borderTop: '1px solid #1f2937' }}>
      <button
        onClick={() => setShowLogin(true)}
        style={{ width: '100%', padding: '6px', borderRadius: 5, border: '1px solid #374151', background: 'none', color: '#9ca3af', fontSize: 12, cursor: 'pointer', textAlign: 'left' }}
      >
        🔑 Sign in
      </button>
    </div>
  );
}
