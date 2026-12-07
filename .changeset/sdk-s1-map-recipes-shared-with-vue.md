---
"@kozmos-ds/react": patch
---

The first map parts' framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own MapView, LocationPin, UserLocationMarker, NavigationAnnouncer and MapAttribution from, so the two run one implementation (Vue SDK S1): MapView's classes and role, the announcer's next announcement, the location marker's classes and heading cone, the pin's state, open hint and second-tap rule (`keepSecondTap`, MapLibre's 500 ms), and the attribution's classes, measured-only styles, overflow test and bundled Pointr logo (moved from the part's folder to `recipes/pointr-logo.ts`, which `scripts/build-pointr-brand.mjs` now writes). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts`, `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp), and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/` modules for each.
