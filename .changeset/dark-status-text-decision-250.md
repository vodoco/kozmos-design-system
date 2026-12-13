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
`text-warning-text`), TypeScript, Swift, Kotlin and the Android resources: a field's success and warning label and
message (decision 255), a result's Nearby walk, opening hours, a place's live status (decision 241), Notice, Alert, Toast's icon,
the map status pill's success, Tag, Chip and EmptyState in those emotions, and Figma's `Emotion/success/text` and
`Emotion/alert/text` variables. Each reads 4.5:1 or more on black, on the dark greys a panel, card or sheet paints
(10.03:1 and 9.97:1 on background/100), and on its own subtle fill (5.72:1 on success 0, 7.10:1 on alert 0), held by
`tokens:contrast:check`, which pins the step in each theme.

**On glass**, where RouteSummary draws a place's live status on the glass itself, Available in dark takes the success
text role, success 600, a green (5.57:1 over a saturated map, measured as decision 48 measures), where success 1000
read near-white. Light glass keeps success 1000 (6.16:1). The stylesheet sets the step on each Kozmos root for its own
theme, `--kozmos-glass-success-text`, as it sets the field wash, so a nested root of the other theme takes its own.
Status unknown keeps its text role on glass, alert 500 in dark (5.54:1); Busy keeps danger 800 in both.

**RouteOptionCard's warning is the alert text role, `text-warning-text`.** It was `text-warning-foreground`,
foreground 1000, the ink for a warning fill: white on the white card in light and black on the black card in dark, so
the warning could not be seen in either theme. Vue's RouteOptionCard, bridged to React's, follows.

SwiftUI and Compose draw a field's warning and success edge as React's field recipe does, `border-warning` and
`border-success`, the ramp's 800, where they drew the ramp's 600, and a status's label and message in the emotion's
text role, where they drew each ramp's 600 (decision 255 says which words take the role, on every platform). That is a
parity and contrast fix, not a change of the light tokens: the light values of every role and step above are
unchanged. The native changelogs say what moved. Figma binds the field's edge and focus ring at the ramp's 800, as the
code draws them, and RouteOptionCard's warning in the alert text role.
