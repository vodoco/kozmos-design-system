---
"@kozmos-ds/product-contracts": minor
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

A place's live status, apart from its opening hours (decision 241, GAP-348, GAP-349). The contracts add
`LiveStatusPresentation`: a `state` (`"available"`, `"busy"` or `"unknown"`), a `label` in the visitor's words and,
once it is out of date, a `staleLabel` with its time ("As of 09:36"). `liveStatus` takes one on `POIPresentation` and
on `POIResultPresentation`, and `liveStatusTone(status)` gives the tone it is drawn in: `"success"`, `"danger"` or
`"warning"` by state, and `"neutral"` whenever it is out of date.

- **POIResultCard** draws a result's `liveStatus`, or its place's when the result carries none, on a line of its own
  under the place's lines, after the opening hours: Available in the success text colour, Busy in danger, Status
  unknown in alert (orange), and out of date grey with its time, "Busy · As of 09:36". The card's accessible name reads
  it after the opening hours. POIResultList and POIResultGroup draw their results through the card.
- **RouteSummary** takes `destinationStatus`, the same object, and draws it on the line under the destination's name,
  before `locationText`, so a product no longer passes a coloured span through `locationText`.
- A product clears a status that has expired on the result and on its place alike: the card draws the place's when
  the result has none. An empty `label` draws nothing. `POIDetailPanel` does not read it.
- **A result card is a surface of its own.** In a glass panel its out-of-date status, like its place's lines, is the
  card's own grey, not the glass's darker ink: `.kozmos-poi-result-card` resets the surface colours as `.kozmos-card`
  does.
- **On glass**, where RouteSummary draws on the glass itself, Available and Busy take the step of their ramp that reads
  there at 4.5:1 over a saturated map (decision 48's measure): success 1000 and danger 800, where their Text roles read
  4.35:1 and 4.26:1 (3.75:1 in Dark). In Dark, Available takes its Text role, success 600 (decision 250). Status
  unknown keeps its Text role, 4.59:1. The glass says so through
  `--kozmos-surface-success-text` and `--kozmos-surface-danger-text`, reset wherever its muted colour is.

The stylesheet adds `.kozmos-live-status`, its colour from its `data-tone`, owned so it holds without `@scope`.
SwiftUI and Compose take the same: `KozmosLiveStatusPresentation` (its `tone` the same rule), `liveStatus` on
`KozmosPOIPresentation` and `KozmosPOIResultPresentation`, and `destinationStatus` on `KozmosRouteSummary`.
