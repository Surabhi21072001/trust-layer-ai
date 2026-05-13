import { NextRequest, NextResponse } from 'next/server';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ChatRequestBody {
  messages: ChatMessage[];
  model: string;
}

const OPENAI_MODELS = ['GPT-4o', 'GPT-4o-mini'];
const GROQ_MODELS   = ['Grok-2', 'Gemini 1.5 Pro', 'Claude 3.5 Sonnet'];

// Map our ModelOption labels to actual API model IDs
const MODEL_ID: Record<string, string> = {
  'GPT-4o':            'gpt-4o',
  'GPT-4o-mini':       'gpt-4o-mini',
  'Grok-2':            'llama-3.3-70b-versatile',
  'Gemini 1.5 Pro':    'llama-3.3-70b-versatile',
  'Claude 3.5 Sonnet': 'llama-3.3-70b-versatile',
  'Auto':              'gpt-4o',
};

export async function POST(req: NextRequest) {
  try {
    const body: ChatRequestBody = await req.json();
    const { messages, model } = body;

    if (!messages?.length) {
      return NextResponse.json({ error: 'No messages provided' }, { status: 400 });
    }

    const useGroq = GROQ_MODELS.includes(model);
    const modelId = MODEL_ID[model] ?? 'gpt-4o';

    if (useGroq) {
      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) return NextResponse.json({ error: 'GROQ_API_KEY not configured' }, { status: 500 });

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: modelId, messages, max_tokens: 1024 }),
      });

      if (!res.ok) {
        const err = await res.text();
        return NextResponse.json({ error: err }, { status: res.status });
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content ?? '';
      return NextResponse.json({ content, model: modelId });

    } else {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) return NextResponse.json({ error: 'OPENAI_API_KEY not configured' }, { status: 500 });

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: modelId, messages, max_tokens: 1024 }),
      });

      if (!res.ok) {
        const err = await res.text();
        return NextResponse.json({ error: err }, { status: res.status });
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content ?? '';
      return NextResponse.json({ content, model: modelId });
    }

  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
