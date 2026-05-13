import { routeModel, MODEL_URLS, ModelOption } from './auto-router';

describe('routeModel', () => {
  // Coding keywords → GPT-4o
  it('routes a prompt with "function" to GPT-4o', () => {
    expect(routeModel('write a function to sort an array')).toBe('GPT-4o');
  });
  it('routes a prompt with "typescript" to GPT-4o', () => {
    expect(routeModel('how do I use generics in typescript')).toBe('GPT-4o');
  });
  it('routes a prompt with "bug" to GPT-4o', () => {
    expect(routeModel('there is a bug in my code')).toBe('GPT-4o');
  });

  // News keywords → Grok-2
  it('routes a prompt with "news" to Grok-2', () => {
    expect(routeModel('what is the latest news today')).toBe('Grok-2');
  });
  it('routes a prompt with "trending" to Grok-2', () => {
    expect(routeModel('what is trending on social media')).toBe('Grok-2');
  });
  it('routes a prompt with "stock" to Grok-2', () => {
    expect(routeModel('what is the stock price of Apple')).toBe('Grok-2');
  });

  // Long-doc keywords → Claude 3.5 Sonnet
  it('routes a prompt with "summarize" to Claude 3.5 Sonnet', () => {
    expect(routeModel('please summarize this document')).toBe('Claude 3.5 Sonnet');
  });
  it('routes a prompt with "legal" to Claude 3.5 Sonnet', () => {
    expect(routeModel('review this legal contract')).toBe('Claude 3.5 Sonnet');
  });
  it('routes a prompt with "ethics" to Claude 3.5 Sonnet', () => {
    expect(routeModel('discuss the ethics of AI')).toBe('Claude 3.5 Sonnet');
  });

  // Multimodal keywords → Gemini 1.5 Pro
  it('routes a prompt with "image" to Gemini 1.5 Pro', () => {
    expect(routeModel('describe this image')).toBe('Gemini 1.5 Pro');
  });
  it('routes a prompt with "youtube" to Gemini 1.5 Pro', () => {
    expect(routeModel('find me a youtube video about cooking')).toBe('Gemini 1.5 Pro');
  });
  it('routes a prompt with "google" to Gemini 1.5 Pro', () => {
    expect(routeModel('search google for recipes')).toBe('Gemini 1.5 Pro');
  });

  // Default → GPT-4o
  it('routes an unmatched prompt to GPT-4o by default', () => {
    expect(routeModel('hello, how are you?')).toBe('GPT-4o');
  });
  it('routes an empty string to GPT-4o by default', () => {
    expect(routeModel('')).toBe('GPT-4o');
  });

  // Priority: coding beats news
  it('prefers GPT-4o over Grok-2 when both coding and news keywords are present', () => {
    expect(routeModel('latest news about python bugs')).toBe('GPT-4o');
  });

  // Priority: news beats long-doc
  it('prefers Grok-2 over Claude when both news and long-doc keywords are present', () => {
    expect(routeModel('summarize the latest news')).toBe('Grok-2');
  });

  // Case-insensitivity
  it('matches keywords case-insensitively', () => {
    expect(routeModel('Write a CLASS in Java')).toBe('GPT-4o');
    expect(routeModel('LATEST BREAKING NEWS')).toBe('Grok-2');
  });
});

describe('MODEL_URLS', () => {
  it('contains all four concrete models', () => {
    const models: Exclude<ModelOption, 'Auto'>[] = ['GPT-4o', 'Gemini 1.5 Pro', 'Grok-2', 'Claude 3.5 Sonnet'];
    models.forEach(m => expect(MODEL_URLS[m]).toBeDefined());
  });

  it('all URLs end with ?q=', () => {
    Object.values(MODEL_URLS).forEach(url => {
      expect(url).toMatch(/\?q=$/);
    });
  });

  it('has correct URLs', () => {
    expect(MODEL_URLS['GPT-4o']).toBe('https://chat.openai.com/?q=');
    expect(MODEL_URLS['Gemini 1.5 Pro']).toBe('https://gemini.google.com/app?q=');
    expect(MODEL_URLS['Grok-2']).toBe('https://grok.x.ai/?q=');
    expect(MODEL_URLS['Claude 3.5 Sonnet']).toBe('https://claude.ai/new?q=');
  });
});
