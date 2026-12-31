---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": patch
---

`ColorPicker` takes `labels`: the picker's own words in your app's language, the two sliders' names and every name a screen reader reads. One you leave out stays English. `ColorPickerLabels` is its type.

A finger that moves on `ColorPicker`'s square chooses a colour. The page took the move and scrolled.

The boxes in `ColorPicker`'s panel keep what is typed until they are left, then show the colour that stands. An emptied number box waits for a number, where it was 0 at once and the colour with it; 500 for a red is taken as 255 and stays 500 until you leave; half a hex goes, where it stayed. While half a hex is typed in the field of a picker that keeps its own colour, the panel keeps the colour there was, where it showed #135BEC. A box in focus has the ring of every other field, not the browser's.

A drag on `ColorPicker`'s square or hue sends analytics one `color_changed`, as it ends, with the colour it ends on. It sent one for every step. A choice that leaves the colour as it was sends none. `onValueChange` is called as before.
