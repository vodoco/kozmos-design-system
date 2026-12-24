---
"@kozmos-ds/tokens": patch
---

`KozmosShadows.swift` draws the raised, floating and overlay elevations as soft as the web does: each radius is half its token's blur, 2, 4 and 8 where they were 4, 8 and 16, because SwiftUI draws a radius as a blur twice its size. `kozmosElevation(_:)` casts the shadow from the view's outline alone, not from each word and button in it. The CSS, TypeScript and Kotlin outputs are unchanged.
