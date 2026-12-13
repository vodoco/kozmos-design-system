---
"@kozmos-ds/styles": minor
"@kozmos-ds/react": minor
---

**A field in a status: its label and its message take the status, and its typed value stays plain (the owner's ruling
of 13 Dec, decision 255, Material's convention).** A visible change in both themes. With `error` or a `status`,
FieldWrapper's label is the status's text role, `text-destructive-text`, `text-warning-text` or `text-success-text`
(`.kozmos-field-label.kozmos-field-error`, `-warning` and `-success`; `fieldLabelClass(hideLabel, status)` takes the
status), where it was foreground; the message already was. The typed value is the field's foreground in every status:
`.kozmos-input-error`, `-warning` and `-success` and `.kozmos-textarea-error` keep their edge and focus ring and no
longer colour the words, so Input, PasswordInput, NumberInput, OTPInput, Search, Textarea, Combobox, MultiSelect,
ChipInput, ColorPicker's hex field, DatePicker, DateRangePicker and TimePicker draw their value as at rest. NumberInput's steppers in a status
keep the field's edge and ring, and their glyphs are as at rest. Select's trigger in error is
`border-destructive focus:ring-destructive`: its choice, placeholder and chevron are as at rest. Checkbox's label in
error is `text-destructive-text`, as Radio's and Switch's already were. The edges are unchanged: danger 600, alert 800
and success 800. `@kozmos-ds/vue` draws the same from the shared recipes and stylesheet in its next prerelease.
SwiftUI, Compose and Figma follow the same rule; their changelogs and the Figma importer say what moved.
