import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const prompt = formData.get('prompt') as string;
    const imageFile = formData.get('image') as File | null;

    if (!prompt) return NextResponse.json({ error: 'No prompt provided' }, { status: 400 });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'OPENAI_API_KEY not configured' }, { status: 500 });

    // If an image is provided, use the edits endpoint (gpt-image-1)
    if (imageFile) {
      const body = new FormData();
      body.append('model', 'gpt-image-1');
      body.append('image[]', imageFile, imageFile.name);
      body.append('prompt', prompt);
      body.append('n', '1');
      body.append('size', '1024x1024');

      const res = await fetch('https://api.openai.com/v1/images/edits', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body,
      });

      if (!res.ok) {
        const err = await res.text();
        return NextResponse.json({ error: err }, { status: res.status });
      }

      const data = await res.json();
      // gpt-image-1 returns base64 by default
      const b64 = data.data?.[0]?.b64_json;
      const imageUrl = b64 ? `data:image/png;base64,${b64}` : data.data?.[0]?.url ?? '';
      return NextResponse.json({ imageUrl });
    }

    // No image — pure generation with dall-e-3
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt,
        n: 1,
        size: '1024x1024',
        response_format: 'url',
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ error: err }, { status: res.status });
    }

    const data = await res.json();
    const imageUrl = data.data?.[0]?.url ?? '';
    return NextResponse.json({ imageUrl });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
