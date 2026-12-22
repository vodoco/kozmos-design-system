---
---

`@kozmos-ds/styles` needs no release for the Vue SDK track's map controls and overlays (S2: MapControlButton, MapControlsGroup, MapOverlay, MapStatusPill, FloorSelector, LanguageSwitcher and POICard): its stylesheet scans the moved recipes and the new Vue parts, but every class they draw was drawn before, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp). `@kozmos-ds/react`'s patch is `sdk-s2-map-controls-recipes-shared-with-vue.md`.
