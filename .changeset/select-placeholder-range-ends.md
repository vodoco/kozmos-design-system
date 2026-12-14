---
"@kozmos-ds/styles": minor
"@kozmos-ds/react": minor
---

**A Select's placeholder is foreground 400, and a DateRangePicker's Start and End words take its status (decision
255).** A visible change in both themes. A Select showing its placeholder, which Radix marks on the trigger with
`data-placeholder`, draws it in foreground 400 (`--primitives-colors-foreground-400`, `text-muted-foreground`), as every
other field's placeholder is, at rest and in error, where it read foreground 0, as a chosen value: `placeholder:`
reaches an input's placeholder only. A mixed Select's label takes the placeholder's colour, as SwiftUI's does. The
chevron is unchanged. The trigger carries `kozmos-select-trigger` (`SELECT_TRIGGER_CLASS`), the owned rule
`.kozmos-select-trigger[data-placeholder] > span` draws the placeholder, and the trigger's inert
`placeholder:text-muted-foreground` is gone. In a status, DateRangePicker's Start and End words are the status's text
role, as its label and message are, and as SwiftUI's, Compose's and Figma's range ends are, where they were plain
(`dateRangeEndLabelClass(hidden, status)`). `@kozmos-ds/vue` draws the same from the shared recipes and stylesheet in
its next prerelease.
