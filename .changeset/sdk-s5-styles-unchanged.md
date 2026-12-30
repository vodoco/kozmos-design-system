---
---

`@kozmos-ds/styles` needs no release for the Vue SDK track's place details and map information (S5: POIDetailPanel, MapInfo, MapInfoPanel and ClientAppBanner) or for POIDetailPanel's icons (decision 290): its stylesheet scans the moved recipes and the new Vue parts, but every class they draw was drawn before, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp). `@kozmos-ds/react`'s changesets are `place-details-take-their-icons.md` and `sdk-s5-place-detail-and-map-info-recipes-shared-with-vue.md`.
