'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAllUsers, updateUser, deleteUser, type RegisteredUser, type ConsentMode } from '@/lib/consent-engine/userStore';
import { getRequestsForUser, resolveRequest, type ConsentRequest } from '@/lib/consent-engine/consentRequests';

const CONSENT_LABELS: Record<ConsentMode, string> = {
  allow_all: 'Allow All',
  restricted: 'Restricted Use',
  strict: 'Strict Protection',
};

const CONSENT_DESCRIPTIONS: Record<ConsentMode, string> = {
  allow_all: 'Your face may be used freely across AI systems.',
  restricted: 'Your face may only be used in approved contexts.',
  strict: 'Strict Protection prevents any AI manipulation of your face.',
};

const SESSION_KEY = 'consent_profile_session';

export default function ProfilePage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<RegisteredUser | null>(null);
  const [requests, setRequests] = useState<ConsentRequest[]>([]);
  const [emailInput, setEmailInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<{ name: string; email: string; consent_mode: ConsentMode }>({ name: '', email: '', consent_mode: 'strict' });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    document.body.style.overflow = 'auto';
    // Restore session
    const sessionId = sessionStorage.getItem(SESSION_KEY);
    if (sessionId) {
      const user = getAllUsers().find(u => u.user_id === sessionId);
      if (user) {
        setCurrentUser(user);
        setRequests(getRequestsForUser(user.user_id));
      }
    }
    return () => { document.body.style.overflow = 'hidden'; };
  }, []);

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const user = getAllUsers().find(u => u.email.toLowerCase() === emailInput.trim().toLowerCase());
    if (!user) {
      setLoginError('No registered identity found with that email.');
      return;
    }
    sessionStorage.setItem(SESSION_KEY, user.user_id);
    setCurrentUser(user);
    setRequests(getRequestsForUser(user.user_id));
    setLoginError('');
  }

  function handleLogout() {
    sessionStorage.removeItem(SESSION_KEY);
    setCurrentUser(null);
    setEmailInput('');
  }

  function startEdit() {
    if (!currentUser) return;
    setForm({ name: currentUser.name, email: currentUser.email, consent_mode: currentUser.consent_mode });
    setEditing(true);
    setSaved(false);
  }

  function handleSave() {
    if (!currentUser) return;
    updateUser(currentUser.user_id, form);
    const updated = getAllUsers().find(u => u.user_id === currentUser.user_id)!;
    setCurrentUser(updated);
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  function handleDelete() {
    if (!currentUser) return;
    if (!confirm('Remove your identity from the Consent Engine? This cannot be undone.')) return;
    deleteUser(currentUser.user_id);
    handleLogout();
  }

  function handleResolve(request_id: string, status: 'approved' | 'denied') {
    resolveRequest(request_id, status);
    if (currentUser) setRequests(getRequestsForUser(currentUser.user_id));
  }

  // ── Login gate ────────────────────────────────────────────────────────────
  if (!currentUser) {
    return (
      <main style={{ minHeight: '100vh', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ background: '#fff', borderRadius: 12, padding: '36px 32px', maxWidth: 400, width: '100%', boxShadow: '0 2px 16px rgba(0,0,0,0.10)' }}>
          <div style={{ fontSize: 32, textAlign: 'center', marginBottom: 8 }}>🪪</div>
          <h1 style={{ fontSize: 20, fontWeight: 700, textAlign: 'center', margin: '0 0 6px', color: '#111' }}>Consent Profile</h1>
          <p style={{ fontSize: 13, color: '#666', textAlign: 'center', margin: '0 0 24px' }}>Enter your registered email to access your profile.</p>
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              type="email"
              placeholder="your@email.com"
              value={emailInput}
              onChange={e => { setEmailInput(e.target.value); setLoginError(''); }}
              style={{ padding: '10px 12px', borderRadius: 7, border: '1px solid #ddd', fontSize: 14, outline: 'none' }}
              autoFocus
            />
            {loginError && <div style={{ fontSize: 12, color: '#dc2626', background: '#fff0f0', padding: '6px 10px', borderRadius: 6 }}>{loginError}</div>}
            <button type="submit" style={{ padding: '10px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
              Access My Profile
            </button>
          </form>
          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <a href="/" style={{ fontSize: 12, color: '#6b7280', textDecoration: 'none' }}>← Back to chat</a>
            {' · '}
            <a href="/register" style={{ fontSize: 12, color: '#2563eb', textDecoration: 'none' }}>Register identity</a>
          </div>
        </div>
      </main>
    );
  }

  // ── Authenticated profile view ────────────────────────────────────────────
  const pendingCount = requests.filter(r => r.status === 'pending').length;

  return (
    <main style={{ minHeight: '100vh', background: '#f3f4f6', padding: '24px 16px', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ maxWidth: 560, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button onClick={() => router.push('/')} style={styles.backBtn}>← Chat</button>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#111' }}>My Consent Profile</h1>
          </div>
          <button onClick={handleLogout} style={{ fontSize: 12, color: '#6b7280', background: 'none', border: '1px solid #ddd', borderRadius: 6, padding: '5px 12px', cursor: 'pointer' }}>
            Sign out
          </button>
        </div>

        {/* Consent Requests Inbox */}
        {requests.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: '#111', margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 8 }}>
              📨 Consent Requests
              {pendingCount > 0 && (
                <span style={{ background: '#ef4444', color: '#fff', borderRadius: 20, fontSize: 11, padding: '1px 8px' }}>
                  {pendingCount} pending
                </span>
              )}
            </h2>
            {requests.map(req => (
              <div key={req.request_id} style={{ ...styles.card, borderLeft: `3px solid ${req.status === 'pending' ? '#f59e0b' : req.status === 'approved' ? '#22c55e' : '#ef4444'}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#111', marginBottom: 3 }}>
                      Requested by: <span style={{ color: '#2563eb' }}>{req.requester}</span>
                    </div>
                    <div style={{ fontSize: 13, color: '#444', marginBottom: 4 }}>
                      Action: "{req.action}"
                    </div>
                    <div style={{ fontSize: 11, color: '#888' }}>
                      {new Date(req.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {req.status === 'pending' ? (
                      <>
                        <button style={{ ...styles.approveBtn }} onClick={() => handleResolve(req.request_id, 'approved')}>✓ Approve</button>
                        <button style={{ ...styles.denyBtn }} onClick={() => handleResolve(req.request_id, 'denied')}>✕ Deny</button>
                      </>
                    ) : (
                      <span style={{ fontSize: 12, fontWeight: 600, color: req.status === 'approved' ? '#16a34a' : '#dc2626' }}>
                        {req.status === 'approved' ? '✓ Approved' : '✕ Denied'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Profile card */}
        <div style={styles.card}>
          {editing ? (
            <>
              <div style={styles.fieldLabel}>Full Name</div>
              <input style={styles.input} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              <div style={styles.fieldLabel}>Email</div>
              <input style={styles.input} value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              <div style={styles.fieldLabel}>Consent Mode</div>
              <select style={styles.input} value={form.consent_mode} onChange={e => setForm(f => ({ ...f, consent_mode: e.target.value as ConsentMode }))}>
                {(Object.keys(CONSENT_LABELS) as ConsentMode[]).map(m => (
                  <option key={m} value={m}>{CONSENT_LABELS[m]}</option>
                ))}
              </select>
              <p style={styles.consentDesc}>{CONSENT_DESCRIPTIONS[form.consent_mode]}</p>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <button style={styles.primaryBtn} onClick={handleSave}>Save changes</button>
                <button style={styles.secondaryBtn} onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 17, color: '#111' }}>{currentUser.name}</div>
                  <div style={{ fontSize: 13, color: '#666', marginTop: 2 }}>{currentUser.email}</div>
                  <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={styles.badge}>{CONSENT_LABELS[currentUser.consent_mode]}</span>
                  </div>
                  <p style={{ ...styles.consentDesc, marginTop: 6 }}>{CONSENT_DESCRIPTIONS[currentUser.consent_mode]}</p>
                  <div style={{ fontSize: 11, color: '#aaa', marginTop: 8 }}>
                    ID: <code style={{ background: '#f0f0f0', padding: '1px 6px', borderRadius: 3 }}>{currentUser.user_id}</code>
                    {' · '}Registered {new Date(currentUser.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <button style={styles.editBtn} onClick={startEdit}>Edit</button>
                  <button style={styles.deleteBtn} onClick={handleDelete}>Remove</button>
                </div>
              </div>
              {saved && <div style={{ marginTop: 10, fontSize: 13, color: '#16a34a' }}>✓ Changes saved</div>}
            </>
          )}
        </div>

      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: { background: '#fff', borderRadius: 10, padding: '18px 20px', marginBottom: 14, boxShadow: '0 1px 6px rgba(0,0,0,0.08)' },
  fieldLabel: { fontSize: 12, fontWeight: 600, color: '#555', marginTop: 10, marginBottom: 3 },
  input: { width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #ddd', fontSize: 14, boxSizing: 'border-box', background: '#fafafa' },
  consentDesc: { fontSize: 12, color: '#888', margin: '3px 0 0' },
  badge: { fontSize: 12, background: '#eff6ff', color: '#1d4ed8', padding: '2px 10px', borderRadius: 20, fontWeight: 600 },
  primaryBtn: { padding: '8px 18px', borderRadius: 7, border: 'none', background: '#2563eb', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  secondaryBtn: { padding: '8px 18px', borderRadius: 7, border: '1px solid #ddd', background: '#fff', color: '#333', fontSize: 13, cursor: 'pointer' },
  editBtn: { padding: '5px 14px', borderRadius: 6, border: '1px solid #ddd', background: '#fff', fontSize: 12, cursor: 'pointer', color: '#333' },
  deleteBtn: { padding: '5px 14px', borderRadius: 6, border: '1px solid #fecaca', background: '#fff', fontSize: 12, cursor: 'pointer', color: '#dc2626' },
  approveBtn: { padding: '4px 12px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontSize: 12, cursor: 'pointer', fontWeight: 600 },
  denyBtn: { padding: '4px 12px', borderRadius: 6, border: '1px solid #fecaca', background: '#fff', color: '#dc2626', fontSize: 12, cursor: 'pointer' },
  backBtn: { padding: '6px 12px', borderRadius: 6, border: '1px solid #ddd', background: '#fff', fontSize: 13, cursor: 'pointer', color: '#555' },
};
