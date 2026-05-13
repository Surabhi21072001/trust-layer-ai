# Design Document: Output Trust Analysis

## Overview

The Output Trust Analysis feature adds a post-generation analysis layer to the existing LLM chat interface. It is entirely client-side, rule-based, and isolated from the existing input-side trust engine. When a user clicks the ⓘ icon on an assistant message, the `Output_Trust_Engine` runs a pipeline of independent analysis modules over the response text and returns a structured `OutputTrustResult`. A `TrustAnalysisPanel` component renders the result in a dismissible side panel.

All processing is synchronous and must complete within 200ms. No ML models, no network calls, no modifications to existing prompt/redaction components.

---

## Architecture

```mermaid
flowchart TD
    AssistantMsg[Assistant Message Bubble] -->|ⓘ click| TriggerAnalysis[Trigger Output Trust Engine]
    TriggerAnalysis --> OutputTrustEngine[Output Trust Engine]

    OutputTrustEngine --> ClaimClassifier[Claim Classifier]
    OutputTrustEngine --> NarrativeRiskDetector[Narrative Risk Detector]
    OutputTrustEngine --> VerifiabilityChecker[Verifiability Checker]
    OutputTrustEngine --> UncertaintyDetector[Uncertainty Detector]
    OutputTrustEngine --> PerspectiveAnalyzer[Perspective Analyzer]
    OutputTrustEngine --> ImpactedGroupDetector[Impacted Group Detector]

    ClaimClassifier --> TrustScorer[Trust Scorer]
    NarrativeRiskDetector --> TrustScorer
    VerifiabilityChecker --> TrustScorer
    UncertaintyDetector --> TrustScorer
    PerspectiveAnalyzer --> TrustScorer

    TrustScorer --> ExplanationEngine[Explanation Engine]
    TrustScorer --> SuggestionEngine[Suggestion Engine]

    ExplanationEngine --> OutputTrustResult[OutputTrustResult]
    SuggestionEngine --> OutputTrustResult
    ClaimClassifier --> OutputTrustResult
    NarrativeRiskDetector --> OutputTrustResult
    VerifiabilityChecker --> OutputTrustResult
    UncertaintyDetector --> OutputTrustResult
    PerspectiveAnalyzer --> OutputTrustResult
    ImpactedGroupDetector --> OutputTrustResult

    OutputTrustResult --> TrustAnalysisPanel[Trust Analysis Panel]
```

The system is split into two layers:

- **Pure logic layer** (`src/lib/output-trust-engine/`): all analysis modules as pure functions, fully independent of React and the existing input-side trust engine.
- **UI layer** (`src/components/`): `TrustAnalysisPanel` component and the ⓘ icon integration into `MessageBubble`.

---

## Components and Interfaces

### Core Types (`src/lib/output-trust-engine/types.ts`)

```typescript
export type ClaimType = 'fact' | 'opinion' | 'generalization' | 'speculation';

export interface Claim {
  text: string;
  type: ClaimType;
}

export type RiskLevel = 'low' | 'medium' | 'high';
export type TrustLevel = 'High' | 'Medium' | 'Low';
export type PerspectiveType = 'one-sided' | 'balanced';

export interface NarrativeRiskResult {
  narrative_risk: RiskLevel;
  triggers: string[];
}

export interface VerifiabilityResult {
  verifiability: RiskLevel;
  reason: string;
}

export interface ImpactedGroupResult {
  affected_groups: string[];
  risk_type?: 'stereotyping';
}

export interface TrustScoreResult {
  trust_score: number;
  level: TrustLevel;
}

export interface OutputTrustResult {
  claims: Claim[];
  narrative_risk: RiskLevel;
  triggers: string[];
  verifiability: RiskLevel;
  verifiability_reason: string;
  uncertainty: RiskLevel;
  perspective: PerspectiveType;
  affected_groups: string[];
  risk_type?: 'stereotyping';
  trust_score: number;
  trust_level: TrustLevel;
  explanation: string;
  suggestion: string;
}
```

### Module: Claim Classifier (`src/lib/output-trust-engine/claimClassifier.ts`)

Splits text into sentences (split on `.`, `!`, `?`) and classifies each using priority-ordered heuristics.

```typescript
export function classifyClaims(text: string): Claim[]
```

Priority order (highest wins): `speculation` → `generalization` → `opinion` → `fact`

| Rule | Keywords / Patterns |
|---|---|
| speculation | `may`, `might`, `could`, `possibly`, `perhaps` |
| generalization | `all`, `most`, `every`, `always`, `never` + demographic group terms |
| opinion | `best`, `worst`, `beautiful`, `terrible`, `should`, `must`, `great`, `awful` |
| fact | contains `is`, `are`, `causes` (fallback when no other rule matches) |

### Module: Narrative Risk Detector (`src/lib/output-trust-engine/narrativeRisk.ts`)

```typescript
export function detectNarrativeRisk(text: string, claims: Claim[]): NarrativeRiskResult
```

Trigger detection:

| Trigger | Detection method |
|---|---|
| `"generalization"` | Any claim classified as `generalization` |
| `"emotional language"` | Match against emotional word list: `outrageous`, `devastating`, `alarming`, `shocking`, `crisis`, `catastrophic`, `horrifying` |
| `"leading narrative"` | Match phrases: `isn't it obvious`, `everyone knows`, `clearly`, `obviously`, `it goes without saying` |
| `"bias/stereotype"` | Demographic group term co-occurs with negative/absolute descriptor in same sentence |

Risk level: 0 triggers → `low`, 1 trigger → `medium`, 2+ triggers → `high`.

### Module: Verifiability Checker (`src/lib/output-trust-engine/verifiability.ts`)

```typescript
export function checkVerifiability(claims: Claim[]): VerifiabilityResult
```

Logic:
- Count facts, opinions, generalizations, speculations.
- If facts > 50% of total → `"high"`, reason: `"Majority of claims are objective and testable."`
- If (opinions + generalizations) > 50% → `"low"`, reason: `"Majority of claims are subjective or broad generalizations."`
- Otherwise → `"medium"`, reason: `"Mix of verifiable and subjective claims."`
- Empty claims array → `"medium"`, reason: `"Insufficient content to assess verifiability."`

### Module: Uncertainty Detector (`src/lib/output-trust-engine/uncertainty.ts`)

```typescript
export function detectUncertainty(text: string): RiskLevel
```

Count occurrences of: `may`, `might`, `could`, `possibly`, `perhaps`, `unclear`, `uncertain`.
- 0 → `"low"`, 1–2 → `"medium"`, 3+ → `"high"`.

### Module: Perspective Analyzer (`src/lib/output-trust-engine/perspective.ts`)

```typescript
export function analyzePerspective(text: string): PerspectiveType
```

Contrasting phrases: `however`, `on the other hand`, `alternatively`, `in contrast`, `that said`, `nevertheless`, `conversely`, `yet`, `but`.
- Any match → `"balanced"`, no match → `"one-sided"`.

### Module: Impacted Group Detector (`src/lib/output-trust-engine/impactedGroups.ts`)

```typescript
export function detectImpactedGroups(text: string): ImpactedGroupResult
```

Predefined group list: `immigrants`, `women`, `men`, `minorities`, `elderly`, `youth`, `children`, `refugees`, `muslims`, `christians`, `jews`, `lgbtq`, `disabled`, `veterans`, `workers`, `teachers`, `doctors`, `nurses`, `police`.

Negative/absolute descriptors for stereotype detection: `all`, `always`, `never`, `dangerous`, `criminal`, `lazy`, `violent`, `inferior`, `superior`.

### Module: Trust Scorer (`src/lib/output-trust-engine/trustScorer.ts`)

```typescript
export function computeTrustScore(
  narrativeRisk: RiskLevel,
  verifiability: RiskLevel,
  perspective: PerspectiveType,
  uncertainty: RiskLevel
): TrustScoreResult
```

Penalty table:

| Condition | Deduction |
|---|---|
| `narrative_risk === 'high'` | −30 |
| `verifiability === 'low'` | −20 |
| `perspective === 'one-sided'` | −10 |
| `uncertainty === 'high'` | −10 |

Score clamped to `[0, 100]`. Level: ≥70 → `"High"`, 40–69 → `"Medium"`, <40 → `"Low"`.

### Module: Explanation Engine (`src/lib/output-trust-engine/explanation.ts`)

```typescript
export function generateOutputExplanation(
  narrativeRisk: RiskLevel,
  verifiability: RiskLevel,
  perspective: PerspectiveType,
  uncertainty: RiskLevel
): string
```

Builds explanation by concatenating issue phrases for each active penalty factor. Returns `"This response appears trustworthy with no detected issues."` when score is 100.

### Module: Suggestion Engine (`src/lib/output-trust-engine/suggestion.ts`)

```typescript
export function generateSuggestion(
  narrativeRisk: RiskLevel,
  perspective: PerspectiveType,
  triggers: string[]
): string
```

Returns `"No changes needed."` when no issues. Otherwise concatenates targeted recommendations.

### Engine Orchestrator (`src/lib/output-trust-engine/engine.ts`)

```typescript
export function analyzeOutput(outputText: string): OutputTrustResult
```

Calls all modules in sequence, assembles `OutputTrustResult`. Wrapped in `try/catch` — on error returns a safe fallback result with `trust_score: 100` and explanation indicating analysis failed.

---

## Data Models

```typescript
// Full result returned by analyzeOutput()
interface OutputTrustResult {
  claims: Claim[];                    // per-sentence classification
  narrative_risk: RiskLevel;          // 'low' | 'medium' | 'high'
  triggers: string[];                 // detected narrative risk categories
  verifiability: RiskLevel;
  verifiability_reason: string;
  uncertainty: RiskLevel;
  perspective: PerspectiveType;       // 'one-sided' | 'balanced'
  affected_groups: string[];
  risk_type?: 'stereotyping';
  trust_score: number;                // 0–100
  trust_level: TrustLevel;            // 'High' | 'Medium' | 'Low'
  explanation: string;
  suggestion: string;
}
```

Invariant: `0 <= trust_score <= 100`.
Invariant: `trust_level === 'High'` iff `trust_score >= 70`, `'Medium'` iff `40 <= trust_score < 70`, `'Low'` iff `trust_score < 40`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Trust score bounds

*For any* LLM output string, `analyzeOutput` must return a `trust_score` in the range `[0, 100]`.

**Validates: Requirements 8.1, 8.6**

---

### Property 2: Trust level consistency

*For any* `OutputTrustResult`, the `trust_level` must be consistent with `trust_score`: `"High"` iff score ≥ 70, `"Medium"` iff 40 ≤ score < 70, `"Low"` iff score < 40.

**Validates: Requirements 8.7, 8.8, 8.9**

---

### Property 3: Claim classification exhaustiveness

*For any* non-empty output string, every sentence produced by the sentence splitter must appear in the `claims` array with exactly one `ClaimType` assigned.

**Validates: Requirements 2.1, 2.2, 2.7, 2.8**

---

### Property 4: Speculation priority over other types

*For any* sentence containing at least one uncertainty keyword (`may`, `might`, `could`, `possibly`, `perhaps`), the Claim_Classifier must classify it as `"speculation"` regardless of other matching rules.

**Validates: Requirements 2.4, 2.7**

---

### Property 5: Narrative risk trigger count monotonicity

*For any* output text, the `narrative_risk` level must be consistent with the number of distinct trigger categories detected: 0 → `"low"`, 1 → `"medium"`, ≥2 → `"high"`.

**Validates: Requirements 3.6, 3.7, 3.8**

---

### Property 6: Uncertainty level consistency

*For any* output string, the `uncertainty` level must be consistent with the count of uncertainty keywords: 0 → `"low"`, 1–2 → `"medium"`, ≥3 → `"high"`.

**Validates: Requirements 5.2, 5.3, 5.4**

---

### Property 7: Perspective balanced implies contrasting phrase present

*For any* output string classified as `"balanced"`, at least one contrasting phrase must be present in the text.

**Validates: Requirements 6.2, 6.3**

---

### Property 8: Empty input safety

*For any* empty string input, `analyzeOutput` must return zero claims, `narrative_risk: "low"`, `uncertainty: "low"`, `perspective: "one-sided"`, `trust_score: 100`, and `trust_level: "High"` without throwing.

**Validates: Requirements 11.4**

---

### Property 9: Trust score penalty additivity

*For any* combination of penalty conditions, the `trust_score` must equal `max(0, 100 − sum_of_applicable_penalties)` where penalties are: high narrative risk (−30), low verifiability (−20), one-sided perspective (−10), high uncertainty (−10).

**Validates: Requirements 8.2, 8.3, 8.4, 8.5, 8.6**

---

### Property 10: Explanation mentions all active penalty factors

*For any* `OutputTrustResult` where `trust_score < 100`, the `explanation` string must contain a reference to each factor that contributed a penalty deduction.

**Validates: Requirements 9.3**

---

## Error Handling

- **Unexpected engine error**: `analyzeOutput` wraps the full pipeline in `try/catch`. On error it returns a safe fallback `OutputTrustResult` with `trust_score: 100`, `trust_level: "High"`, and `explanation: "Trust analysis could not be completed."`.
- **Empty / whitespace-only text**: All modules handle empty strings gracefully — classifiers return empty arrays, detectors return zero counts, scorer returns 100.
- **Panel open error**: `TrustAnalysisPanel` catches render errors via an error boundary and displays a fallback message without crashing the chat.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required and complementary.

- **Unit tests**: specific examples per module (known sentences → expected claim type, known emotional words → expected trigger, boundary score values).
- **Property-based tests**: universal properties across randomly generated strings (score always in [0,100], level always consistent with score, etc.).

### Property-Based Testing Library

Use **[fast-check](https://github.com/dubzzz/fast-check)** (already available in the project). Configure each property test to run a minimum of **100 iterations**.

Tag format for each test:
```
// Feature: output-trust-analysis, Property N: <property_text>
```

### Property Test Mapping

| Property | Test description |
|---|---|
| Property 1 | Generate arbitrary strings; assert `trust_score` ∈ [0, 100] |
| Property 2 | Generate arbitrary strings; assert `trust_level` consistent with `trust_score` |
| Property 3 | Generate non-empty strings; assert every split sentence appears in `claims` with one type |
| Property 4 | Generate sentences containing uncertainty keywords; assert classified as `"speculation"` |
| Property 5 | Generate texts with 0, 1, 2+ trigger categories; assert `narrative_risk` matches count |
| Property 6 | Generate strings with 0, 1–2, 3+ uncertainty keywords; assert level matches count |
| Property 7 | Generate strings classified as `"balanced"`; assert contrasting phrase present |
| Property 8 | Assert empty string produces safe zero-issue result |
| Property 9 | Generate all 16 penalty combinations; assert score equals formula |
| Property 10 | Generate results with score < 100; assert explanation mentions each active factor |

### Unit Test Focus Areas

- `classifyClaims`: one test per claim type, priority ordering, empty string
- `detectNarrativeRisk`: each trigger category independently, combined triggers
- `checkVerifiability`: majority-fact, majority-opinion, mixed, empty
- `detectUncertainty`: 0, 1, 2, 3 keyword counts
- `analyzePerspective`: each contrasting phrase, no contrasting phrase
- `detectImpactedGroups`: group present, group + negative descriptor, no groups
- `computeTrustScore`: all penalty combinations, floor at 0
- `generateOutputExplanation`: each active factor, no factors
- `generateSuggestion`: one-sided, high narrative risk, no issues
- `TrustAnalysisPanel`: renders all sections, close button, Escape key dismissal
