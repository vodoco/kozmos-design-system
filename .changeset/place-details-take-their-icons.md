---
"@kozmos-ds/react": minor
---

**Breaking for icons drawn by name:** POIDetailPanel takes the icons its places use, `icons`, as POIResultCard takes `hostActionIcons` (decision 290). It draws a host action's, a service's, a group item's and a tag's `iconName` only from the components you give it; a name with no component draws no icon, and its label stands alone. It looked every name up by itself, which put all of Kozmos's icons in any app that showed a place: with its dependencies the panel is 19.6 KB gzip now, and was 41.6. Pass the icons your places use:

- before: `<POIDetailPanel details={details} />`
- after: `<POIDetailPanel details={details} icons={{ wifi: Wifi, "map-01": Map01 }} />`, the components from `@kozmos-ds/icons`.

An app whose places name no icon, or whose items carry an `iconUrl` that loads, changes nothing. A summary fact's icon still comes from its `kind`, and `Icon`'s `name` is unchanged. SwiftUI and Compose still draw `iconName` by themselves.
