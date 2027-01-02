# @kozmos-ds/product-contracts

Platform-neutral presentation contracts for Kozmos map, POI, floor and routing
components: TypeScript types describing what a POI card, a result row or a
travel estimate shows, independently of how any platform draws it.

It also defines `MapLayoutRect`, `MapPanelPresentation`, `MapScreen`, `AdaptiveMapLayout`,
`MapOcclusion` and `AdaptiveMapLayoutSnapshot`. Rectangles are physical and
shell-local; collision padding is relative to the reported renderer bounds.
Units belong to the adapter boundary: CSS pixels on web, points or dp natively.
The React shell implements this geometry contract first; equivalent native
region-aware behavior is not yet implemented.

## Install

```sh
npm install @kozmos-ds/product-contracts
```

## Use

```ts
import type {
  POIPresentation,
  UserLocationState,
} from "@kozmos-ds/product-contracts";
```

Almost all of the package is types, so `import type` is all most of it needs.
Its rules are how a result list shows a walk (decision 50): `travelTimeBand`
turns the walking time a product already has into the band the list draws, and
`travelTimeTone` says which colour a band is drawn in; and the colour of a
place's live status (decision 241), `liveStatusTone`, below.

```ts
import {
  travelTimeBand,
  type TravelEstimatePresentation,
} from "@kozmos-ds/product-contracts";

export const walk: TravelEstimatePresentation = {
  durationSeconds: 45,
  // The details card keeps the exact minutes.
  durationLabel: "1 min",
  // "nearby": the result card reads Nearby, in the success colour.
  band: travelTimeBand(45),
};
```

Nearby is under a minute. Every band after it keeps its upper edge, so a place
exactly 2, 5 or 10 minutes away reads "1–2 min", "2–5 min" or "5–10 min", and
one a second further reads the next band; a length below zero, or one that is
not finite, has no band. SwiftUI (`KozmosTravelTimeBand(durationSeconds:)`) and
Compose (`KozmosTravelTimeBand.forDuration`) have the same rule, and all three
are tested against one table, `tests/travel-time-bands.txt`. The words are the
card's, in English until a product passes its own.

A travel time can also say what it includes (GAP-047): `breakdown`, its parts
in the order to say them, each a `kind` (`walking`, `securityQueue`,
`liftWait` or `other`), its `durationSeconds` and its `label`, already
localized with the time in it. POIResultCard draws the labels under the time,
and POIDetailPanel under its action strip, as one line, the labels joined by
" · "; SwiftUI's and Compose's estimates give that line as `breakdownLabel`.

```ts
import type { TravelEstimatePresentation } from "@kozmos-ds/product-contracts";

export const afterSecurity: TravelEstimatePresentation = {
  durationSeconds: 720,
  durationLabel: "12 min",
  // Drawn under the time: "Includes security (about 8 min)".
  breakdown: [
    {
      kind: "securityQueue",
      durationSeconds: 480,
      label: "Includes security (about 8 min)",
    },
  ],
};
```

## A place's live status

A place can say how it is right now, apart from its opening hours (decision
241): `liveStatus` on `POIPresentation` or on `POIResultPresentation`, a
`LiveStatusPresentation`. Its `state` is `"available"`, `"busy"` or
`"unknown"`, its `label` the visitor's words for it, and `staleLabel`, once it
is out of date, its time. `liveStatusTone` gives the tone it is drawn in:
`"success"`, `"danger"` or `"warning"` by state, and `"neutral"` whenever it
is out of date. POIResultCard draws a result's status, or its place's, under
the place's lines, and RouteSummary takes it as `destinationStatus`, under the
destination's name. The product clears a status past its use on the result
and on its place alike: the card draws the place's when the result has none.
SwiftUI and Compose have the same shape, `KozmosLiveStatusPresentation`, with
the rule as its `tone`.

```ts
import {
  liveStatusTone,
  type LiveStatusPresentation,
} from "@kozmos-ds/product-contracts";

export const room: LiveStatusPresentation = {
  state: "busy",
  label: "Busy",
  // Out of date: drawn grey, "Busy · As of 09:36".
  staleLabel: "As of 09:36",
};

liveStatusTone(room); // "neutral"
```

## Buildings and sites

`BuildingPresentation` and `SitePresentation` are the building and the site a
live map reports (GAP-175), for a product to name them, offer the site's other
buildings and draw the building's floors. A building's `floors` are
`FloorPresentation`s, top floor first, each once: FloorSelector takes them as
they are. `defaultFloorId` is the level to start on, Pointr's default for the
building, when the venue's data marks one; without it, start on the ground
level, which only the product can name. SwiftUI and Compose have the same
shapes, `KozmosBuildingPresentation` and `KozmosSitePresentation`.

```ts
import type {
  BuildingPresentation,
  SitePresentation,
} from "@kozmos-ds/product-contracts";

export const terminal: BuildingPresentation = {
  id: "t2",
  // As the venue titles it; empty when it has no title.
  label: "Terminal 2",
  siteId: "airport",
  // Top floor first, as FloorSelector draws them.
  floors: [
    { id: "3", label: "Departures", shortLabel: "3" },
    { id: "2", label: "Arrivals", shortLabel: "2" },
  ],
  // Pointr's default level, the one to start on; left out when there is none.
  defaultFloorId: "2",
};

export const airport: SitePresentation = {
  id: "airport",
  label: "Airport",
  buildings: [terminal],
};
```

## Licence

PolyForm Shield 1.0.0: use, change and share it, in paid products too, except to provide a product that competes with
Kozmos or with a product its licensor, or the licensor's affiliates, provide using it. `LICENSE` has the terms, and they
are what counts.
