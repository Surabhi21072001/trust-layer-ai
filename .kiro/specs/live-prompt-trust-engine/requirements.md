# Requirements Document

## Introduction

The Live Prompt Trust Engine is a real-time prompt analysis system embedded in a React/Next.js frontend. As users type into a prompt input box, the system detects sensitive and risky information (API keys, emails, phone numbers, password keywords, and known individuals), visually highlights issues inline, computes a risk score, generates a redacted clean prompt, and provides explanations — all before any content is sent to an LLM.

## Glossary

- **Detector**: A module responsible for identifying a specific category of sensitive or risky content within a prompt string.
- **Highlight**: A visual overlay span applied to a substring of the prompt that marks it as sensitive or risky.
- **Clean_Prompt**: The version of the user's prompt where all detected sensitive spans have been replaced with redaction tokens.
- **Risk_Score**: A numeric value (0–100) representing the overall safety of the prompt, derived by subtracting penalties for each detected issue.
- **Analysis_Panel**: The side panel UI component that displays categorized findings and the risk score.
- **Prompt_Input**: The rich text input area that renders the user's prompt with overlay highlights.
- **Redaction_Token**: A placeholder string (e.g., `[REDACTED API KEY]`) that replaces a sensitive span in the Clean_Prompt.
- **Debounce**: A technique that delays processing until the user has stopped typing for a specified interval.

---

## Requirements

### Requirement 1: Real-Time Sensitive Data Detection

**User Story:** As a user, I want the system to detect sensitive data in my prompt as I type, so that I am aware of risky content before sending it to an AI system.

#### Acceptance Criteria

1. WHEN a user types or modifies text in the Prompt_Input, THE Detector SHALL analyze the updated text within 200ms of the last keystroke (debounced).
2. THE Detector SHALL identify API key patterns matching the regex `sk-[a-zA-Z0-9]+` and classify them as sensitive data.
3. THE Detector SHALL identify email addresses matching standard email regex and classify them as sensitive data.
4. THE Detector SHALL identify 10-digit phone numbers (with or without common separators) and classify them as sensitive data.
5. THE Detector SHALL identify occurrences of the keywords `password` and `secret` (case-insensitive) and classify them as sensitive data.
6. IF the Prompt_Input contains no detectable sensitive data, THEN THE Detector SHALL return an empty findings list.
7. THE Detector SHALL support simultaneous detection of multiple categories within a single prompt without omitting any match.

---

### Requirement 2: Identity Detection

**User Story:** As a user, I want the system to flag known individuals mentioned in my prompt, so that I am aware of potential identity and consent concerns.

#### Acceptance Criteria

1. THE Detector SHALL maintain a predefined list of known individual names (at minimum: "Elon Musk", "Barack Obama").
2. WHEN a prompt contains a name from the predefined list, THE Detector SHALL classify that span as an identity finding.
3. THE Detector SHALL perform name matching case-insensitively.
4. WHERE the predefined name list is extended, THE Detector SHALL detect all names in the updated list without requiring changes to detection logic.

---

### Requirement 3: Live Highlight Rendering

**User Story:** As a user, I want sensitive and risky spans visually highlighted inside the prompt input as I type, so that I can immediately see what content is flagged.

#### Acceptance Criteria

1. WHEN the Detector produces findings, THE Prompt_Input SHALL render a color-coded highlight overlay over each detected span within 100ms of the detection result being available.
2. THE Prompt_Input SHALL render API key findings with a red highlight color.
3. THE Prompt_Input SHALL render identity findings with a yellow highlight color.
4. THE Prompt_Input SHALL render general risk findings (password/secret keywords) with an orange highlight color.
5. THE Prompt_Input SHALL render email and phone number findings with a red highlight color.
6. WHEN multiple findings exist in the same prompt, THE Prompt_Input SHALL render all highlights simultaneously without overlap or omission.
7. THE Prompt_Input SHALL not flicker or reset the cursor position during highlight re-renders triggered by typing.

---

### Requirement 4: Tooltip on Hover

**User Story:** As a user, I want to see an explanation when I hover over a highlighted span, so that I understand why that content was flagged.

#### Acceptance Criteria

1. WHEN a user hovers over a highlighted span, THE Prompt_Input SHALL display a tooltip describing the finding type.
2. THE Prompt_Input SHALL display the tooltip text "API Key detected – will be redacted" for API key highlights.
3. THE Prompt_Input SHALL display the tooltip text "Email detected – will be redacted" for email highlights.
4. THE Prompt_Input SHALL display the tooltip text "Phone number detected – will be redacted" for phone number highlights.
5. THE Prompt_Input SHALL display the tooltip text "Person detected – consent may be required" for identity highlights.
6. THE Prompt_Input SHALL display the tooltip text "Sensitive keyword detected – will be redacted" for password/secret keyword highlights.
7. WHEN a user moves the cursor away from a highlighted span, THE Prompt_Input SHALL dismiss the tooltip.

---

### Requirement 5: Risk Scoring

**User Story:** As a user, I want to see a risk score for my prompt, so that I can quickly gauge how risky it is before sending.

#### Acceptance Criteria

1. THE Risk_Score SHALL be initialized at 100 for any prompt.
2. WHEN an API key is detected, THE Risk_Score SHALL be reduced by 40 points per occurrence.
3. WHEN an email address is detected, THE Risk_Score SHALL be reduced by 20 points per occurrence.
4. WHEN a phone number is detected, THE Risk_Score SHALL be reduced by 20 points per occurrence.
5. WHEN an identity finding is detected, THE Risk_Score SHALL be reduced by 20 points per occurrence.
6. THE Risk_Score SHALL not fall below 0.
7. WHEN the Risk_Score is between 80 and 100 (inclusive), THE Analysis_Panel SHALL display the risk band as "Low".
8. WHEN the Risk_Score is between 50 and 79 (inclusive), THE Analysis_Panel SHALL display the risk band as "Medium".
9. WHEN the Risk_Score is below 50, THE Analysis_Panel SHALL display the risk band as "High".
10. WHEN the prompt changes, THE Analysis_Panel SHALL update the displayed Risk_Score and risk band to reflect the current findings.

---

### Requirement 6: Analysis Panel

**User Story:** As a user, I want a side panel that summarizes all detected issues and the risk score, so that I have a clear overview of my prompt's safety.

#### Acceptance Criteria

1. THE Analysis_Panel SHALL display a "Sensitive Data" section listing each detected API key, email, and phone number finding.
2. THE Analysis_Panel SHALL display an "Identity" section listing each detected identity finding.
3. THE Analysis_Panel SHALL display the current Risk_Score and its corresponding risk band label.
4. WHEN no findings are present, THE Analysis_Panel SHALL display an empty state indicating the prompt is safe.
5. WHEN findings change due to prompt edits, THE Analysis_Panel SHALL update its content in real time without requiring a manual refresh.

---

### Requirement 7: Clean Prompt Generation

**User Story:** As a user, I want a redacted version of my prompt generated automatically, so that I can safely share or send it without exposing sensitive data.

#### Acceptance Criteria

1. WHEN findings are present, THE Clean_Prompt SHALL be generated by replacing each detected sensitive span with its corresponding Redaction_Token.
2. THE Clean_Prompt SHALL replace API key spans with the token `[REDACTED API KEY]`.
3. THE Clean_Prompt SHALL replace email spans with the token `[REDACTED EMAIL]`.
4. THE Clean_Prompt SHALL replace phone number spans with the token `[REDACTED PHONE]`.
5. THE Clean_Prompt SHALL replace identity spans with the token `[PERSON]`.
6. THE Clean_Prompt SHALL replace password/secret keyword spans with the token `[REDACTED]`.
7. WHEN multiple findings of different types exist, THE Clean_Prompt SHALL apply all redactions correctly without corrupting surrounding text.
8. WHEN no findings are present, THE Clean_Prompt SHALL be identical to the original prompt text.

---

### Requirement 8: Clean Prompt Output UI

**User Story:** As a user, I want to copy or replace my prompt with the clean version instantly, so that I can act on the safety recommendation without friction.

#### Acceptance Criteria

1. THE Analysis_Panel SHALL display the generated Clean_Prompt text in a read-only output area.
2. WHEN a user clicks the "Copy" button, THE Analysis_Panel SHALL copy the Clean_Prompt text to the system clipboard.
3. WHEN a user clicks the "Replace in input" button, THE Prompt_Input SHALL replace its current content with the Clean_Prompt text and re-run detection.
4. WHEN the Clean_Prompt is copied successfully, THE Analysis_Panel SHALL provide brief visual confirmation to the user.

---

### Requirement 9: Explanation Generation

**User Story:** As a user, I want a plain-language explanation of why my prompt is risky, so that I understand the nature of the detected issues.

#### Acceptance Criteria

1. WHEN findings are present, THE Analysis_Panel SHALL display a human-readable explanation summarizing the categories of issues detected.
2. THE Analysis_Panel SHALL include mention of sensitive credentials in the explanation when API key, email, phone, or password/secret findings are present.
3. THE Analysis_Panel SHALL include mention of identifiable individuals in the explanation when identity findings are present.
4. WHEN no findings are present, THE Analysis_Panel SHALL display an explanation indicating the prompt appears safe.

---

### Requirement 10: Robustness and Performance

**User Story:** As a developer, I want the system to handle edge cases and long prompts gracefully, so that users never experience crashes or degraded performance.

#### Acceptance Criteria

1. WHEN the Prompt_Input receives malformed or unexpected input (e.g., special characters, emoji, null-like strings), THE Detector SHALL process it without throwing an unhandled exception.
2. WHILE the prompt length is between 500 and 1000 characters, THE Detector SHALL complete analysis and THE Prompt_Input SHALL render highlights within the 200ms debounce window.
3. THE Detector SHALL be structured as independent, modular detection functions so that new detectors can be added without modifying existing detector logic.
4. THE system SHALL not log or persist raw sensitive data from the Prompt_Input.
