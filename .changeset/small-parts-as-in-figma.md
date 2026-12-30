---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

The small parts look as they do in Figma, and as SwiftUI's and Compose's do. No prop changes. Three to look for in your own screens:

- **ToggleButton is as tall as a Button of its size:** 44 at every size on touch and 32, 40 and 48 in compact density, where it was 32, 36 and 40 in both. A toolbar of them is taller by the difference. A height of your own smaller than that no longer shrinks one, as it does not a Button; a larger one still holds. Its words stand 12, 16 and 24 from its sides by size; they stood 8, 12 and 12.
- **ToggleButton has a grey fill at rest.** With none it read as plain words on a phone, where nothing hovers it. An `outline` one keeps the page's fill, with the subtle border and no shadow.
- **Link is underlined at rest**, not only under a mouse: its colour alone did not tell it from the words round it. Under the pointer the line is heavier. The line stops at the last word of an `external` link, before the icon, whatever the font. Where a list of links should have none, `className="no-underline"` takes it off.

And by part:

- **SplitButton:** its menu half is 44 wide on touch, a full target, where it was 32; compact is 32 as it was. One line parts the halves in every variant, in the words' colour at 32%. The shadow under the whole is gone.
- **Chip:** the pale border of every other container, not a field's darker one. A `brand` chip at rest takes the theme's own steps, 0 for its fill, 200 for its border and 700 for its words, so in dark it is a deep blue where it was near black.
- **Badge:** the counter on a `secondary` badge has a pill that shows, the page's colour on the badge's grey. In light it was the same grey as the badge.
- **Avatar:** initials are 14 medium on a darker grey, `background/200`; they were 16 regular on `background/100`. A small one keeps 12.
- **Skeleton:** a band of light passes across it, as on the phones, where the whole of it faded in and out. It stands still under reduced motion, as before.

In Windows' high contrast mode, which draws no fill of the page's own, a ToggleButton and a Skeleton are outlined, a Progress bar shows how much is done, and a pressed ToggleButton, a chosen Chip and a chosen segment are the system's highlight. None of them showed there.
