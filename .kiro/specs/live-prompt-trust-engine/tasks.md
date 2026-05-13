# Implementation Plan: Live Prompt Trust Engine

## Overview

Implement the Live Prompt Trust Engine as a React/Next.js module with a pure TypeScript logic layer (detectors, scorer, clean prompt generator, explanation generator) and a UI layer (PromptInput with overlay highlights, AnalysisPanel). All detection runs client-side with no backend required.

## Tasks

- [x] 1. Set up project structure and core types
  - Create `src/lib/trust-engine/types.ts` with `FindingCategory`, `Finding`, and `AnalysisResult` interfaces
  - Create `src/lib/trust-engine/index.ts` as the barrel export
  - Set up `fast-check` as a dev dependency for property-based testing
  - _Requirements: 1.2, 1.3, 1.4, 1.5, 2.2_

- [x] 2. Implement the detector pipeline
  - [x] 2.1 Implement `detectApiKeys` in `src/lib/trust-engine/detectors/apiKey.ts`
    - Regex: `/sk-[a-zA-Z0-9]+/g`, category `'api-key'`
    - _Requirements: 1.2_
  - [ ]* 2.2 Write property test for `detectApiKeys`
    - **Property 1: Finding span bounds invariant**
    - **Validates: Requirements 1.2**
    - Generate arbitrary strings with and without `sk-` patterns; assert all returned findings have `0 <= start < end <= prompt.length`
  - [x] 2.3 Implement `detectEmails` in `src/lib/trust-engine/detectors/email.ts`
    - Standard RFC-5322-lite regex, category `'email'`
    - _Requirements: 1.3_
  - [x] 2.4 Implement `detectPhones` in `src/lib/trust-engine/detectors/phone.ts`
    - Pattern: `(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})`, category `'phone'`
    - _Requirements: 1.4_
  - [x] 2.5 Implement `detectKeywords` in `src/lib/trust-engine/detectors/keyword.ts`
    - Case-insensitive match for `password` and `secret`, category `'keyword'`
    - _Requirements: 1.5_
  - [x] 2.6 Implement `detectIdentities` in `src/lib/trust-engine/detectors/identity.ts`
    - Case-insensitive exact phrase match against `KNOWN_IDENTITIES` list, category `'identity'`
    - Export `KNOWN_IDENTITIES: string[]` for configurability
    - _Requirements: 2.1, 2.2, 2.3, 2.4_
  - [x] 2.7 Implement `runDetectors` in `src/lib/trust-engine/detectors/index.ts`
    - Compose all detectors via `flatMap`; export `ALL_DETECTORS`
    - _Requirements: 1.7, 10.3_
  - [ ]* 2.8 Write property test for detector pipeline
    - **Property 8: Detector modularity — no cross-contamination**
    - **Validates: Requirements 1.7, 10.3**
    - Generate arbitrary strings; assert union of individual detector results equals `runDetectors` result

- [x] 3. Checkpoint — Ensure all detector tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement risk scorer
  - [x] 4.1 Implement `computeRiskScore` and `getRiskBand` in `src/lib/trust-engine/scorer.ts`
    - Penalties: api-key −40, email −20, phone −20, keyword −20, identity −20; floor at 0
    - Band: 80–100 → Low, 50–79 → Medium, <50 → High
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9_
  - [ ]* 4.2 Write property tests for risk scorer
    - **Property 4: Risk score bounds** — for any string, score ∈ [0, 100]
    - **Property 5: Risk score monotonicity** — more findings → lower or equal score
    - **Property 6: Risk band consistency** — band always matches score range
    - **Validates: Requirements 5.1–5.9**

- [x] 5. Implement clean prompt generator
  - [x] 5.1 Implement `generateCleanPrompt` in `src/lib/trust-engine/cleanPrompt.ts`
    - Sort findings by descending `start`, apply right-to-left substitution with `REDACTION_TOKENS`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8_
  - [ ]* 5.2 Write property tests for clean prompt generator
    - **Property 2: Clean prompt round-trip length consistency** — non-finding characters are preserved
    - **Property 3: Clean prompt redaction completeness** — matched text absent from clean prompt
    - **Property 7: Empty prompt safety** — empty string → score 100, band Low, clean = original
    - **Validates: Requirements 7.1–7.8, 1.6, 5.1**

- [x] 6. Implement explanation generator and analysis engine
  - [x] 6.1 Implement `generateExplanation` in `src/lib/trust-engine/explanation.ts`
    - Produce human-readable summary based on finding categories present
    - _Requirements: 9.1, 9.2, 9.3, 9.4_
  - [x] 6.2 Implement `analyzePrompt` in `src/lib/trust-engine/engine.ts`
    - Orchestrate `runDetectors` → `computeRiskScore` → `getRiskBand` → `generateCleanPrompt` → `generateExplanation`
    - Wrap in try/catch; on error return zero-findings safe result
    - _Requirements: 1.1, 10.1_
  - [ ]* 6.3 Write property test for robustness
    - **Property 1 (robustness variant): Finding span bounds invariant across arbitrary inputs**
    - Generate arbitrary/malformed strings via fast-check; assert `analyzePrompt` never throws and all finding bounds are valid
    - **Validates: Requirements 10.1, 1.2–1.5, 2.2**

- [x] 7. Checkpoint — Ensure all logic-layer tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement `PromptInput` component with overlay highlighting
  - [x] 8.1 Create `src/components/PromptInput.tsx`
    - Render `<textarea>` + absolutely-positioned sibling overlay `<div>` with identical font/padding/line-height
    - Inject `<mark>` spans at finding positions with CSS classes: `highlight-api-key` (red), `highlight-email` (red), `highlight-phone` (red), `highlight-keyword` (orange), `highlight-identity` (yellow)
    - Accept props: `value: string`, `findings: Finding[]`, `onChange: (text: string) => void`, `onReplace: (text: string) => void`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_
  - [x] 8.2 Add tooltip on hover for each `<mark>` span
    - Map `FindingCategory` to tooltip text per Requirements 4.1–4.6
    - Show/hide on `mouseenter`/`mouseleave`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_
  - [ ]* 8.3 Write unit tests for `PromptInput`
    - Assert correct CSS class applied per finding category
    - Assert correct tooltip text per category
    - Assert all findings rendered (no omissions) for multi-finding prompts
    - _Requirements: 3.2–3.6, 4.1–4.7_

- [x] 9. Implement `AnalysisPanel` component
  - [x] 9.1 Create `src/components/AnalysisPanel.tsx`
    - Sections: Sensitive Data list, Identity list, Risk Score badge (with band label), Explanation text, Clean Prompt read-only output
    - Accept prop: `result: AnalysisResult`
    - Show empty-state message when `findings.length === 0`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 8.1, 9.1–9.4_
  - [x] 9.2 Add Copy button
    - Call `navigator.clipboard.writeText(result.cleanPrompt)`; show "Copied!" on success, "Failed to copy" on error
    - _Requirements: 8.2, 8.4_
  - [x] 9.3 Add Replace button
    - Accept `onReplacePrompt: (text: string) => void` prop; call it with `result.cleanPrompt`
    - _Requirements: 8.3_
  - [ ]* 9.4 Write unit tests for `AnalysisPanel`
    - Assert Sensitive Data and Identity sections render correct items
    - Assert risk score and band label display correctly for Low/Medium/High
    - Assert Copy button triggers clipboard write (mock `navigator.clipboard`)
    - Assert Replace button calls `onReplacePrompt` with clean prompt
    - _Requirements: 6.1–6.5, 8.1–8.4_

- [x] 10. Implement `LivePromptTrustEngine` root component and wire everything together
  - [x] 10.1 Create `src/components/LivePromptTrustEngine.tsx`
    - Hold `prompt: string` and `result: AnalysisResult` state
    - On prompt change: debounce 150ms, call `analyzePrompt`, update result state
    - Pass `findings` and `onChange`/`onReplace` to `PromptInput`
    - Pass `result` and `onReplacePrompt` to `AnalysisPanel`
    - Handle Replace: set prompt state to clean prompt, re-trigger analysis
    - _Requirements: 1.1, 5.10, 6.5, 8.3_
  - [ ]* 10.2 Write property test for replace-in-input idempotence
    - **Property 9: Replace-in-input idempotence**
    - Generate strings with detectable patterns; apply `generateCleanPrompt` twice; assert results are identical
    - **Validates: Requirements 8.3**

- [x] 11. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use `fast-check` with minimum 100 iterations each
- Tag each property test: `// Feature: live-prompt-trust-engine, Property N: <property_text>`
- The logic layer (tasks 1–7) is fully framework-agnostic and testable without React
- The UI layer (tasks 8–10) uses React Testing Library for component tests
