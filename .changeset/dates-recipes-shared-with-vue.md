---
"@kozmos-ds/react": patch
---

Calendar's, DatePicker's, DateRangePicker's and TimePicker's classes and rules move into the package's shared `recipes` module (the calendar's date arithmetic, its locale's names, its keyboard's moves and its classes; the temporal field's classes, which engines can give the browser's picker button way, the mixed value, typing a chosen date in, the keys that open the picker, the fields' descriptions and a range's own bounds; TimePicker's classes, its list of times and the arrows' step), which `@kozmos-ds/vue` builds its own Calendar and pickers from, so the two draw the same element and keep the same rules (wave V5, dates). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts`, `style.css` and `dashboard.css` are byte-identical to the base's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/calendar.mjs`, `date-picker.mjs` and `time-picker.mjs`.
