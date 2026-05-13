# Implementation Plan: Smart Chat Interface

## Overview

Rebuild the Prompt Trust Engine app into a full AI chat interface. Reuse the existing `Trust_Engine`, `PromptInput`, and `Sidebar` components. Add a new `AutoRouter` module, redesign `ChatWindow` into a proper `ChatPanel` with `MessageList`/`MessageBubble` sub-components, and wire everything together in a new `SmartChatInterface` root component.

## Tasks

- [x] 1. Create the AutoRouter module
  - Create `src/lib/auto-router.ts` with a `routeModel(prompt: string)` function
  - Implement keyword-based routing rules in priority order: coding → GPT-4o, news → Grok-2, long-doc → Claude 3.5 Sonnet, multimodal → Gemini 1.5 Pro, default → GPT-4o
  - Export `ModelOption` type: `'GPT-4o' | 'Gemini 1.5 Pro' | 'Grok-2' | 'Claude 3.5 Sonnet' | 'Auto'`
  - Export `MODEL_URLS` map from model name to web URL with `?q=` query param suffix
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [x]* 1.1 Write property tests for AutoRouter
    - **Property 1: Auto routing is total** — `fc.string()` → `routeModel` never returns Auto/null/undefined
    - **Property 2: Coding signals → GPT-4o** — inject coding keyword, verify GPT-4o returned
    - **Property 3: News signals → Grok-2** — inject news keyword (no coding keyword), verify Grok-2
    - **Property 4: Long-doc signals → Claude** — inject long-doc keyword (no higher-priority), verify Claude
    - **Property 5: Multimodal signals → Gemini** — inject multimodal keyword (no higher-priority), verify Gemini
    - Use `fast-check`, minimum 100 iterations per property
    - Tag each test: `// Feature: smart-chat-interface, Property N: <text>`
    - **Validates: Requirements 4.1–4.6**

- [x] 2. Create the ModelSelector component
  - Create `src/components/ModelSelector.tsx`
  - Render a `<select>` with options: Auto, GPT-4o, Gemini 1.5 Pro, Grok-2, Claude 3.5 Sonnet
  - Accept `value: ModelOption` and `onChange: (m: ModelOption) => void` props
  - Style to match the dark theme (background `#333`, border `#555`)
  - _Requirements: 3.1, 3.2, 3.3_

  - [x]* 2.1 Write unit tests for ModelSelector
    - Verify all 5 options render
    - Verify `onChange` fires with correct value on selection
    - _Requirements: 3.1, 3.2_

- [x] 3. Create the Message data model and MessageBubble component
  - Define `Message` interface in `src/types/chat.ts`: `id`, `role`, `content`, `cleanPrompt?`, `riskBand?`, `riskScore?`, `resolvedModel?`
  - Create `src/components/MessageBubble.tsx`
  - User bubbles: right-aligned, blue background (`#2f6feb`)
  - Assistant bubbles: left-aligned, dark background (`#2e2e2e`)
  - When `cleanPrompt` is present and differs from `content`, render it in a styled `<code>` block
  - When `riskBand` and `riskScore` are present, display them in the bubble footer
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x]* 3.1 Write property tests for MessageBubble
    - **Property 8 (partial): User bubble is right-aligned** — for any user message, rendered bubble has `justifyContent: flex-end`
    - **Property 7.3: Clean prompt code block** — for any assistant message where `cleanPrompt !== content`, rendered output contains a `<code>` element with the clean prompt text
    - **Property 7.4: Risk info present** — for any assistant message with riskBand/riskScore, rendered output contains both values
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.4**

- [x] 4. Create the MessageList component
  - Create `src/components/MessageList.tsx`
  - Accept `messages: Message[]` prop
  - Render a scrollable container with a `MessageBubble` per message
  - Use a `ref` on a sentinel `<div>` at the bottom and call `scrollIntoView` when `messages` changes
  - _Requirements: 1.2, 1.3, 7.1, 7.2_

- [x] 5. Create the InputArea component
  - Create `src/components/InputArea.tsx`
  - Compose `PromptInput` (existing), `ModelSelector`, "Copy Clean Prompt" button, and "Send" button
  - Disable Send button when `prompt.trim()` is empty
  - Disable Copy button when `prompt.trim()` is empty
  - Handle `keydown` on the textarea: Ctrl+Enter or Cmd+Enter triggers `onSend`
  - Copy button label: idle → "Copy Clean Prompt", copied → "✓ Copied!", failed → "Failed"
  - _Requirements: 9.1, 9.2, 9.3, 6.4_

  - [x]* 5.1 Write unit tests for InputArea
    - Send button disabled when prompt is empty
    - Copy button disabled when prompt is empty
    - Ctrl+Enter triggers `onSend`
    - Cmd+Enter triggers `onSend`
    - Copy button label transitions: idle → copied → idle
    - _Requirements: 9.2, 9.3, 6.2, 6.3, 6.4_

- [x] 6. Create the SmartChatInterface root component
  - Create `src/components/SmartChatInterface.tsx`
  - Own state: `prompt`, `result` (AnalysisResult), `messages` (Message[]), `selectedModel` (ModelOption), `copyStatus`
  - Initialize `messages` with the assistant greeting message
  - Debounce `analyzePrompt` calls at 150ms on prompt change (reuse existing pattern from `LivePromptTrustEngine`)
  - Implement `handleSend`:
    1. Guard: return early if `prompt.trim()` is empty
    2. Resolve model: if `selectedModel === 'Auto'` call `routeModel(prompt)`, else use `selectedModel`
    3. Append user `Message` with original prompt
    4. Append assistant `Message` with `cleanPrompt`, `riskBand`, `riskScore`, `resolvedModel`
    5. Open `MODEL_URLS[resolvedModel] + encodeURIComponent(result.cleanPrompt)` in a new tab via `window.open`
    6. Clear `prompt` state
  - Implement `handleCopy`: write `result.cleanPrompt` to clipboard, set `copyStatus`, reset after 2s
  - Render: `<Sidebar>` + `<ChatPanel>` (MessageList + InputArea)
  - _Requirements: 1.1, 1.4, 2.1, 2.2, 4.7, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 9.4_

  - [x]* 6.1 Write property tests for SmartChatInterface logic
    - **Property 6: Empty send is no-op** — for any whitespace-only prompt, `handleSend` leaves message list unchanged
    - **Property 8: Message list grows by 2** — for any non-empty prompt, after `handleSend`, `messages.length` increases by exactly 2
    - **Property 9: Input cleared after send** — for any non-empty prompt, after `handleSend`, `prompt` state is `''`
    - **Property 7: Copy status transitions** — after `handleCopy` resolves, `copyStatus` is `'copied'` or `'failed'`, never `'idle'`
    - **Validates: Requirements 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 9.4**

- [x] 7. Update the app entry point to use SmartChatInterface
  - Replace `LivePromptTrustEngine` with `SmartChatInterface` in `src/app/page.tsx` (or wherever the root component is rendered)
  - Verify the existing `Sidebar` and `PromptInput` components are imported and used without modification
  - _Requirements: 1.1, 8.1, 8.2, 8.3, 8.4_

- [x] 8. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
