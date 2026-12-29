---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

What stands inside a field stands evenly in it.

- **Chips in a MultiSelect and a ChipInput** have the same room on every side: 8 in a field of 44, 6 in a compact one. They stood 9 from its side and 6 from its top.
- **A Chip's remove** is 12 from its words, as in Figma. It was 22, so a chip to remove is 10 narrower and more of them fit a row.
- **ColorPicker's presets** are rounded squares of 32 with a corner of 8, as the swatch in its field is one. They drew as circles, or as ovals where the panel was wide. The first stands on the panel's start edge and the last column on its end.
- **ColorPicker's numbers** are in the middle of their boxes. The browser's own up and down buttons no longer take room beside them; the arrow keys still step a number.
- **A Slider's label** is as far from its thumb as any field's label is from its field. A Slider is as tall as its thumb, 20: it took 8 under a mouse, where the thumb touched the label, and 44 on touch, where it stood 18 away. On touch its target is still 44, drawn by nothing and reaching past it. A layout that counted on those heights moves by the difference.
