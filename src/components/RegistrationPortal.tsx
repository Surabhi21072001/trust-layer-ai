'use client';

import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { registerUser, type ConsentMode } from '@/lib/consent-engine/userStore';
import { extractFaceEmbedding } from '@/lib/consent-engine/faceEmbedding';

type Status =
  | { type: 'idle' }
  | { type: 'processing' }
  | { type: 'success'; user_id: string; consent_mode: ConsentMode }
  | { type: 'error'; message: string };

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

function generateId(): string {
  return 'usr_' + Math.random().toString(36).slice(2, 10);
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function RegistrationPortal() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [consentMode, setConsentMode] = useState<ConsentMode>('strict');
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ type: 'idle' });
  const [notifications, setNotifications] = useState(false);

  const imgRef = useRef<HTMLImageElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    setStatus({ type: 'idle' });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) return setStatus({ type: 'error', message: 'Name is required.' });
    if (!validateEmail(email)) return setStatus({ type: 'error', message: 'Enter a valid email address.' });
    if (!preview || !imgRef.current) return setStatus({ type: 'error', message: 'Please upload a face image.' });

    setStatus({ type: 'processing' });

    // Ensure the image is fully decoded before passing to face-api
    try { await imgRef.current.decode(); } catch { /* already loaded */ }

    const result = await extractFaceEmbedding(imgRef.current);

    if (!result.ok) {
      const messages = {
        no_face: 'No face detected. Please upload a clear image.',
        multiple_faces: 'Multiple faces detected. Upload a single-person image.',
        embedding_failed: 'Could not process the image. Please try again.',
      };
      return setStatus({ type: 'error', message: messages[result.error] });
    }

    const user_id = generateId();
    registerUser({
      user_id,
      name: name.trim(),
      email: email.trim(),
      face_embedding: result.embedding,
      consent_mode: consentMode,
      created_at: Date.now(),
    });

    setStatus({ type: 'success', user_id, consent_mode: consentMode });
    setTimeout(() => router.push('/'), 2000);
  };

  if (status.type === 'success') {
    return (
      <div style={styles.card}>
        <div style={styles.successIcon}>✅</div>
        <h2 style={styles.successTitle}>Registration successful.</h2>
        <p style={styles.successSub}>Your identity is now protected.</p>
        <div style={styles.infoBox}>
          <div style={styles.infoRow}><span style={styles.label}>User ID</span><code style={styles.code}>{status.user_id}</code></div>
          <div style={styles.infoRow}><span style={styles.label}>Consent Mode</span><span style={styles.badge}>{CONSENT_LABELS[status.consent_mode]}</span></div>
        </div>
        <button style={styles.resetBtn} onClick={() => {
          setName(''); setEmail(''); setPreview(null);
          setConsentMode('strict'); setStatus({ type: 'idle' });
          if (fileRef.current) fileRef.current.value = '';
        }}>
          Register another
        </button>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <h1 style={styles.title}>Identity Registration</h1>
      <p style={styles.subtitle}>Register your identity with the Consent Engine.</p>

      <form onSubmit={handleSubmit} style={styles.form}>
        <label style={styles.fieldLabel}>Full Name</label>
        <input
          style={styles.input}
          type="text"
          placeholder="Your full name"
          value={name}
          onChange={e => setName(e.target.value)}
          disabled={status.type === 'processing'}
        />

        <label style={styles.fieldLabel}>Email</label>
        <input
          style={styles.input}
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          disabled={status.type === 'processing'}
        />

        <label style={styles.fieldLabel}>Consent Mode</label>
        <select
          style={styles.input}
          value={consentMode}
          onChange={e => setConsentMode(e.target.value as ConsentMode)}
          disabled={status.type === 'processing'}
        >
          {(Object.keys(CONSENT_LABELS) as ConsentMode[]).map(mode => (
            <option key={mode} value={mode}>{CONSENT_LABELS[mode]}</option>
          ))}
        </select>
        <p style={styles.consentDesc}>{CONSENT_DESCRIPTIONS[consentMode]}</p>

        <label style={styles.fieldLabel}>Face Image</label>
        <input
          ref={fileRef}
          style={styles.fileInput}
          type="file"
          accept="image/*"
          onChange={handleFile}
          disabled={status.type === 'processing'}
        />

        {preview && (
          <div style={styles.previewWrap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={preview}
              alt="Face preview"
              crossOrigin="anonymous"
              style={styles.preview}
            />
          </div>
        )}

        <label style={styles.toggleRow}>
          <input
            type="checkbox"
            checked={notifications}
            onChange={e => setNotifications(e.target.checked)}
            style={{ marginRight: 8 }}
          />
          Receive notifications when your face is used (mocked)
        </label>

        {status.type === 'error' && (
          <div style={styles.errorBox}>{status.message}</div>
        )}

        <button
          type="submit"
          style={{ ...styles.submitBtn, opacity: status.type === 'processing' ? 0.6 : 1 }}
          disabled={status.type === 'processing'}
        >
          {status.type === 'processing' ? 'Processing…' : 'Register Identity'}
        </button>
      </form>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    maxWidth: 480,
    margin: '40px auto',
    padding: '32px 28px',
    background: '#fff',
    borderRadius: 12,
    boxShadow: '0 2px 16px rgba(0,0,0,0.10)',
    fontFamily: 'system-ui, sans-serif',
  },
  title: { fontSize: 22, fontWeight: 700, margin: '0 0 4px', color: '#111' },
  subtitle: { fontSize: 14, color: '#666', margin: '0 0 24px' },
  form: { display: 'flex', flexDirection: 'column', gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: 600, color: '#333', marginTop: 10 },
  input: {
    padding: '9px 12px', borderRadius: 7, border: '1px solid #ddd',
    fontSize: 14, outline: 'none', background: '#fafafa',
  },
  fileInput: { fontSize: 13, marginTop: 4 },
  consentDesc: { fontSize: 12, color: '#888', margin: '2px 0 0' },
  previewWrap: { marginTop: 10, textAlign: 'center' },
  preview: { maxHeight: 180, maxWidth: '100%', borderRadius: 8, border: '1px solid #eee' },
  toggleRow: { display: 'flex', alignItems: 'center', fontSize: 13, color: '#555', marginTop: 8, cursor: 'pointer' },
  errorBox: {
    background: '#fff0f0', border: '1px solid #fcc', borderRadius: 7,
    padding: '10px 14px', fontSize: 13, color: '#c00', marginTop: 8,
  },
  submitBtn: {
    marginTop: 16, padding: '11px', borderRadius: 8, border: 'none',
    background: '#2563eb', color: '#fff', fontSize: 15, fontWeight: 600,
    cursor: 'pointer', transition: 'opacity 0.2s',
  },
  successIcon: { fontSize: 40, textAlign: 'center', marginBottom: 8 },
  successTitle: { fontSize: 20, fontWeight: 700, textAlign: 'center', margin: '0 0 4px' },
  successSub: { textAlign: 'center', color: '#555', fontSize: 14, margin: '0 0 20px' },
  infoBox: { background: '#f5f7ff', borderRadius: 8, padding: '14px 16px', marginBottom: 20 },
  infoRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  label: { fontSize: 13, color: '#666' },
  code: { fontSize: 12, background: '#e8ecff', padding: '2px 8px', borderRadius: 4 },
  badge: { fontSize: 12, background: '#dcfce7', color: '#166534', padding: '2px 10px', borderRadius: 20, fontWeight: 600 },
  resetBtn: {
    width: '100%', padding: '10px', borderRadius: 8, border: '1px solid #ddd',
    background: '#fff', fontSize: 14, cursor: 'pointer', color: '#333',
  },
};
