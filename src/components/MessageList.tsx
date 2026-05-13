import React, { useEffect, useRef, useState } from 'react';
import { Message } from '../types/chat';
import MessageBubble from './MessageBubble';
import TrustAnalysisPanel from './TrustAnalysisPanel';
import { analyzeOutput } from '../lib/output-trust-engine';
import type { OutputTrustResult } from '../lib/output-trust-engine/types';

interface MessageListProps {
  messages: Message[];
}

export default function MessageList({ messages }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [activeResult, setActiveResult] = useState<OutputTrustResult | null>(null);
  const [activeMessageId, setActiveMessageId] = useState<number | null>(null);
  const [activePrompt, setActivePrompt] = useState<string>('');
  const [activeResponse, setActiveResponse] = useState<string>('');

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleTrustAnalysis(messageId: number, content: string) {
    try {
      const result = analyzeOutput(content);
      setActiveResult(result);
      setActiveMessageId(messageId);
      setActiveResponse(content);
      // Find the user message that preceded this assistant message
      const msgIndex = messages.findIndex((m) => m.id === messageId);
      const precedingUser = msgIndex > 0
        ? messages.slice(0, msgIndex).reverse().find((m) => m.role === 'user')
        : null;
      setActivePrompt(precedingUser?.content ?? '');
    } catch {
      setActiveResult(null);
      setActiveMessageId(null);
      setActivePrompt('');
      setActiveResponse('');
    }
  }

  function handleClose() {
    setActiveResult(null);
    setActiveMessageId(null);
    setActivePrompt('');
    setActiveResponse('');
  }

  return (
    <div
      style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
      data-testid="message-list"
    >
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          onTrustAnalysis={
            message.role === 'assistant'
              ? () => handleTrustAnalysis(message.id, message.content)
              : undefined
          }
        />
      ))}
      <div ref={bottomRef} />

      {activeResult !== null && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            width: '360px',
            height: '100%',
            background: '#fff',
            boxShadow: '-4px 0 16px rgba(0,0,0,0.15)',
            zIndex: 100,
            overflowY: 'auto',
          }}
          data-testid="trust-analysis-panel-container"
        >
          <TrustAnalysisPanel
            result={activeResult}
            onClose={handleClose}
            promptText={activePrompt}
            responseText={activeResponse}
          />
        </div>
      )}
    </div>
  );
}
