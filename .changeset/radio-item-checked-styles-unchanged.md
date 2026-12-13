---
---

`@kozmos-ds/styles` needs no release for decision 254: its stylesheet scans React's and Vue's Radio and the radio recipe, which now carry the development warning for an item's own `checked`, but no class changes, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp). `@kozmos-ds/react`'s patch is `radio-item-checked-warns.md`.
