---
"@kozmos-ds/react": patch
---

A Slider whose single thumb has no name — no `label`, `aria-label`, `aria-labelledby` or `thumbLabels` — now says so in development, once a page, as an untitled radio card does (GAP-297): nothing named it to a screen reader, and nothing said so. A range's thumbs are named as before. The `recipes` module gains `sliderThumbsNamed` and `UNNAMED_SLIDER_WARNING`.
