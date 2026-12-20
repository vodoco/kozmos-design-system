---
"@kozmos-ds/react": patch
---

Input, Search, Textarea, PasswordInput, NumberInput and RadioGroup draw FieldWrapper's required mark beside their label when `required` is set, as ChipInput, ColorPicker, Combobox, DatePicker, DateRangePicker, MultiSelect and TimePicker already did (decision 265, GAP-469). They passed `required` to their field alone, so a required field drew no mark. Checkbox and Switch draw the same mark after their own label's words, with a description or without. The mark is FieldWrapper's, `data-slot="required-mark"`, hidden from assistive technology: each control is still `required` itself, and its name is its label's words alone. Without `required`, or without a label, nothing changes.
