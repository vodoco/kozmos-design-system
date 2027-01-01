---
"@kozmos-ds/react": minor
---

A code to scan, and the card that says what it opens:

- **QRCode** is new: a text, usually a web address, as a code to scan. `value` is the text and `label` says what the code opens, which is all a screen reader finds: one image with that name. It is black on a white tile in the dark theme and in forced colours too, never mirrored, and its squares are whole pixels of the screen. `size` is the tile, 132 unless you say, and `errorCorrection` is how much of the code can be lost: `medium` unless you say. No text draws nothing, and neither does one too long for a code, which development warns about. Kozmos makes the code itself, so your app takes no library for it. `THIRD-PARTY-NOTICES` has the licence of the one project its encoder takes two tables from.
- **ScanCard** is new: a QRCode with a `title` and a `description` on a pale grey card, for a place inside another card: a route to take along on a phone. The code stands beside its words, or over them with `orientation="vertical"`. In a narrow card or in large text, the words go under the code.
