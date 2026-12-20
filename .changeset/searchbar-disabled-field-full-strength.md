---
"@kozmos-ds/styles": patch
"@kozmos-ds/react": patch
---

A disabled SearchBar's field keeps its full strength in iOS Safari, which dims a disabled field to 0.4 of its own accord (measured in Safari 26.5): `kozmos-searchbar-input` takes `disabled:opacity-100`, as Search's `kozmos-input` already does, so the bar dims its query by colour alone, the muted foreground (decision 267). Desktop browsers drew it so already.
