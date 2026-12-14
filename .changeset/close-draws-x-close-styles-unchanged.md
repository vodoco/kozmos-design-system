---
---

`@kozmos-ds/styles` needs no release for decision 253: its stylesheet scans React's and Vue's parts, whose closes now import `XClose` where they imported `X`, but no class changes, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to those built from the base's sources (cmp). `@kozmos-ds/react`'s and `@kozmos-ds/icons`'s minor is `close-draws-x-close.md`.
