# @kozmos-ds/vue

## 0.21.0-next.0

The SDK's parts and the Dashboard modules are native Vue, so **every Kozmos part now is, and none needs React**. The
bridge exports no Kozmos part any more. With React 0.21.0 it also brings a route with stops, places that are asked for
in fields, parts for a kiosk and for an app that installs and checks equipment, and a closer match to Figma.
It pins `@kozmos-ds/styles` 0.21.0, `@kozmos-ds/icons` 0.13.1 and `@kozmos-ds/product-contracts` 0.14.0 exactly, and
names `@kozmos-ds/react` 0.21.0, with React, as optional peers for `./react-bridge` alone:
`npm install @kozmos-ds/vue@next vue`.

- **The rest of the SDK, native in `@kozmos-ds/vue`** (#721, #727, #728, #740, #753). Each part draws from the recipes it
  shares with React, matches React's API and DOM under the contract and parity checks, and renders on the server:
  - the map's shell and its controls: `KozmosAdaptiveMapShell`, `KozmosMapControlButton`, `KozmosMapControlsGroup`,
    `KozmosMapOverlay`, `KozmosFloorSelector` and `KozmosPOICard`, and, new to Vue, `KozmosMapStatusPill` and
    `KozmosLanguageSwitcher`;
  - search and browse: `KozmosSearchBar`, `KozmosCategoryTile`, `KozmosBrowseCategoriesPanel` and
    `KozmosSaveLocationCard`, and, new to Vue, `KozmosAISearchButton` and `KozmosCategoryField`;
  - places: `KozmosPOIResultCard`, `KozmosPOIResultList`, `KozmosPOIMediaGallery` and `KozmosPOIDetailPanel`, and, new to
    Vue, `KozmosPOIResultGroup`, `KozmosMapInfo`, `KozmosMapInfoPanel` and `KozmosClientAppBanner`;
  - routes and guidance: `KozmosWayfindingCard`, `KozmosWayfindingInputRow`, `KozmosRoutingInputGroup`,
    `KozmosDirectionStep` and `KozmosRouteSummary`, and, new to Vue, `KozmosRouteLocationField`, `KozmosRouteSetupPanel`,
    `KozmosDirectionIcon`, `KozmosItinerary`, `KozmosManoeuvreCard`, `KozmosRouteProgressRail` and `KozmosArrivalPanel`.
    `KozmosRoutePreviewPanel` and `KozmosRouteOptionCard`, a choice between ways, are native too; Pointr's SDK does not
    offer that choice yet;
  - the assistant, new to Vue: `KozmosAICompanionPanel`, `KozmosAIMessageList`, `KozmosAIMessage` and `KozmosAIInputBar`.
- **The Dashboard modules, new to Vue, in `@kozmos-ds/vue/dashboard`** (#753): `KozmosBrandLoader`, `KozmosPropertyField`,
  `KozmosOpeningHoursEditor`, `KozmosRatingEditor`, `KozmosKeyValueList`, `KozmosPropertyPicker`, `KozmosMapEditToolbar`
  and `KozmosImageField`. They take `@kozmos-ds/styles/dashboard.css`, and the main entry reaches none of their code.
- **New with React 0.21.0:**
  - `KozmosTreeSelect` and `KozmosHotspot` (#755); `KozmosSearchMatchList`, a search's answers over a map or a kiosk's
    keyboard, and `KozmosQRCode`, `KozmosScanCard`, `KozmosOnScreenKeyboard` and `KozmosInactivityPrompt` for a kiosk, with
    the `kiosk` density that draws everything inside it 1.8 times as large (#759);
  - for an app that installs and checks equipment: `KozmosScannerViewfinder`, `KozmosCameraViewfinder`,
    `KozmosSignalMeter`, `KozmosMapHeaderScrim` and `KozmosCompletionBurst`, and `KozmosLocationPin`'s `status`, `from` and
    `to` (#756);
  - a route with stops: `KozmosRoutingInputGroup` with an `edit-point` listener draws each place as a field of its own,
    and `KozmosLocationPin`'s `route` marks the same points on the map (#756);
  - new props, each off until you ask for it: `KozmosAIMessage`'s `activity`, `KozmosColorPicker`'s `labels`,
    `KozmosDescriptionList`'s `max-lines`, `KozmosDialog`'s `tone`, `KozmosEmptyState`'s `title-level`, `KozmosList`'s
    `marker` and `start`, `KozmosNavigationItem`'s `badge-variant`, `KozmosRating`'s `size`, `KozmosTable`'s `density` and
    `KozmosTree`'s `check-disabled` among them.

  `@kozmos-ds/charts` 0.1.0 is a package of its own, with Vue's charts in `@kozmos-ds/charts/vue`.

- **Breaking for `0.20.0-next.0`: the last 21 bridge exports left `@kozmos-ds/vue/react-bridge`.** Import them from
  `@kozmos-ds/vue`: they are the parts above not marked new to Vue. They need no React, and a template ref's `$el` is now
  the part's own element, where the bridge's was a box of its own. The entry keeps `createVueWrapper`, which mounts a
  React part of your own.
- **Breaking: models and events of parts that left the bridge.**
  - `KozmosFloorSelector`: `v-model` is now `v-model:selected-floor`, React's `selectedFloor`, with `@floor-select` beside it.
  - `KozmosSearchBar`: `@change` is the field's own DOM event. The text is `v-model`, as it was.
  - `KozmosRouteSummary`: `transportModeIcon`, `progress` and `actions` are slots.

  The other models keep their names: `v-model:panel-detent`, `v-model:step-free`, `v-model:active-index`,
  `v-model:origin-value` and `v-model:destination-value`.

- **Breaking, as in React 0.21.0:**
  - `KozmosAdaptiveMapShell` opens its side panel at the start, no longer at the end: pass `panel-placement="end"` to keep
    it where it was (decision 297).
  - `KozmosPOIDetailPanel` draws the icons its places name only from the components you give it in `icons` (decision 290).
  - `KozmosPaginationPrevious` and `KozmosPaginationNext` take no `size`.
  - `KozmosFileUpload`'s usage events carry no file name, and `KozmosChipInput`'s no typed entry.

  What looks different, part by part, is in React's [changelog](../react/CHANGELOG.md) for 0.21.0: Vue's parts draw the same.

- **Fixed: what the map shell tells the parts in it** (GAP-369, GAP-526, GAP-541). 0.20.0-next.0 listed it as a known
  limitation. `KozmosMapAttribution` takes the shell's layout and gives way when there is no room, and the lists of
  `KozmosCombobox`, `KozmosMultiSelect`, `KozmosFloorSelector` and `KozmosLanguageSwitcher` open on the map, clear of the
  panel, with its scrollbar.

## 0.20.0-next.0

Wave V5 of the Vue port, DynamicIsland's port and the SDK's first batch: Calendar, DatePicker, DateRangePicker,
TimePicker, ColorPicker, ImageCropper and DynamicIsland are native Vue, so every core part now renders without
React, and so are the map surface and its markers. The bridge keeps 21 SDK parts, the map shell among them, and a
native part inside the bridged shell misses what the shell tells the parts it holds (below). Vue has none of React's
other 19 SDK exports yet, among them the assistant's AICompanionPanel, AIMessageList, AIMessage and AIInputBar,
ManoeuvreCard, RouteSetupPanel and MapStatusPill, nor the eight Dashboard modules of `@kozmos-ds/react/dashboard`.
It pins `@kozmos-ds/styles` 0.20.0, `@kozmos-ds/icons` 0.13.0 and `@kozmos-ds/product-contracts` 0.13.0 exactly, and
names `@kozmos-ds/react` 0.20.0, with React, as optional peers for the bridge:
`npm install @kozmos-ds/vue@next vue`.

- **Wave V5 and the SDK's first batch, native in `@kozmos-ds/vue`.** Each part takes its markup from the recipes it
  shares with React, matches React's API and DOM under the contract and parity checks, and renders on the server:
  - dates: `KozmosCalendar`, new to Vue, with `v-model` and `v-model:month`; `KozmosDatePicker` and
    `KozmosDateRangePicker`, which open it in a native Popover where the browser's own picker button can give way,
    as React's decide; and `KozmosTimePicker`, which opens its list of times in one in any browser (#646);
  - media: `KozmosColorPicker` and `KozmosImageCropper`, with React 0.20.0's fixes to both: ColorPicker's controlled
    field keeps what is typed, a hue holds on a grey, its thumb is drawn in token roles, and on touch each control
    has a 44 target, though its `<select>`s open only from their own 36 and its sliders move only from their own 20
    until GAP-525 rebuilds them (decision 288); ImageCropper's zoom buttons keep their size, and a new
    `aspect-ratio` re-frames it and reports the frame once (GAP-316 to GAP-320, GAP-523, decision 287; #716);
  - `KozmosDynamicIsland`, on Kozmos's own motion where React's used framer-motion, and still under reduced motion
    (GAP-293, #645), at Apple's Live Activity sizes, with the `expandedLeading`, `expandedTrailing`,
    `expandedCenter` and `expandedBottom` slots, drawn in place of `expandedContent` when any is given (decision
    240, #677);
  - the map surface and markers: `KozmosMapView`, `KozmosLocationPin`, `KozmosUserLocationMarker`,
    `KozmosNavigationAnnouncer` and `KozmosMapAttribution`, which is new to Vue and takes React's `show-credits`
    (decision 246; #666, #689). They draw no map: the renderer is the product's.

  Each part's prop types are exported beside it.

- **Breaking for `0.17.4-next.0`: 10 bridge exports left `@kozmos-ds/vue/react-bridge`.** Import them from
  `@kozmos-ds/vue` instead: `KozmosColorPicker`, `KozmosDatePicker`, `KozmosDateRangePicker`, `KozmosDynamicIsland`,
  `KozmosImageCropper`, `KozmosLocationPin`, `KozmosMapView`, `KozmosNavigationAnnouncer`, `KozmosTimePicker` and
  `KozmosUserLocationMarker`. They need no React, and a template ref's `$el` is now the part's own element, where
  the bridge's was a box of its own (DynamicIsland's is the fixed box that centres it, the element React hands its
  ref). The bridge keeps 21 SDK parts and no core part.
- **Breaking: two models follow React's controlled pairs** (`PORTING.md` §4):
  - `KozmosImageCropper`'s frame is `v-model:value`, React's `value` with `onCrop`, and `update:value` comes just
    before `crop`. The bridge's was a bare `v-model`, which on the native part lands `modelValue` on its root and
    crops nothing (#716);
  - `KozmosContextMenu`: `@open-change` is now `v-model:open`, and `:open` holds the menu (#682).

  The other ported parts keep the bridge's models: `KozmosColorPicker`'s `v-model`, `v-model:alpha`,
  `v-model:format` and `v-model:open`, `KozmosDatePicker`'s and `KozmosTimePicker`'s `v-model` and `v-model:open`,
  and `KozmosDateRangePicker`'s, with `@range-change`. ColorPicker's `@change` is given the hex field's own input
  event, once a keystroke, where the bridge passed React's synthetic one. `KozmosDatePicker`'s and
  `KozmosTimePicker`'s `@change` is now their field's own `change`, when a date or time is committed, as on Vue's
  other fields; the bridge's was React's `onChange`, on every input. Listen to `@input`, or use `v-model`, for each
  edit.

- **Breaking: `KozmosRadioGroupItem`'s own `checked` is ignored**, as React's is under Radix's RadioGroup 1.4.1: the
  group's `v-model` or `default-value` alone chooses an item. 0.17.4-next.0 honoured it; given, it now says so once
  in development (decision 254; #682, #695).
- **Known limitation: native parts inside the bridged map shell.** `KozmosAdaptiveMapShell` is still React's,
  through the bridge, until its own port, and the bridge gives the Vue parts in its slots none of what the shell
  tells the parts it holds. Three native parts read it, and there each draws as it does outside a shell:
  - `KozmosMapAttribution` takes every layout for one beside a side panel. On a phone it keeps its credits under the
    Pointr logo unless the product passes `:show-credits="false"` (the shell's `@layout-change` reports its
    `presentation`, `bottom` on a phone), and it never gives way, so where its slot is too short, as under an opened
    direction card, it reaches past it into what is above (GAP-369);
  - `KozmosCombobox` and `KozmosMultiSelect` draw their list's thin scrollbar on a phone, where React's in the shell
    hide it (decision 75), as in every `next` since wave V2 (GAP-526).

  A bridged part in the shell's slots (`KozmosFloorSelector`, `KozmosRouteSummary` and the rest) is drawn in the
  shell's React tree, so the shell still tells it.

- **React 0.18.0 to 0.20.0, in Vue's native parts too.**
  - `KozmosDialogContent` takes `show-close`, true by default. Its close is Drawer's, borderless and grey with a 44
    target, named "Close dialog" by default (it was "Close"), and no longer an outline icon button, so it reports no
    `button_clicked`; with no close the title takes the full width (decision 245, GAP-360; #684, #692);
  - `KozmosNotice` takes `@dismiss` and `dismiss-label` ("Dismiss notice"): listened to, a close ends its first row,
    and the app removes the notice (decision 243, GAP-356; #685, #692);
  - `KozmosListItemStatus` takes `running`, `failed` and `skipped`, each read by its word or the product's `label`
    (decision 244, GAP-357; #686, #692);
  - in dark, success and warning text read green and amber: the success text role is success 600 and the alert text
    role alert 500, in Notice, Toast, Tag, Chip, Progress and the success and warning Alerts among others (decision
    250, GAP-373, #696);
  - every close, remove and clear draws Pointr's `x-close`, Figma's close: BottomSheet's, Chip's, Combobox's,
    Dialog's, Drawer's, FileUpload's, MultiSelect's, Notice's, Search's, Tag's, Toast's and TourStep's (decision
    253, #696);
  - a field in a status draws its label and message in the status's text role and its typed value plain; Checkbox's
    label in error takes the danger role, as Radio's and Switch's did; Select's placeholder is foreground 400; and
    DateRangePicker's Start and End words take its status (decision 255, #696);
  - Input, Search, Textarea, PasswordInput, NumberInput and RadioGroup draw FieldWrapper's required mark beside
    their label when `required`, and Checkbox and Switch after their own (decision 265, GAP-469, #711);
  - Select's open list scrolls in the listbox its trigger controls (GAP-337, #676);
  - an icon, counter or remove at a Chip's, Badge's or Tag's end sits concentric with its round end (decision 238,
    #671), and Tag is 24 tall (decision 239, #672).
- **Radix's 30 June 2026 behaviour, on Reka UI (#682).** `KozmosDialog`, `KozmosDrawer` and `KozmosPopover` close on
  an outside press's click, not its pointerdown; a popover, menu or tour step that closes inside a Dialog gives
  focus where it says it does; `KozmosSegmentedControl`'s single choice is a `radiogroup`; `KozmosSelectContent`
  takes `force-mount`; and `KozmosToastProvider` takes `announcer-container`, the box its announcements are drawn
  in, which is still the theme's portal by default.
- **The bridged parts are React 0.20.0's**, with what React 0.18.0 to 0.20.0 changed in them
  (`packages/react/CHANGELOG.md`), among them SearchBar's disabled and read-only look (decision 267, GAP-494, #714)
  and the map shell's whole shadows (GAP-334, #713).
- **Packaging.** It now depends on `@kozmos-ds/product-contracts`, pinned at 0.13.0 (#649), and `@kozmos-ds/icons`
  moves from 0.11.0 to 0.13.0. Its JavaScript is built for the browsers it now declares, those of `@kozmos-ds/react`
  and `@kozmos-ds/styles` (Chrome and Edge 118, Safari 17.4, Firefox 146, Android 118), where it was built for
  Vite's default and wrote every optional chain out longhand (#678).

## 0.17.4-next.0

Waves V3 and V4 of the Vue port: menus, overlays, navigation, disclosure, content and data parts are native
Vue. Every core part now renders without React except Calendar and the pickers built on it (DatePicker,
DateRangePicker and TimePicker), ColorPicker, ImageCropper and DynamicIsland, which wave V5 and its own
port bring over. It is built on `@kozmos-ds/styles` and `@kozmos-ds/react` 0.17.4 and pins both exactly:
`npm install @kozmos-ds/vue@next vue`.

- **Waves V3 and V4, native in `@kozmos-ds/vue`.** Each part takes its markup from the recipes it shares
  with React, matches React's API and DOM under the contract and parity checks, and renders on the
  server:
  - menus: `KozmosMenu` and `KozmosContextMenu`, each with the fourteen parts React exports (trigger,
    content, portal, item, checkbox item, radio group and item, group, label, separator, shortcut,
    submenu, its trigger and content), `KozmosSplitButton` and `KozmosSearch` (#633). A Vue app can now
    compose a menu; only the roots were bridged before;
  - overlays: `KozmosBackdrop` (drawn inside a modal's content when one is open, GAP-298),
    `KozmosTourStep`, `KozmosToast` with its provider, viewport, title, description, action and close,
    `KozmosToaster` and the `toast()` function, `KozmosToggleButton` and `KozmosScrollArea` (#634);
  - navigation: `KozmosNavigationItem`, `KozmosSidebar`, `KozmosNavbar` and `KozmosBottomNavigation`
    (#635);
  - disclosure: `KozmosAccordion` (item, trigger, content), `KozmosTabs` (list, trigger, content),
    `KozmosStepper` and `KozmosPagination` with its parts (#636);
  - content: `KozmosActionCard`, `KozmosUserMessage`, `KozmosFloatingActionButton`, `KozmosFeedbackCard`,
    `KozmosSettingsRow` and `KozmosFileUpload` (#639);
  - data: `KozmosTable` with its header, body, footer, rows, cells, caption, `KozmosTableSelectAll` and
    `KozmosTableRowSelect` (`v-model:selected-ids`), and `KozmosTree`, drawn from data or from its rows
    (`KozmosTreeItemRow`, `KozmosTreeParentItemRow`, `KozmosTreeChildItemRow`, `KozmosTreeSectionRow`),
    with React's keyboard, type-ahead, selection modes, sections and virtualisation (#641).

  Each part's prop types are exported beside it.

- **Breaking for `0.17.3-next.0`: 36 bridge exports left `@kozmos-ds/vue/react-bridge`.** Import them
  from `@kozmos-ds/vue` instead: `KozmosAccordion`, `KozmosAccordionContent`, `KozmosAccordionItem`,
  `KozmosAccordionTrigger`, `KozmosBackdrop`, `KozmosBottomNavigation`, `KozmosContextMenu`,
  `KozmosFeedbackCard`, `KozmosFileUpload`, `KozmosFloatingActionButton`, `KozmosMenu`, `KozmosNavbar`,
  `KozmosNavigationItem`, `KozmosPagination`, `KozmosScrollArea`, `KozmosSearch`, `KozmosSettingsRow`,
  `KozmosSidebar`, `KozmosSplitButton`, `KozmosStepper`, `KozmosTable`, `KozmosTabs`,
  `KozmosTabsContent`, `KozmosTabsList`, `KozmosTabsTrigger`, `KozmosToast`, `KozmosToastAction`,
  `KozmosToastClose`, `KozmosToastDescription`, `KozmosToastProvider`, `KozmosToastTitle`,
  `KozmosToastViewport`, `KozmosToaster`, `KozmosToggleButton`, `KozmosTourStep` and `KozmosTree`. The
  bridge keeps the SDK parts and the seven core parts named above.

- **React 0.17.4's fixes, in Vue's native parts too (#643).** A Checkbox mixed by `default-checked` draws
  its dash (GAP-295); a Slider thumb with no accessible name warns in development (GAP-297); a disabled
  NavigationItem draws the disabled look (GAP-303); Pagination's ellipsis says "More pages" (GAP-305);
  FileUpload draws no "0" for a max size of 0 and takes `list-label` and `max-size-label` (GAP-306,
  GAP-307); a fixed FloatingActionButton sits at the inline end (GAP-308); FeedbackCard moves focus to
  its thanks after submit and its comment box takes the field wash (GAP-309, GAP-311); FileUpload and
  FeedbackCard take no children (GAP-310); and a virtualised Tree's scroller is the group its rows sit
  in, not a Tab stop (GAP-312).

- **The touch fixes of `@kozmos-ds/styles` 0.17.4 (#647).** Every control holds a 44 × 44 tap target on
  touch (GAP-313); Select's open list fits a phone's screen (GAP-314); and a tap on empty space outside
  an open Popover, Menu, ContextMenu, Select, Dialog or Drawer closes it in mobile WebKit (GAP-315).

## 0.17.3-next.0

Wave V2 of the Vue port: the form controls and overlays are native Vue, so 59 of Kozmos's 88 core
parts now render without React. It is built on `@kozmos-ds/styles` and `@kozmos-ds/react` 0.17.3 and
pins both exactly: `npm install @kozmos-ds/vue@next vue`.

- **Wave V2's native parts in `@kozmos-ds/vue`.** Each draws its React counterpart's element from the
  shared recipes and is held to React's API and DOM by the contract and parity checks; every visual
  baseline with a React counterpart is byte-identical to React's:
  - controls and fields: `KozmosCounter`, `KozmosIconButton`, `KozmosCheckbox`, `KozmosRating`,
    `KozmosFieldWrapper`, `KozmosInput`, `KozmosTextarea`, `KozmosPasswordInput`, `KozmosNumberInput`
    and `KozmosOTPInput` (#625);
  - the design config: `KozmosDesignConfigProvider` with `useDesignConfig` (GAP-291, #626);
  - choices: `KozmosSwitch`, `KozmosRadioGroup` with `KozmosRadioGroupItem`, `KozmosSegmentedControl`
    and `KozmosSlider`; selects: `KozmosListbox`, `KozmosSelect` (with its trigger, value, content,
    group, label, item, separator and scroll buttons), `KozmosCombobox`, `KozmosMultiSelect` and
    `KozmosChipInput`; chips: `KozmosChip` and `KozmosChipGroup`; overlays: `KozmosDialog`,
    `KozmosDrawer` and `KozmosBottomSheet` (each with its trigger, content, header, title,
    description, footer and close), `KozmosPopover` (with trigger, anchor, content and arrow),
    `KozmosAnchoredPopover` and `KozmosTooltip` (with provider, trigger and content) (#628).

  The native overlays share one layering system, as Radix's do in React: a native Select, Popover or
  Tooltip opened inside a native Dialog stays inside its modal, and Escape and an outside press close
  the topmost layer only. Each part's prop types are exported beside it.

- **Breaking for `0.17.2-next.0`: 51 bridge exports left `@kozmos-ds/vue/react-bridge`.** Import them
  from `@kozmos-ds/vue` instead: `KozmosAnchoredPopover`, `KozmosBottomSheet`, `KozmosCheckbox`,
  `KozmosChip`, `KozmosChipInput`, `KozmosCombobox`, `KozmosCounter`, `KozmosDialog` (with
  `KozmosDialogTrigger`, `KozmosDialogContent`, `KozmosDialogHeader`, `KozmosDialogTitle`,
  `KozmosDialogDescription`, `KozmosDialogFooter` and `KozmosDialogClose`), `KozmosDrawer` (with the
  same seven parts), `KozmosFieldWrapper`, `KozmosIconButton`, `KozmosInput`, `KozmosListbox`,
  `KozmosMultiSelect`, `KozmosNumberInput`, `KozmosOTPInput`, `KozmosPasswordInput`, `KozmosPopover`,
  `KozmosRadioGroup`, `KozmosRadioGroupItem`, `KozmosRating`, `KozmosSegmentedControl`, `KozmosSelect`
  (with `KozmosSelectTrigger`, `KozmosSelectValue`, `KozmosSelectContent`, `KozmosSelectGroup`,
  `KozmosSelectLabel`, `KozmosSelectItem` and `KozmosSelectSeparator`), `KozmosSlider`, `KozmosSwitch`,
  `KozmosTextarea` and `KozmosTooltip` (with `KozmosTooltipProvider`, `KozmosTooltipTrigger` and
  `KozmosTooltipContent`).
- **Breaking: the models follow React's controlled pairs** (`PORTING.md` §4). The bridge handed a
  listener such as `@open-change` to React's callback; a native part emits `update:<prop>` instead, and
  nothing named `…-change`:
  - `KozmosCheckbox` and `KozmosSwitch`: `v-model` is now `v-model:checked`;
  - `KozmosDialog`, `KozmosDrawer`, `KozmosBottomSheet`, `KozmosPopover`, `KozmosTooltip` and
    `KozmosSelect`'s open state: `:open` with `@open-change` is now `v-model:open`;
  - `KozmosCombobox`, `KozmosChipInput`, `KozmosListbox`, `KozmosMultiSelect`, `KozmosNumberInput` and
    `KozmosChip`: `:value` with `@value-change` is now `v-model`;
  - `KozmosCombobox`'s and `KozmosChipInput`'s typed text is `v-model:inputValue`,
    `KozmosMultiSelect`'s search `v-model:searchValue`, `KozmosListbox`'s active option
    `v-model:activeValue` and `KozmosPasswordInput`'s reveal `v-model:visible`.

  Callbacks that are not a controlled pair stay events of the same name (`@reset-mixed`, `@remove`,
  `@action`).

## 0.17.2-next.0

The V1 parts on `@kozmos-ds/styles` and `@kozmos-ds/react` 0.17.2, which it pins exactly:
`npm install @kozmos-ds/vue@next vue`. No Vue API changes; what the parts draw follows the four
fixes the Vue suites found in React's recipes and the stylesheet:

- `KozmosAlert`'s destructive, success, warning and info borders are the emotion at 50% in dark as
  in light (decision 230, GAP-289).
- `KozmosListItemStatus`'s check and dot keep their size where `@scope` is dropped (GAP-288).
- `KozmosTimeline`'s marker takes every colour from a token (GAP-287).
- A focus ring drawn with an offset gives its gap the canvas's colour, where dark drew it white:
  `KozmosLink`, `KozmosTag` and `KozmosNotice` among the native parts, and the bridged parts that
  use it (GAP-290).

## 0.17.1-next.0

Wave V1 of the Vue port: 29 more parts are native Vue, so 35 of Kozmos's 88 core parts now render
without React. It is built on `@kozmos-ds/styles` and `@kozmos-ds/react` 0.17.1 and pins both exactly:
`npm install @kozmos-ds/vue@next vue`.

- **New native parts in `@kozmos-ds/vue`**, each drawing the element its React counterpart draws from the
  same recipes, held to React's by the API contract and DOM parity checks, with visual baselines that
  match React's:
  - type: `KozmosText`, `KozmosHeading`, `KozmosLabel`, `KozmosIcon`, `KozmosKbd`, `KozmosCodeBlock` and
    `KozmosSpriteIcon` (#610);
  - layout: `KozmosBox`, `KozmosStack`, `KozmosGrid`, `KozmosContainer` and `KozmosSurface` (#611);
  - status: `KozmosTag`, `KozmosAvatar`, `KozmosSpinner`, `KozmosSkeleton`, `KozmosProgress` and
    `KozmosPersonaMark` (#612);
  - cards: `KozmosCard`, `KozmosBreadcrumb`, `KozmosPageHeader`, `KozmosLink` and `KozmosEmptyState`
    (#613);
  - records: `KozmosList`, `KozmosDescriptionList`, `KozmosMetaStrip`, `KozmosTimeline`, `KozmosAlert` and
    `KozmosNotice` (#615).

  Compound parts ship as their own components (`KozmosCardHeader`, `KozmosBreadcrumbItem`,
  `KozmosAvatarImage`, `KozmosTimelineItem` and the rest), and each part's prop types are exported
  beside it.

- **Breaking for `0.17.0-next.0`: these parts left `@kozmos-ds/vue/react-bridge`.** Import them from
  `@kozmos-ds/vue` instead; the bridge keeps only the parts not ported yet. 36 bridge exports moved:
  `KozmosAlert`, `KozmosAvatar`, `KozmosBox`, `KozmosBreadcrumb`, `KozmosCard` (with `KozmosCardContent`,
  `KozmosCardDescription`, `KozmosCardFooter`, `KozmosCardHeader` and `KozmosCardTitle`),
  `KozmosCodeBlock`, `KozmosContainer`, `KozmosDescriptionList`, `KozmosDescriptionListItem`,
  `KozmosEmptyState`, `KozmosGrid`, `KozmosHeading`, `KozmosIcon`, `KozmosKbd`, `KozmosLabel`, `KozmosLink`,
  `KozmosList`, `KozmosListItem`, `KozmosListItemStatus`, `KozmosNotice`, `KozmosPageHeader`,
  `KozmosPersonaMark`, `KozmosPersonaMarkGroup`, `KozmosProgress`, `KozmosSkeleton`, `KozmosSpinner`,
  `KozmosSpriteIcon`, `KozmosStack`, `KozmosTag`, `KozmosText` and `KozmosTimeline`.

## 0.17.0-next.0

The first `@kozmos-ds/vue` on npm, a prerelease on the `next` tag (decisions 162 and 209):
`npm install @kozmos-ds/vue@next vue`. It is built on `@kozmos-ds/styles` and `@kozmos-ds/react`
0.17.0 and pins both exactly; React is needed only for `@kozmos-ds/vue/react-bridge`.

- **`@kozmos-ds/vue`**, native Vue 3 on Reka UI, with no React, rendering on the server:
  `KozmosThemeProvider` (with `useTheme`), `KozmosDensityScope`, `KozmosAnalyticsProvider` (with
  `useKozmosAnalytics`), `KozmosButton`, `KozmosBadge` and `KozmosSeparator`, each drawing the element its
  React counterpart draws from the same recipes, held to React's by the API contract and DOM parity checks
  (GAP-148).
- **`@kozmos-ds/vue/react-bridge`**, a Vue wrapper for every React part not ported yet. A compound's
  parts share one React tree, so a part in another's slot finds its context (GAP-230), and the Vue
  providers reach the React parts (decision 172). `v-model` goes through the models each wrapper names, and
  a listener reaches the React part when the part takes it (decision 168).

## 0.0.5

### Patch Changes

- Updated dependencies [3e3a6d3]
- Updated dependencies [c7d802f]
- Updated dependencies [4773abd]
- Updated dependencies [f4dc59a]
- Updated dependencies [942d7cd]
- Updated dependencies [b9467b1]
  - @kozmos-ds/react@0.4.0

## 0.0.4

### Patch Changes

- Updated dependencies [cc3dc32]
- Updated dependencies [558344b]
  - @kozmos-ds/react@0.3.0

## 0.0.3

### Patch Changes

- Updated dependencies
  - @kozmos-ds/react@0.2.0

## 0.0.2

### Patch Changes

- Updated dependencies [0cf155f]
- Updated dependencies [7775c73]
- Updated dependencies [71e31bd]
- Updated dependencies [1edef7b]
- Updated dependencies [42fbe70]
- Updated dependencies [de7a409]
- Updated dependencies [3bedd72]
- Updated dependencies [1d4e323]
- Updated dependencies [c7c35d6]
- Updated dependencies [ddb2656]
- Updated dependencies [a06ca47]
- Updated dependencies [ad1a23b]
- Updated dependencies [a9e9cb3]
- Updated dependencies [eb68e53]
- Updated dependencies [95ccf34]
- Updated dependencies [a03d3fd]
- Updated dependencies [550b561]
- Updated dependencies [b9dd0d6]
- Updated dependencies [81812c4]
- Updated dependencies [4ef471f]
  - @kozmos-ds/react@0.1.0
