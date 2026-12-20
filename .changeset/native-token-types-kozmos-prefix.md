---
"@kozmos-ds/tokens": patch
---

The Swift and Kotlin token types take the Kozmos prefix (decision 274, GAP-513): Swift's `ShadowToken`, `GlassEffectToken` and `CubicBezierToken` are `KozmosShadowToken`, `KozmosGlassEffectToken` and `KozmosCubicBezierToken`, and Kotlin's `GlassEffectToken` is `KozmosGlassEffectToken`. The old names stay one minor as deprecated aliases (`@available(*, deprecated, renamed:)`, `@Deprecated(ReplaceWith)`), so code that names them compiles with a warning. The CSS and TypeScript tokens are unchanged.
