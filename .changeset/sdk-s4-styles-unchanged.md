---
---

`@kozmos-ds/styles` needs no release for the Vue SDK track's POI results and media (S4: POIResultCard, POIResultGroup, POIResultList and POIMediaGallery): its stylesheet scans the moved recipes and the new Vue parts, but every class they draw was drawn before, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp). Its Tailwind blocklist now lists each blocked word with one and two dashes too (`-filter`, `--filter`), since Tailwind 3.4 drew `.filter` for those while blocking `filter` itself: a scaffold comment naming `pnpm --filter` had added a `.filter` utility to the build. No source in this release writes one, so the built CSS is unchanged. `@kozmos-ds/react`'s patch is `sdk-s4-poi-result-recipes-shared-with-vue.md`.
