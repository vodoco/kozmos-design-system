---
---

`@kozmos-ds/styles` needs no release for wave V4's content parts (ActionCard, UserMessage, FloatingActionButton, FeedbackCard, SettingsRow and FileUpload): its stylesheet scans the moved recipes and the new Vue parts, but every class they draw was drawn before, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp). `@kozmos-ds/react`'s patch is `content-recipes-shared-with-vue.md`.
