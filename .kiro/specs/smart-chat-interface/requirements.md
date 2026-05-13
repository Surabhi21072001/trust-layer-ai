# Requirements Document

## Introduction

The Smart Chat Interface redesigns the Prompt Trust Engine app into a full AI chat experience. Users type prompts in a chat-style UI, sensitive data is redacted in real time as they type, and they can either copy the clean prompt to clipboard or open the selected AI model's web UI with the clean prompt pre-filled. An "Auto" mode analyzes the prompt content and selects the most suitable model automatically. The left sidebar shows model cards with direct links, and the center panel displays a GPT-style conversation history.

## Glossary

- **Chat_Interface**: The main application component that orchestrates the chat layout, model selection, and prompt submission.
- **Trust_Engine**: The existing `analyzePrompt` function from `src/lib/trust-engine/engine.ts` that detects sensitive data and produces a `cleanPrompt`.
- **Model_Selector**: The UI control that lets the user choose a target AI model or "Auto" mode.
- **Auto_Router**: The logic module that analyzes prompt content and returns the most suitable model identifier.
- **Redaction_Overlay**: The existing `PromptInput` component that highlights sensitive spans in real time as the user types.
- **Message_Bubble**: A single chat message rendered in the conversation history, styled differently for user vs. assistant roles.
- **Sidebar**: The left panel displaying model cards with names, descriptions, and external links.
- **Clean_Prompt**: The version of the user's prompt with all sensitive data replaced by redaction tokens, as produced by the Trust_Engine.
- **Model**: One of GPT-4o, Gemini 1.5 Pro, Grok-2, Claude 3.5 Sonnet, or Auto.

---

## Requirements

### Requirement 1: Chat Layout

**User Story:** As a user, I want a full-screen chat interface with a sidebar, conversation history, and an input area, so that the app feels like a familiar AI chat product.

#### Acceptance Criteria

1. THE Chat_Interface SHALL render a three-column layout: a left Sidebar, a center conversation history panel, and a bottom input area.
2. THE Chat_Interface SHALL display the conversation history in a scrollable panel that grows upward as messages are added.
3. WHEN the conversation history overflows its container, THE Chat_Interface SHALL automatically scroll to the most recent message.
4. THE Chat_Interface SHALL display an initial assistant greeting message when no conversation has started.

---

### Requirement 2: Real-Time Redaction in Input

**User Story:** As a user, I want sensitive data highlighted and redacted as I type, so that I can see exactly what will be cleaned before I send anything.

#### Acceptance Criteria

1. WHEN the user types in the input area, THE Redaction_Overlay SHALL highlight all detected sensitive spans (API keys, emails, phone numbers, keywords, identities) within 200ms.
2. WHEN the user types in the input area, THE Trust_Engine SHALL produce an updated Clean_Prompt within 200ms.
3. THE Redaction_Overlay SHALL use distinct visual styles per finding category (api-key, email, phone, keyword, identity).
4. WHEN a user hovers over a highlighted span, THE Redaction_Overlay SHALL display a tooltip describing the category of sensitive data detected.

---

### Requirement 3: Model Selector

**User Story:** As a user, I want to choose which AI model receives my prompt, so that I can target the right tool for my task.

#### Acceptance Criteria

1. THE Model_Selector SHALL present the following options: GPT-4o, Gemini 1.5 Pro, Grok-2, Claude 3.5 Sonnet, and Auto.
2. WHEN the user selects a model, THE Model_Selector SHALL persist that selection for subsequent submissions within the same session.
3. THE Model_Selector SHALL display the currently selected model at all times.

---

### Requirement 4: Auto Mode — Model Routing

**User Story:** As a user, I want an "Auto" mode that picks the best model for my prompt, so that I don't have to think about which model to use.

#### Acceptance Criteria

1. WHEN the selected model is "Auto" and the user submits a prompt, THE Auto_Router SHALL analyze the prompt content and return one of: GPT-4o, Gemini 1.5 Pro, Grok-2, or Claude 3.5 Sonnet.
2. WHEN the prompt contains code, programming terms, or technical problem-solving language, THE Auto_Router SHALL select GPT-4o.
3. WHEN the prompt references current events, news, real-time data, or trending topics, THE Auto_Router SHALL select Grok-2.
4. WHEN the prompt involves long documents, nuanced analysis, or safety-sensitive topics, THE Auto_Router SHALL select Claude 3.5 Sonnet.
5. WHEN the prompt involves images, multimodal content, or Google-ecosystem tasks, THE Auto_Router SHALL select Gemini 1.5 Pro.
6. WHEN no specific routing rule matches, THE Auto_Router SHALL select GPT-4o as the default.
7. WHEN Auto mode selects a model, THE Chat_Interface SHALL display the chosen model name in the assistant's response message.

---

### Requirement 5: Send Action — Open Model Web UI

**User Story:** As a user, I want to send my clean prompt directly to the selected model's web interface, so that I can continue the conversation there without manually copying and pasting.

#### Acceptance Criteria

1. WHEN the user clicks "Send", THE Chat_Interface SHALL open the selected model's web URL in a new browser tab.
2. WHEN the user clicks "Send", THE Chat_Interface SHALL pass the Clean_Prompt as a pre-filled query parameter in the URL where the model's web UI supports it.
3. WHEN the user clicks "Send" with an empty input, THE Chat_Interface SHALL take no action.
4. WHEN the user clicks "Send", THE Chat_Interface SHALL add the user's original prompt as a Message_Bubble in the conversation history.
5. WHEN the user clicks "Send", THE Chat_Interface SHALL add an assistant Message_Bubble confirming which model was opened and showing the Clean_Prompt used.

---

### Requirement 6: Copy Clean Prompt Action

**User Story:** As a user, I want to copy the redacted prompt to my clipboard with one click, so that I can paste it into any tool manually.

#### Acceptance Criteria

1. WHEN the user clicks "Copy Clean Prompt", THE Chat_Interface SHALL write the current Clean_Prompt to the system clipboard.
2. WHEN the clipboard write succeeds, THE Chat_Interface SHALL display a "Copied!" confirmation on the button for 2 seconds before reverting to the default label.
3. IF the clipboard write fails, THEN THE Chat_Interface SHALL display a "Failed" label on the button for 2 seconds before reverting to the default label.
4. WHEN the input is empty, THE Chat_Interface SHALL disable the "Copy Clean Prompt" button.

---

### Requirement 7: Conversation History — Message Bubbles

**User Story:** As a user, I want to see my conversation history in a clear chat format, so that I can review what I've sent and what the assistant reported.

#### Acceptance Criteria

1. THE Chat_Interface SHALL render user messages as right-aligned Message_Bubbles with a distinct background color.
2. THE Chat_Interface SHALL render assistant messages as left-aligned Message_Bubbles with a distinct background color.
3. WHEN an assistant Message_Bubble contains a Clean_Prompt that differs from the original, THE Chat_Interface SHALL display the Clean_Prompt in a styled code block within the bubble.
4. WHEN an assistant Message_Bubble is generated, THE Chat_Interface SHALL include the risk band and risk score from the Trust_Engine analysis.

---

### Requirement 8: Sidebar — Model Cards

**User Story:** As a user, I want a sidebar showing all available models with descriptions and direct links, so that I can quickly navigate to any model's web UI.

#### Acceptance Criteria

1. THE Sidebar SHALL display one card per model: ChatGPT, Gemini, Grok, and Claude.
2. EACH model card SHALL display the model name, a short description, and an external link that opens in a new tab.
3. WHEN a model card is hovered, THE Sidebar SHALL apply a visual highlight to indicate interactivity.
4. THE Sidebar SHALL remain visible and accessible at all times during the chat session.

---

### Requirement 9: Input Area UX

**User Story:** As a user, I want a clean, focused input area with clear action buttons, so that submitting prompts feels fast and intuitive.

#### Acceptance Criteria

1. THE Chat_Interface SHALL render the Model_Selector, "Copy Clean Prompt" button, and "Send" button in the input area.
2. WHEN the input is empty, THE Chat_Interface SHALL disable the "Send" button.
3. WHEN the user presses Ctrl+Enter or Cmd+Enter in the input area, THE Chat_Interface SHALL trigger the same action as clicking "Send".
4. WHEN a prompt is submitted, THE Chat_Interface SHALL clear the input area.
