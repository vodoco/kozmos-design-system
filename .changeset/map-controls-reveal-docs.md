---
"@kozmos-ds/react": patch
---

MapControlsGroup's `locationRevealOnChange` doc comment says what the prop does (decision 135, GAP-117): the location control widens when its pressed state or its words change, from off to following and from heading to off, and not from following to heading, where the words stay "On" and the control stays pressed. It promised a reveal on every change of mode. Nothing else changes.
