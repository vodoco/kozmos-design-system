---
---

`@kozmos-ds/styles` needs no release for GAP-337: its stylesheet scans React's and Vue's Select, which now give the viewport `role="listbox"` and the panel `role="presentation"`, but no class changes, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to `main`'s (cmp). `@kozmos-ds/react`'s patch is `select-listbox-scrolls.md`.
