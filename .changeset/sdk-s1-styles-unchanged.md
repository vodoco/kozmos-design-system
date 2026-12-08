---
---

`@kozmos-ds/styles` needs no release for the Vue SDK track's first map parts (S1: MapView, LocationPin, UserLocationMarker, NavigationAnnouncer and MapAttribution): its stylesheet scans the moved recipes and the new Vue parts, but every class they draw was drawn before, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp). `@kozmos-ds/react`'s patch is `sdk-s1-map-recipes-shared-with-vue.md`.
