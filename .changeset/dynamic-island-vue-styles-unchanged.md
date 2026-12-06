---
---

`@kozmos-ds/styles` needs no release for Vue's native DynamicIsland: its stylesheet scans the new Vue part, but every class it draws is the recipe's, drawn before, and its built `style.css` is byte-identical to the GAP-293 fix's (cmp). `@kozmos-ds/react`'s patch is `dynamic-island-recipe-shared-with-vue.md`.
