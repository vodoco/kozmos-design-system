---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
"@kozmos-ds/tokens": patch
---

MapStatusPill takes route notices (GAP-338, decision 233). A new `info` tone draws a notice on the informative
surface under its own ink, with an info circle, for AdaptiveMapShell's `status` slot. Every pill's words are now
12 on 15 beside a 20px mark (were 13/16 and 24), and run to three lines at most, ending in "…" while the whole
text is still announced. A status should say at most 60 characters (`MAP_STATUS_PILL_MAX_CHARACTERS`); past that
it warns once in development. The `warning` tone, Turn Back, now draws the `turn-back` glyph. AdaptiveMapShell
keeps the status between the bottom corners and never draws it over them: where the corners leave no middle slot
it is not drawn and is still announced (it used to rise above them).
The component contracts gain `mapStatusPill` (12/15 words, a 20 mark, three lines, 60 characters), which the
contract check holds every platform to.
