# Implementation Plan: Output Trust Analysis

## Overview

Implement the Output Trust Analysis feature as a fully isolated module in `src/lib/output-trust-engine/` with a `TrustAnalysisPanel` UI component and ⓘ icon integration into the existing `MessageBubble`. No existing input-side components are modified.

## Tasks

- [x] 1. Define output trust engine types
  - Create `src/lib/output-trust-engine/types.ts` with `ClaimType`, `Claim`, `RiskLevel`, `TrustLevel`, `PerspectiveType`, `NarrativeRiskResult`, `VerifiabilityResult`, `ImpactedGroupResult`, `TrustScoreResult`, and `OutputTrustResult` interfaces
  - These types must NOT extend or reference any types from `src/lib/trust-engine/types.ts`
  - _Requirements: 11.2_

- [ ] 2. Implement claim classifier
  - [x] 2.1 Create `src/lib/output-trust-engine/claimClassifier.ts` with `classifyClaims(text: string): Claim[]`
    - Split text into sentences on `.`, `!`, `?`
    - Apply priority-ordered heuristics: speculation > generalization > opinion > fact
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_
  - [ ]* 2.2 Write property test for claim classifier
    - **Property 3: Claim classification exhaustiveness** — for any non-empty string, every sentence appears in claims with exactly one ClaimType
    - **Property 4: Speculation priority** — for any sentence containing uncertainty keywords, type must be "speculation"
    - **Validates: Requirements 2.1, 2.2, 2.4, 2.7**
  - [ ]* 2.3 Write unit tests for claim classifier
    - Test each claim type with a known sentence, priority ordering with overlapping rules, empty string
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7_

- [ ] 3. Implement narrative risk detector
  - [x] 3.1 Create `src/lib/output-trust-engine/narrativeRisk.ts` with `detectNarrativeRisk(text: string, claims: Claim[]): NarrativeRiskResult`
    - Detect four trigger categories: generalization (from claims), emotional language, leading narrative, bias/stereotype
    - Map trigger count to risk level: 0 → low, 1 → medium, ≥2 → high
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_
  - [ ]* 3.2 Write property test for narrative risk detector
    - **Property 5: Narrative risk trigger count monotonicity** — risk level must be consistent with distinct trigger count
    - **Validates: Requirements 3.6, 3.7, 3.8**
  - [ ]* 3.3 Write unit tests for narrative risk detector
    - Test each trigger category independently, combined triggers, empty text
    - _Requirements: 3.1–3.9_

- [ ] 4. Implement verifiability checker, uncertainty detector, and perspective analyzer
  - [x] 4.1 Create `src/lib/output-trust-engine/verifiability.ts` with `checkVerifiability(claims: Claim[]): VerifiabilityResult`
    - Majority facts → high, majority opinions/generalizations → low, otherwise medium
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
  - [x] 4.2 Create `src/lib/output-trust-engine/uncertainty.ts` with `detectUncertainty(text: string): RiskLevel`
    - Count uncertainty keywords; 0 → low, 1–2 → medium, ≥3 → high
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  - [x] 4.3 Create `src/lib/output-trust-engine/perspective.ts` with `analyzePerspective(text: string): PerspectiveType`
    - Presence of any contrasting phrase → balanced, otherwise one-sided
    - _Requirements: 6.1, 6.2, 6.3_
  - [ ]* 4.4 Write property tests for these three modules
    - **Property 6: Uncertainty level consistency** — level matches keyword count
    - **Property 7: Perspective balanced implies contrasting phrase present**
    - **Validates: Requirements 5.2–5.4, 6.2, 6.3**
  - [ ]* 4.5 Write unit tests for verifiability, uncertainty, and perspective
    - Boundary values for each level, known contrasting phrases, empty input
    - _Requirements: 4.2–4.5, 5.2–5.4, 6.2–6.3_

- [ ] 5. Implement impacted group detector and trust scorer
  - [x] 5.1 Create `src/lib/output-trust-engine/impactedGroups.ts` with `detectImpactedGroups(text: string): ImpactedGroupResult`
    - Match predefined group list; detect stereotype when group co-occurs with negative descriptor
    - _Requirements: 7.1, 7.2, 7.3, 7.4_
  - [x] 5.2 Create `src/lib/output-trust-engine/trustScorer.ts` with `computeTrustScore(...): TrustScoreResult`
    - Apply penalty table: high narrative risk −30, low verifiability −20, one-sided −10, high uncertainty −10
    - Clamp to [0, 100]; map to level: ≥70 High, 40–69 Medium, <40 Low
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9_
  - [ ]* 5.3 Write property tests for trust scorer
    - **Property 1: Trust score bounds** — score always in [0, 100]
    - **Property 2: Trust level consistency** — level matches score thresholds
    - **Property 9: Trust score penalty additivity** — score equals max(0, 100 − sum of applicable penalties)
    - **Validates: Requirements 8.1–8.9**
  - [ ]* 5.4 Write unit tests for impacted groups and trust scorer
    - All 16 penalty combinations, floor at 0, group with/without stereotype descriptor
    - _Requirements: 7.1–7.4, 8.1–8.9_

- [x] 6. Checkpoint — Ensure all logic module tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Implement explanation engine, suggestion engine, and orchestrator
  - [x] 7.1 Create `src/lib/output-trust-engine/explanation.ts` with `generateOutputExplanation(...): string`
    - Mention each active penalty factor; return safe message when no issues
    - _Requirements: 9.1, 9.2, 9.3_
  - [x] 7.2 Create `src/lib/output-trust-engine/suggestion.ts` with `generateSuggestion(...): string`
    - Return targeted recommendations per active issue; return "No changes needed." when clean
    - _Requirements: 9.4, 9.5, 9.6, 9.7_
  - [x] 7.3 Create `src/lib/output-trust-engine/engine.ts` with `analyzeOutput(outputText: string): OutputTrustResult`
    - Orchestrate all modules in sequence; wrap in try/catch with safe fallback
    - _Requirements: 11.1, 11.4_
  - [x] 7.4 Create `src/lib/output-trust-engine/index.ts` exporting `analyzeOutput` and all types
  - [ ]* 7.5 Write property tests for explanation engine and full engine
    - **Property 8: Empty input safety** — empty string returns trust_score 100, no claims, no triggers
    - **Property 10: Explanation mentions all active penalty factors** — for any result with score < 100, explanation references each contributing factor
    - **Validates: Requirements 9.1–9.3, 11.4**
  - [ ]* 7.6 Write unit tests for explanation, suggestion, and engine
    - Each active factor combination, no-issues case, engine error fallback
    - _Requirements: 9.1–9.7, 11.4_

- [ ] 8. Build TrustAnalysisPanel component
  - [x] 8.1 Create `src/components/TrustAnalysisPanel.tsx`
    - Render all eight sections: Trust Score, Narrative Risk, Verifiability, Uncertainty, Perspective, Impacted Groups, Explanation, Suggestions
    - Color-code trust level: green (High), amber (Medium), red (Low)
    - Display claims list with type labels
    - Show "None detected" when affected_groups is empty
    - Include close button and Escape key handler
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.7_
  - [ ]* 8.2 Write unit tests for TrustAnalysisPanel
    - Renders all sections, close button fires callback, Escape key closes panel, fallback for empty groups
    - _Requirements: 10.1–10.5, 10.7_

- [ ] 9. Integrate ⓘ icon into MessageBubble and wire up panel
  - [x] 9.1 Modify `src/components/MessageBubble.tsx` to accept optional `onTrustAnalysis?: () => void` prop
    - Render ⓘ button with `aria-label="View trust analysis"` only when `role === 'assistant'` and prop is provided
    - Do NOT modify user message rendering or any existing props
    - _Requirements: 1.1, 1.4, 1.5_
  - [x] 9.2 Modify `src/components/MessageList.tsx` (or equivalent parent) to:
    - Call `analyzeOutput(message.content)` when ⓘ is clicked
    - Store the active `OutputTrustResult` and the message id in local state
    - Render `TrustAnalysisPanel` when a result is active; pass a close handler to dismiss it
    - _Requirements: 1.2, 1.3, 10.6_
  - [ ]* 9.3 Write property test for info icon placement
    - **Property — Info icon on assistant messages only**: for any message list, info icons appear on assistant messages and not on user messages
    - **Validates: Requirements 1.1, 1.5**
  - [ ]* 9.4 Write unit tests for integration
    - Click ⓘ opens panel with correct result, dismiss closes panel, engine error shows fallback
    - _Requirements: 1.2, 1.3, 11.4_

- [x] 10. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- The `src/lib/output-trust-engine/` directory is entirely new — do not modify anything under `src/lib/trust-engine/`
- Do not modify `PromptInput.tsx`, `AnalysisPanel.tsx`, or `LivePromptTrustEngine.tsx`
- Property tests use fast-check with minimum 100 iterations per test
- Each property test must include a comment: `// Feature: output-trust-analysis, Property N: <text>`
