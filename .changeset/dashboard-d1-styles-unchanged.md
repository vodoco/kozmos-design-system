---
---

`@kozmos-ds/styles` needs no release for Vue's Dashboard modules (`@kozmos-ds/vue/dashboard`: BrandLoader, PropertyField, RatingEditor, KeyValueList and OpeningHoursEditor): they draw from `dashboard.css`, the sheet React's modules draw from, and its Tailwind build leaves their sources out of `style.css`'s scan, as it leaves React's. Its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the build before (cmp). `@kozmos-ds/react`'s patch is `dashboard-d1-recipes-shared-with-vue.md`.
