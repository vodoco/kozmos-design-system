---
"@kozmos-ds/react": patch
---

FeedbackCard moves focus to its thanks after a submit (GAP-309): the Submit button left the page with the form, focus dropped to the body, and a screen reader was told nothing. Focus on Submit, or nowhere, now moves to the thanks' heading, which is read as it is focused and draws no ring; focus elsewhere on the page stays where it is.
