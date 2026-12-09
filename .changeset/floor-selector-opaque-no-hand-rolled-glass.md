---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

FloorSelector's stepper and lists draw on the opaque page surface, as SwiftUI and Compose do, and AdaptiveMapShell's veil over a map that is not ready keeps its 80% surface without a blur: both wrote their own translucent fill and blur outside the glass role (GAP-301).
