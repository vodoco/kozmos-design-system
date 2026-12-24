---
---

`@kozmos-ds/styles` and `@kozmos-ds/react` need no release for the new Swift and Compose shadows: `packages/tokens/build.mjs`, which writes the token CSS styles inlines, changed only what it writes for Swift and Kotlin. Of the 22 files it builds, `KozmosShadows.swift` and `KozmosShadows.kt` alone differ from main's. `@kozmos-ds/tokens`' patches are `swift-shadows-as-soft-as-the-token.md` and `compose-shadows-carry-their-layers.md`.
