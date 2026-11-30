---
---

`@kozmos-ds/styles` needs no release for the Vue SDK track's foundations (S0): its stylesheet scans the moved SDK recipes and the new Vue modules (the map shell's keys, `useRevealOnChange`), but every class they draw was drawn before, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp). `@kozmos-ds/react`'s patch is `sdk-recipes-shared-with-vue.md`.
