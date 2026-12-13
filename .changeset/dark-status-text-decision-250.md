---
"@kozmos-ds/tokens": minor
"@kozmos-ds/styles": minor
"@kozmos-ds/react": minor
---

**A visible change in the dark theme: success and warning text read green and amber (the owner's ruling of 13 Dec,
decision 250, GAP-373).** In dark, `Semantics.Emotion.success.text` moves from success 900 (#CBF5E0, near-white) to
success 600 (#4BDC93, 11.96:1 on black), and `Semantics.Emotion.alert.text` from alert 900 (#FEEED0) to alert 500
(#FAB735, 11.89:1). Danger's stays 700, and the light theme is unchanged. Near-white, "Available" and "Status unknown"
looked alike beside Busy's pink. The change is system-wide: everything drawn in the two roles follows it, in CSS
(`--semantics-emotion-success-text`, `--semantics-emotion-alert-text`), the Tailwind utilities (`text-success-text`,
`text-warning-text`), TypeScript, Swift, Kotlin and the Android resources: a field's success and warning message and
its value, a result's Nearby walk, opening hours, a place's live status (decision 241), Notice, Alert, Toast's icon,
the map status pill's success, Tag, Chip and EmptyState in those emotions, and Figma's `Emotion/success/text` and
`Emotion/alert/text` variables. Each reads 4.5:1 or more on black, on the dark greys a panel, card or sheet paints
(10.03:1 and 9.97:1 on background/100), and on its own subtle fill (5.72:1 on success 0, 7.10:1 on alert 0), held by
`tokens:contrast:check`, which pins the step in each theme.
