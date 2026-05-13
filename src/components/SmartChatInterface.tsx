'use client';

import React, { useEffect, useRef, useState } from 'react';
import { analyzePrompt } from '../lib/trust-engine/engine';
import { routeModel, ModelOption } from '../lib/auto-router';
import { runConsentCheck, type ConsentCheckResult } from '../lib/consent-engine/consentEngine';
import { createConsentRequest } from '../lib/consent-engine/consentRequests';
import { getSessionUser } from '../lib/consent-engine/session';
import type { RegisteredUser } from '../lib/consent-engine/userStore';
import { runStyleAttribution, logStyleUsage } from '../lib/style-attribution/styleAttribution';
import type { Message } from '../types/chat';
import type { Conversation } from '../types/conversation';
import { Sidebar } from './Sidebar';
import MessageList from './MessageList';
import { InputArea } from './InputArea';
import { ModelPanel } from './ModelPanel';

const IMAGE_GENERATION_KEYWORDS = [
  'generate image', 'create image', 'draw', 'paint', 'illustrate',
  'make an image', 'make a picture', 'generate a photo', 'create a photo',
  'show me a picture', 'visualize',
];

const IMAGE_EDIT_KEYWORDS = [
  'add a', 'add the', 'put a', 'put the', 'place a', 'place the',
  'edit', 'enhance', 'improve', 'adjust', 'retouch', 'sharpen', 'color grade',
  'modify', 'change', 'replace', 'remove', 'swap', 'transform',
  'make them', 'make her', 'make him', 'make a', 'make it', 'make the',
  'attach a', 'attach the', 'overlay', 'apply',
  'lighting', 'background', 'filter', 'style', 'cinematic',
];

function isImageRequest(prompt: string, hasImage: boolean): boolean {
  const lower = prompt.toLowerCase();
  if (IMAGE_GENERATION_KEYWORDS.some(kw => lower.includes(kw))) return true;
  // Edit keywords only count as image requests when an image is attached
  if (hasImage && IMAGE_EDIT_KEYWORDS.some(kw => lower.includes(kw))) return true;
  return false;
}

const DEBOUNCE_MS = 150;



function greeting(): Message {
  return { id: 0, role: 'assistant', content: 'Hello! I\'m your privacy-aware AI assistant. Your messages are scanned for sensitive data before being sent. How can I help you today?' };
}

function newConversation(): Conversation {
  return { id: crypto.randomUUID(), title: 'New chat', messages: [greeting()], createdAt: Date.now() };
}

export function SmartChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>(() => [newConversation()]);
  const [activeId, setActiveId] = useState<string>(() => conversations[0].id);
  const [prompt, setPrompt] = useState('');
  const [selectedModel, setSelectedModel] = useState<ModelOption>('Auto');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [isLoading, setIsLoading] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<HTMLImageElement | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [consentResult, setConsentResult] = useState<ConsentCheckResult | null>(null);
  const [consentRequestSent, setConsentRequestSent] = useState(false);
  const [pendingImageSend, setPendingImageSend] = useState<(() => void) | null>(null);
  const [sessionUser, setSessionUser] = useState<RegisteredUser | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestRawText = useRef('');
  const nextId = useRef(1);

  const activeConv = conversations.find(c => c.id === activeId) ?? conversations[0];
  const result = analyzePrompt(prompt);

  // ── helpers ──────────────────────────────────────────────────────────────

  function updateConv(id: string, updater: (c: Conversation) => Conversation) {
    setConversations(prev => prev.map(c => c.id === id ? updater(c) : c));
  }

  function appendMessage(convId: string, msg: Message) {
    updateConv(convId, c => ({ ...c, messages: [...c.messages, msg] }));
  }

  function updateLastMessage(convId: string, content: string) {
    updateConv(convId, c => {
      const msgs = [...c.messages];
      msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content };
      return { ...c, messages: msgs };
    });
  }

  // ── input handling ────────────────────────────────────────────────────────

  function handleChange(text: string) {
    latestRawText.current = text;
    setPrompt(text);
    if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      const raw = latestRawText.current;
      const r = analyzePrompt(raw);
      setPrompt(r.cleanPrompt);
    }, DEBOUNCE_MS);
  }

  // ── send ──────────────────────────────────────────────────────────────────

  async function executeImageGeneration(
    rawPrompt: string,
    file: File | null,
    _imgEl: HTMLImageElement | null
  ) {
    const cleanText = analyzePrompt(rawPrompt).cleanPrompt;
    const convId = activeId;
    const styleResult = runStyleAttribution(rawPrompt);
    styleResult.matchedCreators.forEach(c => logStyleUsage(c.creator_id, rawPrompt));

    const userMsg: Message = { id: nextId.current++, role: 'user', content: rawPrompt };
    appendMessage(convId, userMsg);
    updateConv(convId, c => ({
      ...c,
      title: c.title === 'New chat' ? rawPrompt.slice(0, 40) + (rawPrompt.length > 40 ? '…' : '') : c.title,
    }));
    setPrompt('');
    setIsLoading(true);

    const assistantId = nextId.current++;
    const placeholder: Message = { id: assistantId, role: 'assistant', content: '🎨 Generating image…', resolvedModel: 'DALL-E 3' };
    appendMessage(convId, placeholder);

    try {
      const body = new FormData();
      body.append('prompt', cleanText);
      if (file) body.append('image', file, file.name);
      const res = await fetch('/api/image', { method: 'POST', body });
      const data = await res.json();
      if (!res.ok || data.error) {
        updateLastMessage(convId, `Image error: ${data.error ?? 'Unknown error'}`);
      } else {
        updateConv(convId, c => {
          const msgs = [...c.messages];
          msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content: '', imageUrl: data.imageUrl, styleAttribution: styleResult };
          return { ...c, messages: msgs };
        });
      }
    } catch (e) {
      updateLastMessage(convId, `Network error: ${String(e)}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSend() {
    if (prompt.trim() === '' || isLoading) return;

    // ── Consent check ──────────────────────────────────────────────────────
    setConsentResult(null);
    setConsentRequestSent(false);
    setPendingImageSend(null);
    const consent = await runConsentCheck(prompt, uploadedImage);
    setConsentResult(consent);

    if (consent.decision === 'block') return;

    // For warn on image requests, store the send action so "Proceed anyway" can trigger it
    if (consent.decision === 'warn' && isImageRequest(prompt, !!uploadedFile)) {
      const capturedPrompt = prompt;
      const capturedFile = uploadedFile;
      const capturedImage = uploadedImage;
      setPendingImageSend(() => () => executeImageGeneration(capturedPrompt, capturedFile, capturedImage));
      return; // wait for user to proceed
    }

    const cleanResult = analyzePrompt(prompt);
    const cleanText = cleanResult.cleanPrompt;
    const resolvedModel = selectedModel === 'Auto' ? routeModel(prompt) : selectedModel;
    const convId = activeId;

    // User bubble
    const userMsg: Message = { id: nextId.current++, role: 'user', content: prompt };
    appendMessage(convId, userMsg);

    updateConv(convId, c => ({
      ...c,
      title: c.title === 'New chat' ? prompt.slice(0, 40) + (prompt.length > 40 ? '…' : '') : c.title,
    }));

    setPrompt('');
    setIsLoading(true);

    const assistantId = nextId.current++;

    // ── Style attribution ─────────────────────────────────────────────────
    const styleResult = runStyleAttribution(prompt);
    styleResult.matchedCreators.forEach(c => logStyleUsage(c.creator_id, prompt));

    // ── Image generation branch ───────────────────────────────────────────
    if (isImageRequest(prompt, !!uploadedFile)) {
      await executeImageGeneration(prompt, uploadedFile, uploadedImage);
      return;
    }

    // ── Text generation branch ────────────────────────────────────────────
    const placeholder: Message = { id: assistantId, role: 'assistant', content: '…', resolvedModel };
    appendMessage(convId, placeholder);

    try {
      const history = activeConv.messages
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .filter(m => m.content !== '…')
        .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));

      history.push({ role: 'user', content: cleanText });

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history, model: resolvedModel }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        updateLastMessage(convId, `Error: ${data.error ?? 'Unknown error'}`);
      } else {
        updateConv(convId, c => {
          const msgs = [...c.messages];
          msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content: data.content, styleAttribution: styleResult };
          return { ...c, messages: msgs };
        });
      }
    } catch (e) {
      updateLastMessage(convId, `Network error: ${String(e)}`);
    } finally {
      setIsLoading(false);
    }
  }

  // ── copy ──────────────────────────────────────────────────────────────────

  async function handleCopy() {
    const clean = analyzePrompt(prompt).cleanPrompt;
    try {
      await navigator.clipboard.writeText(clean);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
    setTimeout(() => setCopyStatus('idle'), 2000);
  }

  // ── conversation management ───────────────────────────────────────────────

  function handleNew() {
    const conv = newConversation();
    setConversations(prev => [conv, ...prev]);
    setActiveId(conv.id);
    setPrompt('');
  }

  function handleSelect(id: string) {
    setActiveId(id);
    setPrompt('');
  }

  useEffect(() => {
    return () => { if (debounceTimer.current !== null) clearTimeout(debounceTimer.current); };
  }, []);

  // ── image upload ──────────────────────────────────────────────────────────

  function handleImageUpload(file: File | null) {
    if (!file) { setUploadedImage(null); setUploadedFile(null); setConsentResult(null); return; }
    setUploadedFile(file);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setUploadedImage(img);
    img.src = url;
  }

  // ── consent banner ────────────────────────────────────────────────────────

  function ConsentBanner() {
    if (!consentResult || consentResult.decision === 'allow') return null;
    const isBlock = consentResult.decision === 'block';
    const hasMatchedUsers = consentResult.matchedUsers.length > 0;

    function handleRequestConsent() {
      if (!consentResult) return;
      const requester = sessionUser ?? getSessionUser();
      consentResult.matchedUsers.forEach(user_id => {
        createConsentRequest(
          user_id,
          prompt,
          requester ? requester.name : 'AI Chat System',
          requester ? requester.user_id : undefined
        );
      });
      setConsentRequestSent(true);
    }

    return (
      <div style={{
        margin: '0 1rem 0.5rem',
        padding: '10px 14px',
        borderRadius: 8,
        background: isBlock ? '#2d0a0a' : '#2d1f00',
        border: `1px solid ${isBlock ? '#7f1d1d' : '#78350f'}`,
        color: isBlock ? '#fca5a5' : '#fcd34d',
        fontSize: 13,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 8,
      }}>
        <span style={{ fontSize: 16 }}>{isBlock ? '🚫' : '⚠️'}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, marginBottom: 2 }}>
            {isBlock
              ? "🚫 This request involves potential non-consensual or manipulative use of a person's likeness and is not allowed."
              : '⚠️ This image may include individuals whose consent is not verified. Ensure you have permission before proceeding.'}
          </div>
          {consentResult.reason && (
            <div style={{ opacity: 0.8, fontSize: 12, marginBottom: 6 }}>Reason: {consentResult.reason}</div>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {isBlock && hasMatchedUsers && !consentRequestSent && (
              <button
                onClick={handleRequestConsent}
                style={{ fontSize: 12, background: '#7f1d1d', border: '1px solid #fca5a5', color: '#fca5a5', borderRadius: 4, padding: '3px 10px', cursor: 'pointer' }}
              >
                📨 Request consent from user
              </button>
            )}
            {consentRequestSent && (
              <span style={{ fontSize: 12, color: '#86efac' }}>✓ Consent request sent — check Consent Profiles to respond</span>
            )}
          {!isBlock && (
            <button
              onClick={() => {
                if (pendingImageSend) {
                  setConsentResult(null);
                  setPendingImageSend(null);
                  pendingImageSend();
                } else {
                  setConsentResult(null);
                }
              }}
              style={{ fontSize: 12, background: 'none', border: '1px solid #78350f', color: '#fcd34d', borderRadius: 4, padding: '2px 8px', cursor: 'pointer' }}
            >
              Proceed anyway
            </button>
          )}
          </div>
        </div>
      </div>
    );
  }

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', fontFamily: 'system-ui, sans-serif', background: '#0f172a' }}>
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={handleSelect}
        onNew={handleNew}
        onSessionChange={setSessionUser}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#111827', overflow: 'hidden' }}>
        {/* Model badge */}
        <div style={{ padding: '0.6rem 1rem', borderBottom: '1px solid #1f2937', fontSize: '0.75rem', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>Model:</span>
          <span style={{ color: '#60a5fa', fontWeight: 600 }}>
            {selectedModel === 'Auto' ? `Auto → ${routeModel(prompt || 'hello')}` : selectedModel}
          </span>
          {isLoading && <span style={{ marginLeft: 'auto', color: '#f59e0b' }}>● Thinking…</span>}
        </div>

        <MessageList messages={activeConv.messages} />

        <ConsentBanner />

        {/* Image upload for consent checking */}
        <div style={{ padding: '0 1rem 0.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ fontSize: 12, color: '#6b7280', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>🖼</span>
            <span>{uploadedImage ? 'Image attached' : 'Attach image for consent check'}</span>
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={e => handleImageUpload(e.target.files?.[0] ?? null)}
            />
          </label>
          {uploadedImage && (
            <button
              onClick={() => handleImageUpload(null)}
              style={{ fontSize: 11, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              ✕ remove
            </button>
          )}
        </div>

        <InputArea
          prompt={prompt}
          findings={result.findings}
          selectedModel={selectedModel}
          copyStatus={copyStatus}
          onChange={handleChange}
          onModelChange={setSelectedModel}
          onSend={handleSend}
          onCopy={handleCopy}
        />
      </div>

      <ModelPanel />
    </div>
  );
}

export default SmartChatInterface;
