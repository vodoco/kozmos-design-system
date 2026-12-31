---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

Parts for an app a person installs and checks equipment with. Each is new or off until you ask for it:

- **LocationPin:** `status` marks a thing with a state, not a search result: a disc in the tone of `neutral`, `success`, `alert` or `danger`, each with a glyph of its own, its centre on the point. `icon` is drawn in place of the glyph. `label` is required with it and says the state in words. With `selected` it is the numbered pin, with its `number` where it has one. The type of a pin with a `status` is `LocationPinStatusProps`; `LocationPinProps` is what it was.
