# @kozmos-ds/code-editor

Kozmos's small editor for JSON, for React and Vue: line numbers, colours by kind, and the first error marked on its line
and said in words. It is made of Kozmos's own parts and loads no other library.

```bash
npm install @kozmos-ds/code-editor @kozmos-ds/react @kozmos-ds/styles
```

```tsx
import "@kozmos-ds/styles/style.css";
import "@kozmos-ds/code-editor/style.css";
import { useState } from "react";
import { CodeEditor } from "@kozmos-ds/code-editor";

export function ZoneRules({ rules }: { rules: string }) {
  const [text, setText] = useState(rules);
  return <CodeEditor label="Zone rules" value={text} onChange={setText} />;
}
```

Vue's is `KozmosCodeEditor` in `@kozmos-ds/code-editor/vue`, with `v-model` and the same props. It asks for
`@kozmos-ds/vue` in the place of `@kozmos-ds/react`, from npm's `next` tag, where Kozmos for Vue is until its first
stable release:

```bash
npm install @kozmos-ds/code-editor @kozmos-ds/vue@next @kozmos-ds/styles
```

Both stand inside a `ThemeProvider`, whose tokens the stylesheet reads.

- **Errors.** `onCheck` has the text's first error, or null, as soon as it is another: `{ line, column, kind }`. The
  editor shows it once typing rests, or as the field is left, and takes it away as soon as it is put right. `error` is
  the app's own, in its place. A text with nothing in it is no error: `required` is for that.
- **Format** sets the text out two spaces deep and changes nothing but its spaces: a long number, a key that comes
  twice and the order of keys stay as they were written. A text with an error is left alone. Undo takes it back.
- **No `maxLength`.** A browser would cut a pasted or formatted text at it, and JSON cut short is none. Say that a text is
  too long with `error`.
- **Keys.** Tab leaves the editor, as it leaves any field. Enter keeps the line's depth, one deeper after an open
  bracket.
- **`readOnly`** keeps Copy and takes Format away. The text can still be reached, selected and scrolled.
- **Words.** `labels` has every word the editor says by itself, for the app's language. Code runs left to right in
  every language.
- `checkJson` and `formatJson` are the editor's own check and Format, for a text that is shown nowhere.

## How it is made

- `src/core` reads JSON: its pieces, the first error, Format, the lines and the words. It draws nothing.
- `src/edit` is what the editor does in the page, once, for React and for Vue: what typing, Enter, Format and Copy do,
  the caret kept in view, and the colours.
- `src/react` and `src/vue` draw it: a `<textarea>` whose letters are see-through, and the same text in colour over it.
  Both are as large as the whole text and scroll in one room, so they can't part.
- `src/style.css` is the look.

`pnpm test` runs the reading, the colours' contrast, the server's page and the size limits, after a build.
`pnpm test:code-editor`, from the repository's root, runs the browser tests in Chromium, Firefox and WebKit, or in the
one `ADAPTIVE_BROWSER` names.
