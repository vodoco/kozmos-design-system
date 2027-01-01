# React Product / SDK Handoff

This guide covers the React reference implementation added after the Web SDK
revamp audit. The source of truth for platform-neutral models is
`@kozmos-ds/product-contracts`; UI components are exported by `@kozmos-ds/react`.

## Ownership Boundary

The consuming app owns:

- API and map-SDK adapters.
- Selected POI, floor, category, marker, and route IDs.
- Localized labels, distances, durations, floor names, and status copy.
- Permissions, network, map readiness, route calculation, and action state.
- Real POI logos/media and their alternative text.

Kozmos components own presentation, responsive layout, accessibility semantics,
safe-area handling, and user-event callbacks. They do not query an API, move a
map camera, calculate a route, infer the selected floor, or fabricate content.

## Imports

```tsx
import type {
  FloorPresentation,
  POIPresentation,
  POIResultPresentation,
} from "@kozmos-ds/product-contracts";
import {
  AdaptiveMapShell,
  FloorSelector,
  LocationPin,
  MapControlsGroup,
  POIDetailPanel,
  POIResultList,
  RouteSetupPanel,
  RouteSummary,
  RoutingInputGroup,
  getPOIResultDomId,
} from "@kozmos-ds/react";
```

## Keep List And Marker Selection Synchronized

Store one `selectedPoiId`. Derive both the result-card and pin states from that
ID; never maintain independent booleans.

```tsx
const [selectedPoiId, setSelectedPoiId] = useState<string>();

<POIResultList
  items={results}
  onSelect={setSelectedPoiId}
  resultCountLabel={copy.resultsCount(results.length)}
  selectedPoiId={selectedPoiId}
/>;

{
  results.map(({ poi, result }) => (
    <LocationPin
      key={poi.id}
      label={copy.markerLabel(
        poi,
        result.resultIndex,
        selectedPoiId === poi.id,
      )}
      number={result.resultIndex}
      onClick={() => setSelectedPoiId(poi.id)}
      resultId={getPOIResultDomId(poi.id)}
      selected={selectedPoiId === poi.id}
    />
  ));
}
```

The map adapter should also pan or change floor from this same state transition.
If the POI is on another floor, announce that change before switching floors.

A page that shows the same place in more than one list, such as the search's
results and an assistant's answer, gives each list but one an `idPrefix`, and
its pins name the card with the same prefix:
`resultId={getPOIResultDomId(poi.id, "assistant")}` for the list given
`idPrefix="assistant"`. Without a prefix the ids are unchanged.

## Show A Walk As A Band In Result Lists

The app passes the walking time it already has, with its exact, localized label.
Kozmos owns the rule that turns it into the band a result list shows (decision
50): Nearby under a minute, then 1–2, 2–5 and 5–10 min, and More than 10 min.

```tsx
import { travelTimeBand } from "@kozmos-ds/product-contracts";

const travelEstimate = {
  durationSeconds: walk.seconds,
  durationLabel: copy.minutes(walk.seconds), // the details card shows this
  band: travelTimeBand(walk.seconds), // the result card shows this
};
```

`POIResultCard` draws the band's words, and Nearby in the success colour; pass
`travelTimeBandLabels` to `POIResultList` for the visitor's language.
`POIDetailPanel` keeps the exact minutes from the same estimate. Leave `band`
out and a result shows `durationLabel`, as before.

### Numbered results for quick access

When a category chosen in the browse grid lists its places and the map pins
them with numbers, pass `numbered` to that `POIResultList` (`numbered: true` on
iOS and Android). Each result then shows its `resultIndex`, the number on its
pin, in its tab. Kozmos never renumbers. A featured result keeps Featured and
shows no number, as its pin shows its logo, so number the other results 1, 2,
3 in pin order. Left out, nothing changes.

```tsx
<POIResultList
  items={categoryResults} // resultIndex: the pin's number
  numbered
  resultCountLabel={copy.placeCount(categoryResults.length)}
  selectedPoiId={selectedPoiId}
  onSelect={selectPoi}
/>
```

## Show A Place's Live Status

A place's live status (decision 241) is kept apart from its opening hours: the
app passes what its live feed says as `liveStatus`, a state, the visitor's word
for it and, once it is out of date, its time. It clears the status once it has
expired, on the result and on its place alike: the card draws the result's
status or, without one, its place's, so a place's status left in place is
still drawn.

```tsx
const liveStatus = feed.expired
  ? undefined // cleared on the place and the result: nothing is drawn
  : {
      state: feed.state, // "available", "busy" or "unknown"
      label: copy.status(feed.state), // "Busy"
      staleLabel: feed.stale ? copy.asOf(feed.time) : undefined, // "As of 09:36"
    };
const poi = { ...place, liveStatus };
const result = { ...base, liveStatus };
```

`POIResultCard` draws it under the place's lines, Available green, Busy red,
Status unknown orange, out of date grey with its time; a result's own status
wins over its place's. `RouteSummary` takes the same object as
`destinationStatus` and draws it under the destination's name while the
visitor walks. `POIDetailPanel` does not read it: the details show a status as
a `details.summary` fact with a tone. `liveStatusTone` gives the tone to an app
that draws a status anywhere else.

## Compose The Adaptive Map Surface

```tsx
<AdaptiveMapShell
  style={{ height: "100dvh" }}
  collisionInsets={hostMinimumInsets}
  controlsBottomStart={
    // The location control while the visitor browses; with onStepFreeChange,
    // step-free alone in its place while they navigate (decision 236).
    <MapControlsGroup
      locationLabel={copy.focus}
      locationPresentation="labelled"
      locationState={locationState}
      locationStateLabel={copy.locationState(locationState)}
      onMyLocation={requestLocationFocus}
    />
  }
  map={<PointrMapRenderer adapter={mapAdapter} />}
  mapLabel={copy.mapLabel(activeFloor)}
  mapStatus={mapStatus}
  mapStatusContent={mapStatusMessage}
  panel={activePanel}
  panelLabel={activePanelLabel}
/>
```

The host must be explicitly sized: the shell now fills its parent without a 448px
minimum. The example above owns the viewport; an embedded module should fill its
bounded container instead. `onLayoutChange` reports shell-local renderer/panel bounds,
occlusions and map-local camera padding. An adapter must consume this output for
renderer resizing and camera padding; CSS alone cannot move SDK labels, routes,
attribution or marker collision boxes.

`collisionInsets` is the host's independent minimum padding, not feedback from the
shell's previous resolved output (feeding that back would retain old panel coverage
after a panel shrinks). Measured coverage is combined with the minimum and exposed via
the callback and `--kozmos-map-inset-*`. See `adaptive-map-layout.md` for usable-region,
safe-area and keyboard semantics. The native implementations have not yet adopted this
new React contract.

## Floors

Use stable IDs and localized labels:

```ts
const floors: FloorPresentation[] = [
  { id: "ground", label: t("floor.ground"), shortLabel: t("floor.gf") },
  { id: "first", label: t("floor.first"), shortLabel: t("floor.1f") },
];
```

Pass `variant="vertical-list"`, `horizontal-list`, or `collapsible` to the
same `FloorSelector` (`compact-stepper` is deprecated: use `collapsible`). The `selectedFloor` value is the canonical floor ID, not a
display label.

## POI Detail Actions

`POIDetailPanel` renders only actions listed by `poi.actions`. Provide every
localized action label and controlled state:

```tsx
<POIDetailPanel
  actionLabels={copy.poiActions}
  actionStates={poiActionStates}
  onAction={(action, poiId) => dispatchPoiAction({ action, poiId })}
  onClose={closeDetails}
  poi={selectedPoi}
  presentation={isDesktop ? "panel" : "sheet"}
/>
```

A place's host actions, services, group items and tags name their icons by
`iconName`. On the web the panel draws one only from the components you give it
in `icons`, so your app bundles the ones it uses and no others; a name with no
component draws no icon, and the label stands alone:

```tsx
import { ElevatorUp, Map01, Wifi } from "@kozmos-ds/icons";

<POIDetailPanel
  icons={{ "elevator-up": ElevatorUp, "map-01": Map01, wifi: Wifi }}
  {...panelProps}
/>;
```

`POIResultCard`, `POIResultGroup` and `POIResultList` take their host actions'
icons the same way, as `hostActionIcons`.

Omit `poi.media` when real, licensed media is unavailable. The media gallery
then renders nothing; do not replace missing venue media with unrelated stock
photography.

## Routing

Directions go from From and To straight to the route. Ask for the two ends
where the visitor's position is not known:

```tsx
<RouteSetupPanel
  closeLabel={t("directions.close")}
  continueLabel={t("directions.show")}
  onClose={closeDirections}
  onContinue={showRoute}
  ready={Boolean(origin && destination)}
  title={t("directions.title")}
>
  <RoutingInputGroup
    editingPointId={editingPointId}
    onCancelEdit={stopEditing}
    onEditPoint={startEditing}
    onPointChange={(_, words) => searchPlaces(words)}
    onSelectPlace={selectPlace}
    options={foundPlaces}
    points={routePoints}
    presentation="hosted"
    query={query}
  />
</RouteSetupPanel>
```

Then the route, its `durationText` and `distanceText` localized by the app:

```tsx
<RouteSummary
  destination={destination.name}
  distanceText={route.distanceLabel}
  durationText={route.durationLabel}
  onEndRoute={endRoute}
  progress={routeProgress}
/>
```

`ManoeuvreCard` over the map says the turn; on a desktop the whole `Itinerary`
is under the summary instead. Step-free is the button on the map,
`MapControlsGroup`'s `onStepFreeChange`: ask for the other route when it is
pressed.

`RoutePreviewPanel` and its `RouteOptionCard`s, which offer several ways to
choose from, are not in the SDK yet: use them only when they are asked for by
name.

## Migration Notes

- Prefer `POIResultCard` for search/list results. Keep `POICard` for generic
  content-card use only.
- `POICard` secondary actions are now outside its primary selection button, so
  they cannot accidentally trigger card selection.
- `RouteSummary` no longer positions itself against the viewport. Place it with
  `MapOverlay`, `AdaptiveMapShell`, or application layout.
- `MapOverlay` no longer assumes MapLibre attribution dimensions. Supply actual
  collision insets from the renderer adapter.
- A button in a loading state is now reliably disabled even when an explicit
  `disabled={undefined}` value was supplied.

## Native Parity

SwiftUI and Compose now implement the same 22 Product / SDK components as React,
so `docs/status.md` reports the lane at 22/22 on all three platforms.

The presentation contracts are mirrored natively rather than re-derived:

- Swift: `packages/ios/Sources/ProductContracts/ProductContracts.swift`
  (`KozmosPOIPresentation`, `KozmosRouteOptionPresentation`, and so on).
- Kotlin: `packages/android/src/main/java/com/kozmos/contracts/ProductContracts.kt`
  (same names, `com.kozmos.contracts`).

Both carry the shared derivations the web components perform inline, so the
three platforms cannot drift on them:

- `locationLabel` joins floor and building with a space-padded middle dot
  (`" · "`).
- `logoFallbackInitial` is the single-character fallback when no logo is supplied.
- `isAvailable` treats only an explicit `false` as unavailable.
- `selecting(selectedPoiId)` re-derives a result's selected flag from the one
  canonical selection ID, matching the "keep list and marker synchronized" rule
  above.

Native ownership matches web: these components render supplied presentation
models and report events. They never query an API, move a map camera, calculate
a route, or fabricate content.

## Remaining Release Gates

- Integrate and test the actual app source and supported map renderer.
- Vue now wraps every React component via `createVueWrapper`; verify the
  adapter's SSR and bundle-size constraints before treating it as a shipped SDK.
- Finish canonical Product / SDK Figma component sets and real Code Connect
  mappings for the components still unlinked: `docs/status.md` lists them (22
  of 29 linked on every platform on 2026-10-05; none of the native `.figma`
  files is a placeholder any longer).
- Run screenshot tests at 320, 375/390, tablet, and desktop widths, plus dark
  theme, RTL, long copy, and 200% text.
- Run manual VoiceOver/TalkBack and keyboard/switch-control checks.
