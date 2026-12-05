---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

RouteSummary's End, in the navigation layout, is a rounded rectangle at the Button's own corner instead of a pill
(decision 234), as SwiftUI and Compose already drew it. The docs say how the navigating header reads: the place's
logo and name with no subtitle, and "Arrive" with the time.
