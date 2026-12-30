---
---

`@kozmos-ds/styles` needs no release for the Vue SDK track's routing parts (S6: WayfindingCard, WayfindingInputRow, RoutingInputGroup, RouteLocationField, RouteSetupPanel, RouteOptionCard and RoutePreviewPanel): its stylesheet scans the moved recipes and the new Vue parts, but every class they draw was drawn before, and its built `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp). `@kozmos-ds/react`'s changeset is `sdk-s6-routing-recipes-shared-with-vue.md`.
