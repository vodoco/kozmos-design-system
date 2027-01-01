import fs from "fs";
import os from "os";
import path from "path";
import { execSync } from "child_process";
import { createRequire } from "module";
import { gzipSync } from "zlib";
import { topLevelRetainers } from "./top-level-retainers.mjs";
import { createDependencyCost } from "./with-dependencies.mjs";
import { PURE_CALLS } from "../../packages/vue/vite-plugins/pure-calls.mjs";

// What an app pays for @kozmos-ds/react. The ES build is one file per module, and package.json
// declares the JavaScript free of side effects, so an app's bundler keeps only the modules behind
// what it imports. Each budget is measured the way a Vite app builds for production: Rollup, with
// `process.env.NODE_ENV` replaced as each module is read and the package's `sideEffects` honoured,
// with its dependencies left out (they are the app's own), then minified and gzipped.
//
// - Every public export, bundled alone: the heaviest stays under MAX_EXPORT_GZIP_KB, so no one
//   component can quietly pull in the rest. On 2026-09-22 the heaviest was POIDetailPanel at
//   6.15 KB, and the median export 1.14 KB. Since 2026-11-27 (the owner's ruling) each export is
//   read with its dependencies, React's and Vue's alike (./with-dependencies.mjs): Radix,
//   floating-ui, Reka UI, tailwind-merge, the icons it imports and the rest, all but the
//   frameworks an app already has (react, react-dom, vue). Until then a React part's Radix was
//   left out and a Vue part's equivalent code counted; both figures are printed for every export.
// - Button alone, under MAX_BUTTON_GZIP_KB: the canary for the per-module output itself. When the
//   ES build was one file, importing Button cost an app 48.7 KB, nearly the whole library.
// - Everything at once (54.6 KB on 2026-09-22), and the stylesheet (26.4 KB), which no bundler
//   trims.
//
// Until 2026-09-22 this held the one-file bundle to 300 KB raw and 70 KB gzip, because that was
// the cost of any import. Raise a budget only with the measurement that justifies it.
//
// Everything went from 60 to 64 KB on 2026-09-27, with Olcay's agreement. Main measured 59.63 KB
// here (CI reads about 0.13 KB more), after 14 pull requests of features on 09-26; that day's
// three rows then measured +0.31 (the location control's modes and step-free, row 77), +0.18
// (the single-choice ChipGroup, row 37) and +0.70 (the selected result scrolling into view,
// row 70). That is growth by features, not a tree-shaking regression: the per-export and Button
// budgets, which catch one, did not move.
//
// Everything went from 64 to 68 KB on 2026-09-28 (decision 53, Olcay's). Main measured 63.61 KB
// here after that day's features, and the map status pill (decision 39) measured 63.77, leaving
// 0.23 KB for the next. The per-export, Button and stylesheet budgets are unchanged.
//
// Olcay approved 80 KB on 2026-09-30 for the SDK-controls integration (#175).
// After lossless SVG data-URL optimization, the candidate measured 74.01 KB gzip
// locally (previous CI measurements were about 0.38 KB higher). The heaviest
// export was 7.31 KB, Button 1.29 KB and CSS 29.83 KB. Only the total-library
// allowance changes; the per-export, Button, CSS and module-count guards stay.
//
// Olcay approved 88 KB on 2026-10-06 (decision 56). 0.9.0 measured 79.52 KB here and 79.86 KB on CI against 80
// (CI now reads about 0.33 KB more than a Mac). The growth is features: on CI, 0.7.0 measured
// 74.33, 0.8.0 74.81, 0.8.1 75.12 and 0.9.0 79.86, the last adding the navigation parts. The only
// lossless trims found, taken with this raise, came to 0.31 KB: the Pointr logo's data URL is
// encoded the short way (scripts/build-pointr-brand.mjs), and this measures a production build,
// as an app's build does. After them, Everything measured 79.21 KB here, leaving room for two to
// four releases at the recent growth of 1.8 to 3.6 KB each. The per-export, Button, CSS and
// module-count guards stay.
// Olcay approved 8.5 KB on 2026-10-16 (decision 90) for compact density (#274). Its DensityScope,
// on every SDK part's root, and cn's merge groups for the density sizes took AdaptiveMapShell
// alone from 7.85 to 8.03 KB on CI (7.79 to 7.97 here). That is the shell's real size now, not a
// tree-shaking slip, and it has no cheap lossless trim: the module is layout logic, not data. The
// guard still catches an export that pulls in more than it should.
// Olcay approved 9 KB on 2026-11-18 (decision 220) for 0.17.0: AdaptiveMapShell measured 8.60 KB
// after GAP-084's keyboard avoidance, GAP-226's live regions mounted before their words and
// GAP-265's first layout (#582). The half-kilobyte step React's later budgets take.
// Decision 231 (owner, 27 Nov 2026): one cap for React's and Vue's exports, each read with its
// dependencies. Read that way a part costs at least 9 to 10 KB (tailwind-merge alone is 8.03 KB
// under 337 of 437 exports); the median was 10.54 KB for React and 9.20 for Vue, and the heaviest
// React's DynamicIsland at 46.28 KB (framer-motion's motion, about 36 KB of it). The cap is that
// plus a tenth, rounded up to the half kilobyte: 51. It drops to 44 once GAP-293 (DynamicIsland's
// framer-motion) and GAP-294 (the icon registry behind Icon and POIDetailPanel) are fixed. The
// 2 KB Button checks below still catch Kozmos's own code growing. GAP-293 was fixed on 30 Nov:
// DynamicIsland moves with the stylesheet's motion, 10.66 KB with its dependencies locally, and
// the heaviest is POIDetailPanel (40.91 KB), so the cap waits for GAP-294.
const MAX_EXPORT_GZIP_KB = 51;
const MAX_BUTTON_GZIP_KB = 2;
// Olcay approved 92 KB on 2026-10-21 (decision 114) for the web's own date and time panels
// (decision 104): Calendar (#352), DatePicker's (#361), DateRangePicker's (#366) and
// TimePicker's list (#369) together take Everything from 82.95 to about 87.93 KB on CI, leaving
// nothing for the next feature. Their agent found no lossless trim in their code (sharing the
// pickers' button code shrank the minified bundle but not the gzipped one). The per-export,
// Button, CSS and module-count guards stay.
// Olcay approved 94 KB on 2026-10-26 (decision 117) for MAP-64's tour family (decision 116):
// Backdrop's target (#408), Stepper's dots (#409), PopoverAnchor (#410) and option groups (#411)
// take Everything from about 88.5 to 91.2 KB on CI, leaving too little for TourStep (GAP-188).
// Olcay approved 100 KB on 2026-10-28 (decision 126) for 0.15.0's approved APIs (decision 119):
// after 0.14.0's tour family and fixes, Everything measures about 93.9 KB, leaving no room for
// them. A trim pass runs alongside, reported before 0.15.0.
// Olcay approved 112 KB on 2026-11-09 (decision 175) for 0.16.0, which carries every item the register
// promises for it (decision 174): more than 40, among them new parts (ContextMenu, Kbd, the Cloud
// modules) and Tree's range selection. Main measured 96.53 KB on CI before them.
// Olcay approved 120 KB on 2026-11-17 (decision 213) for 0.17.0 (decision 209): its first wave, the
// mixed state on nine parts (#566, #571), takes Everything to 111.88 KB, and the rest of 0.17.0
// (DescriptionList, EmptyState's and Chip's tones, PageHeader's titleAddon, Dialog's media and full
// size, TourStep's anchor, the fixes and the larger tracks) has no room left under 112. One raise for
// the release; the per-export, Button, CSS and module-count guards stay.
// Decision 229 (owner, 23 Nov 2026): during the Vue track this line follows
// the measured cost of the recipes React shares with Vue, measurement plus
// half a kilobyte per wave, and is re-sized when the core is done. After
// wave V1 (type, layout, status, cards and records: their classes, custom
// properties and drawings moved into recipes/), Everything measured
// 119.80 KB here, so 120.30. After wave V2's controls and fields batches
// (Checkbox's, Rating's, the field's, Input's and its kin's classes and
// helpers moved into recipes/), Everything measured 120.60 KB in CI's
// bundle job, so 121.10. CI's job is the measurement: it reads about
// 0.4 KB above a Mac's local run of this script (main measured 120.26 there
// and 119.80 on a Mac), so size the budget from CI's number.
// After wave V2's choices, selects, chips and overlays batches, Everything
// measured 122.00 KB in CI's bundle job (121.54 on a Mac), so 122.50.
// After wave V3's navigation batch (NavigationItem, Sidebar, Navbar and
// BottomNavigation on shared recipes), Everything measured 122.66 KB in CI's
// bundle job (122.26 on a Mac), so 123.16.
// After wave V4's content batch (ActionCard, UserMessage, FloatingActionButton,
// FeedbackCard, SettingsRow and FileUpload on shared recipes), Everything
// measured 123.58 KB in CI's bundle job (123.22 on a Mac), so 124.08.
// After wave V4's data batch (Table and Tree on shared recipes), Everything
// measured 124.18 KB in CI's bundle job (123.81 on a Mac), so 124.68.
// The tap targets folded into 0.17.4 (GAP-313 to GAP-315: a tap outside
// Popover, Menu, ContextMenu, Select and the overlay container heard in
// mobile WebKit) measured 124.73 KB in CI's bundle job, so 125.23 by the
// same rule (the owner's ruling of 1 Dec).
// After the SDK's first Vue wave (S0: the map layout, panel detents, category
// tint, double tap, instructions, travel estimates and safe links on shared
// recipes), Everything measured 125.26 KB in CI's bundle job, so 125.76.
// After the SDK's second Vue wave (S1: the map view, location pin, user
// location marker, navigation announcer and map attribution on shared
// recipes), Everything measured 125.82 KB in CI's bundle job, so 126.32.
// Radix's 30 June 2026 train with GAP-302 (#682) measured 126.33 KB in CI's
// bundle job (125.86 on a Mac), so 126.83 by the same rule (the owner's
// ruling of 11 Dec).
// Decisions 241 (live status, #690) and 246 (the attribution on phones,
// #689) took main to 126.78 KB in CI's bundle job; decision 248 (Go's wait
// in two phases) with 249 (Go always 56), #691, measured 126.88 KB there
// (0.10 KB over main), so 127.38 by the same rule (the owner's ruling of
// 12 Dec: the PR that crosses on CI sets it).
// Decisions 259-262 (the thread keeps the reader's place, reads a sent
// question from its top, and jumps to the latest), #708, measured 127.96 KB
// in CI's bundle job, 0.93 over main's 127.03 (0.84 on a Mac), so 128.5 by
// the same rule (the owner's ruling of 18 Dec). Its fourth to sixth reviews
// (the shell's reading holds the thread's log, starts no transition, reads
// layout pixels and puts every scroll back) measured 128.54 KB on CI, so
// 129.0 by the same rule (the owner's second ruling of 18 Dec).
// Wave V5's media port (#716) measured 129.41 KB in CI's bundle job, 0.66
// over main's 128.75: ColorPicker's and ImageCropper's logic moved into
// recipes Vue's ports share (recipes/color-picker.ts and image-cropper.ts),
// the five React fixes of its review, decision 287's single onCrop on a
// re-frame, the controlled cropper's re-frame and GAP-523's touch targets,
// so 129.91: CI's final + 0.5 KB (the owner's ruling of 20 Dec, for V5).
// SDK S4 (POIResultCard, POIResultGroup, POIResultList and POIMediaGallery on
// recipes Vue's ports share, #721) measured 130.07 KB in CI's bundle job,
// 0.66 over main's 129.41, so 130.57 by the same rule.
// SDK S2 and S3 (the map's controls and overlays, search and browse: thirteen
// parts drawn from recipes Vue's ports share, #727) measured 130.93 KB in
// CI's bundle job, 0.86 over S4's 130.07, so 131.43.
// SDK S9 (the map shell's rules moved into the recipe Vue's shell shares,
// recipes/adaptive-map-shell.ts, #728) measured 131.44 KB in CI's bundle job,
// 0.51 over S2 and S3's 130.93, so 131.94.
// Decisions 291 to 295 (an open result group scrolls inside itself with Hide at
// its foot, recipes/poi-result-scroll.ts, and the shell's sheet drags from it,
// #729) measured 133.84 KB in CI's bundle job, 2.40 over S9's 131.44, so 134.34.
// Decisions 300, 301, 310, 311 and 313 to 315 (one disabled grey, read-only fields, rating
// stars of 44 and the corner buttons, #734 and #736) measured 134.53 KB in CI's bundle
// job, 0.69 over #729's 133.84, so 135.03.
// SDK S5 (the place, the map's information and the app banner drawn from recipes Vue's ports
// share, #740) measured 135.16 KB in CI's bundle job, 0.62 over main's 134.54, so 135.66.
// Eight additions the product teams asked for (GAP-499, 503 to 505, 507, 530, 531 and 533:
// ResizeHandle, a menu's header, a dialog's status and five smaller ones, #745) measured
// 138.52 KB in CI's bundle job, 2.98 over main's 135.54, so 139.02.
// Twenty small faults on the web and a thin edge for a split button without a fill
// (decision 327, #746) measured 139.41 KB in CI's bundle job, 0.89 over main's 138.52,
// so 139.91.
// SDK S6, S7 and S8 and the Dashboard in Vue (the routing, guidance, assistant and
// Dashboard parts drawn from recipes Vue's ports share, #753) measured 141.00 KB in CI's
// bundle job, 1.30 over #750's 139.70, so 141.50.
// The colour picker under a finger, the assistant's header, density and `ai` colours, a list
// of words and the last small faults on the web (#754) come to 142.62 KB: 142.07 on a Mac,
// which reads 0.55 under CI's bundle job. 1.62 over #753's 141.00, so 143.12.
// Hotspot, TreeSelect, the assistant's words and what else product teams asked for
// (#755): 145.36 KB in CI's job, 2.74 over #754's 142.62, so 145.86.
// Seven parts for an installer's app (a pin's status and its old place, SignalMeter,
// MapHeaderScrim, CompletionBurst and two viewfinders, decision 344, #756): 147.94 KB, which
// is 147.39 on a Mac. 2.58 over #755's 145.36, so 148.44.
// A route's points as places, with stops (RoutingInputGroup, decision 345): 151.51 KB, which
// is 150.96 on a Mac and 0.55. 3.57 over #756's 147.94, so 152.01. Its code alone: the group
// is 23.28 KB with its dependencies, from 15.75.
// A route's start, stops and end on the map (LocationPin's `route`, decision 350): 151.98 KB,
// which is 151.43 on a Mac and 0.55. 0.47 over the route's points, so 152.48.
// Directions on larger screens (the map's layout for a desktop, a tablet both ways up and a
// phone on its side, decisions 336 to 338 and 351): 154.17 KB, which is 153.62 on a Mac and
// 0.55. 2.19 over the route's marks, so 154.67.
// A kiosk and a code to scan (the `kiosk` density, OnScreenKeyboard, SearchMatchList,
// InactivityPrompt, ScanCard and QRCode with its own encoder, decisions 276, 279, 353 and
// 354), and a place's card in its four corners (decision 359): 163.07 KB, which is 162.52 on
// a Mac and 0.55. 8.90 over the larger screens, so 163.57.
const MAX_TOTAL_GZIP_KB = 163.57;
// Olcay approved 30.5 KB on 2026-10-02 for the SDK result presentation.
// The candidate measured 30.12 KB CSS gzip; a lossless selector simplification
// saved only 14 bytes. JavaScript total/per-export/Button limits stay unchanged.
// 32 KB on 2026-10-16 (decision 97, Olcay's): main measured 29.68 KB here, Track 2 (#273)
// 30.14, compact density (#274) 30.22 and the two together 30.63. Both are new rules, not
// duplication: the SDK's markers in owned CSS (about 1 KB gzip alone) and the density rules.
// The room above them is for the next density groups (chips, tags, rows, tabs, the table, the
// tree). CI reads the stylesheet the same as a Mac.
// 36 KB on 2026-11-09 (decision 175, Olcay's): main measured 31.79 KB on CI, and Button's subtle tier with
// CardHeader's tone and CardTitle's size (#515) alone take it to 32.20 KB, before the rest of 0.16.0
// (decision 174).
// 40 KB on 2026-11-18 (decision 214, Olcay's) for 0.17.0 (decision 209): main measured 34.88 KB after wave A
// (#571), and wave B (#577: the disabled pair, the inverse tooltip, DescriptionList, EmptyState's and Chip's
// tones, Dialog's media and full size, the dividers under a selected row) takes it to 35.81, 0.19 under 36,
// before wave C's fixes and wave D's Table, SplitButton and Grid. One raise for the release.
// 44 KB on 2026-12-29 (decision 317, Olcay's): the text sizes, the corner buttons and the one disabled grey
// (decisions 300, 301, 310, 311, 313 to 315) took it to 40.20 KB, 0.20 over. A disabled or read-only part now names
// its fill, edge and words where it was faded as a whole. The room above is for the rest of the visual parity work.
// 46 KB on 2027-01-01 (decision 358, Olcay's): a kiosk's size and its parts take it to 45.40 KB.
const MAX_CSS_GZIP_KB = 46;
const MIN_ESM_MODULES = 50;
// @kozmos-ds/vue (Vue 3 Phase 0, P0.5), measured as React is: an app's
// production build of every export at once, its dependencies (vue, reka-ui,
// class-variance-authority, clsx, tailwind-merge) left out as the app's own,
// minified and gzipped. Its stylesheet is @kozmos-ds/styles's, held above.
//
// The budget follows the rule React's first budgets were set by (22 Sep,
// a03d3fd7b): the measurement plus about a tenth, to a round figure
// (Everything 54.6 KB to 60, the stylesheet 26.4 to 30), here to the next
// half kilobyte, the step React's later budgets take (8.5, 30.5). On 6 Nov
// 2026 the main entry measured 2.69 KB here, and 110% of that, rounded up
// to the half, is 3. Raise it only with the measurement that justifies it.
//
// Decision 227 (owner, 20 Nov 2026): during the Vue track the main entry
// follows React's model instead, sized for the core. Its first two ports
// (Badge, Separator, #590) took it to 3.66 KB, and the core adds about 85
// parts on Reka UI: the whole entry stays under 75 KB (React's 120 holds
// about 140 parts), and every export alone under the export cap React's use
// (MAX_EXPORT_GZIP_KB, decision 231), so no one import pulls in the rest. Re-measured and
// re-sized when the core is done.
//
// Wave V3 passed 75 KB with its overlays batch: the main entry measured 80.11 KB
// in CI's bundle job (79.99 on a Mac) with 68 of the core's 88 parts native.
// Measured before raising it (29 Nov 2026, Olcay's choice): no dependency is
// counted (every bare import is left out, @floating-ui/dom too) and no module
// is held twice. A Vue part costs more than a React one because Radix's work
// sits outside React's figure while Reka leaves some of it in Kozmos's code:
// the recipes are 71 of the 275 KB minified (React ships the same ones), and
// Toast (13 KB) and Menu's parts (12.7 KB) carry what makes them behave as
// Radix's. So, as decision 229 does for React: CI's measurement plus 0.5 KB
// per Vue wave, until the core is done and the cap is re-sized. The
// navigation batch (72 of 88 parts) measured 82.59 KB in CI's job, so 83.09.
// The disclosure batch (Accordion, Tabs, Stepper and Pagination with their
// parts, 76 of 88) measured 87.66 KB in CI's job, so 88.16. Wave V4's
// content batch (six parts) measured 92.40 KB in CI's job, so 92.90. Its
// data batch (Table with nine parts, Tree with four rows) measured 101.12 KB,
// so 101.62: measured before raising, Tree is 16.6 KB of component and 5.8 KB
// of recipe minified, hand-built and virtualised as React's is, Table 4.2 KB,
// and no module is held twice.
// DynamicIsland's native port (#645, GAP-293), counted as a wave by the
// owner's ruling of 5 Dec, measured 102.10 KB in CI's job, so 102.60.
// Wave V5's dates batch (Calendar, DatePicker, DateRangePicker and
// TimePicker, native, #646) measured 108.95 KB in CI's job, so 109.45: its
// modules gzip to 3.65 (Calendar), 3.26 (DatePicker) and 3.81 KB
// (DateRangePicker) alone, the month grid's keyboard, ranges and locales
// built here as React's are.
// SDK S1 (MapView, LocationPin, UserLocationMarker, NavigationAnnouncer and
// MapAttribution, native) measured 116.32 KB locally, against main's 108.96:
// MapAttribution is 6.51 KB alone, most of it the bundled Pointr logo (10 KB
// of SVG, 3.8 KB gzip), which React's MapAttribution imports the same way,
// and CI's job measured 116.70 KB, so 117.20.
// Wave V5's media port (ColorPicker and ImageCropper, native, #716)
// measured 121.95 KB in CI's job, against main's 116.04: alone their modules
// gzip to 4.10 (ColorPicker) and 3.15 KB (ImageCropper), and the recipes
// they share with React's to 2.61 (color-picker) and 1.40 (image-cropper),
// so 122.45.
// SDK S4 (POIResultCard, POIResultGroup, POIResultList and POIMediaGallery,
// native, #721) measured 128.41 KB in CI's job, against the media port's
// 121.95: alone, each without its dependencies, they are 7.50 (the list,
// which holds the group and the card), 5.93 (the group, which holds the
// card), 5.23 (the card) and 4.00 KB (the gallery), so 128.91.
// SDK S2 and S3 (thirteen parts native, from MapControlButton to
// SaveLocationCard, #727) measured 138.47 KB in CI's job, against S4's
// 128.41, so 138.97.
// SDK S9 (AdaptiveMapShell, native, #728) measured 148.02 KB in CI's job,
// against S2 and S3's 138.47: the shell alone, with the recipe it shares with
// React's, is 10.87 KB, so 148.52.
// Decisions 291 to 295 (the same recipes as React's, #729) measured 150.32 KB in
// CI's job, against S9's 148.02, so 150.82.
// Decisions 300, 301, 310, 311 and 313 to 315 (the same recipes as React's, #734 and
// #736) measured 150.78 KB in CI's job, against #729's 150.32, so 151.28.
// SDK S5 (POIDetailPanel, MapInfoPanel, MapInfo and ClientAppBanner, native, #740)
// measured 156.47 KB in CI's job, against main's 150.82, so 156.97.
// The eight additions the product teams asked for (the same recipes as React's, #745)
// measured 159.80 KB in CI's job, against main's 156.84, so 160.30.
// The twenty small faults and the split button's edge (the same recipes as React's, #746)
// measured 160.85 KB in CI's job, against main's 159.80, so 161.35.
// SDK S6, S7 and S8 (the last eighteen parts: routing, guidance and the assistant,
// native, #753) measured 175.45 KB in CI's job, against #750's 161.07, so 175.95.
// The same additions and faults in Vue (#754) come to 177.09 KB: 176.61 on a Mac, which
// reads 0.48 under CI's job. 1.64 over #753's 175.45, so 177.59.
// The same in Vue (#755): 180.32 KB in CI's job, 3.23 over #754's 177.09, so 180.82.
// The seven parts in Vue (#756): 183.27 KB, which is 182.79 on a Mac. 2.95 over #755's
// 180.32, so 183.77.
// A route's points as places, with stops, in Vue (decision 345): 187.17 KB, which is 186.69
// on a Mac and 0.48. 3.90 over #756's 183.27, so 187.67.
// The same marks in Vue (decision 350): 187.62 KB, which is 187.14 on a Mac and 0.48. 0.45 over
// the route's points, so 188.12.
// The same layouts in Vue (decisions 336 to 338 and 351): 189.78 KB, which is 189.30 on a Mac
// and 0.48. 2.16 over the route's marks, so 190.28.
// The same kiosk, code and card in Vue: 199.36 KB, which is 198.88 on a Mac and 0.48. 9.58
// over the larger screens, so 199.86.
const MAX_VUE_GZIP_KB = 199.86;
// KozmosButton alone, the canary for Vue's per-module output, as Button is
// React's (MAX_BUTTON_GZIP_KB). While Vue's ES build was one file, with no
// sideEffects declared and its top-level calls unmarked, every export alone
// cost the whole entry: KozmosButton 3.85 KB of the entry's 3.99 here on
// 20 Nov 2026. One module per source file, `sideEffects` in package.json and
// pure marks (packages/vue/vite-plugins/pure-calls.mjs) took it to
// 1.48 KB (the main entry 3.98, the median export 0.66); the same rule,
// 110% of that to the next half kilobyte, gives 2, React's Button cap.
const MAX_VUE_BUTTON_GZIP_KB = 2;
// ./react-bridge, on a line of its own: it mounts React's parts, and an app
// that imports it pays for @kozmos-ds/react, React and ReactDOM besides,
// which are its peers and left out here as Vue's are. Its own code measured
// 8.42 KB here and 8.47 KB on CI on 7 Nov 2026, with #489's bridge (v-model
// through each wrapper's models, listener routing and part-takes.ts; main's
// measured 3.58 on 6 Nov), and the same rule gave 9.5. #493 raised it to
// 11.5: 10.18 KB here (about 10.23 on CI, which read #489's 0.05 above a Mac)
// once a bare boolean attribute reached React as true. Each bridged part's
// boolean props are read from React's types into part-takes.ts, and the 112
// prop names alone gzip to about 700 B; 110% of either figure, to the half,
// is 11.5. It never counts towards the main entry's, which must not import it
// (packages/vue/test/react-free.spec.ts).
//
// Decision 228 (owner, 20 Nov 2026): 13.5. GAP-230's context bridge (#591)
// measured 12.67 KB: 0.58 for drawing a compound as one React tree with the
// Vue providers' values, and 1.08 for its 42 sub-part wrappers (Select,
// Dialog, Tabs, Toast and the rest). The bridge only shrinks from here, as
// parts become native: each Vue wave lowers this line to the wave's
// measurement plus half a kilobyte, until the bridge is retired. After wave
// V1 (type, layout, status, cards and records left it) it measured 11.36 KB
// here, so 11.86. The waves after it left the line there, though the bridge
// shrank (main measured 6.95 KB on CI after #715); wave V5's media port
// (ColorPicker and ImageCropper left it, #716) measured 6.75 KB in CI's job,
// so 7.25.
// The SDK's S2, S3 and S4 took twelve more parts off it, from 21 to 9 (#721,
// #727): 6.18 KB in CI's job, so 6.68. Eight are left after S9 (#728): 5.86 KB
// in CI's job, so 6.36.
// Seven are left after S5 (#740): 5.81 KB in CI's job, so 6.31.
// None is left after S6 to S8 (#753), and what stays mounts a React part of an app's
// own: 5.21 KB in CI's job, so 5.71.
const MAX_VUE_BRIDGE_GZIP_KB = 5.71;
// @kozmos-ds/vue/dashboard, on a line of its own as React's is (decision 183):
// Pointr Cloud's Dashboard modules for Vue, which the main entry must not
// reach (checked below). Everything the entry exports at once, its own code
// alone: every module the main entry reaches, the Core parts it draws and
// the recipes under them, is left out as the app's own, and what only the
// Dashboard reaches is counted, wherever it lives. Its sheet is React's,
// dashboard.css, measured above. The cap follows React's rule, 110% of the
// measurement to the next half kilobyte: on 30 Dec 2026, with BrandLoader,
// PropertyField, RatingEditor, KeyValueList and OpeningHoursEditor (D1), the
// entry measured 5.26 KB here, so 6. With PropertyPicker, MapEditToolbar and
// ImageField (D2), so all eight, it measures 11.17 KB here, so 12.5.
const MAX_VUE_DASHBOARD_GZIP_KB = 12.5;
// @kozmos-ds/react/dashboard, on lines of its own (decision 183, owner, 13 Nov
// 2026): Pointr Cloud's Dashboard modules ship from that entry and its sheet,
// dashboard.css, so an SDK or Core product pays nothing for them; the main
// entry must not reach a module of it (checked below, with "Everything").
// Measured as ./react-bridge is: everything the entry exports at once, its
// own code alone, with @kozmos-ds/react, which it imports its Core parts
// from (vite.dashboard.config.mts), and the dependencies left out as the
// app's own. The sheet is measured as style.css is, whole. The caps follow
// the same rule, 110% of the first measurement to the next half kilobyte:
// on 13 Nov 2026, with BrandLoader alone (CLOUD-UI-008), the entry measured
// 0.99 KB here and the sheet 0.71 KB, so 1.5 and 1. Main's lines did not
// move: its built files are byte for byte what they were. A module that
// follows raises them with its own measurement, as the bridge's did. On 13
// Nov 2026, with the property editors (CLOUD-UI-004: PropertyField,
// OpeningHoursEditor, RatingEditor, KeyValueList) beside BrandLoader, the
// entry measured 4.00 KB and the sheet 1.07 KB, so 4.5 and 1.5. With all of
// decision 133's phase 1 together (BrandLoader, the property editors,
// PropertyPicker, MapEditToolbar and ImageField: CLOUD-UI-003, 004, 005 and
// 008), the entry measured 10.02 KB and the sheet 2.19 KB (13 Nov 2026), so
// 11.5 and 2.5.
const MAX_DASHBOARD_GZIP_KB = 11.5;
const MAX_DASHBOARD_CSS_GZIP_KB = 2.5;

const REACT_PKG_DIR = path.resolve(__dirname, "../../packages/react");
const DIST_DIR = path.join(REACT_PKG_DIR, "dist");
const ENTRY = path.join(DIST_DIR, "kozmos-react.mjs");
const ESM_DIR = path.join(DIST_DIR, "esm");
// The stylesheet is @kozmos-ds/styles's since 5 Nov 2026 (Vue 3 Phase 0), and
// react ships it as its own ./style.css: measured where it is built, and held
// to be the very file react ships.
const STYLESHEET = path.resolve(
  __dirname,
  "../../packages/styles/dist/style.css",
);
const REACT_STYLESHEET = path.join(DIST_DIR, "style.css");
const DASHBOARD_ENTRY = path.join(DIST_DIR, "kozmos-react-dashboard.mjs");
const DASHBOARD_ESM_DIR = path.join(ESM_DIR, "dashboard");
const DASHBOARD_STYLESHEET = path.resolve(
  __dirname,
  "../../packages/styles/dist/dashboard.css",
);
const REACT_DASHBOARD_STYLESHEET = path.join(DIST_DIR, "dashboard.css");
const VUE_PKG_DIR = path.resolve(__dirname, "../../packages/vue");
const VUE_ENTRY = path.join(VUE_PKG_DIR, "dist/kozmos-vue.mjs");
const VUE_BRIDGE = path.join(VUE_PKG_DIR, "dist/react-bridge.mjs");
const VUE_DASHBOARD = path.join(VUE_PKG_DIR, "dist/dashboard.mjs");
// Its modules, and the rules they share with React's, built in beside them.
const VUE_DASHBOARD_DIRS = ["dashboard", "recipes/dashboard"].map((dir) =>
  path.join(VUE_PKG_DIR, "dist/esm", dir),
);

interface RollupChunk {
  type: string;
  code?: string;
  exports?: string[];
  imports?: string[];
  dynamicImports?: string[];
  modules?: Record<string, unknown>;
}
interface RollupBundle {
  cache: unknown;
  generate(options: { format: "es" }): Promise<{ output: RollupChunk[] }>;
}
interface RollupApi {
  rollup(options: Record<string, unknown>): Promise<RollupBundle>;
}
interface EsbuildApi {
  transform(
    code: string,
    options: Record<string, unknown>,
  ): Promise<{ code: string }>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  context(options: Record<string, unknown>): Promise<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  build(options: Record<string, unknown>): Promise<any>;
}

// Rollup and esbuild as Vite ships them, which is what an app's build runs.
const requireFromReact = createRequire(
  path.join(REACT_PKG_DIR, "package.json"),
);
const requireFromVite = createRequire(
  requireFromReact.resolve("vite/package.json"),
);
const { rollup } = requireFromVite("rollup") as RollupApi;
const esbuild = requireFromVite("esbuild") as EsbuildApi;
const { parseAst } = requireFromVite("rollup/parseAst") as {
  parseAst: (code: string) => unknown;
};

const kb = (bytes: number) => bytes / 1024;
const fail: string[] = [];

function globToRegExp(glob: string) {
  const source = glob
    .split("**/")
    .map((part) =>
      part
        .split("*")
        .map((piece) => piece.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
        .join("[^/]*"),
    )
    .join("(?:.*/)?");
  return new RegExp(`^${source}$`);
}

// Each package's own declaration, read rather than assumed: drop React's or Vue's, and every
// budget below on that package fails. A module is taken to have side effects unless it is in the
// dist of a package that declares otherwise, as an app's bundler reads the package.json nearest
// the module.
function sideEffectsOf(packageDir: string) {
  const declared = JSON.parse(
    fs.readFileSync(path.join(packageDir, "package.json"), "utf8"),
  ).sideEffects as boolean | string[] | undefined;
  return {
    packageDir,
    distDir: path.join(packageDir, "dist"),
    declared,
    globs: Array.isArray(declared) ? declared.map(globToRegExp) : [],
  };
}
const declarations = [REACT_PKG_DIR, VUE_PKG_DIR].map(sideEffectsOf);
function moduleSideEffects(id: string, external: boolean) {
  if (external) return true;
  const owner = declarations.find(({ distDir }) =>
    id.startsWith(distDir + path.sep),
  );
  if (!owner || owner.declared === undefined || owner.declared === true)
    return true;
  if (owner.declared === false) return false;
  const relative = path
    .relative(owner.packageDir, id)
    .split(path.sep)
    .join("/");
  return owner.globs.some(
    (pattern) => pattern.test(relative) || pattern.test(`./${relative}`),
  );
}
const isExternal = (id: string) =>
  !id.startsWith("/") && !id.startsWith(".") && !id.startsWith("\0");

async function main() {
  console.log(
    "🔄 Building @kozmos-ds/react, @kozmos-ds/vue and their dependencies for performance analysis...",
  );
  try {
    // turbo builds the transitive dependencies, such as @kozmos-ds/tokens, first
    execSync(
      "ANALYZE=true pnpm turbo run build --filter=@kozmos-ds/react --filter=@kozmos-ds/vue",
      { stdio: "inherit" },
    );
  } catch {
    console.error("❌ Build failed! Bundle analysis aborted.");
    process.exit(1);
  }
  for (const file of [
    ENTRY,
    STYLESHEET,
    DASHBOARD_ENTRY,
    DASHBOARD_STYLESHEET,
    VUE_ENTRY,
    VUE_BRIDGE,
    VUE_DASHBOARD,
  ]) {
    if (!fs.existsSync(file)) {
      console.error(`❌ Output file not found: ${file}`);
      process.exit(1);
    }
  }

  const modules = fs.existsSync(ESM_DIR)
    ? (fs.readdirSync(ESM_DIR, { recursive: true }) as string[]).filter((f) =>
        f.endsWith(".mjs"),
      )
    : [];
  if (modules.length < MIN_ESM_MODULES) {
    fail.push(
      `the ES build has ${modules.length} module files in dist/esm, under ${MIN_ESM_MODULES}: it is one file again, and every import costs the whole library`,
    );
  }
  // The JavaScript is built for the browsers package.json declares (vite.config.mts). Built for
  // Vite's default target instead, esbuild wrote every `a?.b` as `a == null ? void 0 : a.b`, in 44
  // modules, and an app's minifier could not fold all of them back: Everything measured 91.81 KB
  // here that way on 2026-10-28, and 90.46 KB with the target.
  const lowered = modules.filter((file) =>
    /(?<![=!])== null \? void 0 : /.test(
      fs.readFileSync(path.join(ESM_DIR, file), "utf8"),
    ),
  );
  if (lowered.length) {
    fail.push(
      `${lowered.length} modules in dist/esm write optional chaining out (a == null ? void 0 : a.b), as for a browser older than package.json declares: build.target in packages/react/vite.config.mts (${lowered.slice(0, 3).join(", ")})`,
    );
  }

  // Each part's name is set in development only, and the calls that make a part
  // are marked pure (packages/react/vite-plugins/shakable-components.mjs), so an
  // app's production build leaves out the parts it does not use. Before, a
  // top-level `X.displayName = "X"` kept every part of a module once anything
  // from it was imported: `DEFAULT_PANEL_DETENTS`, a constant, cost 8 KB.
  const retainers = topLevelRetainers(ESM_DIR, parseAst);
  if (retainers.length) {
    fail.push(
      `${retainers.length} top-level statements in dist/esm keep a component that nothing imports (${retainers.slice(0, 3).join("; ")}): see packages/react/vite-plugins/shakable-components.mjs`,
    );
  }

  // Vue's the same way: its calls that make a part are marked pure
  // (packages/vue/vite-plugins/pure-calls.mjs), or KozmosButton, which reads
  // the analytics provider through useKozmosAnalytics, keeps
  // KozmosAnalyticsProvider beside it.
  const VUE_ESM_DIR = path.join(VUE_PKG_DIR, "dist/esm");
  const vueRetainers = fs.existsSync(VUE_ESM_DIR)
    ? topLevelRetainers(VUE_ESM_DIR, parseAst, PURE_CALLS.imports)
    : [];
  if (vueRetainers.length) {
    fail.push(
      `${vueRetainers.length} top-level calls in @kozmos-ds/vue's dist/esm keep a part that nothing imports (${vueRetainers.slice(0, 3).join("; ")}): see packages/vue/vite-plugins/pure-calls.mjs`,
    );
  }

  // Vue's JavaScript is built for the same browsers as React's (packages/vue/vite.config.mts).
  // Built for Vite's default target, esbuild wrote 435 optional chains out longhand in 108 of its
  // modules, and its main entry measured 117.25 KB with them on 2026-12-09. Only esbuild's lowered
  // shape counts, where the value tested for null is the one read next: `(t = a.b) == null ? void
  // 0 : t.c` or `a == null ? void 0 : a.c`. Vue's sources also hand-write
  // `x == null ? undefined : String(x)`, which minifies to the same opening and is not a chain.
  const LOWERED_CHAIN = [
    /\(([A-Za-z_$][\w$]*) = [^;]*?\) == null \? void 0 : \1[.[(]/,
    /(?<![\w$.])([A-Za-z_$][\w$]*) == null \? void 0 : \1[.[(]/,
  ];
  const vueModules = fs.existsSync(VUE_ESM_DIR)
    ? (fs.readdirSync(VUE_ESM_DIR, { recursive: true }) as string[]).filter(
        (f) => f.endsWith(".mjs"),
      )
    : [];
  const vueLowered = vueModules.filter((file) => {
    const source = fs.readFileSync(path.join(VUE_ESM_DIR, file), "utf8");
    return LOWERED_CHAIN.some((pattern) => pattern.test(source));
  });
  if (vueLowered.length) {
    fail.push(
      `${vueLowered.length} modules in @kozmos-ds/vue's dist/esm write optional chaining out (a == null ? void 0 : a.b), as for a browser older than package.json declares: build.target in packages/vue/vite.config.mts (${vueLowered.slice(0, 3).join(", ")})`,
    );
  }

  // Every entry is bundled with the same options, so Rollup's cache stays valid between them: a
  // cache from a build that took every module to have side effects carries that into the next.
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "kozmos-bundle-"));
  let cache: unknown;

  // An app's production build replaces process.env.NODE_ENV as it reads each module, before it
  // decides what to keep: Vite's define plugin, webpack's DefinePlugin (from `mode`), esbuild's
  // `define` and Rollup's @rollup/plugin-replace all do. So code that only runs in development is
  // already dead when the bundler tree-shakes, and whatever only it kept is left out. Replacing it
  // here too, with esbuild's define as Vite's does, measures what such an app ships. Replacing it
  // only after bundling, as this used to, kept what development-only code held.
  const productionDefine = {
    name: "kozmos-production-define",
    async transform(code: string) {
      if (!code.includes("process.env.NODE_ENV")) return null;
      const replaced = await esbuild.transform(code, {
        format: "esm",
        loader: "js",
        define: { "process.env.NODE_ENV": '"production"' },
      });
      return { code: replaced.code, map: null };
    },
  };

  /**
   * What an entry source costs once built. `theirs`, when given, names the
   * files left out as the app's own besides the dependencies.
   */
  async function cost(
    source: string,
    label: string,
    theirs?: ReadonlySet<string>,
  ) {
    const input = path.join(work, `${label.replace(/\W/g, "_")}.mjs`);
    fs.writeFileSync(input, source);
    const bundle = await rollup({
      input,
      external: theirs
        ? (id: string) =>
            isExternal(id) || theirs.has(id.replace(/[?#].*$/, ""))
        : isExternal,
      // The cache holds what each import resolved to, external or not: a
      // build that leaves more out reads none of it and adds nothing.
      cache: theirs ? false : cache,
      plugins: [productionDefine],
      onwarn: () => {},
      treeshake: {
        moduleSideEffects: (id: string, external: boolean) =>
          id === input || moduleSideEffects(id, external),
      },
    });
    if (!theirs) cache = bundle.cache;
    const { output } = await bundle.generate({ format: "es" });
    const code = output.map((chunk) => chunk.code ?? "").join("\n");
    // Minified as an app's production build minifies, with the same replacement.
    const minified = (
      await esbuild.transform(code, {
        minify: true,
        format: "esm",
        define: { "process.env.NODE_ENV": '"production"' },
      })
    ).code;
    return { output, raw: minified.length, gzip: gzipSync(minified).length };
  }

  // Each export with its dependencies (./with-dependencies.mjs): its own
  // Rollup cache, since it resolves and shakes what cost() leaves out.
  const withDependencies = await createDependencyCost({
    rollup,
    esbuild,
    plugins: [productionDefine],
  });

  try {
    const everything = await cost(
      `import * as kozmos from ${JSON.stringify(ENTRY)}; console.log(kozmos);`,
      "everything",
    );
    const exportsList =
      (
        await (
          await rollup({
            input: ENTRY,
            external: isExternal,
            cache,
            plugins: [productionDefine],
            onwarn: () => {},
            treeshake: { moduleSideEffects },
          })
        ).generate({ format: "es" })
      ).output[0].exports ?? [];
    const perExport: Array<[string, number]> = [];
    // name, with its dependencies, and alone as measured until 27 Nov 2026
    const perExportWithDeps: Array<[string, number, number]> = [];
    for (const name of exportsList) {
      const source = `import { ${name} } from ${JSON.stringify(ENTRY)}; console.log(${name});`;
      const { gzip } = await cost(
        source,
        // Numbered: `Toast` and `toast` are one file on a Mac's disk, which
        // ignores case, and the second entry then never resolved.
        `export_${perExport.length}_${name}`,
      );
      perExport.push([name, gzip]);
      const withDeps = await withDependencies.cost(source, REACT_PKG_DIR);
      perExportWithDeps.push([name, withDeps.gzip, gzip]);
    }
    perExport.sort((a, b) => b[1] - a[1]);
    perExportWithDeps.sort((a, b) => b[1] - a[1]);
    const button = perExport.find(([name]) => name === "Button");
    const cssGzip = gzipSync(fs.readFileSync(STYLESHEET)).length;
    if (!fs.readFileSync(STYLESHEET).equals(fs.readFileSync(REACT_STYLESHEET)))
      fail.push(
        "packages/react/dist/style.css is not @kozmos-ds/styles's dist/style.css: react must ship the shared stylesheet byte for byte",
      );
    const sorted = perExport.map(([, gzip]) => gzip).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
    const medianOf = (rows: Array<[string, number, number]>) =>
      rows.map(([, gzip]) => gzip).sort((a, b) => a - b)[
        Math.floor(rows.length / 2)
      ] ?? 0;
    // Every export, heaviest first: with its dependencies, against the cap,
    // and alone as measured until 27 Nov 2026.
    const printExports = (rows: Array<[string, number, number]>) => {
      for (const [name, gzip, alone] of rows)
        console.log(
          `  ${name.padEnd(36)} ${kb(gzip).toFixed(2).padStart(6)} KB / ${MAX_EXPORT_GZIP_KB.toFixed(2)} KB with dependencies (${kb(alone).toFixed(2)} KB without)`,
        );
    };

    console.log(`\n📊 What an app pays for @kozmos-ds/react (minified, gzip):`);
    console.log(`---------------------------------`);
    console.log(`ES modules:        ${modules.length} files in dist/esm`);
    console.log(
      `Exports measured:  ${perExport.length}, median ${kb(medianOf(perExportWithDeps)).toFixed(2)} KB with dependencies (${kb(median).toFixed(2)} KB without), each alone:`,
    );
    printExports(perExportWithDeps);
    console.log(
      `Button alone:      ${button ? kb(button[1]).toFixed(2) : "missing"} KB / ${MAX_BUTTON_GZIP_KB.toFixed(2)} KB`,
    );
    console.log(
      `Everything:        ${kb(everything.gzip).toFixed(2)} KB / ${MAX_TOTAL_GZIP_KB.toFixed(2)} KB (${kb(everything.raw).toFixed(2)} KB minified)`,
    );
    console.log(
      `Stylesheet:        ${kb(cssGzip).toFixed(2)} KB / ${MAX_CSS_GZIP_KB.toFixed(2)} KB`,
    );
    console.log(`---------------------------------`);

    const overBudget = perExportWithDeps.filter(
      ([, gzip]) => kb(gzip) > MAX_EXPORT_GZIP_KB,
    );
    if (overBudget.length) {
      const named = overBudget
        .slice(0, 5)
        .map(([name, gzip]) => `${name} ${kb(gzip).toFixed(2)} KB`)
        .join(", ");
      fail.push(
        `${overBudget.length} of ${perExportWithDeps.length} exports cost over ${MAX_EXPORT_GZIP_KB} KB alone with their dependencies (${named}${overBudget.length > 5 ? ", …" : ""})`,
      );
    }
    if (!button) fail.push("Button is not a public export");
    else if (kb(button[1]) > MAX_BUTTON_GZIP_KB) {
      fail.push(
        `Button alone costs ${kb(button[1]).toFixed(2)} KB, over ${MAX_BUTTON_GZIP_KB} KB: the ES build no longer tree-shakes`,
      );
    }
    if (kb(everything.gzip) > MAX_TOTAL_GZIP_KB) {
      fail.push(
        `everything costs ${kb(everything.gzip).toFixed(2)} KB, over ${MAX_TOTAL_GZIP_KB} KB`,
      );
    }
    if (kb(cssGzip) > MAX_CSS_GZIP_KB) {
      fail.push(
        `the stylesheet is ${kb(cssGzip).toFixed(2)} KB, over ${MAX_CSS_GZIP_KB} KB`,
      );
    }

    // @kozmos-ds/react/dashboard (decision 183): the entry and its sheet.
    const dashboard = await cost(
      `import * as dashboard from ${JSON.stringify(DASHBOARD_ENTRY)}; console.log(dashboard);`,
      "react_dashboard",
    );
    const dashboardCss = fs.readFileSync(DASHBOARD_STYLESHEET);
    const dashboardCssGzip = gzipSync(dashboardCss).length;
    console.log(
      `\n📊 What an app pays for @kozmos-ds/react/dashboard (minified, gzip):`,
    );
    console.log(`---------------------------------`);
    console.log(
      `./dashboard:       ${kb(dashboard.gzip).toFixed(2)} KB / ${MAX_DASHBOARD_GZIP_KB.toFixed(2)} KB (${kb(dashboard.raw).toFixed(2)} KB minified; the Core parts it uses from @kozmos-ds/react besides)`,
    );
    console.log(
      `dashboard.css:     ${kb(dashboardCssGzip).toFixed(2)} KB / ${MAX_DASHBOARD_CSS_GZIP_KB.toFixed(2)} KB (with style.css)`,
    );
    console.log(`---------------------------------`);
    const modulesOf = (output: RollupChunk[]) =>
      output.flatMap((chunk) => Object.keys(chunk.modules ?? {}));
    // The main entry reaches no Dashboard module: they are the dashboard
    // entry's alone.
    const leaked = modulesOf(everything.output).filter((id) =>
      id.startsWith(DASHBOARD_ESM_DIR + path.sep),
    );
    if (leaked.length)
      fail.push(
        `@kozmos-ds/react's main entry reaches ${leaked.length} Dashboard module(s) (${leaked
          .slice(0, 3)
          .map((id) => path.relative(DIST_DIR, id))
          .join(", ")}): they belong to ./dashboard alone`,
      );
    // ...and the dashboard entry carries no copy of a Core part: it imports
    // them from @kozmos-ds/react.
    const copied = modulesOf(dashboard.output).filter(
      (id) =>
        id.startsWith(DIST_DIR + path.sep) &&
        id !== DASHBOARD_ENTRY &&
        !id.startsWith(DASHBOARD_ESM_DIR + path.sep),
    );
    if (copied.length)
      fail.push(
        `@kozmos-ds/react/dashboard bundles ${copied.length} module(s) of the main entry (${copied
          .slice(0, 3)
          .map((id) => path.relative(DIST_DIR, id))
          .join(", ")}): it must import them from @kozmos-ds/react`,
      );
    if (!dashboardCss.equals(fs.readFileSync(REACT_DASHBOARD_STYLESHEET)))
      fail.push(
        "packages/react/dist/dashboard.css is not @kozmos-ds/styles's dist/dashboard.css: react must ship the shared sheet byte for byte",
      );
    // style.css draws no Dashboard module: a class dashboard.css defines is
    // never in it.
    const classesOf = (css: string) =>
      new Set(
        [...css.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((match) => match[1]),
      );
    const styleClasses = classesOf(fs.readFileSync(STYLESHEET, "utf8"));
    const shared = [...classesOf(dashboardCss.toString("utf8"))].filter(
      (name) => styleClasses.has(name),
    );
    if (shared.length)
      fail.push(
        `style.css defines ${shared.length} class(es) dashboard.css does (${shared.slice(0, 3).join(", ")}): a Dashboard module's rules belong in dashboard.css alone`,
      );
    if (kb(dashboard.gzip) > MAX_DASHBOARD_GZIP_KB)
      fail.push(
        `@kozmos-ds/react/dashboard costs ${kb(dashboard.gzip).toFixed(2)} KB, over ${MAX_DASHBOARD_GZIP_KB} KB`,
      );
    if (kb(dashboardCssGzip) > MAX_DASHBOARD_CSS_GZIP_KB)
      fail.push(
        `@kozmos-ds/react/dashboard.css is ${kb(dashboardCssGzip).toFixed(2)} KB, over ${MAX_DASHBOARD_CSS_GZIP_KB} KB`,
      );

    // @kozmos-ds/vue: the main entry, and ./dashboard and ./react-bridge on
    // lines of their own.
    const vue = await cost(
      `import * as kozmos from ${JSON.stringify(VUE_ENTRY)}; console.log(kozmos);`,
      "vue_everything",
    );
    const bridge = await cost(
      `import * as bridge from ${JSON.stringify(VUE_BRIDGE)}; console.log(bridge);`,
      "vue_react_bridge",
    );
    const vueMainModules = new Set(modulesOf(vue.output));
    const vueDashboard = await cost(
      `import * as dashboard from ${JSON.stringify(VUE_DASHBOARD)}; console.log(dashboard);`,
      "vue_dashboard",
      vueMainModules,
    );
    const vueDashboardLeaked = [...vueMainModules].filter(
      (id) =>
        id === VUE_DASHBOARD ||
        VUE_DASHBOARD_DIRS.some((dir) => id.startsWith(dir + path.sep)),
    );
    // Every Vue export bundled alone, as React's are, with its dependencies:
    // none over MAX_EXPORT_GZIP_KB (decision 227).
    const vueExports =
      (
        await (
          await rollup({
            input: VUE_ENTRY,
            external: isExternal,
            cache,
            plugins: [productionDefine],
            onwarn: () => {},
            treeshake: { moduleSideEffects },
          })
        ).generate({ format: "es" })
      ).output[0].exports ?? [];
    const vuePerExport: Array<[string, number]> = [];
    const vuePerExportWithDeps: Array<[string, number, number]> = [];
    for (const name of vueExports) {
      const source = `import { ${name} } from ${JSON.stringify(VUE_ENTRY)}; console.log(${name});`;
      const { gzip } = await cost(
        source,
        `vue_export_${vuePerExport.length}_${name}`,
      );
      vuePerExport.push([name, gzip]);
      const withDeps = await withDependencies.cost(source, VUE_PKG_DIR);
      vuePerExportWithDeps.push([name, withDeps.gzip, gzip]);
    }
    vuePerExport.sort((a, b) => b[1] - a[1]);
    vuePerExportWithDeps.sort((a, b) => b[1] - a[1]);
    const vueButton = vuePerExport.find(([name]) => name === "KozmosButton");
    const vueSorted = vuePerExport
      .map(([, gzip]) => gzip)
      .sort((a, b) => a - b);
    const vueMedian = vueSorted[Math.floor(vueSorted.length / 2)] ?? 0;
    // The main entry draws no React: a bridge import in it would put the
    // bridge's cost, and React itself, in every Vue app. A dynamic
    // import() counts as much as a static one: the app's bundler still
    // builds React into a chunk it ships.
    const vueImports = vue.output
      .flatMap((chunk) => [
        ...(chunk.imports ?? []),
        ...(chunk.dynamicImports ?? []),
      ])
      .filter((id) => /react/.test(id) && !/^reka-ui/.test(id));
    console.log(`\n📊 What an app pays for @kozmos-ds/vue (minified, gzip):`);
    console.log(`---------------------------------`);
    console.log(
      `Main entry:        ${kb(vue.gzip).toFixed(2)} KB / ${MAX_VUE_GZIP_KB.toFixed(2)} KB (${kb(vue.raw).toFixed(2)} KB minified)`,
    );
    console.log(
      `./dashboard:       ${kb(vueDashboard.gzip).toFixed(2)} KB / ${MAX_VUE_DASHBOARD_GZIP_KB.toFixed(2)} KB (${kb(vueDashboard.raw).toFixed(2)} KB minified; the main entry's parts it draws besides)`,
    );
    console.log(
      `./react-bridge:    ${kb(bridge.gzip).toFixed(2)} KB / ${MAX_VUE_BRIDGE_GZIP_KB.toFixed(2)} KB (${kb(bridge.raw).toFixed(2)} KB minified; React's parts, React and ReactDOM besides)`,
    );
    console.log(
      `Exports measured:  ${vuePerExport.length}, median ${kb(medianOf(vuePerExportWithDeps)).toFixed(2)} KB with dependencies (${kb(vueMedian).toFixed(2)} KB without), each alone:`,
    );
    printExports(vuePerExportWithDeps);
    console.log(
      `KozmosButton alone: ${vueButton ? kb(vueButton[1]).toFixed(2) : "missing"} KB / ${MAX_VUE_BUTTON_GZIP_KB.toFixed(2)} KB`,
    );
    console.log(`---------------------------------`);
    if (!vueButton)
      fail.push("KozmosButton is not a public export of @kozmos-ds/vue");
    else if (kb(vueButton[1]) > MAX_VUE_BUTTON_GZIP_KB)
      fail.push(
        `KozmosButton alone costs ${kb(vueButton[1]).toFixed(2)} KB, over ${MAX_VUE_BUTTON_GZIP_KB} KB: @kozmos-ds/vue's ES build no longer tree-shakes`,
      );
    if (vueImports.length)
      fail.push(
        `@kozmos-ds/vue's main entry imports ${vueImports.join(", ")}: React belongs in ./react-bridge alone`,
      );
    if (kb(vue.gzip) > MAX_VUE_GZIP_KB)
      fail.push(
        `@kozmos-ds/vue's main entry costs ${kb(vue.gzip).toFixed(2)} KB, over ${MAX_VUE_GZIP_KB} KB`,
      );
    if (vueDashboardLeaked.length)
      fail.push(
        `@kozmos-ds/vue's main entry reaches ${vueDashboardLeaked.length} Dashboard module(s) (${vueDashboardLeaked
          .slice(0, 3)
          .map((id) => path.relative(path.join(VUE_PKG_DIR, "dist"), id))
          .join(", ")}): they belong to ./dashboard alone`,
      );
    if (kb(vueDashboard.gzip) > MAX_VUE_DASHBOARD_GZIP_KB)
      fail.push(
        `@kozmos-ds/vue/dashboard costs ${kb(vueDashboard.gzip).toFixed(2)} KB, over ${MAX_VUE_DASHBOARD_GZIP_KB} KB`,
      );
    if (!vuePerExport.length)
      fail.push("@kozmos-ds/vue's main entry was read as exporting nothing");
    const vueOver = vuePerExportWithDeps.filter(
      ([, gzip]) => kb(gzip) > MAX_EXPORT_GZIP_KB,
    );
    if (vueOver.length)
      fail.push(
        `${vueOver.length} of ${vuePerExportWithDeps.length} @kozmos-ds/vue exports cost over ${MAX_EXPORT_GZIP_KB} KB alone with their dependencies (${vueOver
          .slice(0, 5)
          .map(([name, gzip]) => `${name} ${kb(gzip).toFixed(2)}`)
          .join(", ")}${vueOver.length > 5 ? ", …" : ""})`,
      );
    if (kb(bridge.gzip) > MAX_VUE_BRIDGE_GZIP_KB)
      fail.push(
        `@kozmos-ds/vue/react-bridge costs ${kb(bridge.gzip).toFixed(2)} KB, over ${MAX_VUE_BRIDGE_GZIP_KB} KB`,
      );
  } finally {
    await withDependencies.dispose();
    fs.rmSync(work, { recursive: true, force: true });
  }

  if (fail.length) {
    for (const line of fail) console.error(`❌ ERROR: ${line}`);
    process.exit(1);
  }
  console.log(`✅ SUCCESS: every import is within budget.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
