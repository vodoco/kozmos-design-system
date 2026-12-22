---
---

`@kozmos-ds/styles` needs no release for the Vue SDK track's search and browse parts (S3: SearchBar, AISearchButton, CategoryTile, CategoryField, BrowseCategoriesPanel and SaveLocationCard): its stylesheet scans the moved recipes and the new Vue parts, but every class they draw was drawn before, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp). `@kozmos-ds/react`'s patch is `sdk-s3-search-and-browse-recipes-shared-with-vue.md`.
