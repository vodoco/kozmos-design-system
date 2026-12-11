---
"@kozmos-ds/react": minor
---

On a phone, MapAttribution draws the Pointr logo alone (decision 246): this changes what a phone shows by default. Its
credits are a new option, `showCredits`, which a product turns on. Unset, it is off in AdaptiveMapShell's bottom-sheet
layout, a phone's, and on everywhere else, so beside a side panel, and outside a shell, the credits show as before. A
product whose map data's licence asks for a visible credit (OpenStreetMap's, for one) passes
`<MapAttribution showCredits credits={…} />` to keep them on a phone. There the logo no longer gives way to the credits
(decision 58's logo-first order now holds beside a side panel only): the logo, with the credits under it when they are
on, is one box the shell measures, and with no room for it the whole attribution gives way, as a logo alone always
did, and comes back once it fits. Credits drawn alone, with `showBrand={false}`, still never give way. `showBrand` and
AdaptiveMapShell's `attribution` are unchanged. `@kozmos-ds/vue`'s `KozmosMapAttribution` takes the same `showCredits`,
and draws the same, in its next prerelease; SwiftUI's and Compose's `KozmosMapAttribution` take `showCredits`, off by
default.
