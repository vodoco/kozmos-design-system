---
"@kozmos-ds/tokens": patch
---

The Kotlin `KozmosShadows.kt` now holds each elevation role's shadow layers beside its height: the colour in the light and in the dark theme, the offset and the blur, and all three layers of the map control's. They are `internal`, for Kozmos's own Compose parts, and the `Dp` heights are unchanged. The build stops when a shadow has no dark value, where it wrote the light one for both. The CSS, TypeScript and Swift files are unchanged.
