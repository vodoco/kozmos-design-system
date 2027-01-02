---
"@kozmos-ds/react": patch
---

**A map's top corner no longer covers the turn on a phone on its side.** With a `ManoeuvreCard` in `topBar` and no panel open, `AdaptiveMapShell` drew the corner button at the turn's side over the card's start. The top corners now stand beside the turn, as they do with a panel under it.
