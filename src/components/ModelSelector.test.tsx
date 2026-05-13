import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { ModelSelector } from './ModelSelector';
import type { ModelOption } from '../lib/auto-router';

let container: HTMLDivElement;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
});

afterEach(() => {
  document.body.removeChild(container);
});

function render(ui: React.ReactElement) {
  act(() => {
    createRoot(container).render(ui);
  });
}

describe('ModelSelector', () => {
  it('renders all 5 options', () => {
    render(<ModelSelector value="Auto" onChange={() => {}} />);
    const select = container.querySelector('select')!;
    const options = Array.from(select.options).map((o) => o.value);
    expect(options).toEqual(['Auto', 'GPT-4o', 'Gemini 1.5 Pro', 'Grok-2', 'Claude 3.5 Sonnet']);
  });

  it('displays the currently selected model', () => {
    render(<ModelSelector value="Grok-2" onChange={() => {}} />);
    const select = container.querySelector('select') as HTMLSelectElement;
    expect(select.value).toBe('Grok-2');
  });

  it('fires onChange with the correct value when a new option is selected', () => {
    const handleChange = vi.fn();
    render(<ModelSelector value="Auto" onChange={handleChange} />);
    const select = container.querySelector('select') as HTMLSelectElement;

    act(() => {
      select.value = 'Claude 3.5 Sonnet';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(handleChange).toHaveBeenCalledOnce();
    expect(handleChange).toHaveBeenCalledWith('Claude 3.5 Sonnet' as ModelOption);
  });

  it('fires onChange with GPT-4o when GPT-4o is selected', () => {
    const handleChange = vi.fn();
    render(<ModelSelector value="Auto" onChange={handleChange} />);
    const select = container.querySelector('select') as HTMLSelectElement;

    act(() => {
      select.value = 'GPT-4o';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(handleChange).toHaveBeenCalledWith('GPT-4o' as ModelOption);
  });

  it('fires onChange with Gemini 1.5 Pro when Gemini is selected', () => {
    const handleChange = vi.fn();
    render(<ModelSelector value="Auto" onChange={handleChange} />);
    const select = container.querySelector('select') as HTMLSelectElement;

    act(() => {
      select.value = 'Gemini 1.5 Pro';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(handleChange).toHaveBeenCalledWith('Gemini 1.5 Pro' as ModelOption);
  });
});
