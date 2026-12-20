---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

ColorPicker's colour-area thumb is ringed in the page's own surface and outlined in the input border role, `border-background ring-1 ring-input` (GAP-317), in both themes, so the ring stands clear of a dark colour and the outline of a light one. It was a raw white ring with a raw black outline at 45% (`border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)]`), the same in both themes and outside every token. In the light theme the ring is still white, and the outline is the input border's grey; in the dark theme the ring is the dark page's surface. The stylesheet drops `.border-white` and the thumb's arbitrary shadow, which nothing else drew, and gains `.ring-input`. The presets are still painted as the colours they offer.
