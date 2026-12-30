---
"@kozmos-ds/react": patch
---

WayfindingCard's and its input row's, RoutingInputGroup's, RouteLocationField's, RouteSetupPanel's, RouteOptionCard's and RoutePreviewPanel's framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own seven parts from, so the two run one implementation (Vue SDK S6): each part's classes and the look of its close and back buttons; how a route's points are named and which of them can be removed; which places a search offers and what it says while it waits, fails or finds none; and which route Continue goes on with. The move changes nothing for a product: every export is as before, and the parts' tests passed unchanged. What these parts do better since is in `route-fields-and-options-in-reach.md`. The published files gain `dist/esm/recipes/` modules for the six (`wayfinding-card`, `routing-input-group`, `route-location-field`, `route-setup-panel`, `route-option-card` and `route-preview-panel`).
