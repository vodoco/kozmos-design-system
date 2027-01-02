---
"@kozmos-ds/code-editor": minor
---

The first release: a small editor for JSON, for React and Vue, in a package of its own, so an app without one pays for none.

- **CodeEditor** has line numbers, colours by kind, Copy and Format. The first error is marked on its line and said in words under the editor ("Line 4: a comma is missing."), once typing rests, and is gone as soon as it is put right. In Vue it is `KozmosCodeEditor`, from `@kozmos-ds/code-editor/vue`, with `v-model`.
- **It is a text field.** Undo, selection and the phone's keyboard are the browser's own, and Tab leaves it as it leaves any field. `readOnly` keeps the text within reach of the keyboard, with Copy and without Format.
- **Format changes nothing but the spaces.** A long number, a key that comes twice and the order of keys stay as they were written. `maxLength` is not taken, since a browser would cut the JSON short at it: say that a text is too long with `error`.
- **Your app hears of it.** `onCheck` has the error's line, column and kind, `error` shows your own in its place, `status` is room for "Saved", and `labels` has every word in your language.
- It draws with Kozmos's own Button and field, so it asks for `@kozmos-ds/react` or `@kozmos-ds/vue` beside it: for Vue install `@kozmos-ds/vue@next`, where Kozmos for Vue is until its first stable release. Import `@kozmos-ds/styles/style.css` and `@kozmos-ds/code-editor/style.css`, and draw inside a ThemeProvider.
