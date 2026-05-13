# Design Document: Live Prompt Trust Engine

## Overview

The Live Prompt Trust Engine is a fully client-side React/Next.js module. It intercepts every keystroke in a prompt input, debounces analysis, runs a pipeline of modular detectors, computes a risk score, generates a redacted clean prompt, and drives both an overlay-highlight input and a side analysis panel — all within a 200ms window.

No backend is required for the MVP. All detection is regex- and list-based, running entirely in the browser.

---

## Architecture

```mermaid
flowchart TD
    User([User types]) --> PromptInput[PromptInput Component]
    PromptInput -- onChange debounced 100-200ms --> AnalysisEngine[Analysis Engine]
    AnalysisEngine --> DetectorPipeline[Detector Pipeline]
    DetectorPipeline --> APIKeyDetector[API Key Detector]
    DetectorPipeline --> EmailDetector[Email Detector]
    DetectorPipeline --> PhoneDetector[Phone Detector]
    DetectorPipeline --> KeywordDetector[Keyword Detector]
    DetectorPipeline --> IdentityDetector[Identity Detector]
    DetectorPipeline --> Findings[Findings: Span[]  ]
    Findings --> RiskScorer[Risk Scorer]
    Findings --> CleanPromptGenerator[Clean Prompt Generator]
    Findings --> ExplanationGenerator[Explanation Generator]
    RiskScorer --> AnalysisPanel[Analysis Panel Component]
    CleanPromptGenerator --> AnalysisPanel
    ExplanationGenerator --> AnalysisPanel
    Findings --> HighlightRenderer[Highlight Renderer]
    HighlightRenderer --> PromptInput
```

The system is split into two layers:

- **Pure logic layer** (framework-agnostic TypeScript): detectors, scorer, clean prompt generator, explanation generator. Fully unit- and property-testable.
- **UI layer** (React components): `PromptInput` with overlay highlighting, `AnalysisPanel` with findings, score, clean prompt, and action buttons.

---

## Components and Interfaces

### Core Types

```typescript
type FindingCategory =
  | 'api-key'
  | 'email'
  | 'phone'
  | 'keyword'
  | 'identity';

interface Finding {
  category: FindingCategory;
  start: number;   // inclusive index into prompt string
  end: number;     // exclusive index into prompt string
  matchedText: string;
}

interface AnalysisResult {
  findings: Finding[];
  riskScore: number;          // 0–100
  riskBand: 'Low' | 'Medium' | 'High';
  cleanPrompt: string;
  explanation: string;
}
```

### Detector Pipeline

Each detector is a pure function:

```typescript
type Detector = (prompt: string) => Finding[];
```

Detectors are composed by the Analysis Engine:

```typescript
function runDetectors(prompt: string, detectors: Detector[]): Finding[] {
  return detectors.flatMap(d => d(prompt));
}
```

Individual detectors:

| Detector | Pattern / Source |
|---|---|
| `detectApiKeys` | `/sk-[a-zA-Z0-9]+/g` |
| `detectEmails` | Standard RFC-5322-lite regex |
| `detectPhones` | 10-digit with optional separators `(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})` |
| `detectKeywords` | Case-insensitive match for `password`, `secret` |
| `detectIdentities` | Exact phrase match against configurable name list |

### Risk Scorer

```typescript
const PENALTIES: Record<FindingCategory, number> = {
  'api-key':  40,
  'email':    20,
  'phone':    20,
  'keyword':  20,
  'identity': 20,
};

function computeRiskScore(findings: Finding[]): number {
  const raw = findings.reduce((acc, f) => acc - PENALTIES[f.category], 100);
  return Math.max(0, raw);
}

function getRiskBand(score: number): 'Low' | 'Medium' | 'High' {
  if (score >= 80) return 'Low';
  if (score >= 50) return 'Medium';
  return 'High';
}
```

### Clean Prompt Generator

Applies redactions from right to left (by descending `start` index) to avoid index drift:

```typescript
const REDACTION_TOKENS: Record<FindingCategory, string> = {
  'api-key':  '[REDACTED API KEY]',
  'email':    '[REDACTED EMAIL]',
  'phone':    '[REDACTED PHONE]',
  'keyword':  '[REDACTED]',
  'identity': '[PERSON]',
};

function generateCleanPrompt(prompt: string, findings: Finding[]): string {
  const sorted = [...findings].sort((a, b) => b.start - a.start);
  return sorted.reduce(
    (text, f) => text.slice(0, f.start) + REDACTION_TOKENS[f.category] + text.slice(f.end),
    prompt
  );
}
```

### Explanation Generator

```typescript
function generateExplanation(findings: Finding[]): string {
  if (findings.length === 0) return 'This prompt appears safe.';
  const hasSensitive = findings.some(f =>
    ['api-key', 'email', 'phone', 'keyword'].includes(f.category)
  );
  const hasIdentity = findings.some(f => f.category === 'identity');
  const parts: string[] = [];
  if (hasSensitive) parts.push('sensitive credentials or personal data');
  if (hasIdentity) parts.push('identifiable individuals');
  return `This prompt contains ${parts.join(' and ')}.`;
}
```

### Analysis Engine (orchestrator)

```typescript
function analyzePrompt(prompt: string): AnalysisResult {
  const findings = runDetectors(prompt, ALL_DETECTORS);
  const riskScore = computeRiskScore(findings);
  return {
    findings,
    riskScore,
    riskBand: getRiskBand(riskScore),
    cleanPrompt: generateCleanPrompt(prompt, findings),
    explanation: generateExplanation(findings),
  };
}
```

### React Components

**`PromptInput`**
- Renders a `<div contentEditable>` (or a `<textarea>` + absolutely-positioned overlay `<div>`) that mirrors text and injects `<mark>` spans for each finding.
- Preferred approach: `<textarea>` + sibling overlay `<div>` with identical font/padding, pointer-events none. The overlay contains the same text with `<mark>` spans injected at finding positions.
- Exposes `onPromptChange(text: string)` callback.
- Accepts `findings: Finding[]` prop to render highlights.
- Tooltip: rendered as a small absolutely-positioned `<span>` shown on `mouseenter` of a `<mark>`.

**`AnalysisPanel`**
- Accepts `result: AnalysisResult` prop.
- Sections: Sensitive Data list, Identity list, Risk Score badge, Explanation text, Clean Prompt output, Copy button, Replace button.
- Copy button calls `navigator.clipboard.writeText(result.cleanPrompt)` and shows a transient "Copied!" label.
- Replace button calls `onReplacePrompt(result.cleanPrompt)` callback passed from parent.

**`LivePromptTrustEngine` (root)**
- Holds prompt state and `AnalysisResult` state.
- Wires debounced `analyzePrompt` call on prompt change.
- Passes findings down to `PromptInput`, result down to `AnalysisPanel`.
- Handles "Replace in input" by updating prompt state.

---

## Data Models

```typescript
// Finding — a single detected span
interface Finding {
  category: FindingCategory;
  start: number;
  end: number;
  matchedText: string;
}

// AnalysisResult — full output of one analysis pass
interface AnalysisResult {
  findings: Finding[];
  riskScore: number;
  riskBand: 'Low' | 'Medium' | 'High';
  cleanPrompt: string;
  explanation: string;
}

// Identity list (configurable)
const KNOWN_IDENTITIES: string[] = ['Elon Musk', 'Barack Obama'];
```

Invariant: for every `Finding f`, `0 <= f.start < f.end <= prompt.length`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Finding span bounds invariant

*For any* prompt string and any finding produced by the detector pipeline, `finding.start >= 0`, `finding.end > finding.start`, and `finding.end <= prompt.length`.

**Validates: Requirements 1.2, 1.3, 1.4, 1.5, 2.2**

---

### Property 2: Clean prompt round-trip length consistency

*For any* prompt string, the Clean_Prompt produced by `generateCleanPrompt` must have the same number of non-redacted characters as the original prompt minus the characters covered by findings (i.e., no characters outside finding spans are dropped or duplicated).

**Validates: Requirements 7.1, 7.7, 7.8**

---

### Property 3: Clean prompt redaction completeness

*For any* prompt string, after applying `generateCleanPrompt`, none of the `matchedText` values from the original findings should appear in the resulting Clean_Prompt (assuming no matched text equals its own redaction token).

**Validates: Requirements 7.2, 7.3, 7.4, 7.5, 7.6**

---

### Property 4: Risk score bounds

*For any* prompt string, `computeRiskScore` must return a value in the range `[0, 100]`.

**Validates: Requirements 5.1, 5.6**

---

### Property 5: Risk score monotonicity

*For any* two prompts A and B where B's findings are a strict superset of A's findings, `computeRiskScore(B) <= computeRiskScore(A)`.

**Validates: Requirements 5.2, 5.3, 5.4, 5.5**

---

### Property 6: Risk band consistency

*For any* risk score, `getRiskBand` must return exactly one of `'Low'`, `'Medium'`, or `'High'`, and the mapping must be consistent with the defined score bands (80–100 → Low, 50–79 → Medium, <50 → High).

**Validates: Requirements 5.7, 5.8, 5.9**

---

### Property 7: Empty prompt safety

*For any* empty string input, the detector pipeline must return zero findings, the risk score must be 100, the risk band must be "Low", and the clean prompt must equal the original (empty) string.

**Validates: Requirements 1.6, 5.1, 7.8**

---

### Property 8: Detector modularity — no cross-contamination

*For any* prompt string, running each detector independently and unioning the results must produce the same set of findings as running all detectors together through `runDetectors`.

**Validates: Requirements 1.7, 10.3**

---

### Property 9: Replace-in-input idempotence

*For any* prompt string, replacing the input with the Clean_Prompt and then re-analyzing must produce a Clean_Prompt identical to the first Clean_Prompt (i.e., applying redaction twice is idempotent).

**Validates: Requirements 8.3**

---

## Error Handling

- **Malformed input**: All detectors use `try/catch` around regex execution. On error, the detector returns an empty array and logs a non-sensitive error message (no raw prompt text logged).
- **Clipboard failure**: If `navigator.clipboard.writeText` rejects, the Copy button shows a "Failed to copy" message instead of "Copied!".
- **Empty / whitespace-only prompt**: Treated as zero findings; no error thrown.
- **Overlapping findings**: The clean prompt generator processes findings sorted by descending start index, so overlapping spans are handled without index corruption. Overlapping highlights in the UI are rendered as separate `<mark>` spans; nested marks are avoided by design (detectors are designed to produce non-overlapping spans within a category).

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required and complementary.

- **Unit tests** cover specific examples, edge cases, and error conditions (e.g., "the string `sk-abc123` is detected as an API key", "empty string returns score 100").
- **Property-based tests** verify universal correctness across randomly generated inputs (e.g., "for any string, risk score is always in [0, 100]").

### Property-Based Testing Library

Use **[fast-check](https://github.com/dubzzz/fast-check)** (TypeScript/JavaScript). Configure each property test to run a minimum of **100 iterations**.

Each property test must be tagged with a comment:

```
// Feature: live-prompt-trust-engine, Property N: <property_text>
```

### Property Test Mapping

| Property | Test description |
|---|---|
| Property 1 | Generate arbitrary strings; assert all finding bounds are valid |
| Property 2 | Generate arbitrary strings; assert clean prompt preserves non-finding characters |
| Property 3 | Generate strings containing known patterns; assert matched text absent from clean prompt |
| Property 4 | Generate arbitrary strings; assert score in [0, 100] |
| Property 5 | Generate pairs of prompts (subset/superset findings); assert score ordering |
| Property 6 | Generate arbitrary scores in [0, 100]; assert band is one of three values and correct |
| Property 7 | Assert empty string produces zero findings, score 100, band Low, clean = original |
| Property 8 | Generate arbitrary strings; assert union of individual detectors equals combined run |
| Property 9 | Generate strings with detectable patterns; assert double-redaction is idempotent |

### Unit Test Focus Areas

- Each detector: known positive patterns, known negative patterns, edge cases (partial matches, case variants)
- Risk scorer: boundary values (score = 80, 79, 50, 49, 0)
- Clean prompt generator: multiple simultaneous findings of different types, no findings
- Explanation generator: all-sensitive, all-identity, mixed, empty
- UI components: snapshot tests for highlight rendering, clipboard mock for copy button
