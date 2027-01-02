# Adaptive map layout

Current baseline: React 0.8.0, release commit
`152a31349db8832d8b87a9d5ea52e229fca245b5`, published 2026-10-02. 0.8.0 adds the shell-owned
16-unit gap below a fixed panel header and the top inset of gripless sheets
([AdaptiveMapShell](../packages/react/src/components/AdaptiveMapShell/AdaptiveMapShell.mdx)).

This describes the React geometry contract, not complete foldable-device support.
The TypeScript presentation contract is in `@kozmos-ds/product-contracts` 0.7.0. SwiftUI and
Compose now share logical corner slots, attribution placement and content-fitting panels,
but report edge insets rather than React's full rectangle snapshots. On `main` both
shells also take `safeAreaInsets`, `usableRegions` and `panelPresentation`, and `onLayoutChange` tells
the app the map's and the panel's boxes; they report no occlusions. Their source is in the
release commit; no native registry package was published. See the
[embedding guide](embedding-isolation.md) for the separate shipped theme/portal/CSS boundary.

## Host responsibilities

Give `AdaptiveMapShell` a definite height. Its default is now `height: 100%`, with no 448px
minimum. An embedded flex/grid parent also needs a bounded height and `min-height: 0` where
appropriate. Existing callers relying on the old implicit minimum must set a height.

The shell owns geometry, not the map engine. Supply the real renderer in `map`; the adapter
owns renderer resize, camera padding, camera/selection state and SDK-specific collision APIs.
The browser fixture's labelled renderer slot is instrumentation, not an implemented map.

```tsx
import type { ReactNode } from "react";
import { AdaptiveMapShell } from "@kozmos-ds/react";
import type { AdaptiveMapLayoutSnapshot } from "@kozmos-ds/react";

export function MapHost({
  renderer,
  details,
  updateRenderer,
}: {
  renderer: ReactNode;
  details: ReactNode;
  updateRenderer: (layout: AdaptiveMapLayoutSnapshot) => void;
}) {
  return (
    <AdaptiveMapShell
      style={{ height: "100dvh" }}
      map={renderer}
      panel={details}
      onLayoutChange={updateRenderer}
    />
  );
}
```

## Coordinate and exclusion contract

- All React input rectangles are physical, **shell-local CSS pixels**, never screen coordinates
  or device pixels. The origin is the shell's inner padding box, excluding its border; dimensions
  come from `clientWidth/clientHeight`. Convert platform/browser information at the host boundary.
- `safeAreaInsets` excludes edges from layout. It is merged with CSS `env(safe-area-inset-*)`
  using maximums, not addition. For a keyboard, pass only the overlap with the shell. If the
  browser already shortened the host, do not subtract keyboard height again.
- `usableRegions` supplies hinge-free rectangles. Omitted means one continuous region; an
  explicit empty array means no usable region. The host must update these rectangles on resize
  and posture change. Regions are clipped to the shell's safe bounds; invalid/empty regions
  are discarded. Unsupported device APIs fall back to omitting the input.
- `onLayoutChange` reports renderer `mapBounds`, `panelBounds`, physical `occlusions`, settled
  `presentation`, `screen` and `collisionInsets`. Bounds are shell-local; padding is **relative to the
  reported map rectangle**. Subtract `mapBounds.x/y` when converting occlusions to renderer-local
  rectangles. Ignore the initial zero-size geometry until the host has measurable dimensions.
- `collisionInsets` is minimum host camera padding. It is combined with measured panel, top-bar
  and control coverage using maximums. `onCollisionInsetsChange` and the existing
  `--kozmos-map-inset-*` variables expose the resolved result. Opposing edges saturate at the map
  dimension; an entirely covered map has no usable camera area, not negative space.
- Four edge values are conservative camera padding, not an exact representation of internal
  obstructions. Use `occlusions` where the engine supports them. A panel in another region does
  not add camera padding to the map region.

## What screen the map is on

`screen` is the kind of screen the shell is on, `"phone"`, `"tablet"`, `"desktop"` or `"kiosk"` (`MapScreen`
in `@kozmos-ds/product-contracts`), so that everything on a map chooses what it holds by one rule. It is
read from the shell's own box, never the window's, before any safe area or keyboard is taken off it, and
from whether the screen's main pointer is a finger, `(hover: none) and (pointer: coarse)`, which tells a
tablet on its side from a desktop as wide (decision 337). The shell hears that change, and a browser that
cannot say has a mouse:

1. `phone`: under 600 wide, or under 480 tall and under 1024 wide. The second is a phone on its side.
2. `tablet`: any other box under 1024 wide, and under 1600 wide with a finger.
3. `desktop`: from 1024 wide with a mouse, however short, and from 1600 wide with either. A short map
   across a page is not a phone's, so it keeps its written credits.
4. `kiosk`: a box of any size in the `kiosk` density (decision 279), before the other three are asked.

| The shell's box    | `screen`  | `presentation` with a panel | Where the panel stands               | What it is                |
| ------------------ | --------- | --------------------------- | ------------------------------------ | ------------------------- |
| 390 × 844          | `phone`   | `bottom`                    | a sheet as wide as the map           | a phone                   |
| 466 × 678          | `phone`   | `bottom`                    | the same                             | a folding phone, closed   |
| 874 × 402          | `phone`   | `bottom`                    | a sheet 353 wide, 48 in at the start | a phone on its side       |
| 951 × 669          | `tablet`  | `bottom`                    | a sheet 402 wide, in the middle      | a folding phone, open     |
| 669 × 951          | `tablet`  | `bottom`                    | the same                             | the same, upright         |
| 834 × 1210         | `tablet`  | `bottom`                    | the same                             | a tablet, upright         |
| 1210 × 834, finger | `tablet`  | `bottom`                    | the same                             | the same, on its side     |
| 1210 × 834, mouse  | `desktop` | `side`                      | beside the map, 416 at most          | a small desktop           |
| 1200 × 400, mouse  | `desktop` | `side`                      | beside the map, 416 at most          | a short map across a page |
| 1920 × 1080, kiosk | `kiosk`   | `bottom`                    | a card 760 wide between the corners  | a kiosk                   |
| 1080 × 1920, kiosk | `kiosk`   | `bottom`                    | a card 402 wide above the corners    | the same, upright         |

`screen` says what a map holds, and `presentation` where its panel stands. A phone's map, upright or
on its side, holds no language switcher, no written credits under the logo, no Exit building, and no
search or categories over it (decisions 236, 246 and 298). `MapAttribution` reads the rule by itself; for
the rest an app draws the part unless `screen` is `phone`: a tablet has a sheet too, with room at both
sides of it. The same value is on the shell's element as `data-map-screen`. A map whose host shortens it
for a keyboard is read by the box it then has. SwiftUI's shell and Compose's report `screen` too, a
`KozmosMapScreen` of a phone or a tablet by the first two rules, with a tablet of any width from 600,
and stand the sheet and the turn by it as here: they have no desktop and no kiosk.

## Current React policy

`panelPresentation="auto"` uses a side panel on a desktop (`screen`, above) whose chosen local region
is at least 720×160px: 42% of the region's width, 416px at most (decision 338). Everywhere else it uses a
bottom sheet, whose place across the map the same screen decides: as wide as the map on a phone held
upright; 353px wide and 48px from the start edge on a phone on its side (decision 336); 402px wide and in
the middle on a tablet (decision 337). A region under 560px wide, a folded half for one, keeps the whole
width. Browse, a place's details, a route's setup, its preview and the summary while walking all take the
panel's place, so none of them asks for `"bottom"` itself.

A ManoeuvreCard in `topBar` stands with the route: across the top of an upright phone, above the sheet and
as wide on a phone on its side, and in the middle of a tablet. On a phone on its side a sheet pulled up
covers the turn, which is then hidden and hands a keyboard's focus to the sheet's grip. A desktop draws no
turn (decision 351): its panel lists every step, so give RouteSummary its steps there, because they are the
directions. A ManoeuvreCard in `topBar` is then hidden, out of the accessibility tree, and no part of the
insets. Any other top bar stays across the map. SwiftUI's shell places the sheet and the turn by these rules
on a phone and a tablet; there a phone on its side with a safe area of more than 48 starts the column at it.

On a kiosk the panel is a card, not a sheet: it hugs what it holds, up to three fifths of the map or the 376
that a search, a row of matches and a keyboard take, grows up from its foot, and has no grip, so
`panelDetents`, `panelFraction` and `panelSizing` do nothing there. The card's widths are in the kiosk's
units, 1.8 of the page's pixels each (decisions 339 and 353). What the snapshot reports and what the host
gives, `collisionInsets` and the safe areas, are in the page's pixels on a kiosk as elsewhere, because the
map is. A kiosk stands still, so it draws no turn either.

These are implementation thresholds, not names for device models or universal native breakpoints.
The host can request `"side"` or `"bottom"` explicitly.

The bottom sheet defaults to collapsed, medium and large detents, resting at medium (54%).
Collapsed requests 20% subject to header/peek minimums; large requests 94%.
`panelFraction` is a single-detent shorthand, clamped to 12–94%; `panelSizing="content"`
uses a content-sized detent. The shell reserves the measured natural height of top-bar/controls
and their gutters first; the actual panel can be smaller than requested. If no room remains,
`panelBounds` is null and panel content is hidden, still mounted. Hosts must use the resolved
snapshot, not reconstruct camera padding from the requested fraction. This corrects the first
implementation's 88% panel, which left controls clipped to zero height.

The shell adds sheet drag/snap behavior and a handle when multiple distinct detents are
available; `panelHeader` stays above scrolling content. A phone's map shows no search and no Exit
building over it (decision 298): the search, or the category chosen in its place, is the first thing
in the sheet, there or in the browse panel's own search slot, and the lowest detent still shows it.
The top of a phone's map is for guidance, the app banner and the map's information. The shell
enforces none of this. It does not make the browse sheet a
modal focus trap. MapInfo's compact full-screen modal is a separate composition.
Very small hosts or very tall custom chrome can still require compact
host content; scrolling a constrained slot is not proof of a usable touch target. If a focused
region becomes unavailable/hidden, focus continuity is a host workflow decision, not a promise
that the browser will keep focus on an invisible control.

When auto mode receives two disjoint usable regions, each at least 240×120px, map and panel occupy
separate regions. A horizontal separator puts the map above the panel. A vertical separator
respects logical `panelPlacement`, including RTL: the panel takes the start unless asked for the end
(decision 297). Otherwise the largest usable region is chosen. SwiftUI's and Compose's side panels open
at the start too. Both shells take regions by these rules, from the app: neither reads a hinge by itself.
Explicit side/bottom overrides remain inside one region and never straddle a hinge.

Map and panel stay in the same React tree positions across these presentations. Input and POI
state, focus and the renderer instance survive resizing when the host keeps the same slot
components and keys. Native activity restoration, real camera continuity and browser keyboard
behavior on devices have not been verified by this change.

## Corners, content fitting and attribution in 0.7.0

Use `controlsBottomStart` and `controlsBottomEnd` instead of independently positioned
MapOverlay siblings when the corners need to negotiate space. They mirror in RTL, share a
bottom row when they fit and stack otherwise; unavailable regions stay mounted but hidden.
`bottomControlsPadCamera` is false by default. Full-width corner-envelope occlusions in React
are conservative, not individual control rectangles. Do not feed resolved insets back as inputs.

Wide search/details panels hug short content and cap long content above the footer band.
The optional measured `attribution` slot remains centered on the full map, not the space beside
a panel. Corners keep equal side/bottom insets, as if there were no attribution. It never moves, on
any platform, and has the map's whole width: where the two meet, a corner covers it, on top and
taking the press (decision 296). A bottom sheet as wide as the map reserves the attribution above it; a
sheet in part of the map stands over what it reaches. MapInfo opens over the map's end from 600 wide and
never resizes the map on the web or in SwiftUI; it does not replace the shell's internal browse panel.

FloorSelector popups in registered corners use the available shell region, may move horizontally
beside a long same-side panel, scroll to selection, and dismiss if their region disappears.
This coordination does not automatically cover arbitrary custom portaled children. Actual SDK
camera padding, overlays outside the shell's slots, device keyboard/IME and assistive technology remain
host acceptance work. See [the component reference](../packages/react/src/components/AdaptiveMapShell/AdaptiveMapShell.mdx).

## Status and top corners

`status` sits between the bottom corners, level with them, and is drawn over the credits, which stay
where they are (decision 296), on every platform. While a keyboard's focus is in the credits it moves
off them, but for SwiftUI's, which stays.
`controlsTopStart` and `controlsTopEnd` sit under the top bar, at the logical start and end of the
map beside a side panel. `occlusions` reports the status's slot as `status` and the top corners' row as `controls`.
**Occlusions may overlap:** the `attribution` spans the map's width, under the `status` and any
`controls` that reach it, so take their union, never the sum of their areas.
The top corners pad the camera's top only with `controlsPadCamera`, and the status never pads it.
A status moves only what it reaches, and only where it is taller than the credits: a tall side panel
or `controls` column clear of it keeps its height.
`pnpm test:map-controls` measures them in Chromium, WebKit and Firefox
(`scripts/check-shell-slots.mjs`). SwiftUI and Compose have them from 0.16.0 (decision 134), with
`topControlsLabel` and `controlsPadCamera`; they report collision insets, which the status never
changes. `KozmosMapShellStatusTopCornersTests` and `KozmosAdaptiveMapShellStatusTopCornersTest`
measure them.

## Verification and reproduction

```sh
pnpm install --frozen-lockfile
pnpm turbo run build --filter="./packages/*"
pnpm exec playwright install chromium webkit
pnpm test:adaptive
ADAPTIVE_BROWSER=webkit pnpm test:adaptive
pnpm --filter @kozmos-ds/react test
pnpm packages:install:check
```

`ADAPTIVE_BROWSER=chrome` optionally uses installed Chrome.
`ADAPTIVE_SCREENSHOTS=/absolute/output/directory` saves inspection screenshots.

The browser check bundles the **built package exports and shipped stylesheet**, with no source
alias. It exercises exported Input, Button, Stack and POIDetailPanel inside the shell. It checks
eight host configurations: narrow container, short landscape, RTL, vertical hinge, RTL hinge,
tabletop, keyboard exclusion and a 200px-high wide host. Each also checks POI/input state,
focus, mount count, resized bounds, live direction changes and stable layout notifications.
The initial three regressions were reproduced against the old shell before implementation.

The follow-up audit adds six browser checks: callback payload independence in both directions,
invalid host values versus CSS safe areas (including live changes), zero-width hosts, large-panel
control reachability, and enlarged text. Five assertions failed before their fixes; enlarged-text
coverage passed already. The geometry unit test for measured chrome reservation also failed first.
Those fourteen checks describe the initial fixture, not a promise of the current total.
Read names/counts from the current command output; run `pnpm test:map-controls` for the later
corner, popup, attribution and information-composition regressions as well.

## Remaining integration acceptance

1. Assess any need for full native rectangle/region contract parity; theirs has the
   regions and the boxes and lacks occlusions. Test native rotation/recreation and restoration.
2. Complete real web/Android Pointr adapters and routing acceptance. The iOS QA Info flow has
   simulator evidence; this does not certify every SDK flow or a production app.
3. Validate actual keyboard, safe-area, fold/posture and accessibility scenarios on devices.
4. Verify the shipped theme/portal/CSS boundary against each supported host, browser/WebView
   floor and consumer. Keep publication evidence separate from production compatibility approval.

See [release evidence](release-process.md#080) for publication, package-consumer checks and
deployed documentation. Figma and consuming products require their own adoption evidence.
