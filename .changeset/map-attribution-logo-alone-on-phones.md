---
"@kozmos-ds/react": minor
---

On a phone, MapAttribution draws the Pointr logo alone (decision 246): this changes what a phone shows by default. Its
credits are a new option, `showCredits`, which a product turns on. A phone is AdaptiveMapShell's bottom-sheet layout:
there an unset `showCredits` leaves the credits off while the logo shows. Everywhere else it leaves them on, as in
0.18.0: beside a side panel (a tablet's, a desktop's, and a phone's in landscape, which the shell lays out beside a side
panel from 720 wide), outside a shell, and with no brand drawn (`showBrand={false}`, or `brand={null}`), so a
white-label attribution keeps its credits on a phone too. `showCredits={false}` turns them off anywhere; with the brand
hidden as well, nothing is drawn. A product whose map data's licence asks for a visible credit (OpenStreetMap's, for
one) passes `<MapAttribution showCredits credits={…} />` to keep them on a phone. There the logo no longer gives way to
the credits (decision 58's logo-first order now holds beside a side panel only): the logo, with the credits under it
when they are on, is one box the shell measures, and with no room for it the whole attribution gives way, as a logo
alone always did, and comes back once it fits. Credits drawn alone, with `showBrand={false}`, still never give way.
`showBrand` and AdaptiveMapShell's `attribution` are unchanged. `@kozmos-ds/vue`'s `KozmosMapAttribution` takes the same
`showCredits`, and draws the same, in its next prerelease; inside Vue's AdaptiveMapShell, still React's through the
bridge, it reads neither the shell's layout nor when to give way (GAP-369). SwiftUI's and Compose's
`KozmosMapAttribution` take `showCredits`, unset by default, and read their own shell's layout the same way.
