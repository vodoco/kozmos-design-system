# @kozmos-ds/icons

## 0.13.1

### Patch Changes

- 6cd597f: The package now ships `THIRD-PARTY-NOTICES`, with the full licence of Lucide, whose outline `Utensils` is. Earlier
  versions named Lucide's copyright in a comment but left out the permission text its licence asks to travel with it.

## 0.13.0

### Minor Changes

- 3619d65: Every close draws Pointr's `x-close`, the close Figma draws (decision 253, GAP-372). Each part drew Pointr's `x`
  (`X`), a shorter cross, 8 across at 16 where `x-close` (`XClose`) is about 9.3. This changes what every close looks
  like: its cross is a little larger, its size, colour, target and classes unchanged. The parts: AICompanionPanel,
  BottomSheet, CategoryField, Chip's remove, ClientAppBanner's dismiss, Combobox's and MultiSelect's clear, Dialog,
  Drawer, FileUpload's remove, MapInfoPanel, Notice's dismiss, POIDetailPanel, RouteSetupPanel, RouteSummary's End,
  RoutingInputGroup's remove, Search's and SearchBar's clear, Tag's remove, Toast, TourStep and WayfindingCard. Vue's
  native `KozmosBottomSheet`, `KozmosChip`, `KozmosCombobox`, `KozmosDialog`, `KozmosDrawer`, `KozmosFileUpload`,
  `KozmosMultiSelect`, `KozmosNotice`, `KozmosSearch`, `KozmosTag`, `KozmosToast` and `KozmosTourStep` draw it too.

  **Breaking for a lookup by name:** the icon registry no longer takes the aliases `x` and `delete`. `x` stood for
  `x-close` while `X`, a named export, was another cross, so a close called `x` in code was not Figma's; `delete`
  stood for `trash-01` while Pointr's `delete`, the named export `Delete`, is a backspace key. `Icon`'s `name`,
  `resolveIconName`, `getIconComponent` and `isKozmosIconKey` no longer know `"x"` or `"delete"`, and
  `KozmosIconKey` no longer includes them: pass `"x-close"`, or its alias `"close"`, which draw the same as `"x"`
  did, and `"trash-01"`, which draws what `"delete"` did. `X` and `Delete` stay named exports. No alias is now
  spelled like another Pointr icon, and `pnpm icons:names:check` refuses one that is.

## 0.12.0

### Minor Changes

- 86b553c: RouteProgressRail's route mode follows decision 237: only the next waypoint draws its symbol, on the bar; the rest
  ahead are points and a passed one is gone; the bar is 4 tall and ends in plain dots; and the visitor is a marker in the
  theme's primary fill drawn over them all. The marker is a walking figure whose walk cycle turns only while the position
  moves and `motion` is `"directional"` (still with `motion="none"`, the default, and under reduced motion), or, with the new `traveller="wheelchair"`, the Accessible Icon's wheelchair, which
  never animates. Icons adds `WalkCycle1` to `WalkCycle8` and `WheelchairAccessible`.

### Patch Changes

- ef92c95: RouteProgressRail's route form, after an audit of decision 237. In forced colours its end dots and points now draw in
  `CanvasText`: the route's own rules had outweighed the forced-colours rule, leaving them in the token's grey. With no
  position, the waypoints up to the active leg's start now count as passed, so the stairs a visitor took to reach the leg
  no longer draw as the next waypoint. The route form no longer measures its width, which only the step form uses. The
  docs say what was already true: the walk cycle turns only while the position moves and `motion` is `"directional"`. The
  icons' generated header and README name the walk cycle and wheelchair as Kozmos's own glyphs, beside Pointr Maps -
  Express's.

## 0.11.0

### Minor Changes

- 0ca53ff: Six icons from Pointr's icon library: `Merge` (GAP-223, decision 166: the union of two overlapping squares as one outline, MAP-619's Merge tool beside Split), `Combine`, `CutOut`, `SquareUp`, `Straighten` and `Simplify`. Each is a named export, drawn on the 24 grid at stroke 2 with round caps, like every Pointr outline.

  The set is regenerated from the library as published on 19 Nov 2026. 108 existing outlines are exported differently by Figma, most as one path where they were several. 61 of them render identically. The other 47 differ only in a few antialiased pixels where strokes overlap; none is redrawn. SwiftUI and Compose draw eight of the 108 from the same path data: Bookmark, Eye, Stars01 and Plane among the 47, and Phone, Droplets01, MedicalCross and NavigationPointer01 (traced in the opposite direction) among the 61.

  The library's new Map marks frame (snap points, crosshair, right-angle mark, rotation readouts) is map artwork in fixed colours at its own sizes, so it is not exported. Nor are five new editor icons the stroke-only wrapper cannot draw as Figma has them: `snap`, `edit-path`, `rotate`, `split` and `transparency`.

## 0.10.0

### Minor Changes

- 2a814fe: `crop-01` joins the curated icons by name (`<Icon name="crop-01" />`), from the Pointr Icon Library's own outline, as `Crop01` already draws it: SwiftUI and Compose draw it from the same artwork, and the Figma importer curates it, so ImageField's Frame button draws it there too.

## 0.9.0

### Minor Changes

- c1a9dec: **`@kozmos-ds/icons/vue`: every icon as a Vue 3 functional component** (Vue 3 Phase 0). It exports what the package's main entry exports, under the same names: the 1,206 icons, `kozmosIconNames`, the aliases, the definitions, the registry, `getIconComponent`, `resolveIconName`, `getIconDefinition`, `isKozmosIconKey` and `KozmosIconProps`. Each icon draws the same `<svg>` the React icon does, for every icon and for each of `size`, `color`, `strokeWidth` and `absoluteStrokeWidth`. `class`, `style`, `aria-*`, `role` and the rest fall through to the `<svg>` and win over the icon's own, as React's spread does, and `KozmosIconProps` types them with Vue's `SVGAttributes`, so a strict template accepts them. A named import brings in that icon alone.

  It is built from the same generated outlines, so the two entries cannot drift. Vue (3.5 or later, as `@kozmos-ds/vue` asks, and the 3.5.44 it is tested with) is an optional peer dependency: a React app installs nothing new, and the main entry and its declarations are byte for byte what 0.8.0 shipped. A `vue/package.json` points resolvers that ignore `exports` (TypeScript's `node10`) at the Vue entry. React is now an optional peer dependency too, so a Vue-only app installs no React.

## 0.8.0

### Minor Changes

- 1dcdaf8: `Icon` and `getIconComponent` take a curated venue set by name (GAP-105, decisions 119 and 121): the categories, amenities and services a visitor looks for, 15 names from artwork the package already holds, on React, SwiftUI and Compose.
  - **Categories:** `utensils`, `medical-cross`, `plane`, `clapperboard`, `graduation-hat-01`, `beaker-01`.
  - **Amenities:** `accessibility`, `credit-card-01`, `battery-charging-01`, `droplets-01`.
  - **Services:** `luggage-01`, `passport`, `ticket-01`, `package`, `scissors-01`.

  Their definitions carry the categories `Venue categories`, `Venue amenities` and `Venue services`, and 40 new aliases take the names a product already holds: a taxonomy type (`food-beverage-space`, `boarding-gate`, `atm`, `charging-station`, `entrance-exit`), a service type in kebab case (`first-aid`, `ticketing`), or a word (`dining`, `shopping`, `information`, `favourite`). An alias can now stand for a name beyond the library, so `kozmosIconAliases` reaches `security-control` and `route-entrance-exit`.

  ```tsx
  <Icon name="utensils" />
  <Icon name="food-beverage-space" /> // the same glyph, by its taxonomy type
  ```

  `Icon` names grow only by this set: a UI icon stays a named import, `<Icon icon={Copy01} />`, and `copy-01`, `star-01` and `pencil-01` are not names. Toilets and parking have no glyph, so they have no name or alias; draw them with the taxonomy's `iconUrl`. The package README lists the set, how it was chosen and what was left out.

  **What it costs.** A lookup by name, which `Icon`, `getIconComponent`, `isKozmosIconKey` and POIDetailPanel all do, goes from 19.84 to 23.44 KB gzip, 101 icons where it was 86. It would be 24.93: a lookup no longer carries each definition's Figma node, category and description, so `kozmosIconRegistry` is built from a list of its own rather than from `kozmosIconDefinitions`, with the same names and components. A named import costs what it did.

  `kozmosIconRegistry` and `kozmosIconDefinitions` keep their shapes. `KozmosIconDefinition` gains the `KozmosOwnedIconDefinition` arm, `source: "owned"`, for `utensils` and `accessibility`, which have no `figmaNodeId` because the Pointr Icon Library has no such outline. A consumer that reads `figmaNodeId` from every definition narrows on `source` first, as it already had to for `KozmosTaxonomyIconDefinition`.

## 0.7.0

### Minor Changes

- 273a44f: `Icon` and `KozmosIconKey` take the 29 names SwiftUI's and Compose's `KozmosIcon` draw beyond the curated library (GAP-179): the 23 wayfinding glyphs of Pointr Maps - Express by the kebab case of their export names (`elevator-up`, `stairs-no-direction`, `route-entrance-exit`, `security-control`, `shuttle` and the rest), the Pointr outlines `log-in-01`, `log-out-01`, `arrow-up-right` and `arrow-down-right`, and the map controls' layers glyph and walking figure, `layers-three-01` (`LayersThree01`) and `walking` (`Walking`, GAP-181). `<Icon name="elevator-up" />` drew nothing; it now draws the `ElevatorUp` artwork. `@kozmos-ds/icons` exports them as `kozmosIconNamesBeyondTheLibrary`, `getIconComponent` and `isKozmosIconKey` accept them, `resolveIconName` returns them as themselves, and `getIconDefinition` returns `undefined` for them, as they have no definition. `kozmosIconNames` and `kozmosIconDefinitions`, the curated set the Figma Icons page pairs with the Pointr Icon Library, are unchanged. POIDetailPanel's tags draw their icons through `Icon` and the registry, where they kept a map of their own: they draw what they drew. An app that looks an icon up by name now ships the 29 too: `getIconComponent`, `isKozmosIconKey` and `Icon` bring in 19.9 KB gzip of icons where they brought in 11.8 KB. A named export still brings in its icon alone. Code that switches exhaustively over `KozmosIconKey`, or over what `resolveIconName` returns, now sees these 29 names too.

## 0.6.0

### Minor Changes

- fc16560: Share the semantic DirectionKind vocabulary across platforms while retaining DirectionType as a source-compatible alias. Add walking, enter, exit and directional ramps. Draw directions with Pointr's own wayfinding artwork from the Pointr Maps - Express design, generated from one source for React, SwiftUI and Compose as solid shapes in the current colour: distinct lift, escalator, stairs and ramp glyphs up and down replace the generic arrows, and turns, turning back, the destination, walking, entrance and exit take Express's HardLeft, HardRight, TurnBack, Arriving, FollowTheLine, Entrance and Exit. Straight on, level changes and transitions keep their arrows. The rest of the Express set (no-direction variants, entrance/exit, custom transition, security, shuttle) is exported by name. Existing lift-up/lift-down spellings remain unchanged; update exhaustive switches for the new cases. Native source consumers should rebuild: type aliases preserve source calls, not binary enum identity. Unknown engine directions must be handled by the adapter rather than guessed as a turn.

## 0.5.0

### Minor Changes

- b46112a: `@kozmos-ds/icons` gains `Walking`, the walking figure the SDK's position status draws beside "Walking improves accuracy", sourced from Pointr's Figma. It is a solid mark squared on the icon grid, 20 of 24 tall, in `currentColor`. `bluetooth-off`, the pill's No Bluetooth mark, joins the icon name list, so `getIconComponent("bluetooth-off")` and `<Icon name="bluetooth-off" />` reach Pointr's outline. React 0.6.0 requires icons 0.5.0; they are released together.

  ```tsx
  import { MapStatusPill } from "@kozmos-ds/react";
  import { BluetoothOff, Walking } from "@kozmos-ds/icons";

  <MapStatusPill tone="progress" icon={<Walking />}>
    Walking improves accuracy
  </MapStatusPill>;
  <MapStatusPill tone="danger" icon={<BluetoothOff />}>
    No Bluetooth
  </MapStatusPill>;
  ```

  Dedicated Turn Back and Wayfinding Unavailable marks are not included. Their examples explicitly pass `icon={null}` to omit a mark. A `warning` or `danger` pill without an `icon` prop still draws its default warning triangle; pass `icon={null}` when no fallback mark is appropriate.

### Patch Changes

- f028338: Importing one icon no longer bundles every icon in the registry. `kozmosIconRegistry` was built at module scope by `Object.fromEntries(kozmosIconDefinitions.map(...))`, and only the outer call was marked `/* @__PURE__ */`. A mark covers its own call, not the calls in its arguments, so Rollup and esbuild both kept the `.map`, and with it every definition and every icon they name. In 0.4.0, `import { Check } from "@kozmos-ds/icons"` cost an app 11.49 KB gzip (32.84 KB minified), all 56 of the registry's icons. It now costs 0.38 KB (0.54 KB minified), the icon and its factory. The `.map` is marked too.

  Nothing else changes: the same exports, names and registry. Anything that looks an icon up by name, `getIconComponent`, `getIconDefinition`, `isKozmosIconKey` or the registry itself, still brings in every icon the registry names, as it must.

## 0.4.0

### Minor Changes

- 415e486: The map's controls take the product's words, the location control shows its mode, and step-free
  has a control of its own.

  **Every label is the product's.** `MapControlsGroup` gains `zoomInLabel`, `zoomOutLabel` and
  `compassResetLabel` (`locationLabel` already existed), `UserLocationMarker` gains `label`, and
  `FloorSelector` gains `previousFloorLabel` and `nextFloorLabel`. The defaults stay English: a design
  system has no locale of its own, and the product now has somewhere to put one.

  **The location control draws each mode.** A mark per `locationState` — `off`, `locating`,
  `following`, `heading`, `permission-denied`, `stale`, `unavailable` — replaceable with
  `locationIcons`. `locationRevealOnChange` shows the mode's label when it changes, and
  `locationLabelPlacement` puts that label `inline` or `stacked`. `@kozmos-ds/icons` gains
  `LocationFollowing` and `LocationHeading`, which the control draws, so this react needs this icons.

  ```tsx
  <MapControlsGroup
    locationState={locationState}
    locationRevealOnChange
    zoomInLabel={t("map.zoomIn")}
    zoomOutLabel={t("map.zoomOut")}
    onStepFreeChange={onRoute ? setStepFree : undefined}
    stepFree={stepFree}
    stepFreeLabel={t("map.stepFree")}
  />
  ```

  **Step-free takes the location control's place on a route.** With `onStepFreeChange` the control
  is a step-free toggle (`stepFree`, `stepFreeLabel`, `stepFreeOnLabel`, `stepFreeOffLabel`,
  `stepFreeIcon`). It is keyed apart from the location control, so assistive technology meets a new
  control rather than the old one changing its name.

  **The marker admits it is elsewhere.** `UserLocationMarker` gains `offFloor` and `offFloorLabel`.
  Off the level in view it is hollow, without its halo, ping or heading cone — shape carries the
  state, not colour alone — where the map page used to hide it and the visitor lost their position.

  **Pins sit on their place right to left.** `LocationPin` anchors to a physical origin, to match its
  physical translate. In Arabic every pin drew one pin-width to the left of the place it marks.

  **The map fills its shell.** `MapView` gains `variant="fill"`: no border, radius or 400px minimum,
  and `role="group"` rather than a second landmark inside `AdaptiveMapShell`'s map region. The
  default, `"framed"`, draws what it always drew. The labels beside map controls keep their gap right
  to left.

## 0.3.0

### Minor Changes

- 558344b: Take the taxonomy's eight quick-access symbols out of the icon set.

  `TaxonomyAmenitySpaceDesk`, `TaxonomyEntranceExit`, `TaxonomyFoodBeverageSpace`,
  `TaxonomyParkingSpace`, `TaxonomyRetailSpace`, `TaxonomySecuritySpace`,
  `TaxonomyServiceSpaceOffice` and `TaxonomyTransportationSpaceBoardingGate` are
  gone, with their `taxonomy-*` registry names and their Code Connect
  connections. 1183 icons become 1175.

  They were never the design system's to ship. A category symbol belongs to the
  venue's taxonomy, which Pointr publishes and versions on its own cadence;
  an icon here is drawn once and versioned with the components. Carrying both
  meant eight PNGs that went stale the moment a taxonomy release landed.

  Read the artwork from the taxonomy instead. Every quick-access category carries
  its own `iconUrl`, and the panel's `renderIcon` takes whatever you give it:

  ```tsx
  <BrowseCategoriesPanel
    renderIcon={(category) => <img src={category.iconUrl} alt="" aria-hidden />}
  />
  ```

  `CategoryPresentation` now carries `iconUrl` for exactly this - the venue's own
  artwork, beside `iconName` for a design system glyph. `BrowseCategoriesPanel`'s
  `AviationQuickAccess` story reads `quick-access/aviation_customer.json` at
  10.12.0.

  The `Accessibility` and `Utensils` glyphs added in 0.2.0 are unaffected: they
  are drawn here and stay.

## 0.2.0

### Minor Changes

- Every icon name now draws the Pointr Icon Library's own outline.

  `@kozmos-ds/icons` carries all 1,175 of them and no longer depends on
  lucide-react, which 43 of the 64 names still resolved to: the same concept in a
  different hand from the one Figma shows. Nothing maps onto a near-miss any
  more, and a consumer installs this package and React alone.

  Two glyphs the Pointr library does not have are drawn from elsewhere and
  carried here. `Accessibility` is the Accessible Icon Project's mark, which its
  makers put in the public domain. `Utensils` is lucide's outline under ISC, the
  artwork alone rather than a dependency.

  `@kozmos-ds/react` no longer depends on lucide-react either. The names it uses
  are unchanged, so no import needs editing; what changes is which outline each
  one draws.

## 0.1.0

### Minor Changes

- c5ec97c: First public release: the curated Pointr icon set and the taxonomy's eight
  quick-access symbols as React components.
