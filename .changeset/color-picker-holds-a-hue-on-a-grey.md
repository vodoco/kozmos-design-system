---
"@kozmos-ds/react": patch
---

ColorPicker holds the hue chosen while its colour has no saturation (GAP-319). The hue was read back from the hex on every draw, and a grey's hex keeps no hue, so on `#808080` a move of the hue slider, or of the HSL Hue value, to 200 snapped back to 0 and changed nothing: a hue could not be chosen before saturation. The hue last chosen in the panel now holds on a grey, black or white, in the hue slider, the Hue value, the colour area's tint and its keys and pointer, so raising the saturation then gives a colour of that hue. A colour with saturation still shows its own hue. The recipes gain `colorPickerHeldHue`, which `@kozmos-ds/vue` holds the same hue with.
