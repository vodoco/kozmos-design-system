---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

`ColorPicker`'s hue and opacity are Kozmos's `Slider`, and its format and palette Kozmos's `Select`. They were the browser's own controls. The hue slider's track now shows the hues and the opacity's runs from clear to the colour: no browser drew either on the old ones. The value boxes fill their row, and the opacity's box holds the number alone.

- On a touch device each of the four now takes a press anywhere in its 44: a slider moves and a list opens. A press outside the old controls' own 20 and 36 only gave them the focus.
- The hue, the saturation and the lightness hold what you choose. Eight bits a channel hold fewer colours than those have steps, so on a dark, pale or grey colour the step was read back as the one before: an arrow key left the slider where it was, a hue of 360 went to 0, and black and white lost their saturation.
- The sliders and lists send the analytics events those parts send, `slider_value_changed` and `select_value_changed`, beside the picker's own `color_changed`.
- Code that reads the panel's `<select>` or `<input type="range">` finds a button that opens a list and a `role="slider"` in their place.

`Slider` on a touch device takes a finger's press in all of its 44 in Chrome. With a button 16 under it, Chrome gave the button every press from 2 to 4 below the slider's 20.

`Select`'s value starts at its start when it is too long for its box. It was centred.
