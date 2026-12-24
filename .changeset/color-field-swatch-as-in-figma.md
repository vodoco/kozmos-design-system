---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

The swatch in ColorPicker's field is Figma's (decision 294): a 24 square with corners of 6, 10 from the field's start, filled with the colour to its one ring in Chrome, Safari and Firefox. It was 32, with the browser's own padding and edge drawing a second rectangle inside it. The text starts where it did, and the panel and its presets are drawn as before.

On touch its target is still 44, centred on it, so it now starts at the field's own edge. With a mouse it is the 24 the swatch draws.
