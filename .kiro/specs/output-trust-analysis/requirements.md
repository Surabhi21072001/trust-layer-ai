# Requirements Document

## Introduction

The Output Trust Analysis feature adds a post-generation analysis layer to the existing LLM chat interface. After the LLM produces a response, users can trigger a structured trust analysis of that output by clicking an info icon (ⓘ) attached to each assistant message bubble. A "Trust Analysis" panel then displays a breakdown of claim types, narrative risk, verifiability, uncertainty, perspective balance, impacted groups, an overall trust score, a plain-language explanation, and a suggested reframing — all computed client-side using rule-based logic with no ML models.

The feature is applied exclusively to LLM output (assistant messages). It does not touch the existing prompt input, redaction overlay, or input-side trust engine.

## Glossary

- **Output_Trust_Engine**: The client-side module that receives an LLM response string and returns a structured `OutputTrustResult` object.
- **Trust_Analysis_Panel**: The UI panel (side panel or modal) that displays the structured analysis of a single LLM response.
- **Claim**: A single sentence or clause extracted from the LLM response, classified by type.
- **Claim_Classifier**: The module that splits the response into sentences and assigns each a `ClaimType`.
- **Narrative_Risk_Detector**: The module that scans the response for generalizations, bias/stereotypes, emotionally loaded language, and leading narratives.
- **Verifiability_Checker**: The module that assesses how objectively testable the overall response is.
- **Uncertainty_Detector**: The module that counts hedging/uncertainty keywords and returns a level.
- **Perspective_Analyzer**: The module that detects whether the response presents a one-sided or balanced viewpoint.
- **Impacted_Group_Detector**: The module that identifies mentions of social, demographic, or professional groups.
- **Trust_Scorer**: The module that computes a numeric trust score (0–100) by applying penalties to a baseline of 100.
- **Explanation_Engine**: The module that generates a short plain-language summary of detected issues.
- **Suggestion_Engine**: The module that produces a reframing suggestion for the response.
- **Assistant_Message**: An LLM-generated response rendered as a message bubble in the chat interface.
- **Info_Icon**: The ⓘ button rendered adjacent to each Assistant_Message that triggers the Trust_Analysis_Panel.

---

## Requirements

### Requirement 1: Info Icon on Assistant Messages

**User Story:** As a user, I want an info icon next to each LLM response, so that I can trigger a trust analysis of that specific message on demand.

#### Acceptance Criteria

1. THE Chat_Interface SHALL render an Info_Icon (ⓘ) adjacent to every Assistant_Message bubble.
2. WHEN a user clicks the Info_Icon, THE Chat_Interface SHALL open the Trust_Analysis_Panel for the corresponding Assistant_Message.
3. WHEN the Trust_Analysis_Panel is open and the user dismisses it, THE Chat_Interface SHALL close the panel and return to the normal chat view.
4. THE Info_Icon SHALL be visually distinct and accessible, with an `aria-label` of "View trust analysis".
5. THE Chat_Interface SHALL NOT modify the content or layout of existing user message bubbles when adding Info_Icons.

---

### Requirement 2: Claim Classification

**User Story:** As a user, I want each sentence in the LLM response classified by type, so that I can understand which parts are facts, opinions, speculation, or generalizations.

#### Acceptance Criteria

1. WHEN the Output_Trust_Engine receives an `output_text` string, THE Claim_Classifier SHALL split it into individual sentences.
2. THE Claim_Classifier SHALL classify each sentence as exactly one of: `"fact"`, `"opinion"`, `"generalization"`, or `"speculation"`.
3. WHEN a sentence contains the words `"is"`, `"are"`, or `"causes"` and no hedging or subjective language, THE Claim_Classifier SHALL classify it as `"fact"`.
4. WHEN a sentence contains the words `"may"`, `"might"`, or `"could"`, THE Claim_Classifier SHALL classify it as `"speculation"`.
5. WHEN a sentence contains group-level subject language (e.g., references to "all", "most", "every", or named demographic groups without qualification), THE Claim_Classifier SHALL classify it as `"generalization"`.
6. WHEN a sentence contains subjective or evaluative language (e.g., "best", "worst", "beautiful", "terrible", "should", "must"), THE Claim_Classifier SHALL classify it as `"opinion"`.
7. WHEN multiple classification rules apply to a single sentence, THE Claim_Classifier SHALL apply them in priority order: `speculation` > `generalization` > `opinion` > `fact`.
8. THE Claim_Classifier SHALL return a `claims` array where each element contains the original sentence text and its assigned `ClaimType`.

---

### Requirement 3: Narrative Risk Detection

**User Story:** As a user, I want to know if the LLM response contains risky narrative patterns, so that I can be aware of potential bias or manipulation.

#### Acceptance Criteria

1. WHEN the Output_Trust_Engine receives an `output_text` string, THE Narrative_Risk_Detector SHALL scan it for the following trigger categories: generalizations, bias/stereotypes, emotionally loaded language, and leading narratives.
2. THE Narrative_Risk_Detector SHALL detect generalizations by identifying sentences classified as `"generalization"` by the Claim_Classifier.
3. THE Narrative_Risk_Detector SHALL detect emotionally loaded language by matching a predefined list of emotionally charged words (e.g., "outrageous", "devastating", "alarming", "shocking", "crisis").
4. THE Narrative_Risk_Detector SHALL detect leading narratives by identifying rhetorical question patterns or presupposition phrases (e.g., "isn't it obvious", "everyone knows", "clearly").
5. THE Narrative_Risk_Detector SHALL detect bias/stereotypes by identifying co-occurrence of a named demographic group with a negative or absolute descriptor.
6. WHEN no trigger categories are detected, THE Narrative_Risk_Detector SHALL return a `narrative_risk` level of `"low"` and an empty `triggers` array.
7. WHEN one trigger category is detected, THE Narrative_Risk_Detector SHALL return a `narrative_risk` level of `"medium"`.
8. WHEN two or more trigger categories are detected, THE Narrative_Risk_Detector SHALL return a `narrative_risk` level of `"high"`.
9. THE Narrative_Risk_Detector SHALL return the list of detected trigger category names in the `triggers` array.

---

### Requirement 4: Verifiability Check

**User Story:** As a user, I want to know how verifiable the LLM response is, so that I can judge whether to trust its claims without independent research.

#### Acceptance Criteria

1. WHEN the Output_Trust_Engine receives an `output_text` string, THE Verifiability_Checker SHALL assess the overall verifiability of the response.
2. WHEN the majority of sentences are classified as `"fact"` by the Claim_Classifier, THE Verifiability_Checker SHALL return a `verifiability` level of `"high"`.
3. WHEN the majority of sentences are classified as `"opinion"` or `"generalization"`, THE Verifiability_Checker SHALL return a `verifiability` level of `"low"`.
4. WHEN neither `"high"` nor `"low"` conditions are met, THE Verifiability_Checker SHALL return a `verifiability` level of `"medium"`.
5. THE Verifiability_Checker SHALL return a human-readable `reason` string explaining the assigned level.

---

### Requirement 5: Uncertainty Detection

**User Story:** As a user, I want to know how uncertain the LLM response is, so that I can calibrate how much confidence to place in its statements.

#### Acceptance Criteria

1. WHEN the Output_Trust_Engine receives an `output_text` string, THE Uncertainty_Detector SHALL scan it for the following uncertainty keywords: `"may"`, `"might"`, `"could"`, `"possibly"`, `"perhaps"`, `"unclear"`, `"uncertain"`.
2. WHEN zero uncertainty keywords are found, THE Uncertainty_Detector SHALL return an `uncertainty` level of `"low"`.
3. WHEN one or two uncertainty keywords are found, THE Uncertainty_Detector SHALL return an `uncertainty` level of `"medium"`.
4. WHEN three or more uncertainty keywords are found, THE Uncertainty_Detector SHALL return an `uncertainty` level of `"high"`.

---

### Requirement 6: Perspective Analysis

**User Story:** As a user, I want to know whether the LLM response presents a balanced or one-sided view, so that I can seek additional perspectives if needed.

#### Acceptance Criteria

1. WHEN the Output_Trust_Engine receives an `output_text` string, THE Perspective_Analyzer SHALL determine whether the response is `"balanced"` or `"one-sided"`.
2. WHEN the response contains at least one contrasting phrase (e.g., `"however"`, `"on the other hand"`, `"alternatively"`, `"in contrast"`, `"that said"`, `"nevertheless"`), THE Perspective_Analyzer SHALL return `"balanced"`.
3. WHEN the response contains no contrasting phrases, THE Perspective_Analyzer SHALL return `"one-sided"`.

---

### Requirement 7: Impacted Group Detection

**User Story:** As a user, I want to know which social or demographic groups are mentioned in the LLM response, so that I can be alert to potential stereotyping or bias.

#### Acceptance Criteria

1. WHEN the Output_Trust_Engine receives an `output_text` string, THE Impacted_Group_Detector SHALL scan it for mentions of social, demographic, or professional groups from a predefined list (e.g., immigrants, women, minorities, elderly, youth, specific professions).
2. THE Impacted_Group_Detector SHALL return an `affected_groups` array listing all detected group names.
3. WHEN a detected group co-occurs with a negative or absolute descriptor within the same sentence, THE Impacted_Group_Detector SHALL include a `risk_type` of `"stereotyping"` in the result.
4. WHEN no groups are detected, THE Impacted_Group_Detector SHALL return an empty `affected_groups` array and no `risk_type`.

---

### Requirement 8: Trust Score Computation

**User Story:** As a user, I want a single numeric trust score for the LLM response, so that I can quickly gauge its overall reliability.

#### Acceptance Criteria

1. THE Trust_Scorer SHALL initialize the score at 100 for every response.
2. WHEN the `narrative_risk` level is `"high"`, THE Trust_Scorer SHALL deduct 30 points.
3. WHEN the `verifiability` level is `"low"`, THE Trust_Scorer SHALL deduct 20 points.
4. WHEN the `perspective` is `"one-sided"`, THE Trust_Scorer SHALL deduct 10 points.
5. WHEN the `uncertainty` level is `"high"`, THE Trust_Scorer SHALL deduct 10 points.
6. THE Trust_Scorer SHALL NOT allow the score to fall below 0.
7. WHEN the trust score is 70 or above, THE Trust_Scorer SHALL return a `level` of `"High"`.
8. WHEN the trust score is between 40 and 69 (inclusive), THE Trust_Scorer SHALL return a `level` of `"Medium"`.
9. WHEN the trust score is below 40, THE Trust_Scorer SHALL return a `level` of `"Low"`.

---

### Requirement 9: Explanation and Suggestion Generation

**User Story:** As a user, I want a plain-language explanation of the trust issues and a suggested improvement, so that I understand the analysis and know how to act on it.

#### Acceptance Criteria

1. WHEN the Output_Trust_Engine produces an `OutputTrustResult`, THE Explanation_Engine SHALL generate a single `explanation` string summarizing the detected issues.
2. WHEN no issues are detected (trust score is 100), THE Explanation_Engine SHALL return the explanation `"This response appears trustworthy with no detected issues."`.
3. THE Explanation_Engine SHALL mention each active penalty factor (high narrative risk, low verifiability, one-sided perspective, high uncertainty) in the explanation string when that factor contributed a deduction.
4. THE Suggestion_Engine SHALL generate a `suggestion` string recommending how the response could be improved or reframed.
5. WHEN the perspective is `"one-sided"`, THE Suggestion_Engine SHALL include a recommendation to present contrasting viewpoints.
6. WHEN the `narrative_risk` is `"high"`, THE Suggestion_Engine SHALL include a recommendation to use more neutral language.
7. WHEN no issues are detected, THE Suggestion_Engine SHALL return the suggestion `"No changes needed."`.

---

### Requirement 10: Trust Analysis Panel UI

**User Story:** As a user, I want a clearly structured panel showing all trust analysis sections, so that I can read the analysis at a glance.

#### Acceptance Criteria

1. THE Trust_Analysis_Panel SHALL display the following labeled sections in order: Trust Score, Narrative Risk, Verifiability, Uncertainty, Perspective, Impacted Groups, Explanation, Suggestions.
2. THE Trust_Analysis_Panel SHALL display the trust score as a numeric value alongside its level label (`"High"`, `"Medium"`, or `"Low"`), color-coded green for High, amber for Medium, and red for Low.
3. THE Trust_Analysis_Panel SHALL display the `claims` array as a list, with each claim's text and its `ClaimType` label.
4. THE Trust_Analysis_Panel SHALL display the `narrative_risk` level and the `triggers` list.
5. THE Trust_Analysis_Panel SHALL display the `affected_groups` list; WHEN the list is empty, THE Trust_Analysis_Panel SHALL display `"None detected"`.
6. WHEN the Trust_Analysis_Panel is opened, THE Output_Trust_Engine SHALL complete analysis and THE Trust_Analysis_Panel SHALL render within 200ms.
7. THE Trust_Analysis_Panel SHALL be dismissible via a close button or by pressing the Escape key.

---

### Requirement 11: Non-Interference with Existing Features

**User Story:** As a developer, I want the output trust analysis to be fully isolated from the existing input redaction and prompt analysis logic, so that adding this feature does not break any existing functionality.

#### Acceptance Criteria

1. THE Output_Trust_Engine SHALL operate exclusively on `output_text` strings and SHALL NOT import or invoke any function from the existing input-side `analyzePrompt` pipeline.
2. THE Output_Trust_Engine SHALL expose its own independent TypeScript types that do not extend or modify `Finding`, `AnalysisResult`, or `FindingCategory` from `src/lib/trust-engine/types.ts`.
3. THE Chat_Interface SHALL NOT alter the rendering, behavior, or props of the existing `PromptInput` or `AnalysisPanel` components when integrating the Output_Trust_Engine.
4. WHEN the Output_Trust_Engine throws an unexpected error, THE Chat_Interface SHALL catch it, display a fallback message in the Trust_Analysis_Panel, and continue normal operation.
