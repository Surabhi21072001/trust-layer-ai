# Design Document: Smart Chat Interface

## Overview

The Smart Chat Interface transforms the existing Prompt Trust Engine app into a full AI chat experience. The redesign reuses the existing `Trust_Engine` (`analyzePrompt`), `PromptInput` (redaction overlay), and `Sidebar` components, and replaces the current `LivePromptTrustEngine` layout with a new `SmartChatInterface` root component. A new `AutoRouter` module handles model selection logic. The `ChatWindow` component is rebuilt to own the full conversation state and action buttons.

The app cannot call real LLM APIs directly (no server-side keys), so "Send" opens the target model's web UI in a new tab with the clean prompt pre-filled via URL query parameters where supported.

---

## Architecture

```mermaid
graph TD
    A[SmartChatInterface] --> B[Sidebar]
    A --> C[ChatPanel]
    C --> D[MessageList]
    C --> E[InputArea]
    E --> F[PromptInput - Redaction Overlay]
    E --> G[ModelSelector]
    E --> H[ActionButtons - Copy / Send]
    A --> I[AutoRouter]
    A --> J[Trust_Engine - analyzePrompt]
```

**Data flow:**
1. User types → `PromptInput` calls `onChange` → `SmartChatInterface` debounces and calls `analyzePrompt` → stores `AnalysisResult` in state.
2. User clicks Send → `SmartChatInterface` resolves model (via `AutoRouter` if Auto) → appends messages to history → opens model URL in new tab.
3. User clicks Copy → writes `cleanPrompt` to clipboard → updates copy button status.

---

## Components and Interfaces

### `SmartChatInterface` (replaces `LivePromptTrustEngine`)

Root component. Owns all state.

```typescript
interface SmartChatState {
  prompt: string;
  result: AnalysisResult;
  messages: Message[];
  selectedModel: ModelOption;
  copyStatus: 'idle' | 'copied' | 'failed';
}
```

Handlers:
- `handleChange(text: string)` — debounced, calls `analyzePrompt`
- `handleSend()` — resolves model, appends messages, opens URL
- `handleCopy()` — writes `cleanPrompt` to clipboard

### `ModelSelector`

```typescript
type ModelOption = 'GPT-4o' | 'Gemini 1.5 Pro' | 'Grok-2' | 'Claude 3.5 Sonnet' | 'Auto';

interface ModelSelectorProps {
  value: ModelOption;
  onChange: (model: ModelOption) => void;
}
```

Renders a `<select>` with all five options.

### `AutoRouter`

Pure function, no side effects.

```typescript
function routeModel(prompt: string): Exclude<ModelOption, 'Auto'>
```

Routing rules (keyword matching, case-insensitive):
| Signal | Model |
|---|---|
| code / programming keywords (`function`, `class`, `bug`, `error`, `typescript`, `python`, `algorithm`, `debug`, `compile`, `syntax`) | GPT-4o |
| news / real-time keywords (`news`, `today`, `latest`, `trending`, `current events`, `breaking`, `stock`, `weather`) | Grok-2 |
| long-doc / safety keywords (`summarize`, `analyze`, `document`, `essay`, `policy`, `legal`, `ethics`, `nuanced`, `review`) | Claude 3.5 Sonnet |
| multimodal / Google keywords (`image`, `photo`, `video`, `multimodal`, `google`, `youtube`, `search`) | Gemini 1.5 Pro |
| default | GPT-4o |

Rules are evaluated in the order listed; first match wins.

### `ChatPanel`

```typescript
interface ChatPanelProps {
  messages: Message[];
  prompt: string;
  result: AnalysisResult;
  selectedModel: ModelOption;
  onModelChange: (m: ModelOption) => void;
  onSend: () => void;
  onCopy: () => void;
  copyStatus: 'idle' | 'copied' | 'failed';
}
```

Renders `MessageList` + `InputArea`.

### `MessageList`

```typescript
interface MessageListProps {
  messages: Message[];
}
```

Scrollable list of `MessageBubble` components. Auto-scrolls to bottom on new messages.

### `MessageBubble`

```typescript
interface MessageBubbleProps {
  message: Message;
}
```

### `InputArea`

```typescript
interface InputAreaProps {
  prompt: string;
  findings: Finding[];
  selectedModel: ModelOption;
  copyStatus: 'idle' | 'copied' | 'failed';
  onChange: (text: string) => void;
  onModelChange: (m: ModelOption) => void;
  onSend: () => void;
  onCopy: () => void;
}
```

Contains `PromptInput`, `ModelSelector`, and action buttons. Handles Ctrl/Cmd+Enter keyboard shortcut.

---

## Data Models

### `Message`

```typescript
interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  cleanPrompt?: string;       // present on assistant messages when redactions occurred
  riskBand?: 'Low' | 'Medium' | 'High';
  riskScore?: number;
  resolvedModel?: string;     // present on assistant messages (which model was opened)
}
```

### `ModelUrlMap`

```typescript
const MODEL_URLS: Record<Exclude<ModelOption, 'Auto'>, string> = {
  'GPT-4o':            'https://chat.openai.com/?q=',
  'Gemini 1.5 Pro':    'https://gemini.google.com/app?q=',
  'Grok-2':            'https://grok.x.ai/?q=',
  'Claude 3.5 Sonnet': 'https://claude.ai/new?q=',
};
```

The clean prompt is appended URL-encoded to the query string. Models that don't support pre-fill will still open to their home page with the query string ignored.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Property 1: Auto routing is total
*For any* non-empty prompt string, `routeModel(prompt)` SHALL return one of the four concrete model identifiers and never return `undefined`, `null`, or `'Auto'`.
**Validates: Requirements 4.1, 4.6**

Property 2: Auto routing — coding signals select GPT-4o
*For any* prompt string that contains at least one coding keyword (e.g. `function`, `class`, `bug`, `typescript`), `routeModel(prompt)` SHALL return `'GPT-4o'`.
**Validates: Requirements 4.2**

Property 3: Auto routing — news signals select Grok-2
*For any* prompt string that contains at least one news/real-time keyword (e.g. `news`, `latest`, `trending`) and no coding keywords, `routeModel(prompt)` SHALL return `'Grok-2'`.
**Validates: Requirements 4.3**

Property 4: Auto routing — long-doc signals select Claude
*For any* prompt string that contains at least one long-doc keyword (e.g. `summarize`, `analyze`, `legal`) and no higher-priority keywords, `routeModel(prompt)` SHALL return `'Claude 3.5 Sonnet'`.
**Validates: Requirements 4.4**

Property 5: Auto routing — multimodal signals select Gemini
*For any* prompt string that contains at least one multimodal keyword (e.g. `image`, `video`, `google`) and no higher-priority keywords, `routeModel(prompt)` SHALL return `'Gemini 1.5 Pro'`.
**Validates: Requirements 4.5**

Property 6: Send with empty prompt is a no-op
*For any* application state where the prompt is empty or whitespace-only, calling `handleSend()` SHALL leave the message list unchanged.
**Validates: Requirements 5.3**

Property 7: Copy button reflects clipboard outcome
*For any* application state with a non-empty clean prompt, after `handleCopy()` resolves, the `copyStatus` SHALL be either `'copied'` or `'failed'` and never remain `'idle'` immediately after the call.
**Validates: Requirements 6.1, 6.2, 6.3**

Property 8: Message list grows by exactly two on send
*For any* application state with a non-empty prompt, calling `handleSend()` SHALL increase the message list length by exactly 2 (one user bubble, one assistant bubble).
**Validates: Requirements 5.4, 5.5**

Property 9: Input cleared after send
*For any* application state with a non-empty prompt, after `handleSend()` completes, the prompt state SHALL be an empty string.
**Validates: Requirements 9.4**

Property 10: Redaction latency
*For any* prompt string, the time between the last keystroke and the updated `cleanPrompt` being available in state SHALL be at most 200ms (debounce window).
**Validates: Requirements 2.1, 2.2**

---

## Error Handling

- If `analyzePrompt` throws, the existing engine already catches and returns a safe zero-findings result — no additional handling needed in the UI.
- If `navigator.clipboard.writeText` rejects, `handleCopy` catches the error and sets `copyStatus` to `'failed'`.
- If `window.open` is blocked by the browser's popup blocker, the Send action silently fails to open the tab; the message bubbles are still appended to history.
- Empty/whitespace-only prompts are guarded at the `handleSend` and `handleCopy` call sites.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required and complementary.

- **Unit tests** cover specific examples, edge cases, and integration points (e.g. a specific prompt routes to the expected model, copy button label transitions).
- **Property-based tests** verify universal correctness across randomly generated inputs (e.g. `routeModel` is always total, message list always grows by 2 on send).

### Property-Based Testing

Use **fast-check** (TypeScript PBT library) for all property tests. Each property test runs a minimum of 100 iterations.

Each test is tagged with:
`// Feature: smart-chat-interface, Property N: <property_text>`

| Property | Test description |
|---|---|
| P1 | `fc.string()` → `routeModel` never returns Auto/null/undefined |
| P2 | `fc.string()` with coding keyword injected → returns GPT-4o |
| P3 | `fc.string()` with news keyword injected, no coding keyword → returns Grok-2 |
| P4 | `fc.string()` with long-doc keyword injected, no higher-priority keyword → returns Claude |
| P5 | `fc.string()` with multimodal keyword injected, no higher-priority keyword → returns Gemini |
| P6 | Empty/whitespace prompt → `handleSend` no-op (message list unchanged) |
| P7 | Non-empty clean prompt → `copyStatus` transitions away from idle |
| P8 | Non-empty prompt → message list grows by exactly 2 |
| P9 | Non-empty prompt → prompt cleared after send |

### Unit Tests

- `AutoRouter`: one test per routing rule with a representative prompt
- `ModelSelector`: renders all 5 options, fires `onChange` on selection
- `MessageBubble`: user bubble is right-aligned, assistant bubble is left-aligned; clean prompt code block appears when `cleanPrompt` differs from `content`
- `InputArea`: Send button disabled when prompt is empty; Ctrl+Enter triggers `onSend`
- `handleCopy`: clipboard success → `'copied'`; clipboard failure → `'failed'`
