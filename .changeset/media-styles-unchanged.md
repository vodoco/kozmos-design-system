---
---

`@kozmos-ds/styles` needs no release for wave V5's media parts (ColorPicker and ImageCropper): its stylesheet scans the moved recipes and the new Vue parts, but every class they draw was drawn before, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp). `@kozmos-ds/react`'s patch is `media-recipes-shared-with-vue.md`.
