# Changelog: Kozmos for iOS (SwiftUI)

Kozmos is consumed from this repository's `packages/ios` source as the `Kozmos` Swift package. It is not a published native registry release. Pin a reviewed repository commit when adopting these changes; the version headings below follow the web release plan, not a separate native package publication.

## Unreleased — repository source

Native source changes on `main` after the 0.21.0 snapshot below. Nothing here is tagged yet.

- **The map shell's panel stands where the screen says** (decisions 336, 337 and 349). `KozmosAdaptiveMapShell` reads its own box,
  never the device or its size class, and `panelPresentation: .auto`, which is the default, gives a sheet on every screen. An
  upright phone is as it was. **If your app runs on a tablet, its map looks different with no change of yours:**
  - **A tablet, either way up:** the panel was beside the map, at `panelPlacement`. It is now a sheet 402 wide in the middle, with
    its grip and your `panelDetents`, and the turn (`KozmosManoeuvreCard` in `topBar`) stands over it, as wide. The corners and
    the `controls` stand at the map's own edges while they fit beside the sheet, and above it when they do not. The logo is on
    the sheet, alone: put the written credits in `KozmosMapInfo`. `panelPlacement` does nothing there.
  - **A phone on its side:** the sheet is a column 353 wide, 48 from the map's start edge, or at the safe area where that is more.
    It was as wide as the map, or a side panel on the largest iPhones. The turn stands over it in the same column; pulled up,
    the sheet covers the turn, which is then not drawn and not reached by VoiceOver. The logo is in the middle of the map beside it.
    `panelPlacement: .end` has the column at the map's other side.
  - **To keep the panel beside the map,** pass `panelPresentation: .side`.
  - A card that you draw with an edge of its own because the panel was beside the map (`KozmosPOIDetailPanel`'s `.panel`) belongs
    in a sheet now: `.sheet`. Choose by what the shell tells you, below, and not by the size class.
  - A part with a button in its corner, a `KozmosRouteSummary` with End, has it in the sheet's corner from `panelHeader` too, 8 from
    its top and side. On an upright phone, and beside the map, a header's button stays 16 in.
  - What the shell covers, `onCollisionInsetsChange`, is counted for the new places: the column pads the map's start, and a
    tablet's sheet its foot.
- **`KozmosAdaptiveMapLayout` says which screen it is:** `screen`, a `KozmosMapScreen`, `.phone` or `.tablet`. A phone is a shell
  under 600 wide, or under 480 tall and under 1024 wide. A phone's map shows no language switcher, no Exit building and no written
  credits, either way up. An app that makes this value itself compiles as it did, and gets the screen its `mapBounds` say.
- **`KozmosMapInfo` opens over the map,** from 600 wide and on a phone on its side: a pane of 384 at the map's end edge. The map keeps
  its size. It was beside the map and made it narrower, from 1104 wide, and a full screen under that; an upright phone still
  has the full screen. Do not count its width in your camera's padding.
- **`KozmosMapInfo(triggerPlacement:)`**, a `KozmosMapInfoTriggerPlacement`: `.shell` has the map shell inside draw the information's
  button last in its top end corner, under what `controlsTopEnd` holds, so that neither covers the other. `.overlay`, the default,
  is where it was (GAP-557).
- **Fixed: a sheet in `KozmosAdaptiveMapShell` that is as tall as its content could not be dragged.** With `.content` among its
  `panelDetents`, a drag ended at its first move, by the grip or by what the sheet holds. And a pull on the grip that the system
  took for its own, which is easy by the top edge of a phone on its side, left the sheet between two heights.
- **Fixed: a shell of some heights never came to rest** with a row marked `kozmosPanelPeekAnchor()` or a `panelHeader`, and kept the
  app busy: the sheet's height and the row's place followed each other by a part of a point.
- **Fixed: the last line of a reply could stay below the fold after "Jump to latest"** in `KozmosAIMessageList` (GAP-677). Where a line
  came as the jump landed, or just after it, the thread stayed one line short until the next one came; the reply's last line was
  never scrolled to.
- **A `panelHeader` that is an `if` is no header while it is false.** The sheet kept an empty row for it, and a place's buttons did
  not stand beside the grip. If you pass one, that row goes, on an upright phone too.
- **`KozmosMapStatusPill` is one line up to 416 wide** where the map has the room, as the web's. It broke at 256.
- **A category's name has its tile's whole width** in `KozmosCategoryTile` and `KozmosBrowseCategoriesPanel`, so "Accessibility" is one
  line in the narrowest panel. It had 4 less at each side.
- **`KozmosScannerViewfinder` and `KozmosCameraViewfinder` fit a phone on its side** (decision 362): in a box 600 wide or more and under 480
  tall the clear square keeps its size in the middle, with the close button and title at its start and the card, and the shutter under it, at
  its end. It shrank to 90 there, and the shutter could be off the screen. Upright nothing changes, but for a title of two lines or more:
  the close button keeps its corner beside it, where it sank to the lines' middle.
- **A tooltip's tip and a tour step's pointer carry the bubble's thin line** (GAP-665). In dark mode, over a page as black as the bubble, the
  pointer could not be seen: it was only a gap in the line. It now has the line down both its sides. The tip also lies 1 over the bubble's
  edge, as the web's does, so the line no longer runs across where they meet, and its point is 1 further from the view it explains. An
  inverse tooltip has no line, so its tip has none. A tour pointer's soft shade no longer falls on its card.
- **Fixed: a sheet as tall as its content jumped as a finger took it.** With `.content` among its `panelDetents`, dragging it, or pulling a
  list in it, measured it from half the screen and not from where it stood, so it jumped up to there, and a pull down that should put it away did not.
- **Fixed: a map's top corner stands beside the turn on a phone on its side with no panel open** too, as it does with one under it. It was
  drawn over the card's start.
- **A detent past the ends of `panelDetents` is the end it is past.** Where a phone that turns took away the height a sheet rested at, the
  sheet stayed at that height and no longer followed its content. One between two that are offered still stands as asked.

## 0.21.0 — repository snapshot

- **`KozmosRoutePreviewPanel` and `KozmosRouteOptionCard` are marked "Not in the SDK yet"** (decision 357). Use them only when they are
  asked for by name: directions go from From and To (`KozmosRouteSetupPanel`) straight to the route (`KozmosRouteSummary`), and
  step-free is a button on the map (`KozmosMapControlsGroup`). Their names and behaviour are as they were.
- **What `KozmosRouteSetupPanel` says stands right under its title,** 4 below it, as one block beside the close. `description` was
  under the close's row, 24 below the title. It now wraps before the close, and a panel with one is 20 shorter.
- **`KozmosMapInfoPanel`'s close is black in the pale edge**, as a place's and the assistant's are, its cross at 20. It was a blue
  cross at 24 with no edge. It stands where it did, and its `button_clicked` says `outline` and `neutral`.
- **A long name in a list takes up to three lines** (decision 352, GAP-669) in `KozmosListbox`, `KozmosCombobox`,
  `KozmosMultiSelect` and a route's places, then ends in "…". It was cut at one. What stands at the row's end, `trailing`, stays
  there. A word wider than its line breaks at a syllable, with a hyphen, as Apple's own text does. At the accessibility
  text sizes a name takes every line it needs, as before.
- **`KozmosQRCode(value:label:)`** draws a text, usually a web address, as a code to scan (GAP-126): black squares on a white tile
  of 132 in every theme, never mirrored, with every square the same whole number of the screen's pixels. `label` is required and
  says what the code opens, in your words: VoiceOver finds one image with that name. `size` is the tile's, and `errorCorrection`, a
  `KozmosQRErrorCorrection`, is how much of it can be covered and still be read. A text no code can hold draws nothing, and a
  debug build logs it.
- **A place's card keeps what it says to its four corners** (decision 359, GAP-674): `KozmosPOIResultCard`, and the rows of
  `KozmosPOIResultGroup` and `KozmosPOIResultList`, in the SDK presentation, as on the web and Android.
  - The name is at the top: 4 under the tab, or 12 from the top with no tab. Every line after it, and the time with what it
    includes, ends 12 from the foot. They were in the middle of the card.
  - The logo is in the top end corner, 16 from the top and from the end, with a number or without one.
  - 80 tall at least is the whole press, its tab included: a result with a number, a logo and a time is 106 tall with its
    line, and was 122. Measure the cards again if your app gives them a height.
  - A long badge wraps beside the logo and the time, never under them, and a long time wraps in its half of the card.
  - A live status is 4 under the line over it, as on the web and Android, and was 2, in both presentations.
  - `presentationStyle: .legacy` is otherwise as it was, and VoiceOver says what it said.
- **`KozmosLocationPin(label:route:)`** marks a route's points on the map with the marks the web's list of points gives them
  (decision 350): `.start` a ring of 20 in the theme's colour, `.stop` a grey ring of 16, each centred on its point, and `.end` a
  pin of 32 whose tip is on its point. No letters or numbers. `label` is required and says which point it is, in your words:
  "Start, Main entrance". Place it with `.kozmosLocationPinAt(point)` as any pin.
- **`KozmosChipInput`'s events no longer carry what was typed** (decision 348). `entry_added` and `entry_removed` are still sent,
  one for each entry, without the entry in `value`, which is often an e-mail address. `values` tells your app as before.
  `KozmosSearchBar`'s `search_initiated` still carries the words searched for, in `query`: drop it in your tracker if you may not
  keep them.
- **`KozmosMapControlsGroup` sends its events as `MapControls`** (GAP-661), as the web does. They were sent as
  `MapControlsGroup`: change any report that counts by that name.

- **Charts** (GAP-038), as `@kozmos-ds/charts` draws them for the web: `KozmosBarChart`, `KozmosLineChart` and
  `KozmosDonutChart`, in the same colours, sizes and words.
  - A chart takes its `data` as `KozmosChartPoint`s, one a step, and its `series` as `KozmosChartSeries`; a donut takes
    `KozmosDonutPart`s, six at most (`KozmosDonutPart.foldSmall` folds the rest). Bars stand or lie (`direction`), as the
    parts of one bar or beside one another (`layout`); a line breaks where nothing was measured, and `area` fills under it.
  - A standing bar's number keeps clear of the gridlines: a line stops 4 before it and goes on 4 after it (GAP-666).
  - A series keeps its colour by its place in the list. One with a `tone` takes that state's colour, and always its sign and
    its name, so no state is told by colour alone.
  - A finger, a pointer, or from iOS 17 the arrows, read one step at a time; Escape ends it. A drag that goes up or down
    scrolls the page. VoiceOver has the chart as one value it moves through, its summary, and an audio graph; `view: .table`
    shows the numbers to everyone.
  - Numbers are written in the environment's language, or in `locale`, or by `formatValue`.
- **Charts on a map** (GAP-038): `KozmosMapChart.spacesByValue`, `.heatmap`, `.placesByValue` and `.flows` reckon the
  sources (GeoJSON) and layers of a MapLibre style, and `KozmosMapChartLegend` says what the colours and sizes mean, or shows
  the numbers as a table. Kozmos loads no map: your app adds the layers to the one it has, and each layer's `properties` are
  as MapLibre's own takes them, `fillColor` for `fill-color` and a `UIColor` for a colour. A map's layer cannot follow the
  colour scheme, so its colours are given for one, `KozmosMapChartColours(in: colorScheme)`: reckon the chart again when it
  changes.
- **A route can have stops, as React's can** (decision 345, GAP-653). A new initializer of `KozmosRoutingInputGroup` takes
  `onEditPoint`, and each point is then a place in a field of its own, with its name and level in a small line over it
  ("From · Ground floor"). A circle marks the start, a smaller one a stop and a pin the end. Without `onEditPoint` the group
  draws and does what it did.
  - **Change a place** with a press on its field. Set `editingPointId` and the field is typed in, with your `options` under
    the points: what is on the way, say, and what each adds to it. A press, Return or the keyboard's Search chooses one, and
    Escape or the X gives up. `query`, `onSelectPlace`, `onCancelEdit` and `statusText` are the rest of it.
  - **Add a stop** with `onAddPoint`, take one out with `onRemovePoint`, and turn two points round with `onSwap`.
  - **Move any point** with `onMovePoint`: drag its dots, press them for Move up and Move down, or press a hardware
    keyboard's arrows (iOS 17). VoiceOver has both as actions of the point, and says where it went once your app has moved it.
  - `presentation: .hosted` draws the points alone, for a `KozmosRouteSetupPanel` or a sheet that is the card. The typed points
    take it too.
  - Every word has an argument, in English until you give yours. `KozmosRoutePoint` has a `description`, the place's level or
    building.
- **`KozmosRouteSetupPanel`'s `onContinue` may be `nil`, or left out** (decision 345): a step that ends by itself, such as
  choosing a stop, then has no Continue.
- **`KozmosRoutePreviewPanel` shows two ways side by side** (GAP-653), for every app: in a panel under 381 wide each takes half
  the row, and is no narrower than 136. Each was 224 wide or 0.78 of the row, so the second was cut at the panel's edge. One
  way, three or more, larger text and a wider panel are as they were.
- **Options under their groups** (GAP-192): give a `KozmosListboxOption` a `group`, and `KozmosListbox`, `KozmosCombobox` and
  `KozmosMultiSelect` list it under that name, as React does. Options with none come first. VoiceOver finds each name as a
  heading, and it is no option.
- **Parts for an app that installs and finds things**, such as beacons. All are new, or off until you pass them.
  - **`KozmosLocationPin(label:status:)`** (GAP-240) is a marker that isn't a search result: a disc of 28 in the tone of
    its state, `.success`, `.alert`, `.danger` or `.neutral`, with a glyph of its own, or your `icon`, and its centre on
    the point. This form doesn't compile without a `label`, which must say the state: "Beacon 12, installed". Chosen, it
    is the numbered pin.
  - **`KozmosLocationPinMove(from:to:label:)`** (GAP-249) shows where a thing stood before it was moved: a dashed ring on
    its old point and a dashed line to the new one. Put it before the pins, in the canvas they stand in.
  - **`KozmosSignalMeter`** (GAP-242) is how strongly a thing is heard now, 0 to 100: a reading in a Tag, a bar in its
    tone and a line of words. VoiceOver reads it as one sentence, when a person comes to it. For a task that gets done,
    `KozmosProgress` stays.
  - **`KozmosMapHeaderScrim`** (GAP-243) is a blur behind the words at the top of a map, which fades out below them. Put
    it after the map, in the same `ZStack` or in `KozmosAdaptiveMapShell`'s `map`. It is 180 tall from the status bar
    down, which it covers as well, and takes no touch. Write on it in the text ink.
  - **`KozmosCompletionBurst`** (GAP-244) is the moment a long piece of work is done: a mark in the success colours, with
    a tick or your `icon`, and sparks that fly out from it once. It is still where motion is reduced. VoiceOver never
    meets it: say what is done in your own words.
  - **`KozmosScannerViewfinder`** (GAP-241) is what is drawn over a camera while a person scans a code: the picture dimmed
    but for a clear square of 250, a close button and a title, and a card with a hint and one action. Your app opens the
    camera, gives its picture as `feed`, reads the code and passes `detected`. It runs to the screen's edges. At the
    largest text the square grows smaller first, then it all scrolls.
  - **`KozmosCameraViewfinder`** (GAP-246) is the same over a camera that takes a photo: a clear square of 326 and, under
    the card, a shutter of 72 with your words under it. Your app takes the picture when `onShutter` is called and passes
    `busy` until it has it: an arc turns on the shutter, which keeps its focus and hears no second press.
- **Progress's bar moves to a new value** (GAP-668), in 150 ms, as the web's does and as the ring already did. It
  jumped there. Under Reduce Motion it is there at once.
- **The assistant says what it is doing** (GAP-619). `KozmosAIMessage(status: .streaming, activity: "Looking through this
building")`, new: until the reply's first word is here the bubble holds those words, with a light in the assistant's
  colours passing over them from the reading side. They are plain and still under Reduce Motion, and from the first word
  the reply stands alone.
  - **Changed look, for every app:** the three pulsing dots are gone, before the first word and beside the words. A
    streaming turn with no `activity` and no words says "Thinking".
  - **"Thinking" is English.** Pass `activity` in your product's language. It is drawn and not read: VoiceOver hears
    `streamingLabel` as before.
  - In a `KozmosAIMessageList` the activity is read after "Assistant is replying", and again each time it changes.
  - If you streamed an acknowledgement as the reply's first words, pass it as `activity`: as words of the reply it is
    drawn as an answer is.
- **Additions product teams asked for.** Every option is new and is off until you pass it: a call that compiled before
  draws and says what it did.
  - **`KozmosList(marker:start:)`** (GAP-502) is a list of words in place of a list of rows: `.number`, counted from
    `start`, or `.bullet`. It has no frame, no row height and no scrolling of its own, and is read as the text around it,
    14 on 20 in that text's colour. The numbers stand dot under dot to 99, at the right in a right-to-left app, and grow
    with the text. `KozmosListItem("You can ask for:") { }` holds a list of its own under its words. VoiceOver reads the
    number with the item, "2. Press Book.", and no bullet.
  - **`KozmosAIMessage(content:)`** (GAP-502) is a reply built from its words and its lists, in place of one `text`: each
    string is a paragraph, 8 from the list beside it, and it takes nothing else. Each paragraph and each item is a stop for
    VoiceOver, the first after the speaker, and the thread says the whole reply once, as it completes, with its numbers.
  - **`KozmosAICompanionPanel(actions:)`** (GAP-501), and `.kozmosAICompanionPanel(open:actions:)`, put one or two buttons
    of yours in the header, before the close and reached before it: New conversation, say. A long title is cut short
    before them, and too many for the panel wrap at the header's end. At the accessibility text sizes they have a line of
    their own under the title.
  - **`KozmosAICompanionPanel(headerVariant: .panel)`** (GAP-506), and `.kozmosAICompanionPanel(open:headerVariant:)`,
    head the assistant as one of your own side panels: no mark and no line under the header, and its title and its close
    where a panel made of `KozmosContainer(inset: .panel, block: .init(start: .sm))` has its own.
  - **`KozmosButton(variant: .ai)`** (GAP-532) is for what calls the assistant: `KozmosAISearchButton`'s colours, still, as
    an edge 2 wide inside the button and on its icon, with your words in the ordinary ink and no fill. It takes no
    emotion, and disabled it is the one grey without an edge. `KozmosIconButton(variant: .ai)` is drawn the same way, its
    icon Kozmos's or an SF Symbol, and `KozmosSplitButton(variant: .ai)` has one edge round its two halves and its arrow
    in the icon's colours. **A `switch` of yours over every case of `KozmosButtonVariant` or of `KozmosIconButtonVariant`
    stops compiling until it has one for `.ai`;** one with a `default` still compiles, and `.ai` takes that branch.
  - **`KozmosEmptyState(titleLevel:)`** (GAP-326), a `KozmosHeadingLevel`, makes the title a heading VoiceOver's rotor finds,
    for an empty state that is a page's main message, "No client access". Unset it is text, and it looks the same.
  - **`KozmosPageHeader(leading:)`** (GAP-327) puts a client's logo or a `KozmosAvatar` 12 before the title, its middle on
    the middle of the title's first line, which grows to hold it; the actions stay on that middle. It is at most half the
    text's width. VoiceOver reads it before the title and outside its heading: hide one that only shows the title's words.
  - **`KozmosDescriptionListItem(maxLines:)`** (GAP-331) holds a long value in words, a record's notes, to its first lines.
    Where they are cut, and only there, a link under them shows the rest, "Read more", and folds it again, "Read less":
    `readMoreLabel` and `readLessLabel` are yours to give. VoiceOver hears the whole value either way, and from iOS 18
    whether it is open.
  - **`.kozmosHotspot(visible:)`** (GAP-324), new, puts a dot on the corner of the control to press: a tour's step that
    waits for a press, or a hint on a screen without a tour. It ripples three times as it arrives and then keeps a still
    circle; hovered or focused, the control ripples it once more. It is over a `KozmosTourStep`'s dim and under its card,
    and a card or a bar does not cut it. It takes no touch and VoiceOver hears nothing of it, so say what to press in words
    beside it. Under Reduce Motion it is still.
  - **`KozmosTreeSelect`** (GAP-322), new, is a field that picks one item of a tree: a client's type under its sector. It is
    `KozmosSelect`'s field, showing the names down to the choice, "Healthcare › Clinic", cut at their start where they are
    too long. Its list, over the page, is a `KozmosTree`, at the choice, whose row ends in a check. Every row can be
    chosen and a parent opens by its arrow; with `leavesOnly` only a row with nothing under it can be. Give each
    `KozmosTreeNode` an `id` of its own: it is the `value`.
- **More parts send React's analytics events** (GAP-648), to the tracker you give `\.kozmosAnalytics` or `.kozmosAnalytics(onDispatch:)`: each
  once for what the visitor does, never for a change your app makes, with React's names and properties. An app that counts events
  will see new ones.
  - `KozmosCombobox` sends `option_selected` with the option's `value`, as React's does unless it is told not to, and
    `selection_cleared`. If your values are sensitive, drop the property in your tracker. `KozmosRouteLocationField`'s choice is sent
    without its place.
  - `KozmosMultiSelect` sends `option_selected` and `option_removed` with the `value`, a chip's remove too, and `selection_cleared`.
  - `KozmosCalendar` sends `date_selected` or `date_range_changed` with its days, as `2026-05-14`. `KozmosDatePicker` and
    `KozmosDateRangePicker` send their calendar's and then their own, so a day chosen there is two events, as on the web: count by the
    component. `KozmosTimePicker` sends `time_selected` as `09:30`. A day or a time chosen again that the field has already is no
    change of the field's.
  - `KozmosFileUpload` sends `files_selected` with the `count`, and `file_removed`. Neither carries a file's name, which can be
    personal: take it from `onFilesChange` or `onFileRemoved` where you need it.
  - `KozmosMenu` and `kozmosContextMenu` send `menu_item_selected`, not for a ticked row or one that opens a submenu.
    `KozmosSplitButton` sends `split_button_main_clicked`, and for an item its menu's event and then `split_button_menu_item_clicked`
    with the `label`.
  - `KozmosBottomNavigation` sends `bottom_nav_item_clicked` with the `label`; `KozmosRating` `rating_changed` with `value`, `max` and
    `variant`, in `KozmosFeedbackCard` too; `KozmosSegmentedControl` `segmented_control_toggled` with the item's `value`, its words where
    you give words alone; `KozmosTag` `tag_removed` with the `label`; and `KozmosNavigationAnnouncer` `navigation_announced` with the
    `message`, once for each message it speaks.
  - `KozmosToast` sends `toast_shown` once as each toast appears, though your app shows it and not the visitor, with none of its words.
  - Every Kozmos button sends `button_clicked` as the component `Button`, with its `variant`, its `emotion`, null where it has none, and
    `disabled`, always `false`: `KozmosButton`, `KozmosIconButton`, `KozmosFloatingActionButton`, `KozmosMapControlButton`, and the
    buttons Kozmos's own parts draw, such as a panel's close or `KozmosAIInputBar`'s Send, by the keyboard too. It comes before your
    `action` runs. A button that is off or loading sends nothing. The menu half of a `KozmosSplitButton` sends none: iOS does not say
    that a menu was opened.
  - A press its part has an event for is sent as that event alone, as on the web: `KozmosSaveLocationCard`'s Save and Guide Me,
    `KozmosPOIResultCard`'s actions, `KozmosFeedbackCard`'s Submit, `KozmosFileUpload`'s buttons, and `KozmosWayfindingCard`'s close, which
    sends `wayfinding_card_closed`. `KozmosMapControlsGroup`'s controls and a collapsible `KozmosFloorSelector`'s tile send both, as the
    web's do: count by the component.
  - `KozmosDialog` sends `dialog_closed`, and `KozmosDrawer` and `KozmosBottomSheet` send `drawer_closed`, for the close, a press on the
    scrim, a drag down, VoiceOver's escape and a keyboard's Escape. What your app closes, with `isPresented` or `dismiss()`, sends
    nothing, and so does opening one. On a Mac, where the bottom sheet is the system's, `dismiss()` counts as the visitor's.
  - `KozmosLink` sends `link_clicked` with its `href`, and so do `KozmosMapAttribution`'s credits and `KozmosMapInfoPanel`'s links. It opens
    as it did, by your own `openURL` where you set one.
- **`KozmosProgressTrack`'s gradient starts where the reader does on macOS 27 too.** That system turns a gradient round in a right-to-left
  layout and the ones before it do not, so the track, which turned it itself, had it backwards.
- **`KozmosPasswordInput`'s reveal works in a read-only field** (GAP-639), for every app. It was disabled there, so a
  password that is only to be read could not be. In a disabled field it is disabled, as it was.
- **Changed look: a read-only `KozmosPasswordInput`'s dots are the system field's**, as large, as far apart and on the same line as
  those of one you can type in, at every text size and right to left. They were half as large and closer together. For every app.
- **A tap on a checkable `KozmosTree`'s check is the check's, all of it.** On a row that opens, a finger on the half beside
  the chevron opened or closed the row and did not check it.
- **Changed look: `KozmosTree`'s selected band has a mark at its start** (GAP-329), for every app with `divided: true` and
  `rowFill: .band`: 2 wide, the row's height, in the theme's colour, at the bleed's edge. The fill alone hardly showed
  beside an open row. No other tree changes.
- **Changed look: the bottom sheet is Kozmos's own (decision 335).** `KozmosBottomSheet` and `.kozmosBottomSheet` draw the
  web's panel on an iPhone and an iPad, where they were the system's sheet: from edge to edge and square at the foot, its
  top corners 24, a line along its top, the web's scrim and its 48 by 5 grip. On iOS 26 the system's floats 8 in from the
  edges, with the display's corners and a paler scrim. On a Mac it is the system's sheet still.
  - **Your calls compile as they are**, and it still covers your app's tab bar and navigation bar from wherever you ask for
    it, keeps your environment and closes on `dismiss`. It reads the way your app does where you ask for it: a
    `layoutDirection` you set yourself did not reach the system's.
  - **`detents` is a `KozmosBottomSheetDetent`:** `.medium`, `.large`, `.fraction(_:)`, `.height(_:)` and, new, `.content`,
    as tall as what it holds, as the web's and Compose's. It opens at the smallest, `.medium` by default. A
    `Set<PresentationDetent>` your code has already typed still compiles, deprecated: `.medium`, `.large`, whole per cents
    and whole points stand as they did, and a `.custom` one stands at medium.
  - **Medium is half the screen and large ends 16 under the status bar.** The system's were 460 and 813 on an 874-point
    iPhone; ours are 437 and 796.
  - **On an iPad it is as wide as the screen, as the web's**, where the system's was a card in the middle.
  - Its grip is a control for VoiceOver, "Sheet height": give `handleLabel`, `handleHint` and `detentLabel` in your
    product's language. The system's was in the phone's.
- **Fixed: a slow drag was sometimes taken for the wrong part's.** A slow swipe on a `KozmosToast` could do nothing, and in
  `KozmosBottomSheet` and `KozmosAdaptiveMapShell`'s panel a slow scroll at the tallest height, or a slow sideways drag over a
  row that scrolls, could go to the sheet, so the contents stood still. Whose a drag is now goes by how far the finger has gone
  since it came down.
- **Fixed: a drag that stopped before the finger lifted was taken for a fling,** in `KozmosToast`, `KozmosBottomSheet` and
  `KozmosAdaptiveMapShell`'s sheet: UIKit keeps the speed of a finger that has stopped. Pulled fast a little way, held and
  let go, a toast went and a sheet moved to its next height. Each now stays, or goes back, as on the web and Android.
- **Fixed: a fling that began near the top of `KozmosAdaptiveMapShell`'s sheet could be lost.** By the time it was known for a
  drag the finger was over the sheet's edge, and it was taken for one on the map; a phone that was busy lost slower ones
  too. A drag is the sheet's by where the finger came down.
- **Changed look: a side drawer leaves 48 of the page beside it (decision 334, GAP-573).** A fixed `KozmosDrawer` at the
  left or right was 384 wide on any screen that has them, so a phone 384 wide or less had nothing left to press to close
  it. It is 384, or the page less 48: 354 on a 402-point iPhone, 312 on a 360-point screen. A press on the 48 closes it,
  and does nothing with `dismissible: false`. What a phone on its side keeps clear is not counted in them. From 432 points
  up nothing changes, nor does a top, bottom or inline drawer.
- **Changed look: a side drawer starts under the status bar (decision 341).** A fixed `KozmosDrawer` at the left or right
  ran up behind the clock, so half the status bar was on it and half on the dimmed page. It starts 16 under the bar, where
  the tall bottom sheet stops, with its line along the top too, and still runs to the foot. On an iPad too, and under a
  navigation bar of yours where the drawer is inside it. Where the screen keeps nothing clear at the top, a phone on its
  side, it is as tall as the screen, as it was.
- **A toast's time stops while it is held, and a swipe sends it away (decision 343, GAP-464),** for every app, as on the web
  and on Compose. `KozmosToast` takes no new option and looks as it did.
  - The time in `autoDismissAfter` stands still while a finger or a pointer is on the toast, while its action or its close
    has the keyboard's focus and while your app is not in use. What is left of it runs on after. Two toasts that show
    together stand still together. A toast can so be there for longer than its seconds: count on `isPresented`, not on a
    timer of your own.
  - A swipe toward the inline end, right or, in a right-to-left app, left, moves the toast with the finger. Past half its
    width, or flung, it leaves that way and `isPresented` turns false; short of that it springs back. Its buttons keep
    their taps, a page under it its scroll, and a page its swipe back from the screen's edge. Under Reduce Motion it
    fades where it was let go.
  - **Fixed: a toast shown again inside the last one's time was closed by the last one's timer.** Each has the whole of its
    own, and a new `autoDismissAfter` given while it shows starts the time again.
- **A drawer, a dialog and a tooltip are still under Reduce Motion** (GAP-637), the phone's or `KozmosDesignConfig`'s: they
  come and go at once, where they slid and grew. For every app.
  - **Changed motion:** a drawer slides in in 0.3 s and out in 0.2, a dialog grows from 95 % in 0.3 s, a tooltip in 0.15,
    and these, a `KozmosPOICard`'s picture and a map button's widening are on the web's curves.
- **Changed look: a loading `KozmosButton` keeps its icon.** `isLoading` drew the spinner in the icon's place; it draws the
  spinner and then the icon, 8 apart and in its variant's colour, as the web and Android do. A loading button with a
  `leadingIconName` is 28 wider for it. One without an icon is as it was, and so is one of size `.icon`, where the spinner
  stands alone.
- **A field's error is heard whatever the reader's "Speak Hints" setting** (GAP-394). Every field said its error's words as
  its accessibility hint, which VoiceOver says last, after a pause, and not at all with hints off. They are now said right
  after the field's name and value: "Email, text field, Error, Enter an address." So in `KozmosInput`,
  `KozmosPasswordInput`, `KozmosNumberInput`, `KozmosTextarea`, `KozmosSearch`, `KozmosCombobox`, `KozmosMultiSelect`,
  `KozmosChipInput`, `KozmosOTPInput`, `KozmosSelect`, `KozmosDatePicker`, `KozmosTimePicker`, `KozmosSlider`,
  `KozmosSegmentedControl`, `KozmosFileUpload` and `KozmosLanguageSwitcher`. "Required", "Read only", a count and helper text
  stay in the hint. **What an app sees:** a test of yours that read an error from `accessibilityHint` finds it in the
  element's custom content, and "Error" is looked up in your `Localizable.strings`.
- **`KozmosInput`, `KozmosPasswordInput`, `KozmosNumberInput` and `KozmosMultiSelect` are named by their label** (GAP-492).
  VoiceOver named them by their placeholder, and a number field with none by nothing. The placeholder is still the empty
  field's words. **What an app sees:** in your own UI tests such a field is `app.textFields["Name"]`, its label.
- **A `KozmosFieldWrapper`'s hidden label is heard** (GAP-493). With `hideLabel` it was gone for VoiceOver too. It now names
  the Kozmos field inside that has no label of its own, and is read just before any other control.
- **`KozmosFileUpload`'s image preview names Change with its file and shows its size** (GAP-400), as the web's: VoiceOver
  says "Change: acme-logo.svg", as it does Remove, and the size stands under the name, 12 and muted. A test of yours that
  finds the button by "Change" finds it by its whole name. It stands on what a listed file does, the web's edge with no
  fill, where it was a grey box; Change keeps its word on one line on a narrow phone, and at the accessibility text
  sizes the two buttons go under the name.
- **`KozmosAIMessageList` keeps the reader's place as older turns come above them** (GAP-393), at the very top of the
  thread too, where a product loads them: the turn at the top of their view stays where it was, and an earlier turn that
  grows or goes, or turns that rewrap, move it no more. None of it brings the jump's dot now; a turn below, or the last
  one growing, does. If your app moved the scroll itself to make up for older turns, stop: it would be moved twice. Give
  each turn an id of its own in your `ForEach`, not its place in the list, for the thread to know it by.
- **Fixed: a reader's scroll in one step is never undone by the thread** (GAP-522). A scroll made as a streaming reply
  grew, as VoiceOver's three-finger scroll is, could be taken back to the end by a follow asked for just before it. The
  thread scrolls at once now, in the update that draws the growth. A scroll made in the very instant of the growth stays
  where the reader put it too; it was moved down by the line that came.
- **A tap in the rounded corners of a lit target's hole is the dim's** (GAP-383). `KozmosBackdrop` and `KozmosTourStep`
  let a tap between the hole's rounded corners and its box through to what is under the dim, unreported. It is outside
  now, as on the web: `onTap` or `onInteractOutside` hears it, and what is under the dim does not.
- **A radio tile's icon stands 4 over its title**, as the web's (GAP-561). It stood 8.
- **`KozmosButton`'s named icon takes a size** (GAP-399): `leadingIconSize`, a `KozmosIconSize`, 20 as before.
- **A button at a field's end keeps the field's edge whole under an iPad's pointer** (GAP-227): the copy, edit and toggle of
  `KozmosInput`, `KozmosPasswordInput`'s eye, `KozmosSearch`'s clear and the clear and open of `KozmosCombobox` and
  `KozmosMultiSelect`. The system filled the whole button, over the edge and past its corner, and the eye had no fill; it
  is a square 4 in from the button's edges now, as the web's. Nothing at rest moves, and a press is taken where it was.
- **An iPad's pointer is answered by every button without a fill** (GAP-642): `KozmosButton` and `KozmosIconButton` in
  `.outline`, `.ghost`, `.glass` and `.ai`, `KozmosPagination`'s Previous and Next, `KozmosNumberInput`'s steps,
  `KozmosBreadcrumb`'s links and a toast's action. Only filled buttons were. The system lights the button in its own
  shape. From iOS 17 a disabled button is not lit, and neither is a disabled filled one, which was.
- **`KozmosCombobox` and `KozmosMultiSelect` keep what is typed when you bind no text** (GAP-643). Without `inputValue` or
  `searchValue` every letter was thrown away. The field holds its own text now: a combobox's is its choice's label until
  the visitor types, so it no longer stands empty with a choice made. Both are `Binding<String>?` now, and a binding you
  pass is used as it was.
- **Opened on a choice, a `KozmosCombobox` lists every option** (GAP-588), the chosen one marked and in view, as the web's.
  It was filtered by the choice's own name, so to change a choice the visitor had to empty the field first. The first
  letter typed starts a search. With `filterLocally: false` the list is yours, as before.
- **"No results found" is said to VoiceOver** (GAP-224), once and after what is being said, as typing leaves nothing in the
  list of a `KozmosCombobox`, a `KozmosMultiSelect` or a `KozmosRouteLocationField`. If your app announces it itself, take
  that out.
- **Small faults** (GAP-627):
  - `kozmosTooltip` stays while a finger holds the view, and goes as it lifts. It closed by itself just under half a
    second in, the finger still down, so it could not be read on a phone. `onOpenChange` follows it.
  - `KozmosNavigationItem`'s pill is heard after its name, "Alerts, 12", as a rail's count is. It was drawn and never
    read. A test of yours that finds the item by its name alone finds it by both.
  - `KozmosTree` takes `stateLabels`, the words VoiceOver hears of a row's state, for an app in another language.
  - A `KozmosTree` row that does nothing at a press, a leaf whose check is off, no longer dims under a finger, and a
    long `meta` beside a name stays in its row at the largest text: with no room for both, it goes under the name.
  - A selected `KozmosChip` with no action of its own, with or without a remove, is said to be selected.
- **`KozmosNumberInput`'s keyboard can be chosen** (GAP-496): `keyboardType`, `.numbersAndPunctuation` as before,
  `.decimalPad` or `.numberPad`. For every app: a number is read as its region types it, so "3,5" is 3.5 where the
  region writes a comma. It gave no value.
- **`KozmosNumberInput` takes `maxLength`** (GAP-471): at most that many characters typed into a mixed field, which is
  text until it is left. A number is bounded by `min` and `max`.
- **`KozmosImageCropper` takes `alt`** (GAP-431): what is in the image, said after the frame's name.
- **`kozmosPopover(side:)` opens where it has room** (GAP-385): a popover with no room on the side asked, and more on
  the opposite one, opens there, whole, as the web's flips. It ran off the screen's edge. One whose side has room keeps
  it. The content is measured once as it opens, so its view is made one more time, never shown.
- **`KozmosCalendar`'s Tab order is the web's** (GAP-386): Previous month, Next month, then the grid, one stop at the
  keyboard's day; with two months, a month at a time. On a Mac with keyboard navigation the whole calendar came first,
  its grid did not take its own keys there, and each day was a stop.
- **`KozmosDynamicIsland` says its new state** (GAP-333). The island stands away from VoiceOver's focus, and a turn that
  grew in it was never heard: a state that comes in has its words said now, politely and once. What it first appears
  with is not said, nor is a distance that counts down in place. If your app says its turns itself, with
  `KozmosNavigationAnnouncer`, pass `live: false`, new and true by default, or a turn is said twice.
- **`KozmosSelect` tells a choice only when it is one** (GAP-617). The option already chosen, chosen again, closes the
  menu: your binding is not written and `select_value_changed` is not sent. In a `mixed` Select every option is told, the
  one your binding holds too. An option of yours in a `Menu` of your own follows the first rule.
- **VoiceOver hears `KozmosFileUpload`'s second line** (GAP-579), "Max 2.0 MB" or your `emptyDescription`, after the drop
  area's name and before what is said under it. It was drawn and never read.
- **`KozmosSlider` is Kozmos's own** (GAP-454, GAP-397, GAP-568), drawn as the web's where it was the system's: a track 8
  tall in its line, filled in the theme, and a white thumb of 20 in a ring. A call that compiled before still does, and
  VoiceOver, a hardware keyboard and right to left work as they did. **What an app sees without changing anything:**
  - It is 20 tall in a layout, where on iOS 26 it was 24: what stands under it is that much nearer.
  - A press beside the thumb, anywhere in 44, brings it, where only a drag moved it. A drag that goes up or down scrolls
    the page.
  - In error the track is outlined and the thumb ringed in the danger red, and no ring is drawn round the slider.
  - `slider_value_changed` is sent when a drag, a press, a key or VoiceOver's adjust has changed the value, and no longer
    for a touch that changed nothing.
  - There is no `UISlider` in it for an app to find. In an app's own UI tests it is still in `app.sliders`.

  New, and off until you pass it: `step`; `values`, a thumb for each, or a `ClosedRange` for two, with `thumbLabels` and
  `minStepsBetweenThumbs`; `showValueTooltip`, the value in a bubble over the thumb while it is held, under a pointer or
  has the keyboard; `inverted`; and `onValueCommit`, told once as the reader is done.

- **`KozmosColorPicker`'s panel is the web's rebuilt one** (GAP-525, GAP-604). It takes no new option. **What an app sees:**
  - The hue's and the opacity's tracks are painted with what they choose, every hue and nothing to all of the colour, on
    `KozmosSlider`'s own thumbs. A press on a track moves its thumb, and both tell whole numbers.
  - A hue is held while the colour has none: on a grey, black or white the slider stays where it was, moves, and is there
    when the colour comes back, whichever control chose the grey. It jumped to 0. A hue of 360 stays at the track's end. A
    colour your app sets is read afresh.
  - The square's handle is a ring of 20 on the colour's own point, with the colour inside it.
  - The format, the values and the opacity fill one row between them, 8 apart, on every phone. The opacity reads "100",
    with no per cent sign. The format is a list with its mark, and the palette, 36 tall, is one too, which opens. Choosing
    what is chosen tells nothing.
  - VoiceOver hears the hue as its number, "220", where it said how far along the track that is, and each value box by its
    name, "Hue value".
  - `color_changed` tells the colour that was chosen. A hue or a preset could tell the one before it. A drag of the hue sends
    it once, as it ends, and only if the colour is another (GAP-625); it was sent at each step. `value` follows all along.

- **`KozmosColorPicker`'s square and its value boxes work** (GAP-615). They showed the colour and took nothing. It looks as
  it did until it is touched. **What an app sees without changing anything:**
  - A finger on the square chooses the saturation and the lightness, from where it comes down to where it lifts. What
    scrolls round it stays, and so does a sheet. `value` is set as it moves and `color_changed` is sent once, as it lifts.
    A hardware keyboard's arrows move it by 1, and by 10 with Shift. It is not turned round right to left.
  - VoiceOver has it as one adjustable element, "Choose saturation and lightness", where it was "Saturation and lightness"
    and only read. A swipe up or down moves the saturation by ten, and its actions are Lighter, Darker, More saturated and
    Less saturated.
  - Each value is a text field: a number brings the number pad, with Done over it, and a hex the letters in capitals. What
    is typed counts with each key, held to the value's ends; an emptied field waits for a number, and the colour with it.
    What was typed stays as it was typed until the field is left, or your app sets another colour. A hardware keyboard's
    up and down arrows step a number by 1 (iOS 17 and later). An app's own UI tests find them in `app.textFields`, where
    they were static texts.
  - In a scroll view the field that is typed in is brought over the keyboard, as every field is now (GAP-624). Without one
    there is nothing to bring it by: give a picker that opens low on a screen a `ScrollView`.

- **Every word of `KozmosColorPicker` is yours to give** (GAP-623). `labels`, a `KozmosColorPickerLabels`, holds the picker's
  own words, "Hue" and "Opacity" and all that VoiceOver alone is told, with Done over the number pad; one left out stays
  English. **One that VoiceOver is told changed for every app:** the hint on the field is "Show color picker" and "Hide color
  picker", the web's words, where it was "Opens the color picker" and "Closes the color picker".

- **A field that is typed in stands clear of the keyboard, all of it** (GAP-624). In a scroll view its box ends 8 over the
  keyboard, or over your own bar on it, in the one move the system makes. The system brings the words' line there alone:
  the foot of the box was 13 under the keyboard, and in a sheet, with a bar, 47 under the bar, words and all (iOS 26.5).
  Every typed field has it, with nothing to pass. What does not scroll is not moved.

- **`KozmosThemeProvider` takes the theme and the design settings from your app** (GAP-462). Given its content alone it
  is as it was: the phone's theme, until something inside sets another, which is remembered under `"selectedTheme"`. New:
  - `theme: Binding<KozmosThemeMode>`, `.light`, `.dark` or `.system`, held by your app and then not remembered; or
    `storageKey`, where the provider remembers its own, nil for nowhere.
  - `config: Binding<KozmosDesignConfig>`, held by your app, or `initialConfig` and `persistKey` for one the provider
    holds and remembers. `reduceMotion` keeps every part still, beside the phone's own Reduce Motion, which it never turns
    off; `glassEnabled: false` or `reduceTransparency: true` draws glass whole, in its own edge.
  - `KozmosThemeManager.config`, for a part inside to read and set.

- **Fields take more of what React's do.** Every option is new and is off until you pass it: a call that compiled before
  draws and says what it did.
  - **`KozmosFieldWrapper` and `KozmosFormField`** (GAP-424): `.labelAction { }`, a link or a button at the end of the
    label's line, in the optional text's place; `group`, for several controls under one label, which VoiceOver is given as
    one named group; `count`, the words of a count ahead of the message, "28/512 · Too short."; and `mixed`, `mixedLabel`,
    `onResetMixed` and `resetMixedLabel`, for a control of your own that stands for several values. A long label now
    ends 12 from the words at its line's end, as on the web, where it kept 36.
  - **`KozmosDatePicker` and `KozmosTimePicker`** (GAP-420, GAP-463): `description`, the words between the label and the
    field, grey whatever the field's status.
  - **`KozmosDateRangePicker`** (GAP-421): `description`; `hideFieldLabels`, for a filter bar one field tall whose one
    label names the range, where VoiceOver still names each field and an empty one draws its label as its hint; and
    `value`, a binding to a `KozmosDateRangeValue`, either end of which may be empty, in place of `startDate` and
    `endDate`, which cannot be.
  - **`KozmosColorPicker`** (GAP-416): `description`; `onFormatChange`, with which `format` is followed as you change it;
    `open`, a binding, and `onOpenChange`; `placeholder`, for an empty `value`; and `showPickerPanel`, which false leaves
    the swatch and a hex that is typed in the field.
  - **`KozmosFileUpload`** (GAP-425): `value`, the files held by your app, or `defaultFiles` to start from, each a new
    `KozmosFileUploadFile(url:name:size:)` whose name and size may be your own; `description`; `emptyDescription`, a
    second line in the drop area, or `maxSizeLabel` to write `maxSize` there, for which
    `KozmosFileUpload.defaultMaxSizeLabel` gives React's words; and `listLabel`, the list's name to VoiceOver.
  - **`KozmosChipInput`** (GAP-414): `inputValue`, a binding, for an app that holds the text being typed.
  - **`KozmosCombobox`** (GAP-417): `popupLayout`, `.overlay` for a list that opens over the page as the field takes the
    focus, and moves nothing; the field keeps its keyboard, whose arrows, from iOS 17, open the list and go through its
    rows and commands. As on the web, the list fills the row it is on from the start, the choice or else the first option,
    and Return chooses it. `.inline` is the default and what it was.
  - **`KozmosMultiSelect`** (GAP-439): `maxSelected`, at which every option not chosen is disabled, and
    `maxSelectedLabel`, what VoiceOver hears then, "Limit of 3 reached"; and `filterOption`, your own rule for which
    options are listed for what is typed.
  - **`KozmosRadioGroup`** (GAP-446): `label`, drawn over the options and the group's name to VoiceOver, with the
    required mark; and `error` or `errorMessage`, which draws the label in the danger text and its words under the group.
  - **`KozmosSelectItem`** (GAP-451): `disabled`, true for an option that is listed and cannot be chosen.
  - **A row the keyboard reaches keeps the list's room,** 12 from the panel's edge, over the first and under the last, in
    `KozmosCombobox`'s overlaid list and `KozmosTimePicker`'s, where it stood on the edge. So does the chosen time as the
    list opens.
  - **A required field's mark stays by a long label.** On a label that broke over two lines the "\*" stood at the end of
    the first; it follows the last word now, as on the web, on every field that draws a label.
  - **"Reset to multiple values" takes a press 44 tall**, on every part that offers it, where it took one on its words
    alone, 20 tall.
  - **A press anywhere in `KozmosMultiSelect`'s field opens its list,** with the keyboard: on the line that is typed in,
    on a chosen chip's words and on the room round them. The line gave the keyboard and no list, and the rest nothing. A
    chip's remove still only removes.
  - **What is typed stands at the right in an app that reads right to left,** whatever language it is in, as on the web and
    as its hint does. An English name or a number in an Arabic app stood at the left. It is so in every field that is
    typed in; `KozmosTextarea`'s from iOS 26. From iOS 26 too an Arabic value in an app that reads left to right stands at
    the left, for the same reason.

- **More of React's words and names.** Every option is new, and off until you pass it. What changes without one is in bold.
  - **Headings have levels** (GAP-403, GAP-411, GAP-428). An accordion's triggers are headings to VoiceOver now, level 3
    unless `KozmosAccordion(headingLevel:)` or a trigger's own `headingLevel:` says otherwise: **its headings rotor stops on
    each of them, where it passed them by.** `KozmosCardTitle` takes `level:`, and is heard at level 3 where it had none.
    `KozmosHeading` takes `rank:`, the level VoiceOver hears where it is not the one the heading is drawn at.
  - **`KozmosAlert`** (GAP-405): `live`, `.polite` or `.assertive`, has VoiceOver say the alert as it appears and as its
    words change, after what it is saying or at once; and `KozmosAlertTitle` takes `level:`, which makes it a heading.
  - **`KozmosAvatar`** (GAP-406): `delayMs`, how long the initials wait for the picture, so that one that comes at once
    never flashes them; and `onLoadingStatusChange`, told `.loading`, then `.loaded` or `.error`, for each picture.
  - **`KozmosClientAppBanner`** (GAP-415): `appIconAlt`, what the icon shows, for one that says something the app's name
    does not: it is then an image with that name.
  - **`KozmosFeedbackCard`** (GAP-423): `variant`, `.thumbs` for a yes or a no; `count`, the comment's characters under
    it, as `KozmosTextarea`'s; and the card's own words, `submitLabel`, `submittingLabel` and `commentPlaceholder`. **Its
    title is a heading to VoiceOver now, and so are the thanks,** level 3 unless `titleLevel:` says otherwise.
  - **`KozmosProgress`** (GAP-445): `getValueLabel`, given the value and the total, says how far it has got in your words,
    "11 of 15", in place of the percentage.
  - **`KozmosTooltip` and `.kozmosTooltip`** (GAP-466): `isPresented`, a binding, for an app that shows the bubble itself:
    a press anywhere else closes it, as does Escape; `onOpenChange`, told as it opens and as it closes; and
    `accessibilityLabel`, what VoiceOver reads in place of the bubble's words.

- **Small parts take more of what React's do.** Every option is new, and off until you pass it. What changes without
  one is in bold.
  - **`KozmosBadge`** (GAP-407): `icon: { KozmosIcon("check", size: .sm) }`, 16 before the words, in their colour, as far
    from the round end as from the top and bottom. At `size: .icon` it is drawn in the words' place, and they are its name.
  - **`KozmosBreadcrumb`** (GAP-410): `separator: { Text("/") }`, your own mark between the titles in place of the chevron,
    in the muted colour. VoiceOver does not hear it.
  - **`KozmosChipGroup`** (GAP-413): `selectionMode: .single` with `value`, a binding, makes its chips one choice: each
    `KozmosChip` with a `value:` is an option, chosen where it is the group's. A press on another moves the choice; one on
    the chosen chip keeps it. Such a chip has no remove. Name the group with `.accessibilityLabel(_:)`: **a
    name given to a group, of either kind, is the group's now, where each chip in it took it for its own.**
  - **`KozmosIconButton`** (GAP-430): `emotion`, as `KozmosButton`'s: the fill of a filled variant, the icon and the edge of
    an outline, the icon of a ghost or a link. Glass takes none.
  - **`KozmosFloatingActionButton`** (GAP-426): `emotion`, which decides the fill over the `variant`; and `isLoading`, the
    spinner in the icon's place, with no press. It keeps its size, its own colours and its name.
  - **`KozmosLink`** (GAP-433): `variant: .subtle`, muted, and in full ink under a pointer. It is underlined as every link.
  - **`KozmosMetaStripItem`** (GAP-438): `icon: { KozmosIcon("clock", size: .sm) }`, before the value and in its colour.
    `systemImage` stays, for a symbol of the system's. And **`KozmosMetaStrip`**'s facts share a strip with room to spare, as
    the web's do: two were 128 each at its start.
  - **`KozmosSegmentedControl`** (GAP-450): `items` may be `KozmosSegmentedControlItem(value:label:disabled:)`, with `value`,
    a binding to the chosen one's, nil for none, in place of `selection`: the words can change with the language, two can be
    the same, and one alone can be disabled.
  - **`KozmosSplitButton`** (GAP-455): `variant` and `size`, `KozmosButton`'s own, for both halves. A size is the room
    beside the words, 12, 16 or 32; every one is 44 tall. `ghost` and `link` have a thin pale edge round the pair, so the
    halves read as one button.
  - **`KozmosStepper`** (GAP-457): `variant: .dots`, one dot a step and the current one long, for a tour; and
    `positionLabel`, what VoiceOver calls them, "Step 2 of 5" unless you say otherwise.

- **Lists and menus take more of what React's do.** Every option is new, and off until you pass it. What changes without
  one is in bold.
  - **`KozmosMenu`** (GAP-437): `KozmosMenuItem(disabled:)`, an item that is listed in the system's grey, said to be dimmed
    and cannot be chosen, in a menu and in a context menu; one with a submenu is drawn without its chevron and does not
    open, as the system has no disabled submenu. And `disabled` on the menu: its title is in the disabled grey and opens
    nothing.
  - **`.kozmosContextMenu`** (GAP-419): `disabled`, a menu that is off on its view: a long press and a secondary click open
    nothing, and the view keeps its own presses, its look and its state.
  - **`KozmosDialog`** (GAP-422): `footerLayout: .stacked`, its two buttons one over the other at every width, each as wide
    as the contents, the primary one on top and read first.
  - **`KozmosBottomSheet` and `.kozmosBottomSheet`** (GAP-409): `title`, drawn at the sheet's top beside the grip, a heading
    and the sheet's name to VoiceOver; `label`, the name alone, for contents that draw their own title; and
    `showsCloseButton`, the close in the sheet's corner, named by `closeLabel`. It closes a sheet that is not `dismissible`
    too. The contents start where the title ends, and the room round them is still yours.
  - **`KozmosSidebar`** (GAP-453): `collapsible`, with which its width moves as `variant` changes, in 0.15 s, and what
    stands beside it moves with its edge. Where Reduce Motion is on it changes at once, as it does without the option.
  - **`KozmosTable`** (GAP-458, GAP-601): `numeric` on `KozmosTableCell` and `KozmosTableHeaderCell`, for a number at its
    column's end in figures of one width, 32 before the next column's words, as on the web; `onSort`, `sortDirection` and `sortLabel` on the
    header cell, whose name becomes a button with an arrow, heard with the column's order; and, where rows can be
    selected, `rowSelectDisabled` and `selectAllDisabled`. **The first words are 16 after a row's checkbox, where they were
    40,** as on Compose, so the columns beside the boxes begin further left and share 24 more; and a box takes its press
    from the row's edge to those words.
  - **`KozmosTree`** (GAP-467): `expandedIds`, a binding, for an app that holds which rows are open: a press asks, and the
    tree draws the answer; `indent`, a level's step, 20 as it was; `renderMeta`, what you draw where a node's `meta`
    stands, a Tag say; `renderActions`, a row's own buttons at its end, each a stop for VoiceOver, with
    `actionsVisibility: .auto` to show them only on the row in use; and `KozmosTreeNode(icon:)`, a Kozmos icon in the
    folder's or the file's place.
  - **`KozmosToast`** (GAP-464): `live: .polite`, to be said after what VoiceOver is saying and not over it;
    `actionAltText`, what is said last of an action the reader may not reach in time; and `actionDisabled` and
    `closeDisabled`, its two buttons in the disabled grey, which take no press.
  - **`KozmosAccordion`** (GAP-403): several items open at once, when a trigger and its content are given a `Set<String>` as
    their `selection`; and `collapsible: false`, with which the one open item stays open until another is opened, and
    VoiceOver hears that it is dimmed and, from iOS 18, expanded.

- **Places and the map take more of what React's do.** Every option is new, and off until you pass it. What changes without
  one is in bold.
  - **`KozmosAdaptiveMapShell`** (GAP-404): `panelPresentation`, `.side` for a panel beside the map or `.bottom` for a sheet
    at any width, where the width class chose. `safeAreaInsets`, a strip along an edge that the map, the panel, the controls
    and the messages all keep out of, for an app's own banner; the device's safe areas are kept inside it. `usableRegions`,
    the parts of the shell either side of a hinge, which your app gives it: the map stands in one and the panel fills the
    other. `onLayoutChange`, told a `KozmosAdaptiveMapLayout` with the map's box, the panel's and how the panel stands: once
    as the shell is laid out and once for each change, each step of a sheet under a finger among them. And
    `panelHandleLabel`, `panelDetentLabel` and `panelHandleHint`, the grip's words to VoiceOver, which were in English
    whatever the reader's language.
  - **A `controls` column too tall for its room is not drawn in a shell with no attribution** (GAP-548), as in one with it. It
    ran past the 16 at the map's edge, and under what stands there. It keeps its state and comes back with the room. One
    that must show on a short map can hold a `ViewThatFits`.
  - **A menu in the shell's bottom corner opens clear of a side panel above it.** The panel was taken for 0 tall, so the menu
    could run up behind it.
  - **`KozmosMapOverlay`** (GAP-436): `collisionInsets`, room for what stands at the map's edges, the map engine's compass or
    its credits, added to the 16 at each physical edge.
  - **`KozmosCategoryField`** (GAP-412): `trailing: { }`, before `icon`, what ends the search row while a category is chosen, the
    assistant's button, in `KozmosSearchBar`'s own row: the field takes what is left, 8 before it.
  - **`KozmosPOICard`** (GAP-440): `onClick`, a press on the card that chooses its place, from its picture to its description
    and to its edges, with `selectionLabel` for its name; its actions and its close keep their own. And `badgesContent`, tags
    under the names, on as many rows as they take. The press is reported to analytics as the web's is: `poi_selected`.
  - **`KozmosPOIResultList`** (GAP-442): `header`, a notice inside the list, over its results. Groups among its rows, given as
    `KozmosPOIResultListEntry`s, with `showMoreLabel`, `hideLabel` and `onGroupExpandedChange`. And `scrollSelectedIntoView`,
    which brings the result of `selectedPoiId` into view by the least distance, once for each, and never under a finger.
  - **`KozmosUserLocationMarker`** (GAP-468): `offFloor`, for a visitor on another level than the one the map shows: a hollow dot
    in a ring of the marker's blue, with no halo, pulse or heading; and `offFloorLabel`, what VoiceOver calls it then, "User
    location, on another level" unless you say otherwise.
  - **For every app: the estimate under Go stands straight under its label,** as the web's does. It was 2 lower, and the label 1
    higher; Go is 56 tall as before.

- **Changed look: every text is the size it is on the web (decision 300, GAP-567).** Kozmos drew Apple's text styles, 15
  and 17 where the web and Figma have 14 and 16. A control's label, a field's words and a description are now 14 on a
  line of 20, running text is 16 on 24, a caption 12 on 16 and a panel's title 20 on 28; the headings are 36, 30, 24, 20,
  18 and 16. Weights are the web's too: a control's label is medium, a list row's name regular. Most parts are a few
  points taller or shorter for it. All of it still grows with the reader's text size, and `KozmosChip`,
  `KozmosSegmentedControl`, `KozmosCounter`, `KozmosMetaStrip`, `KozmosCategoryField` and `kozmosTooltip`, whose words
  never grew, now do. A number in a map pin stays as the pin's art has it.
  `KozmosTypography`'s fonts moved with the parts:

  | font                 | was | is  |
  | -------------------- | --- | --- |
  | `font(.largeTitle)`  | 34  | 36  |
  | `font(.title)`       | 28  | 30  |
  | `title2`             | 22  | 24  |
  | `headline`, semibold | 17  | 16  |
  | `body`               | 17  | 16  |
  | `subheadline`        | 15  | 14  |

  The rest are as they were. What to check in an app that uses Kozmos:
  - Text of your own in `.font(.body)` or `.font(.subheadline)` is now a point larger than the Kozmos text beside it. Use
    `KozmosText`, or `KozmosTypography.body` and `.subheadline`.
  - Text of your own that wraps in one of the six fonts above has its lines closer: 16.7 apart at 14, where they were 20.
    `KozmosText` sets the web's lines; on a `Text`, add `.lineSpacing`. `.leading(_:)` does nothing to these fonts.
  - In those six fonts a word too long for its line breaks with no hyphen, and at the accessibility text sizes they grow a
    little less than Kozmos's parts do. `KozmosText` hyphenates and grows as the parts do.
  - A frame of a fixed height round a Kozmos part, and a snapshot of a screen, may need a new number.

- **Changed look: what is disabled is one grey, and never faded (decision 301).** A disabled part was drawn at half
  strength, or at 0.4 or 0.6, and a button in one at half again, so white words on a blue fill went to 1.7:1 and a field's
  grey read as white. Every part now takes the web's greys: the disabled fill, `KozmosColors.semanticsDisabledFill`, under
  words and marks in `semanticsDisabledForeground`, with a pale edge. Nothing disabled is blue.

  | part                                                               | disabled, it was       | is                                                                |
  | ------------------------------------------------------------------ | ---------------------- | ----------------------------------------------------------------- |
  | a field, and a text area                                           | grey or at half        | the grey fill, grey words, its own edge and its label at full ink |
  | `KozmosCheckbox`, `KozmosRadioGroupItem`, `KozmosSwitch`           | a grey fill, on or off | no fill while off, the grey fill while on, a pale edge            |
  | `KozmosChip`, `KozmosCategoryTile`, `KozmosRouteOptionCard`, a pin | at half                | the grey fill, selected or not                                    |
  | `KozmosSegmentedControl`                                           | at half                | grey words, the chosen one on a step darker                       |
  | `KozmosToggleButton`, a toast's action, the page buttons           | at half                | grey fill or pale edge, grey words                                |
  | a closed level, an unavailable result, a tree's row                | at 0.4, 0.6 and half   | grey words                                                        |
  | `KozmosCalendar`, `KozmosListbox`                                  | at half                | grey words, the chosen one on the grey fill                       |
  | `KozmosSlider`                                                     | blue, fainter          | a grey range                                                      |

  A picture in a disabled part has no grey of its own and is still dimmed: a result's logo, a radio card's media and what
  you draw in a featured pin. What to check in an app that uses Kozmos:
  - `.disabled(true)` round a Kozmos part draws it as its own `disabled:` does. An `.opacity` of your own on a disabled
    part now fades the grey: take it off.
  - SwiftUI's `.plain` button style still draws a disabled label at half. A Kozmos part you put inside a plain button of
    your own is faded by that button.

- **`KozmosCalendar`'s month arrows say which one works.** A working arrow is in full ink, where it was muted, and one at the
  first or the last month, or in a disabled calendar, is the disabled grey. Under a pointer or a press an arrow stands on
  the hover fill, as a day does.
- **Changed look: a read-only field is grey, with its words in full ink (decision 310).** It looked as one to type in.
  Every field with a `readOnly` is filled with background 100 and keeps its own edge, `KozmosTextarea` too; a read-only
  `KozmosSearchBar` stays white. Its words are still selectable, and VoiceOver still says "Read only".
- **A star to choose is a target of 44 (decision 311).** `KozmosRating` with a binding stands its 24 stars 44 apart with no
  gap between two, so five are 220 wide, where they were 136. A read-only rating is as it was.
- **Chips stand inside their field.** `KozmosChipInput` and `KozmosMultiSelect` drew what was chosen in a row above the
  field; it now wraps inside it and the words are typed after the last chip, so the field grows with its rows. A screen
  that kept room above one has it below.
- **An open list has room round it.** The lists of `KozmosListbox`, `KozmosCombobox`, `KozmosMultiSelect` and
  `KozmosTimePicker` are 12 inside their edge, where they were 4, with rows of a corner of 4 under the overlay shadow.
- **`KozmosColorPicker`'s ready colours are rounded squares (decision 318),** 32 with corners of 8, as the field's own
  swatch is 24 with corners of 6, in targets of 44. A row runs from one edge of the panel's contents to the other. The
  chosen one has a ring of 40 in the theme's colour, and VoiceOver hears which one is chosen. Its two sliders' names are
  in full ink, and VoiceOver names each slider by them.
- **A slider's label stands 6 over its thumb,** as a field's stands over the field; it stood 10 over it, and 8 in
  `KozmosColorPicker`. `KozmosSlider` is laid out as tall as its thumb, 24 on iOS 26 where it was 31, and its message and
  its ring in error follow the thumb. It takes a touch where it did.
- **`KozmosChip`'s words start where the web's do:** 12, 16 or 20 inside its edge by size, and 6 after an icon. Its edge at
  rest is the pale one, and the brand's words are a step darker, theme 700.
- **Changed look: a `KozmosChipGroup` wraps.** Chips that do not fit go on to a new row, where the group scrolled sideways,
  so a screen with many chips is taller. The rows are 16 apart, so each chip keeps its whole target. For
  one row that scrolls, put the group in a horizontal `ScrollView` of your own, and take off a height you gave it.
- **`KozmosToggleButton` is 44 tall at every size,** as a button is; it was 36 to 67 by size. Its words are 12, 16 or 24 inside
  its edge, its outline's edge is the pale one, and long words wrap in the middle.
  An outline toggle that is on is the theme fill with white words, as the default one is; it was grey.
- **`KozmosSplitButton` is one button with a line.** Its halves meet at a line 1 wide in the words' colour, where 2 of the
  page showed between them.
- **A `KozmosLink` is underlined,** in both variants, so colour alone does not mark it. The words round it stay as they are.
- **`KozmosBadge` and `KozmosCounter`:** a ghost badge's words are in full ink, a link badge's in theme 600 with no line under
  them, an outline badge's stand 1 further in, and the counter on a secondary badge is white, where it was the badge's grey.
- **`KozmosAvatar`'s initials** are 14, medium, in full ink on a pale grey; they were 16, white on a darker one. At `.sm` they are 12, regular.
- **`KozmosProgress` with a value is drawn as the bar that waits is:** 8 tall with round ends on a pale grey track, where it
  was the system's 4. VoiceOver names it "Progress", or your `accessibilityName`, where it said the percentage alone.
- **`KozmosSkeleton`'s light is its token's,** quieter in dark, and passes from left to right in every language, as on the web.
- **`KozmosCardHeader`'s description is 6 under its title,** where it was 8.
- **Changed look: a `KozmosIconButton` is a rounded square (decision 302),** its corner a button's 16, in every variant and at
  every size, where it was a circle. So are the icon buttons in the parts: a close, a back, the gallery's arrows, the
  cropper's zoom and an upload's remove. The assistant's send stays round, beside its round field.
- **An outline `KozmosButton` and `KozmosIconButton` are filled with the page's colour,** disabled too. They were clear, so on a
  grey card, on glass or over a map they took its colour; on a plain page nothing changes.
- **Every corner is smooth.** `KozmosPOIResultCard` and `KozmosPOIResultGroup`, `KozmosDrawer`,
  `KozmosPOIDetailPanel`, the map shell's panel and a day's focus ring drew a plain arc; they curve as the parts beside them.
- **Changed look: notices, questions, pages, steps and events look as the web's do.** No API changes; some are shorter.

  | part               | was                                                                       | is                                                                                                       |
  | ------------------ | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
  | `KozmosAlert`      | a title of 16, an icon of 24 set 12 from it, a dark edge on the default   | a title of 14 on a line of 20, an icon of 16 on that line's middle, 8 from it, the pale edge             |
  | `KozmosAccordion`  | titles of 16, answers in full ink                                         | titles of 14, medium, rows of 52, answers and chevrons in the muted grey                                 |
  | `KozmosPagination` | at the start of its room, the current page on pale blue                   | in the middle of its room, words in full ink, the current page on the page's own colour with a blue edge |
  | `KozmosStepper`    | a line of 1 with square ends, long labels broken in two                   | a line of 2 with round ends, 8 clear of the circles; a label takes its width before the lines do         |
  | `KozmosTimeline`   | 16 of padding round it, a dot of 12 in a pale disc, titles of 18, text 16 | no padding, a dot of 10 on the first line's middle, words 36 in, titles of 16 and text of 14             |

  What to check in an app that uses Kozmos: a `KozmosPagination` now takes the width it is given; for one as wide as its
  pages, add `.fixedSize(horizontal: true, vertical: false)`. A `KozmosTimeline` starts where what is above it starts: add
  `.padding()` where you counted on its own. An answer's words that name no colour are grey.

- **`KozmosToast` stands 16 over the safe area, and two are never one on the other.** It stood 48 over the screen's own edge,
  14 over the home indicator, so on a phone without one it is lower now. It is 16 over a tab bar or the keyboard, where it
  could lie over them. Toasts that show together stand 8 apart, the newest the lowest; the older ones lay under it.
- **`KozmosDialog`'s two actions are 8 apart,** where they were 12, and stack at the end, the main one on top, when their words do
  not fit one row. They were squeezed into it, each on several lines.
- **`KozmosDialog`'s description runs from edge to edge,** under its close, as on the web; it stopped 12 before the close and
  broke a line early.
- **`KozmosDialog`'s main action is the ordinary Button,** 16 at its label's sides, as the other one and as the web's; it was the
  large one, with 32.
- **A fixed `KozmosDrawer` has a line only where it faces the page.** It had one along the screen's edges too, and its contents and
  its close are 1 nearer those edges now: 16 and 8 from them. An inline one is outlined all round, as before.
- **New: `KozmosTable` names its columns.** `header:`, last, is a `KozmosTableRow` of the new `KozmosTableHeaderCell`s, 48 tall in
  12, medium, muted. In a table that selects, the select-all box is in it and its words are heard, not drawn; VoiceOver
  hears each name as a heading. Without a header a table is as it was.
- **New: `KozmosList(scrolls: false)`,** for a page that scrolls: as tall as its rows, in the web's frame, with a line between
  two. A row there is at least 48 tall and 16 in. `KozmosList { }` is still the system's list.
- **`KozmosBreadcrumb` wraps.** A long trail ran off the side, the page the reader is on with it; it goes on to a new row, so the
  part is taller there. A word and its chevron are 8 apart, where they were 4.
- **`KozmosBottomNavigation` is 64 tall,** where it was 72, and 72 with `inset`, where it was 76. Its tiles share its width, 4 apart, where the
  chosen one was 64 wide, and its icons are 20, as the web's and Figma's, where they were 24. A screen that kept 72 for it has 8 more.
- **A `KozmosTabsTrigger`'s icon is 20 whatever size it was given;** one of 16 stood small in its room.
- **A `KozmosTabsList` that fits never cuts a tab's words.** A long one takes the width it needs and the others share the rest; it
  was cut with an ellipsis while the short one beside it stood wide.
- **A `KozmosListItem`'s title addon goes under a title it does not fit beside,** where both were squeezed, and its third line is 4
  under the second, where it was 2.
- **A `KozmosDescriptionListItem`'s action is on its value's line,** where it was between the label and the value, and makes the item
  no taller. In a row the items are 24 apart, where they were 16.
- **`KozmosTree`'s folders are grey, as its files are,** where they were blue, and a row with a note under its name is 52 tall, where
  it was 54, or 48 when compact: the note stands 4 under the name (GAP-505), as on the web.
- **An icon name Kozmos does not know is logged,** once, in a debug build. It still draws nothing.
- **Fixed: a double tap on a busy app opens the place (GAP-569).** With `onOpen`, `KozmosPOIResultCard`, a group's branch
  and `KozmosLocationPin` time two taps by the touches. An app that took a second over the first tap read the second as a
  new one, and selected the place twice. While one of these is on screen its window has a gesture recogniser of Kozmos's,
  which recognises nothing and delays nothing.
- **Fixed: `KozmosAIMessageList` ends 16 under its last turn,** where it was 24.
- **`KozmosRouteOptionCard`'s corner is 20,** the container's, where it was 24.
- **A checkbox, a radio, its card and its tile, and a text area are filled with the page's colour at rest.** They were
  clear, and took the colour of what they stood on.

- **A direction symbol has no circle behind it (decision 315).** `KozmosRouteSummary`'s estimate and `KozmosDirectionStep`
  drew a tinted circle of 40 behind it; the symbol now stands on the card, 24 in the middle of a box of 32, in the theme's
  colour, 12 before the words.
  - `transportModeIcon` is drawn at 24: pass `KozmosIcon("bus", size: .lg)`. A `KozmosIcon` of another size, passed by itself, is
    drawn at 24 all the same, and one with no colour of its own in the theme's, where it was black. A view of your own,
    and an icon with a modifier or a condition round it, is centred at the size it has, and no longer cut to a circle:
    give it 24. One that fills its room fills 24, where it filled 40.
  - A step is 12 inside its edge, as the web's, where it was 16: 66 tall, with a distance or without, where it was 74 and 72. The estimate's height is the same.

- **Words that were cut at the accessibility text sizes wrap.** A list's options, a select's value, a navigation item, the
  bottom bar's labels, a client app banner's description and a place card's lines were held to one line, or two, at every
  text size, and ended in an ellipsis. `KozmosDateRangePicker`'s two dates stand one over the other there.
- **`KozmosToast` looks as the web's does (decision 306).** It is 16 from the screen's sides, where it was 24, and 24 above
  and below its words, where it was 16. Its action is the small outlined button, in the ink's words with a pale edge, where
  it was blue words; its target is still 44 tall. Neither the action nor the close makes a short toast taller. At the
  accessibility text sizes the action is under the words, where beside them it was broken in two.
- **`KozmosRouteOptionCard`'s name is at its top and its time and distance at its foot,** as the web's; the two stood
  together in the middle.
- **A button in a card's corner follows the corner (decision 313).** It is 8 inside the card's edge from the top and from
  the side, a card with one has the panel's corner, 24, its contents are 16 inside its edge, and its title is level with
  the button, all as on the web. No API changes; a card is a few points shorter or taller, and its contents move:

  | part                                        | corner was | button was, top and side | contents were |
  | ------------------------------------------- | ---------- | ------------------------ | ------------- |
  | `KozmosPOIDetailPanel`, `.inline`, `.panel` | 16         | 15, 15                   | 15 in         |
  | `KozmosRouteSetupPanel`, `.standalone`      | 24         | 15, 15, a circle         | 15 in         |
  | `KozmosWayfindingCard`                      | 20         | 15, 15                   | 15 in         |
  | `KozmosRouteSummary`, with a destination    | 24         | 17, 15                   | 15 in         |
  | `KozmosSaveLocationCard`                    | 24         | 25, 23                   | 23 in         |
  | `KozmosDialog`                              | 20         | 23, 23                   | 23 in         |
  | `KozmosDrawer`                              | 20         | 13, 23                   | 23 in         |
  | `KozmosTourStep`                            | 16         | 1, 1                     | 15 in         |

  A route setup's close is a rounded square there, and so is the ground of a dialog's close over a picture. Content of your
  own in a dialog or a drawer has 14 more points across. In the map shell's panel, see decision 316 below.

- **`KozmosRouteSummary`'s estimate draws End only when it is asked to (decision 314).** `onEndRoute` is optional, and with
  none there is no End. With one, End is a rounded square of 48 in the middle of the card's height, 8 from the top, the
  foot and the side, and the card is 66 tall, where it was 82. Calls that pass `onEndRoute` compile and draw End as they did.
  One thing to look for: a trailing closure with nothing in it, `KozmosRouteSummary(etaText:distanceText:) {}`, is now an
  empty icon slot and draws no End. One that does something is still End's.
- **Changed look: a place's buttons are black, and Go is the one blue one (decision 303).** Favourite, Save, the close,
  Share, Book, Call and an action of your own in `KozmosPOIDetailPanel`, a result's and a `KozmosPOICard`'s actions, the
  gallery's arrows, a route setup's close and `KozmosSaveLocationCard`'s "Remove Location" have black words and icons in a
  pale edge on the page's own colour. A result's and a quick card's were grey in a dark edge, a place card's not quite
  black, and the arrows, "Remove Location" and a route setup's close blue; that close's X is 20 now, as a place's, where it
  was 24. End stays red. A `KozmosButton` you put in `KozmosPOICard`'s `actions` takes it where it is a neutral `.outline`;
  your neutral buttons anywhere else do not.
- **Changed look: a place's name on the map is words with a thin outline (decision 305),** as the map writes its own: 12,
  medium, in the theme's ink, over an outline 1 wide of the ground's colour at 80 %. `KozmosLocationPin`'s name was semibold
  with none, and could not be read over a dark map by day or a pale one by night.
- **Changed look: at the top of the map shell's panel a part's button stands in the panel's corner (decision 316).**
  `KozmosPOIDetailPanel` with `presentation: .sheet`, `KozmosRouteSetupPanel` and `KozmosRouteSummary` have it 8 from the
  panel's top and 8 from its side, in a sheet and in a side panel, and their words start 16 down. The sheet's grip is drawn
  over the part. The button was 16 from both, or 20 and 16 on a narrow place card, and a place's sheet is 12 shorter for it.
  Anything else at the panel's top keeps its room under the grip.
  A sheet too narrow for the buttons and the grip has them under the grip, 20 down and 16 in, with the name level with
  them: three buttons under 352 wide, a phone of 320, two under 252 and one under 152. What to check in an app that uses Kozmos:
  - A route part of your own screen that scrolls: put it in `KozmosPanelScrollView`. A plain `ScrollView` cuts the top 8 of
    its button.
  - The room at its sides: the button counts on the 16 you give a route part in the panel. With none it runs out of the panel.
  - A row of your own over the part, a search field or a banner: set `.environment(\.kozmosPanelInsetTop, 0)` and
    `.environment(\.kozmosPanelClearanceTop, 0)` on the part, and it keeps to its own 16. `panelHeader` does so by itself.

- **At the accessibility text sizes a place's quick buttons keep their 44,** their icons growing to 28 inside them; Favourite and
  Save grew past the close beside them, and their icons to the buttons' edges. A route summary's End, whose word does grow,
  is level with the destination there.
- **The sheet's grip takes a press on 44 points (GAP-543),** where it took it in its 16-tall row: from 24 over the sheet,
  on the map, to 4 under the row. A button beside it keeps every point of its own, and so does a credit's link that stands there.
- **Fixed: the camera is told the height of a sheet fitted to its content once.** `onCollisionInsetsChange` first gave half the
  map's height, then nearly all of it, and then the sheet's, each time a place opened, so a camera that follows it started
  two moves too many. What was drawn was right.
- **`KozmosFloorSelectorVariant.compactStepper` is deprecated (decision 304).** Use `.collapsible`, which reaches any level in two
  presses and shows which levels there are. The stepper draws as it did and will be removed in a later release; until then
  Xcode warns where you name it. `previousFloorLabel` and `nextFloorLabel` are its words and go with it.
- **A level list's levels are 4 apart,** as far as they are from its edge, where they were 8, so a list is shorter: 5 levels
  are 246 tall, where they were 260. A level's number of results is 2 in from its corner, where it touched it.
- **A brand of words in `KozmosMapInfoPanel` and `KozmosMapInfo` is as tall as its words,** where it always took 48 and put the
  title 24 lower. A picture still fits 160 by 48. The first question is 8 under its heading (16), the last lines are 12 apart
  (8), and at least 48 is over them (64).
- **New: `KozmosSaveLocationCard`'s words are yours (GAP-540):** `saveLabel`, `removeLabel`, `routeLabel` and `editNoteLabel`, the last
  what VoiceOver says of the note's button. They are the English words until you pass your own.
- **A category of one says "1 place" (GAP-539),** where it said "1 places". A `countLabel` of your own is unchanged.
- **A place's opening hours look as the web's do.** Their heading, "Opening hours", is over the box, which opens with Kozmos's own
  chevron; the week's rows stand inside it. Hours with no rows are the venue's words alone, with no box to open.
- **A map's credits are 11 on a line of 14,** where they were 10 on 12, and in the panel's ink where they are on a panel.
- **Smaller changes, each to the web's measure:**

  | part                     | was                                                        | is                                                                    |
  | ------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------- |
  | `KozmosCategoryTile`     | an edge of 2 while chosen, its count to the right always   | an edge of 1 in a pale ring, its count at the end                     |
  | `KozmosMapControlsGroup` | a control with words centred over the others               | every control ends at the group's end                                 |
  | `KozmosMapOverlay`       | 48 from the bottom                                         | 16, inside the safe area, on every side                               |
  | `KozmosMapView`          | background 200 in a darker edge                            | background 100 in the pale edge                                       |
  | `KozmosMapInfoPanel`     | its close 24 from the side, headings in full ink           | its close 16 from the top and the side, muted headings                |
  | `KozmosPOICard`          | category medium, 4 under the name, description in full ink | regular, 2 under it, a muted description, buttons 12 under it, not 20 |
  | a result's actions       | 8 over and under                                           | 12 over and under                                                     |
  | `KozmosPOIResultList`    | its empty box's corner 24                                  | 20, the container's                                                   |
  | a restriction, a logo    | no edge                                                    | the pale edge                                                         |

  A `Text` of your own in `KozmosPOICard`'s `description` that names no colour is muted now. A `KozmosMapOverlay` at the
  bottom that stood over a tab bar of your own by its 48 needs its own room.

- **New: `KozmosIcon` takes `color: .warning` (GAP-531),** the ink `KozmosAlert`'s and `KozmosDialog`'s warnings are in, light
  and dark. A `switch` of your own over every `KozmosIconColor` has one more case to write.
- **New: `KozmosDialog` says what it is about (GAP-531).** `tone:` is `.warning`, for what may be lost, `.critical`, for what
  cannot be undone, `.success` or `.info`: the status's mark stands before the title and a tint of its colour fades out
  behind it, in the title's area alone. VoiceOver hears "Warning", "Critical", "Success" or "Information" before the title;
  give the word in your language with `toneLabel:`. Under `.media` there is no tint. A dialog with no `tone` is as it was.
- **New: `KozmosDialog`'s first button can be red.** `primaryActionVariant: .destructive` is for what cannot be undone, such as
  Delete, as the web's destructive Button is. It is the brand's button until you say, whatever the `tone`.
- **New: `KozmosRating` for a line of small controls (GAP-507).** `size: .sm` draws a star or a thumb at 16, a thumb's disc at
  28, each still 44 to press, and `thumbsUpFirst: true` draws thumbs up before thumbs down. The values keep their meaning, 1
  down and 2 up.
- **Changed look: thumbs only to read are as tall as their discs.** `KozmosRating(variant: .thumbs, readOnly: true)` is 40 tall and
  its discs stand 4 apart, as the web's; it was 44 tall and they stood 8 apart. Thumbs to choose keep their targets of 44.
- **New: a `KozmosTree` row that opens but cannot be checked (GAP-533).** `isCheckDisabled: true` on a `KozmosTreeNode` turns
  off its check alone, in a checkable tree: a client that already has a role, whose sites can still be chosen. Its box is
  grey with the check you gave it, a tap opens the row, and no parent counts it. Say why in its `meta`. `isDisabled` closes
  the whole row, as before.
- **A checkable `KozmosTree`'s box that is off has no fill,** so on an open row it shows the row's surface, as the web's does. It was
  the page's colour there, a white square on the grey.
- **New: `KozmosTable(density: .compact)` (GAP-503)** pads a cell by 8 above and below its words, not 16, so a row of one line is
  36, not 52. The row of the columns' names, and a row with a checkbox, are 44.
- **New: a badge on a rail item's icon (GAP-504).** `KozmosNavigationItem(placement: .rail, badgeVariant: .count)` draws its
  `badge` on the icon's corner, "3" or "99+", and never covers the icon; `.dot` draws a dot, for the words you give in
  `badge`. VoiceOver hears both after the label, "Alerts, 12". The default is as it was: a rail draws no badge.
- **Changed look: routes, guidance and the assistant look as the web's do.** Your calls compile as they are. What moves most:
  - **`KozmosRouteLocationField` has its buttons in its label's row.** Clear, Cancel and a chosen place's Clear are words at the
    end of the label's line, where Clear was an outlined button as wide as the field, under it, and Cancel another under that.
    The field does not move when they come: the row stays as tall as the label, and each takes a press in 44 by 44, from 16
    over the row to the field's edge (decision 321). Where the label and the buttons do not fit on one line the buttons
    are under the label. The label is muted, where it was black.
  - **While someone types, its button says "Clear search"** (decision 322), as the web's; it said "Clear location", which is still a
    chosen place's. **New:** `clearSearchLabel`, after `clearLabel`. An app that passes its own `clearLabel` passes this one too,
    or shows English while typing. `KozmosRouteSummary`'s Start says "Start navigation", where it was "Start Navigation": a UI
    test that finds it by name needs the new one.
  - **Three buttons are black in the pale edge,** as a place's close is (decision 319): the close of `KozmosAICompanionPanel` and of
    `KozmosWayfindingCard`, which had no edge and a smaller mark, and `KozmosRoutePreviewPanel`'s Back, which was blue.
  - **`KozmosRoutingInputGroup`'s marks stand level with their fields** at every text size, with a line 8 clear of the two it joins
    (decision 320). They ran down from the card's top, so the pin was 14 under the middle of its field, and with a stop more. A
    card with stops is as tall as its fields: 10 shorter with one stop.
  - **A press anywhere in `KozmosCombobox`'s field opens it,** with the keyboard: on its words, over them and under them. One
    on the words gave the keyboard and no list in the page, and the rest nothing.
  - **The commands in an open list are rows,** as its options are, 44 tall, the first under a line; they were ghost buttons with
    their words in the middle. It is so in `KozmosListbox`, `KozmosCombobox` and `KozmosRouteLocationField`.
    **New:** `KozmosPickerAction(id:label:disabled:iconName:action:)` takes the name of an icon to draw before the words.
  - **`KozmosRoutePreviewPanel`'s buttons are under its content,** where they stood at the foot of a taller panel. A sheet fitted
    to its content, and a side panel, are as tall as the preview, where it filled them. Its options are 224 wide, or 78 %
    of the room where that is less, and as tall as each other; they were 208, each as tall as its own words.
  - **`KozmosWayfindingCard`'s swap is a rounded square,** raised, where it was a circle, and its title is 8 over the fields, where
    it was 16.
  - **`KozmosAISearchButton` turned off is grey and still.** Its rainbow kept turning.
  - **Fixed: a `KozmosFeedbackCard` title that wraps is centred,** as the words under it; its lines started at the side.

  | part                               | was                                                          | is                                                        |
  | ---------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------- |
  | `KozmosRouteSummary`'s Start       | 16, semibold                                                 | an ordinary button, 14, medium                            |
  | `KozmosRouteSummary`, its lines    | 2 apart under the destination                                | the text's own lines, with no space                       |
  | `KozmosRouteProgressRail`          | bar, ends and stops background 300, a stop's symbol 14       | background 100 in the pale edge, 16 and black             |
  | `KozmosItinerary`                  | a step's symbol 14                                           | 16                                                        |
  | `KozmosDirectionStep`              | a corner of 12 in a darker edge                              | 20, the container's, in the pale edge                     |
  | `KozmosRoutePreviewPanel`'s status | a corner of 24, 16, black                                    | 20, 14, muted                                             |
  | `KozmosArrivalPanel`, its lines    | 2 apart                                                      | the text's own lines, with no space                       |
  | `KozmosFeedbackCard`               | 4 under its title, 16 between the rest, thanks 148 or taller | 6; 32 over and under the stars; 12 under the comment; 190 |
  | its comment's first line           | 8 under the box's top                                        | 10.5 under it                                             |
  | `KozmosAIMessage`, one line        | 44 tall                                                      | 46, its words 16 and 12 inside its line                   |
  | `KozmosAIInputBar`                 | 68 tall; off, its own greys                                  | 69; off, the one grey (decision 301)                      |

  A card with a line has its contents 16 inside the line, not 16 inside its frame, so they are 1 further in: a card of any of these
  parts is up to 2 taller. A frame of a fixed height round one, and a snapshot of a screen, may need a new number.

- **A close stands on its title's first line.** `KozmosDialog`'s and `KozmosDrawer`'s cross was 10 below it and
  `KozmosMapInfoPanel`'s 8; they, and `KozmosTourStep`'s, are level with it at every text size. At the largest text sizes a
  side drawer's title and description are whole, where they were cut over an empty panel.
- **`KozmosListItem`'s leading mark is level with its title** beside a tag, a button or anything taller than the title in
  `.titleAddon`; it was 2 above it beside a tag and 12 beside a button.
- **`KozmosChip` with an empty icon slot keeps no room for an icon.** `KozmosChip(text: "Cafes") {}` gives its closure to
  `icon:`, not to `action:`, and its words stood off the middle.
- **`KozmosTourStep`'s four actions fit on one line on a phone.** 8 is the least between Don't show again and Back, as on
  the web, where it was 16.
- **A card's shadow is the card's alone, and as soft as React's (GAP-544).** `kozmosElevation(_:)` cast one from each thing
  drawn, so words, fields and buttons smudged the card under them in every part that lifts itself; it now falls from the
  view's outline, as a CSS box-shadow does. And the raised, floating and overlay roles spread twice as far as the
  token's blur: `KozmosShadows`' three radii are 2, 4 and 8, where they were 4, 8 and 16, since SwiftUI draws a radius as
  a blur twice its size. An app that reads `radius` for a shadow of its own sees the smaller number. The map
  shell's side panel and sheet and `KozmosFloatingActionButton`, which wrote shadows of their own, cast the overlay
  role, as React's do: the button's was SwiftUI's default black, a third of full strength.
- **A part's edge is drawn inside its frame, as a CSS border is.** `.stroke` centres a line on the outline, so half of
  every 1 pt edge fell outside: a field, a card or a list stood half a point out of its frame on each side, and where the
  part clipped itself (Checkbox, ToggleButton, the tree's box) the line was half as thick. 56 lines in 43 parts are now
  inside, whole: Radio's ring is 20, not 21, Switch's track 44 by 24, not 46 by 26, and Rating's chosen thumb 40, not 42.
  Every part's own size is as it was. Focus rings stay outside the part.
- **An outline button's edge is its words' colour (GAP-561), as React's.** `KozmosButton` and `KozmosIconButton` at
  `.outline` drew blue words in a grey ring, foreground/300; the edge is now the themed secondary ink the words are. The
  parts that hold one follow: FileUpload's button, SaveLocationCard's, the route form's. A disabled one's edge, and an
  emotion's, are as they were.
- **A rule is 1 pt of the subtle border, as the web's is.** `KozmosSeparator` drew SwiftUI's `Divider` with
  the colour laid over it, a third of a point thick and in dark all but gone, and so did the rules in
  `KozmosAccordion`, `KozmosTable`, `KozmosPOIResultCard`, `KozmosPOIResultGroup`, the place's summary,
  `KozmosBrowseCategoriesPanel` and `KozmosRoutePreviewPanel`. Each is two thirds of a point taller for every
  rule it holds. The lines of `KozmosNavbar`, `KozmosBottomNavigation` and `KozmosTable` are in the subtle
  border too; they were a step darker.
- **A card's main button fills its row.** `KozmosFeedbackCard`'s Submit Feedback, `KozmosRoutePreviewPanel`'s
  Start and `KozmosRouteSummary`'s Start Navigation were as wide as their words, centred in a row that took no
  tap beside them.
- **A row's words are level with what stands beside them.** `KozmosListItem` kept them at the top of the row, so
  a one-line `KozmosSettingsRow`'s name was 13 above the centre of its switch. They are centred on a taller
  control or mark; words taller than the mark keep it on the title's line, as before. A disabled setting's
  name is in the muted grey.
- **`KozmosSplitButton` is `KozmosButton`'s size.** Its halves were 53 and 48 tall with 17-point words; both are
  44 at the default text size, the words `KozmosButton`'s, and as tall as each other at any size.
- **`KozmosBadge` is a pill.** Its corner is the control's 16, as the web's is; it was 4.
- **`KozmosProgressTrack` stays in its room.** The line's round ends ran half its thickness past each end, and
  showed grey before the fill's start.
- **A wrapped `KozmosButton` label is centred**, and a `KozmosAvatar` photo that is not square is cropped to the
  circle, where it was squashed into it.
- **`KozmosRadioGroup(disabled:)` disables its options.** Only its reset heard it: every option was drawn as
  usable and took a tap. Options, and cards, are 8 apart, as the web's are; they were 12.
- **Form parts line up with their neighbours.** A `KozmosTextarea`'s words start 12 in, under an Input's; a
  selected `KozmosListbox` row's tick is on the row's middle beside a description too; the "No results" box of
  `KozmosCombobox` and `KozmosMultiSelect` and `KozmosColorPicker`'s panel have the subtle border, as the list
  they stand in for has; and `KozmosDateRangePicker` draws only the field pressed as open.
- **A tour's card points at a target near the top of a phone.** `kozmosTourStep` took the safe area off a region
  that already excludes it, so a target under the clock's bar lost its card to the middle of the screen with no
  arrow, and a card with no target sat 14 low.
- **A drawer keeps clear of the clock and reaches the screen's edge.** A side `KozmosDrawer`'s title was drawn
  under the clock and the island. One from the top or the foot is as tall as what it holds, up to 80 % of the
  room, where it was always 360 tall, and its surface runs to the screen's edge, where it floated.
- **`KozmosDialog` is 16 from the window's sides at every size**, as the web's is; the default was 32.
- **A `kozmosBottomSheet` is one surface.** Kozmos's background was a band behind its content, across the
  system's grey sheet. What it holds is at its top, and offered its whole width, as in React's: short content stood in
  the middle.
- **`KozmosAccordion`'s open answer belongs to its title.** It is level with the title and full width, in
  `KozmosTypography.subheadline` unless the content sets its own font, 16 over the rule; it was inset 16 and
  centred when short. The rule is under the whole `KozmosAccordionItem`, not between a title and its answer.
- **`KozmosAlert` fills the width it is given**, as the web's does. For one as wide as its words, add
  `.fixedSize(horizontal: true, vertical: false)`.
- **`KozmosNavbar` with no navigation keeps its actions and account at the bar's end**; they sat by the logo.
- **`KozmosStepper`'s circles are level**, whatever their labels take, with the line through their middles;
  **`KozmosTree`'s leaves** keep the chevron's room, and a note beside a name is at the row's end; and
  **`KozmosEmptyState`'s words** grow with the reader's text size.
- **A place opened in a fitted sheet no longer covers the map.** With `KozmosAdaptiveMapShell` at `.content`, a
  scrolling part such as `KozmosPOIDetailPanel` took the large sheet's height whatever it held. Content shorter
  than a sheet at any other detent is at its top; it stood in the middle.
- **`KozmosPOIResultCard` draws what the web's does:** the unit before the level (`unitLabel`), and the place's
  restriction and services as pills, all said with the row. Neither was read.
- **A summary fact's icon comes from its `kind`,** new and optional on `KozmosPOIDetailSummary` and read from the
  contract's JSON: a star, the access mark, a feather, a clock. A product's own `systemImage` still wins. **A fact
  whose `iconUrl` is not HTTPS crashed the panel;** it draws its words.
- **`KozmosPOICard` fills the width it is given,** with the subtle edge and a container's corner, where it was 300
  wide with no edge. For the old width, add `.frame(width: 300)`.
- **`KozmosMapControlsGroup` draws the zoom buttons it has a handler for,** and none without; they were always
  drawn, and did nothing.
- **`KozmosFloorSelector`'s lists** have the subtle edge, which is what shows of the box in the dark, 4 of padding
  and levels 44 square, up from 40 round. The stepper is unchanged.
- **`KozmosPOIResultList` starts with its first result,** not 12 under a count nobody sees, and its empty box is as
  tall as its message: a `KozmosEmptyState` in it is compact and brings its own padding.
- **`KozmosSaveLocationCard`'s two buttons** keep their words on one line and share the row, or stack where they
  cannot. **`KozmosMapInfoPanel`'s links** are in the theme's colour and side by side, and its answers are muted
  and wrap. A `KozmosCategoryField`'s icon fills its 28, a language placeholder is muted, and a linked credit in
  `KozmosMapAttribution` is medium.
- **`KozmosAISearchButton` under `.disabled(true)`** is the disabled fill with the disabled foreground's sparkle, its
  ring round it, as the web's is; each layer was drawn at half, and the rainbow filled the disc.
- **`KozmosRouteOptionCard` is 96 tall,** where it was 120; `KozmosWayfindingCard` has the subtle edge, which is what
  shows of it in the dark; a notice in `KozmosRoutePreviewPanel` is 8 above and below its words, not 12; and the
  arrow in `KozmosRouteProgressRail`'s disc is 16.
- **`KozmosPOIDetailPanel` ends at its last row** in its `panel` and `inline` presentations, up to the room it is given,
  and scrolls past that, as the web's does; it was as tall as the room, empty under its rows. In a taller frame of your
  own the card is now in the middle: align that frame to `.top`. `sheet` is as it was.
- **A link under text starts where the text starts.** `KozmosPOIDetailPanel`'s Read more is the link blue in a button's
  words, where it was black, small and regular, and did not look like one; `KozmosTourStep`'s dismiss is level with the
  card's words, where it stood 12 in. Both keep a target of 44 by 44.
- **`KozmosAdaptiveMapShell`'s panel hides what is past its edge,** beside the map and as a sheet, as the web's does:
  content taller than the panel and in no `KozmosPanelScrollView` was drawn over the map, and took its taps. A
  `kozmosTooltip` that opens past the panel's edge is cut there too, as it was on glass.
- **Every icon Kozmos draws is Kozmos's own (decision 299, GAP-552), as React's.** The parts and `KozmosIcon` drew SF
  Symbols. Each now draws the outline React draws in the same place, from the same path and at React's size: 16 beside
  words, in a field and in a row, 20 in a gallery's and a route preview's buttons, 24 on a map control, a floating
  action button, an alert and a star. The location control draws React's mark for each mode. Marks that grew with the
  text size still do. Bold Text does not thicken them, as it thickened the symbols. The chevrons and arrows that mean
  back or on turn round right to left, as they did. What the system draws is still the system's: a menu's and a picker's
  ticks and the opening hours' chevron.
- **An `iconName:` is a Kozmos icon's name first:** `home-line`, in `KozmosIconButton`, `KozmosFloatingActionButton`,
  `KozmosToggleButton` and `KozmosBottomNavigation`'s items. A name Kozmos does not know still draws the SF Symbol of that
  name, for an icon of the app's own. Where the two share a name, `plus`, `calendar`, `stairs` or `wifi`, Kozmos's is
  drawn, and VoiceOver still says the system's word for it; `location` alone stays the symbol. A control named only by a
  symbol Kozmos replaces with a name of its own, `house` with `home-line`, needs an `.accessibilityLabel`.
- **`KozmosIcon.image(_:size:)`, new,** is a Kozmos icon as an `Image`, for what takes nothing else: a split button's
  item, or the `icon` of `KozmosInputAction.toggle`.
- **A name `KozmosIcon` does not know draws nothing and takes no room (decision 299), as React's.** It drew a question mark
  in a circle, at the icon's size.
- **`KozmosSearchBar` is outlined (GAP-556), as React's,** in the input border's colour, 1 thick. On a dark sheet, where its
  shadow does not show, it had no edge.
- **The words under a `KozmosPOIResultCard`'s time are as wide as they are (GAP-554), as React's,** and at most 128. They took
  all 128 whatever they said, so a long name wrapped or was cut with room beside it.
- **A `KozmosEmptyState`'s description is at most 280 wide (GAP-555), as React's.** It ran the whole width of its card.
- **`KozmosNumberInput`'s outline goes round its corners (GAP-558), as React's.** The field and its two buttons each drew a
  square outline and the corners were cut off it, so all four stood open. One rounded outline goes round the three now,
  1 thick where it was half that, with a line either side of the number. An error, a focus and a disabled field keep
  their colours.
- **`KozmosRouteSummary`'s Start has its arrow (decision 299), as React's and Compose's:** `navigation-pointer-01`, 20,
  before the word. The button is as much wider.
- **VoiceOver says which rows of a `KozmosMenu` and a `KozmosContextMenu` are chosen (decision 299):** a checked item and the
  chosen one of a group are selected to it. Before, only the mark told them apart.
- **Breaking default: `KozmosAdaptiveMapShell`'s side panel opens at the start (decision 297), as React's.** The left in
  English, the right in a right-to-left app; it opened at the end. With no side named the `controls` column changes
  sides too, and on a phone as well: over a bottom sheet it moves from the top start to the top end, as it does beside
  a side panel, and the camera's padding for the panel and for the column goes with them. To keep both as they were,
  pass `panelPlacement: .end`. An app that names a side sees no change. The top start is now the panel's, so Exit
  building goes to `controlsTopEnd`, in a `VStack(alignment: .trailing)` above the map's information, and the search
  goes inside the panel. A phone shows no Exit building, and no search or categories over the map (decision 298): the
  search is the first thing in its sheet. The shell enforces neither.
- **`KozmosAdaptiveMapShell`'s logo and credits never move (decision 296), as React's.** They stand centred at the bottom
  of the map, with its whole width, or 16 above the sheet and move with it, in one box with and without controls and a
  status. Every control keeps its own place, as if there were no logo. A status is drawn over the logo and credits
  instead of raising them, and corners that leave them no room are drawn over them, where the credits stood above the
  corners. What is on top takes the press: the whole of a status does now, where a press beside its words went through
  its surface to the map. And it keeps its whole shadow, which its row cut. The logo gives way only to a map too short for it, never for a control or a status.
  `onCollisionInsetsChange` pads the camera for the logo where it stands, so by less than
  before where corners lifted it, and by the same everywhere else.
- **`KozmosMapAttribution`'s credits on a map are only as wide as they are,** so a press or a drag beside them is the
  map's. Wider than the map, they scroll sideways as before. `appearance: .surface` is unchanged.
- **`KozmosPOIDetailPanel` ends 16 under its last row (GAP-546), as React's,** when a place has no body: 48 were left under
  a level line, a description or the actions in the shell's panel, and 36 under services.
- **An empty field's hint is foreground/400 (GAP-549), as React's,** in light and dark. `KozmosInput`,
  `KozmosPasswordInput`, `KozmosNumberInput`, `KozmosSearch`, `KozmosSearchBar`, `KozmosCombobox`, `KozmosMultiSelect` and
  `KozmosChipInput` left it to the system, whose grey is 1.7:1 on white and reads as a disabled field, "Multiple values"
  in a mixed one too; `KozmosTextarea` drew foreground/500. Disabled, a hint is now its field's disabled words' colour,
  foreground/500, or foreground/400 in the two searches; that was the system's grey as well. What VoiceOver is given is
  unchanged.
- **A labelled `KozmosMapControlButton` is as wide as its words (GAP-550), as React's and Compose's:** its mark, its words
  and 12 at each side, at least 48 and at most 256, where longer words end in "…". Wherever 256 was offered it took all
  of it, with empty surface at both sides of its words. A reveal grows and shrinks between the two widths, and icon only
  it is the 48 square it was.
- **`KozmosMapOverlay` puts its content in its corner (GAP-553), as React's and Compose's do.** Content narrower than the
  overlay's 384 was centred in it, so a 48 control asked for at the top left was drawn in the middle of a phone's map.
  Content that fills is as wide as it was, and a touch beside the content is still the map's.
- **`KozmosColorPicker`'s field swatch is Figma's (decision 294), as React's.** A 24 square with corners of 6, 10 from
  the field's start edge, filled with the colour to its one ring; it was 32 with corners of 4, 12 in. The value starts
  48 in, where React's does, and was 52. The whole field is still the button, 44 tall, and the panel and its presets are
  drawn as they were.
- **`KozmosSaveLocationCard`'s disc is ringed in the subtle border (decision 295), as React's,** one point inside its
  edge, saved or not. It was foreground/900 at 8 %, which no theme names, and half of it fell outside the disc. The fills
  are as they were: the background, and the theme fill once saved.
- **An open `KozmosPOIResultGroup` scrolls inside itself (decision 293), as React's.** Show more turns into Hide in its
  place, and the members scroll between the group's top and it: at most as tall as what its list shows, less when it needs
  less, and in full, as before, where one whole member and Hide do not fit. Opening brings its top to the list's, Hide
  folds it back into view, and a result newly selected comes into view in the group, and the group in the list. Height
  and list go as one on `KozmosMotion.standard`, turn back from where they are when pressed again, and are there at once
  under Reduce Motion. A finger, or a product that scrolls the list on the way, has it. At the members' end the drag in
  progress stays in the group and the next one moves the list, as nested scroll views do on iOS. The members are lazy:
  of 250, what comes into view is built. VoiceOver, Switch Control and Full Keyboard Access fold the group from any
  member, by an action with `hideLabel`'s words. In the map shell's sheet Hide stays in view at every detent, a drag down
  at the largest scrolls the group back before the list and the sheet, and a sheet folded to its peek keeps where the
  group was scrolled to. There is no new parameter. On a Mac the group opens in full, at once, as it did.
- **Text and glyphs are drawn in foreground/0, as React's (decision 284, the owner's ruling of 20 Dec; GAP-520,
  GAP-396).** `KozmosInk.default`, new, is the default ink, foreground/0: #000000 in light and #ffffff in dark, where
  the parts drew foreground/100 (#17191c and #e8e6e3). `KozmosText` and `KozmosHeading` at `.default`, every field's
  label, the glass surface's muted text and every other part whose ink React draws in `text-foreground`, or inherits
  from the page, read it. Muted, tone, on-colour and disabled inks are unchanged, as are Pagination's links, which
  React draws in its themed ink (GAP-528), POIDetailPanel's and
  AICompanionPanel's outline actions, which React draws in the neutral secondary ink (GAP-534), and the route form's
  next waypoint, foreground/100 as React's. `pnpm native:ink:check` fails on a part that names foreground/100
  or foreground/0 past `KozmosInk` unless `scripts/native-ink.json` says why. 24 snapshots in 5
  suites change, by the ink's step alone.

## 0.20.0 — repository snapshot

- **`KozmosHeading` takes a colour, `tone` (decision 269, the owner's ruling of 20 Dec; GAP-428).** KozmosText's
  eight tones: React's Heading `color` default, muted, primary, destructive and white are `.default`, `.muted`,
  `.brand`, `.danger` and `.onEmphasis`, KozmosText's colours for them, and `.success`, `.warning` and `.onDanger` are
  three React's Heading does not take, muted reading the surface it sits on as KozmosText's
  muted does; `.default` stays foreground/100, where React's is foreground/0 (GAP-520). Defaulted, so every call
  draws as it did.
- **The parts name the regions and groups React names (decision 271, GAP-472).** `KozmosNavbar`'s `navigationLabel`
  ("Main navigation", only when it draws a navigation), `KozmosMapControlsGroup`'s `label` ("Map controls"),
  `KozmosMapView`'s `mapLabel` ("Map"), `KozmosManoeuvreCard`'s `itineraryLabel` ("Itinerary"),
  `KozmosPOIDetailPanel`'s `actionsLabel` ("Place actions"), `KozmosPagination`'s `label` ("pagination") and
  `KozmosTree`'s `label` ("Tree"), each React's default words: one container that holds its children, named, each
  child still its own element. SwiftUI has no landmark role; a named container is iOS's nearest, reached by VoiceOver's
  rotor (decision 285, GAP-519). Every new parameter is defaulted.
- **`KozmosDialog`, `KozmosDrawer`, `KozmosBottomSheet` and `kozmosPopover` take `dismissible` (decision 273,
  GAP-476).** True by default; false, the dialog and the fixed drawer stay open on a tap on their scrim and on
  VoiceOver's escape (an inline drawer on its escape), the sheet on its swipe down and a tap above it, and the popover
  on a tap outside, while each one's own close still closes it. The sheet's `interactiveDismissDisabled:` is kept,
  deprecated, as `dismissible: false`. A dismissible sheet or popover writes no `interactiveDismissDisabled`, so one
  its content sets still holds. Focus and the other dismissal events stay the platform's.
- **The Kozmos prefix on `Grid`, `Stack`, `Box` and the tree's `Node` (decision 274, GAP-484).** They are
  `KozmosGrid`, `KozmosStack`, `KozmosBox` and `KozmosTreeNode`; the old names stay one minor as deprecated
  typealiases (`renamed:`), so a call compiles with a warning. While the `Grid` alias stays, an app that imports
  SwiftUI and Kozmos still has two `Grid`s and writes `SwiftUI.Grid` for SwiftUI's; once the alias is removed, it has
  one.
- **The Kozmos prefix on the other public types (decision 274, GAP-513).** `StackAlignment`, `StackDirection` and
  `ThemeManager` take the prefix; `TimelineItem` is `KozmosTimelineEntry`, as Compose's is; `DirectionType` is
  deprecated for `KozmosDirectionKind`, and `Icon` for `KozmosIcon`; and the generated `ShadowToken`,
  `GlassEffectToken` and `CubicBezierToken` are `KozmosShadowToken`, `KozmosGlassEffectToken` and
  `KozmosCubicBezierToken`. The old names stay one minor as deprecated typealiases (`renamed:`).
- **Notice's More sits on the summary's first line (GAP-356).** Its words and chevron sat at the top of the row: on
  macOS (`swift test`) the chevron's centre read 14.5 against the line's 15.0, half a point high. They are now centred
  on it, as React's are, in a box one summary line tall, so More never makes a one-line notice taller. They start 4 in,
  React's `px-1`. More and the close are each laid out at what they draw, and each takes a target round it as a content
  shape, which moves nothing (decision 243): the close's is 44 square round its ×, More's 44 tall and 44 wide where its
  words are narrower. With a close after it, More's ends at More's own end, and the close's reaches across the gap to
  that edge, so the two meet and never overlap. A UI test taps each target's corners and either side of that edge.
- **The text fields take React's field state (the text-fields batch, decision 265; GAP-432, GAP-448, GAP-449, GAP-461,
  GAP-469, GAP-471, GAP-473, GAP-485).** `required` and `requiredLabel` ("Required") on every form control: Checkbox,
  ChipInput, ColorPicker, Combobox, DatePicker, DateRangePicker, Input, MultiSelect, NumberInput, PasswordInput,
  RadioGroup and RadioGroupItem, Search, SearchBar, Select, Switch, Textarea and TimePicker; a part that draws its own
  label draws FieldWrapper's mark after it, seen and not heard, and VoiceOver hears "Required" first of the hint.
  `maxLength` on Combobox, Input, PasswordInput, Search, SearchBar and Textarea, as the browser's `maxlength`: counted in
  UTF-16 units, a keystroke past it refused, a paste cut to the room left, never a character cut in two, and a value set
  past it can be edited down (a keyboard's composition at the limit: GAP-497). `count`, a `KozmosCharacterCount`, draws
  React's character count under Input and Textarea, a soft limit whose going over is the error. PasswordInput's
  `onVisibleChange` tells a caller who holds `visible` that its toggle was pressed. Search and SearchBar take `submitLabel`, search
  by default, and the caller's `.keyboardType`, `.textInputAutocapitalization` and `.submitLabel` reach each field's
  text field. Textarea takes `rows`, `readOnly` and `readOnlyLabel`, and is drawn at half under `.disabled`; read only,
  its words scroll in its box; its lines, insets and least height grow with Dynamic Type, 80 at the default size.
  Search takes `readOnly` and `readOnlyLabel`; SearchBar takes `clearLabel`, `readOnly` and `readOnlyLabel`, its clear
  taking no tap while disabled or read only. Every new parameter is defaulted, so every call
  compiles and draws as it did.
- **`KozmosSearchBar`'s clear takes React's muted pair (GAP-521).** Its 24 disc is background/100 under the X's
  foreground/400, React's `bg-muted` and `text-muted-foreground`, in light and dark; it was background/300.
- **`KozmosFloatingActionButton` takes React's small size, its neutral variant and a name (GAP-391).** `size: .sm` is
  React's `sm`, 48 across, beside the default 56; `variant: .secondary` is React's `secondary`, the neutral emotion's
  Primary Buttons tokens in every state; `accessibilityLabel` names it, as React's `aria-label` does. All three are
  defaulted, so every call compiles and draws as it did, and unset, the name is still the symbol's or a caller's
  `.accessibilityLabel`. A part can draw a Pointr glyph in it at 24, as React's icon is: decision 261's jump to latest
  draws `arrow-down`.
- **`KozmosAIMessageList` floats "Jump to latest" while the reader is away from its end (decision 261, GAP-390).**
  `jumpToLatest`, on by default whatever `followLatest` is, shows the small `KozmosFloatingActionButton` in its neutral
  fill with the Pointr arrow down, centred 16 points above the thread's bottom, whenever the reader is more than 16 from
  the end, including where decision 262 has stopped following at the visitor's question. Once the turns have grown
  below the reader at the width they had, it carries FloorSelector's dot (decision 38) and VoiceOver reads
  `newActivityLabel` ("New messages below") as its value; `jumpToLatestLabel` ("Jump to latest") names it. Rewrapping
  taller as the thread narrows is not news; older turns inserted above and an earlier turn growing still are, as a
  scroll view cannot tell them from a turn added below (GAP-393). Activated, it scrolls to the end, at once under Reduce
  Motion; the dot clears and following resumes, to the end itself until the next send: the reader chose the end, so
  decision 262's hold at the question is released. While its animated scroll is on its way, the thread's growth aims
  it again at the new end, and nothing else moves the reader until it arrives within 16 of the end or the reader moves
  up. A hardware keyboard's focus on it goes to the thread as it goes, pressed or not, from iOS 17; the control losing
  its focus first, as it goes, no longer refuses the hand-off. The thread's own scroll to its end, which SwiftUI reports
  short of the end first (529 of 560 as a thread opens), never shows the control on its way. The three parameters come
  after `followLatest`, defaulted, so every call compiles.
- **The assistant on SwiftUI: `KozmosAICompanionPanel`, `KozmosAIMessageList`, `KozmosAIMessage`,
  `KozmosUserMessage`, `KozmosAIInputBar` and `KozmosActionCard`, new (decision 70, GAP-141).** React's parts, with
  its words and defaults. The visitor's turn is a theme-fill bubble at the end side and the assistant's an outlined card
  at the start side, each at most 85% of the thread wide and read as one element, the speaker first ("You said, …",
  "Assistant said, …"), never drawn. A streaming reply leads with three theme/600 dots on the words' baseline that pulse
  as React's `animate-pulse` and rest at full under Reduce Motion, as React's do (decision 260); a timed-out one is muted, with
  `timedOutLabel` when it has no words. `trailing` sits beside the bubble and `actionCard` under it. The thread is a
  container VoiceOver names by `label`: a turn that arrives is announced once, queued after what VoiceOver is saying, a
  reply again once when its status changes, never for the words it grows by nor for the turns it appeared with, and
  `live: false` quiets it, wherever the reader has scrolled. With `followLatest` on it keeps the reader's place, as
  React's does (decision 259): it follows its growth only while the reader is within 16 points of the end, which they
  leave with any move up, however slow (a move up is measured from the furthest down they have been at the end, so
  a drag of under half a point a report leaves it too), leaves a reader who scrolled up where they are until a scroll down brings them back within
  16, keeps a reader at the end there as its own height shrinks, as far as decision 262 allows, and goes to its end
  when a `KozmosUserMessage` is added below its turns (answered by the owner, 17 Dec), or to the message 16 points below
  the top where the end would put it above; it opens the same way. Older history inserted above, or a message mounted
  again where it was, is not a send. While the visitor's lowest message is in view, following stops with it 16 points
  below the top, so a long reply is read from its question (decision 262, GAP-064). The input bar follows React's rules: only trimmed
  words are sent, from send or the keyboard's Send, never from a disabled bar; `focused` is React's `inputRef`; the microphone, only with
  `onVoiceStart`, is named for what a press does, stays found and does nothing when it cannot start a conversation, and
  a live one can always be ended; the empty field shows where a live one is, and each state it moves to is announced,
  and that it ended. Kozmos never records or plays. The panel fills its box on the background colour under a header
  (Pointr's stars, the title as a heading at `titleLevel`, the details card's close) and is a container named by its
  title. It moves VoiceOver's focus to its title only when the visitor opens it, never when given `open` true from the
  start (decision 16), and hands it back to what had it as it closes; `onOpenAutoFocus` and `onCloseAutoFocus` return
  true where the product moved focus itself. `.kozmosAICompanionPanel(open:...)` lays it over a view, which is hidden
  from VoiceOver, takes no touch and is disabled while it is open. The close, VoiceOver's escape gesture and, from iOS
  17, a keyboard's Escape close it when `onClose` is given. `KozmosIconButton` draws a part's Pointr glyph, for send.
- **`KozmosAdaptiveMapShell`'s panel is filled by the assistant (GAP-124).** While a `KozmosAICompanionPanel` in it is
  open, the shell keeps no 16 below the content and tells it so (`kozmosPanelInsetBottom` 0): the input bar ends the
  panel beside the map, and sits on the safe area in a sheet.
- **Kozmos buttons draw no system bezel on a Mac.** A SwiftUI `Button` with no style takes the automatic one, borderless
  on iOS and AppKit's bordered push button on macOS and Mac-idiom Catalyst: every ghost, outline, link and glass
  `KozmosButton` and `KozmosIconButton`, and the buttons of Breadcrumb, the modal close (Drawer, Dialog), FileUpload,
  FloorSelector's Escape, NumberInput, POIDetail's Read more, Pagination's Previous and Next, PasswordInput, Tag's
  remove, Toast and ToggleButton, drew inside a grey bezel with padding of its own there, and laid out bigger
  (TourStep's close sat in a grey box 68 by 52). Each now sets its own style: on iOS and iPadOS SwiftUI's borderless,
  which the automatic style already drew there, so nothing there changes but that a Kozmos button in a `List` row is its
  own target; on macOS and Mac Catalyst a Kozmos style that draws the same label with nothing round it, dimmed under a
  press. It sets no colour of its own, so a colour set on the button from outside is the one drawn, as iOS's
  borderless style lets it be: NumberInput's steppers and PasswordInput's eye keep theirs, disabled, mixed or read only.
  A style set round a Kozmos button no longer reaches it. Kozmos's menus draw no AppKit chrome on a Mac either: a
  SwiftUI `Menu` with no style is AppKit's pull-down button there, a bezel and an indicator round a label 24 tall, and
  `KozmosMenu`, `KozmosSelect`'s default field (and so `KozmosLanguageSwitcher`) and `KozmosSplitButton`'s menu half
  drew in it. Each menu now draws its label alone, as iOS does (`KozmosMenu`'s title in the tint, as iOS's `Menu`
  draws it), with no indicator; iOS keeps the system's menu. `scripts/check-ios-button-styles.mjs`
  (`pnpm ios:buttons:check`, in CI) keeps every new `Button` and `Menu` styled, counting a style set inside `#if` only
  where every branch sets one; the items of system menus are the menus'.
- **`KozmosTourStep`, new (decision 70, GAP-188).** React's `TourStep` on SwiftUI: the card, `KozmosTourStep(title:...)`,
  shown with `.kozmosTourStep(open:target:anchor:side:align:onInteractOutside:)` on the region it is drawn over, beside
  the view marked `.kozmosTourTarget(_:)` with the `target` id, which Backdrop's new cut-out lights and which still
  takes taps; `anchor` places the card beside another view while `target` stays lit (GAP-220). The tour's name and
  position, Close, the title, the body, the instruction (an info Notice with Pointr's cursor-02 pointer, or a warning),
  any content, the progress bar and the footer (dismiss link, Back, secondary action, Next), with React's words and
  defaults; `positionLabel` is a closure, React's function form. With no `stepCount` no position or progress; with no
  Back and no Next a coachmark (GAP-157). The card is placed as React's: on `side`, else the other side where it fits
  better; beside a target no wider than the room on that side, above or below one no taller than the room there, where
  it scrolls. A side is used only where it has room for the card 240 across (or the card's own width, where that is
  less) and 120 down (GAP-382); else the roomier side of the other axis; and where neither axis has that room, or the
  target is wholly outside the region, the card sits in the middle with no arrow, as wide as with nothing to point at
  (420, or the region less its 16 edges, so less than 240 in a region under 272 across), so it is always seen and can
  be closed. That floor is the room a side must give, not the card's size: the card is as tall as its content, up to
  the room, so a coachmark with a title alone is shorter than 120, and one in the middle of a region under 152 tall is
  shorter than the floor too. Lined up by `align` (start and end follow the reader's direction) and slid along its side
  to keep 16 from the edges, never off its target, its arrow pointing at it; with nothing to point at it sits in the
  middle, 420 wide. Several views marked with one id are lit and pointed at as one
  box round them, a view of no size left out. The cut-out glides when what is lit changes (a new target, or a view
  marked with it coming or going) over the standard duration and curve, and the card arrives with each step as
  React's popover (from 95 % and clear, 8 from its side, over the quick duration); neither moves under Reduce Motion.
  VoiceOver starts at the top of the card as it opens and with each step; on iOS 17 with a hardware keyboard the
  keyboard's focus goes to Next, else the card, which takes it only while given it, so Tab never stops on the card, as
  React's (iOS 16 leaves it). A new step's instruction is read with
  it and one that arrives or changes within the step is announced, and VoiceOver's focus goes back to the anchor, else
  the target, when the step closes with it in the card; VoiceOver's escape and a keyboard's Escape call `onClose`, a
  tap on the dim or on the lit target calls `onInteractOutside`, and the target still takes its tap. Not TipKit, which
  is iOS 17 and runs its own tips.
- **`KozmosBackdrop`'s cut-out (GAP-189).** `target`, `targets` (a list, lit as one box round them all and `target`),
  `targetPadding` (8) and `targetRadius` (16), as React's: the dim covers everything but the target grown by the
  padding, ringed 2 in theme/600, and a tap inside it reaches what it shows. Nil and none, the one scrim it always was.
  A tap in the slivers between its rounded corners and their box passes through, unreported, where React's scrim
  reports it (GAP-383).
- **`KozmosCalendar`, new (decisions 70 and 258).** React's `Calendar` on SwiftUI, Kozmos's own month grid drawn and
  behaving as React's (decision 258, 15 Dec: "our own calendar everywhere that looks the same"): React's sizes, with
  its touch spacing (GAP-313) on iOS and its fine one on a Mac; the chosen day and a range's ends theme/500 under the
  themed button's words, the days between theme/100, today on the muted surface, other months' days and closed days
  foreground/400, no surface, in light and dark. One day, bound to `selection` (a `Date` or a `Date?`), or a range,
  bound to `range` (`KozmosDateRangeValue`), reported to `onValueChange` on every choice, the chosen day again too,
  a range as its start alone and then both ends in order. `months` (one, or two 12 apart, stacked where they do not
  fit side by side, and a month with no room scrolls sideways), `month` (a binding), `defaultMonth`,
  `onMonthChange`, `minimumDate` and `maximumDate` (React's `min` and `max`: the months stop at them and their days
  are reached but not chosen), `isDateUnavailable`, `locale` (the months' and weekdays' names, the digits and the
  first day of the week, on a Gregorian grid), `today`, `disabled` (at half, nothing reached or chosen), `readOnly`
  (reached and read, nothing chosen), `autoFocus` and `previousMonthLabel` and `nextMonthLabel`, with React's
  defaults. VoiceOver reads each month's title as a heading, a week a row, and each day as one element named by its
  full date, selected, today, closed or read only said as React's; on iOS 17 and macOS 14 the grid takes React's keys
  (the arrows, mirrored right to left, Home, End, Page Up and Down, with Shift a year, Enter and Space), and iOS 16
  has none. React's ring marks the keyboard's day as `:focus-visible` does: once a key moves it, not after a tap or a
  click (at once only where `autoFocus` focuses a calendar of its own); and a day a key moves to out of view, at the
  largest text sizes, is scrolled into view. The grid takes its keys only while it has the keyboard's focus itself, as
  React's takes them on its table: a key on a month button, which Full Keyboard Access or a Mac's keyboard navigation
  focuses, is the button's, and the button draws the days' ring while it has that focus. A tap or a click on a
  read-only or a closed day moves the keyboard's day there, as a click does in React's grid, and chooses nothing; a
  closed day is still dimmed to VoiceOver. No animation between months.
- **The date and time pickers open Kozmos's own calendar and time list (decision 258).** `KozmosDatePicker`,
  `KozmosDateRangePicker` and `KozmosTimePicker` were Kozmos fields round the system's compact pickers (decision 104);
  each is now a Kozmos field, the value in the locale's style, a chevron at its end, up while open, that opens
  Kozmos's Popover under it, as React's do, else on whichever side of it UIKit has room for: the date picker
  `KozmosCalendar` with the keyboard's focus on the chosen day, React's ring round it once a key moves it, the range
  picker one range calendar, two months in a regular horizontal size class (an iPad, a large iPhone in landscape, a
  Mac) and else one on the month of the field it opened from, the keyboard on that field's day, and the time picker
  React's list of times, as wide as the field and no taller than 16 rem or its room, every `step` from the earliest
  time to the latest on the locale's clock or `hourCycle`'s, the chosen time marked and scrolled into view, its keys
  React's on iOS 17, the row a key moves to in Listbox's inset ring. A choice writes the binding, is reported to the
  new `onValueChange`, and closes the panel (the range's on its end); dismissing it changes nothing, and focus goes
  back to the field. A time chosen is that time of day on the binding's day, on the days the clocks change too. A
  disabled or read-only picker opens nothing, even held open by `open` or `defaultOpen`, and an open panel closes as
  its field turns so; each opening of the range starts from its fields, however the last closed. The
  inits keep every parameter they had, so existing code compiles, and add React's: on all three `locale`, `open` (a
  binding), `defaultOpen` and `onOpenChange`; `isDateUnavailable`, `today`, `previousMonthLabel`, `nextMonthLabel`,
  `chooseDateLabel` (`chooseDatesLabel` on the range) and, on the range, `months`; `step`, `hourCycle` and
  `chooseTimeLabel` on the time picker. A date chosen keeps the binding's time of day, a time its day. The fields
  cannot be typed in (decision 105), and a time is not stepped by the arrow keys (GAP-256). Mixed, the panel opens with
  nothing chosen, and a day chosen there keeps the binding's time of day (a range's, the start's).
- **`kozmosPopover(side:)` opens on React's side on iOS (GAP-384).** React's `side` is the side of its anchor the
  popover opens on, and it is physical. The side was passed on as SwiftUI's arrow edge, which on iOS is the popover's
  own edge its arrow is on, not the anchor's: from iOS 18.1, which keeps a popover on the one side asked, `.top`, the
  default, opened below its anchor and `.bottom` above, and left to right `.left` opened on the right and `.right` on
  the left. Each now opens on its own side on iOS, left to right and right to left. On a Mac, where the edge is the
  anchor's, every side was already right, and nothing there changes. A popover that relied on the old placement opens
  on the other side of its anchor now. iOS keeps the side asked even where it has no room, where React's flips to the
  side with room (GAP-385): an anchor near the screen's edge gets a squashed popover.
- **`KozmosLanguageSwitcher`, new (decision 70).** The map's language control on SwiftUI, for iPad and other
  large-screen apps, as React's `LanguageSwitcher`: `languages` (`KozmosLanguageOption`, each named in its own
  language, with an optional `direction` and `disabled`), `selectedLocale`, `onLocaleRequest`, `disabled`, `pending`,
  `error`, `onRetry`, `label`, `placeholder`, `pendingLabel` and `retryLabel`, with React's defaults. It never changes
  the language itself: a choice is a request, made only for an enabled language that is not the committed one, while
  a change can be made. A map control 48 high and at least 128 wide on the system `Menu` (through `KozmosSelect`),
  hugging its name and narrowing to its room, the committed language checked and read as selected; dimmed and closed while pending, when VoiceOver keeps its focus and hears the
  pending words as its hint; the pending words and an error are drawn under it and announced, the error with a ghost
  Retry that waits while disabled or pending. The system places the menu. Each name in it is marked with its own
  language, as React's `lang`, and SwiftUI gives VoiceOver that mark as the name's speech language (tested on a name
  as drawn in a view); whether the system menu's rows, which UIKit draws, keep it is not verified. The control is
  named in the interface's voice ("Language, Deutsch"), as React's `aria-label`.

- **Fields in error, FileUpload's status, Select's words, the compact ManoeuvreCard and MapView's fill (N3, #709;
  GAP-375, GAP-376, GAP-377, GAP-339, GAP-187).** `KozmosTextarea`, `KozmosSearch`, `KozmosSlider` and
  `KozmosSegmentedControl` take `label`, `error` and `errorMessage`, as React's `error`: the words alone put a part in
  error, on the field frame they share (`FieldFrame.swift`). `KozmosFileUpload` takes `label`, `helperText`, `status`,
  `error` and `errorMessage`: its drop area and button take the status colour, its drop area is React's box, and each
  held file is React's row, with its size and a remove button that names it. `KozmosSelect` says its error's words,
  as a hint set only when there are words. `KozmosManoeuvreCard`'s compact size is the web's: the instruction 20/25
  semibold, the detail 14/20, a 24 glyph in a 32 box. `KozmosMapView` takes `variant: KozmosMapViewVariant`,
  `.framed` by default or `.fill`. A disabled Input, and every part on its frame, keeps its status in its label and
  message (decision 255). `KozmosMapControlsGroup`'s `locationRevealOnChange` doc comment says what it does (decision
  135, GAP-117). Every new parameter is defaulted. This entry was added after the snapshot was cut: #709 had changed
  the source without one.

## 0.19.0 — repository snapshot

- **A visible change in dark: success and warning text read green and amber (the owner's ruling of 13 Dec, decision 250,
  GAP-373).** In dark, `KozmosColors.semanticsEmotionSuccessText` is success 600 (#4BDC93), where it was success 900
  (#CBF5E0, near-white), and `semanticsEmotionAlertText` alert 500 (#FAB735), where it was alert 900 (#FEEED0); light is
  unchanged. Everything drawn in the two roles follows: Notice, Toast's icon, the map status pill's success, Tag, Chip,
  EmptyState and the progress ring in those emotions, a result's Nearby walk and opening hours, POIDetailPanel's toned
  summary, and a place's live status. On glass, `KozmosRouteSummary`'s Available takes the role in dark (5.57:1 over a
  saturated map, as the web measures), where success 1000 read near-white; light keeps success 1000. `KozmosAlert`'s
  success and warning words and icon take the two roles, where they took the primitives' 900 in both themes: unchanged
  in light, green and amber in dark. Its destructive words and icon take the danger text role, 700, where they were
  danger 600. Its edge is decision 256's, below.
- **A field in a status: its label and its message take the status, its typed value stays plain (decisions 250 and
  255).** SwiftUI's fields drew a status's label, message and edge in each ramp's 600, words that read 2.8:1 (success)
  and 1.9:1 (alert) on white, and coloured an error's typed value, OTP digits in every status, a stepper's glyph and the
  password toggle too. By the owner's ruling of 13 Dec (decision 255, Material's convention, on every platform), a
  field's label and message are the status's text role (`semanticsEmotionDangerText`, `semanticsEmotionAlertText`,
  `semanticsEmotionSuccessText`), and its typed value, OTP digits included, its placeholder, its steppers' glyphs and
  the password toggle are as at rest: foreground 0, and the toggle foreground 400. The edge is React's
  `border-destructive`, `border-warning` and `border-success` (decision 250): danger 600, alert 800 and success 800. It
  shows in light: success words were #23B26B and are #14653D, warning words #F9A707 and are #744D03, error words #D41C42
  and are #B01736; an error's typed value was #D41C42 and is foreground 0; success and warning edges are #197F4C and
  #A06B04. Input, PasswordInput, NumberInput, OTPInput, Combobox, MultiSelect, ChipInput, ColorPicker, DatePicker,
  TimePicker, DateRangePicker and FieldWrapper move. `KozmosSelectField`'s label in error is the danger text role, where
  it was foreground 100, and its choice is as at rest, where it was danger 600. ColorPicker's labels take the status,
  where they were foreground 100. DateRangePicker's Start and End labels take it too, as React's and Vue's now do. A
  required mark, a FileUpload's refusal, and the label of a Checkbox, Radio or Switch in error take the danger text
  role. RouteOptionCard's warning takes the alert text role, as React's does. `KozmosText`'s `.success`, `.warning` and
  `.danger` tones are the three text roles, as React's `color="destructive"` is, where they were each ramp's 600.
- **A status Alert, a chosen Radio and a checked Checkbox in error draw as React's (decision 256).** `KozmosAlert`'s
  `.info`, `.success`, `.warning` and `.destructive` have no fill of their own, where they drew the surface, and their
  edge is their emotion's fill step at 50 %, info 700, success 800, alert 800 and danger 600, as React's
  `border-info/50` and the rest, where it was the words' colour. `.info`'s words and icon are the informative text role,
  `semanticsEmotionInformativeText`, where they were theme 600. `.default` is unchanged. A chosen `KozmosRadio`'s dot in
  error is the danger text role, where it was danger 600; its ring stays danger 600. A checked or mixed `KozmosCheckbox`
  in error keeps the theme fill's edge, where it was danger 600, as React and Compose draw it.
- **FeedbackCard's thanks and a place's status words, as React's.** `KozmosFeedbackCard`'s thanks mark is React's: a
  check circle in the success text role on a 48 disc of success 800 at 10 %, where it was a filled check circle in
  success 600. Its question and its thanks are foreground 0, React's `text-foreground`, where they were foreground 100.
  POIDetailPanel's error message is the danger text role, where it was danger 600, and its Open the success text role,
  where it was success 800, a Button's fill. `KozmosPOIResultCard`'s opening hours outside the SDK presentation take the
  roles as the other presentations do: Open in success's, Opening soon and Closing soon in alert's, where they were
  success 800 and alert 800.
- **Tag, Badge, Counter, Chip and Icon draw React's recipes for their status variants (decision 256).** Read
  through to the token: Tag `.secondary` is background/200 under foreground/0 (it was foreground/900 on
  background/100, 1.00:1 light and 1.02:1 dark), and `.outline` foreground/0 edged in the container edge,
  `semanticsBorderSubtle` (its words were foreground/900, 1.27:1 on white). Destructive Badge, Counter and Tag
  are the danger fill, danger 600, under foreground/1000, 5.19:1 light and 6.19:1 dark: Badge and Counter drew
  the Button's danger fill, danger 700, and Tag drew `semanticsDataRed`, a chart colour. Success Badge and Tag
  are the success fill, success 800, under foreground/1000, 5.02:1 light and 15.31:1 dark; they drew
  `semanticsDataTeal`, a chart colour, 3.74:1 under white. A destructive Chip at rest is danger 600 at 10 %,
  edged in it at 30 %, under danger's onSurface (10.75:1 light, 12.93:1 dark; it was danger 0 edged in
  danger 200 under the Button's danger words), and selected the danger fill under foreground/1000 (it was
  danger 700). Icon `.destructive` is the danger role, `semanticsEmotionDangerText`, where it was danger 600,
  the fill. The status-colour audit of 13 Dec, items 1 to 3.
- **Badge `.secondary` and `.outline` draw React's recipe too (decision 256, extended on 13 Dec).** `.secondary` is
  background/200 under foreground/0, 12.80:1 light and 13.02:1 dark; it was the neutral Button's fill,
  background/300 in the dark (8.88:1). `.outline` is React's `border border-input bg-background` under the page's
  words: foreground/0 on background/0, 21:1, edged in `semanticsBorderInput` (4.24:1 light, 5.65:1 dark on the
  page). It was theme 700 words and edge on no fill. Ghost and link are unchanged.
- **RoutePreviewPanel's alert slot is the alert emotion's surface under its onSurface words**, 6.54:1 in both
  themes, as React draws it. It was alert 500 at 15 % under the page's words (audit item 6).
- **On a phone MapAttribution draws the Pointr logo alone unless the product turns the credits on (decision
  246).** This changes what a phone shows by default. `KozmosMapAttribution(credits:brand:showBrand:showCredits:…)`
  takes `showCredits: Bool?`, `nil` by default: a product whose map data's licence asks for a visible credit
  (OpenStreetMap's, for one) passes `showCredits: true`, and `false` turns them off anywhere. A phone is
  `KozmosAdaptiveMapShell`'s bottom-sheet layout, a compact horizontal size class, which the shell now tells
  its attribution; outside a shell, a compact horizontal size class. Beside a
  side panel (a regular width: an iPad, a Mac, and the largest iPhones in landscape), outside a shell in a
  regular width, and with no brand drawn (`showBrand: false`), an unset `showCredits` shows the credits as
  before: a white-label attribution keeps its credits on a phone too. On a phone the logo no longer gives way
  to the credits (decision 58's logo-first order now holds beside a side panel only): with no room for the
  logo and the credits under it, the whole attribution gives way, as a logo alone always did, and comes back
  once it fits; credits drawn alone, with `showBrand: false`, keep their full height and send the corners
  away, as before.
- **An attribution that has given way whole comes back once it fits again.** `KozmosAdaptiveMapShell`
  measured the whole attribution, and heard that it fitted, on the drawn attribution itself, so one that had
  given way whole and drew nothing (a logo alone, now a phone's default) never came back after a larger text
  size or a narrower shell. The shell now measures it from a holder that is always there.
- **A place's live status, apart from its opening hours (decision 241, GAP-348, GAP-349).** The contracts add
  `KozmosLiveStatusPresentation` (`state`: `.available`, `.busy` or `.unknown`; `label`; `staleLabel` once it is
  out of date), with `tone` (success, danger, warning; neutral whenever it is out of date), `text` and `isStale`.
  `KozmosPOIPresentation` and `KozmosPOIResultPresentation` take it as `liveStatus`. `KozmosPOIResultCard` draws
  the result's status, or its place's, on its own line after the opening hours, read after them by VoiceOver, and
  `KozmosRouteSummary`'s navigation init takes `destinationStatus`, drawn on the line under the destination's name,
  before `locationText`. Out of date it reads "Busy · As of 09:36" in the muted grey; an empty label draws nothing.
  The product clears an expired status on the result and on its place alike: the card draws the place's when the
  result has none. The card is a surface of its own (`kozmosSurfaceStyle` `.solid`, as `KozmosCard`), so in a glass
  panel its out-of-date status is the card's grey. On glass itself, RouteSummary's, Available and Busy take
  `primitivesColorsEmotionalSuccess1000` and `primitivesColorsEmotionalDanger800`, the steps that read 4.5:1 there
  over a saturated map, where their Text roles read 4.35:1 and 4.26:1; Status unknown keeps its Text role. In dark,
  Available takes its Text role, success 600 (decision 250, below).
- **Go says what it waits for after a tap (decision 248, GAP-370).** `KozmosPOIActionState` takes
  `loadingLabel` (default `nil`, added last). With `loading`, Go draws the words on its second line in the
  estimate's place, "Finding your location…" and then "Finding your route…"; blank words are none. VoiceOver hears
  them as Go's value, read again as they change while it is on Go, and posted as a queued announcement while it is
  elsewhere, so each phase is heard once. The header's favourite and bookmark toggles say theirs as their value.
  Every POI action draws `KozmosSpinner` in its icon's place while it loads, where the `ProgressView` it replaces
  was drawn. A loading action keeps its colours and a disabled one is drawn from the disabled pair, as decision 197
  asks: under `.plain` both were dimmed to half strength.
- **Go is 56 tall always (decision 249).** With its estimate, with the wait's words or with neither: with nothing
  under its label, the label sits centred. It was 44 without an estimate.
- **`KozmosListItemStatus` is the one step status (GAP-357, decision 244).** `KozmosListItemStatusValue` gains
  `.running` (Spinner's arc in theme 600, at rest under Reduce Motion; its row's title semibold), `.failed` (the
  `alert-circle` icon in the danger text colour) and `.skipped` (the 1-point foreground 500 ring with an 8 by 2
  dash), read "Running", "Failed" and "Skipped" by VoiceOver, or the `label` given. The enum is now
  `CaseIterable`. `.todo`, `.inProgress` and `.done` are unchanged; only the mark is coloured.
- **Notice can be dismissed (decision 243, GAP-356).** `onDismiss` and `dismissLabel` ("Dismiss notice" by
  default) are new on every `KozmosNotice` initialiser. Given `onDismiss`, a close (`x`, 16) ends the summary's
  row, after More, so it sits at the top end either way, in the tone's colour; its target is a 44 content shape
  held to the ×'s 16, so a notice with its mark keeps its height. VoiceOver reads it as a button named
  `dismissLabel`. The notice does not hide itself: the product takes it away. No swipe.
- **KozmosDialog's close is Drawer's (decision 245, GAP-360).** Its glyph is Foreground/400, muted grey, as
  Drawer's is (was Foreground/500), and over media it sits on the dialog's surface with no edge (it had the
  subtle border). `showsCloseButton`, true by default, already drew no close when false, as React's new `showClose` does.
- **KozmosDialog takes `closeLabel`, and is a modal VoiceOver's escape closes (review of decision 245).** Both
  initialisers take `closeLabel`, "Close dialog" by default as before, to name the close in the product's words,
  as React's `closeLabel` does. The dialog's surface is now a modal to VoiceOver and takes its escape gesture (a
  two-finger Z), which closes it as Drawer's panel does, so a dialog with `showsCloseButton: false` has a way out
  besides the scrim. Nothing is drawn differently.
- **A fixed KozmosDrawer is a modal VoiceOver's escape closes (review of decision 245).** Its panel is now a
  modal to VoiceOver and takes the escape gesture, which closes it, as the inline drawer's panel and
  KozmosDialog do, so a drawer with `showsCloseButton: false` has a way out besides the scrim. Nothing is drawn
  differently.
- **Drawer's and Dialog's close are one close, Figma's (decisions 251 and 253, GAP-372).** Both draw Pointr's
  `x-close`, the cross Figma draws for every close and the web now draws, at 16, stroked 2 × 16 / 24 with round
  caps (about 9.3 points across), in Foreground/400, centred in a 44 target; it was SF Symbols' `xmark` at 14,
  semibold (11.5 across). The glyph is `x-close` by name, generated from `@kozmos-ds/icons` (decision 251 drew
  Pointr's `x`, 8 across, until decision 253 ruled every close `x-close`). The close's place, its colour and
  Dialog's circle over media are unchanged.
- **Every close, remove and clear draws Pointr's `x-close`, at the size the web draws it there (decision 253).**
  Each drew SF Symbols' `xmark`, at its own size and weight; each now draws Figma's cross, stroked 2 × size / 24
  with round caps, in the colour it had: Chip's and Tag's remove at 12, SearchBar's clear at 14, Search's,
  Combobox's, MultiSelect's and CategoryField's clear, Toast's and WayfindingCard's close, Notice's dismiss and
  RoutingInputGroup's remove at 16, POIDetailPanel's close, ClientAppBanner's dismiss and RouteSummary's End at
  20, and MapInfoPanel's and RouteSetupPanel's close at 24. FileUpload's remove, a grey filled
  `xmark.circle.fill`, is the web's: `x-close` at 16 in the ghost `KozmosIconButton`, a 44 target, so a file's
  row is taller. POICard's close, which the web's card does not have, draws as the web's card closes do,
  WayfindingCard's: the same ghost button and 16 cross. Left without `closeLabel` it still says the system's
  word for its cross in the reader's language ("Close", "Schließen"), spoken and no longer drawn. Alert's
  destructive mark, `xmark.circle`, is not a close and is unchanged.
- **`KozmosIcon("x-close")` draws Pointr's cross, not SF Symbols' `xmark` (decision 253),** and so does its
  alias `close`, at the icon's size.
- **`KozmosIcon` no longer takes the names `x` and `delete` (decision 253).** The web registry dropped the
  aliases `x` → `x-close` and `delete` → `trash-01`: Pointr's `x` is another cross and Pointr's `delete` a
  backspace key, so each drew another icon than Figma's under its name. Pass `x-close` (or `close`), or
  `trash-01`. Notice's dismiss names `x-close`.
- **KozmosDrawer takes `closeLabel` (GAP-372).** Every initialiser takes `closeLabel`, after
  `showsCloseButton`, "Close drawer" by default as before, to name the close in the product's words, as React's
  `closeLabel` and KozmosDialog's do. Fixed or inline, with a title or a label.

## 0.18.0 — repository snapshot

- **RouteProgressRail's route form draws the next waypoint and the visitor walking (decision 237).** With
  `activeLeg`, only the next waypoint carries its symbol (the host's `activeWaypointId` while it is still
  ahead, else the first ahead); the rest ahead are 6-point dots, a passed waypoint is no longer drawn, and
  nothing is drawn at 0 or 1, where the bar ends in its plain 10 dots. Every valid label is still in the
  VoiceOver label. The bar is 4 tall (was 6), centred in the 48, and the axis is inset 14 (was 12). The
  location dot is now a 28 disc in the themed primary button's colours with a 2 ring of background/0, drawn
  over every waypoint. `traveller:` is new, `KozmosRouteTraveller` `.walking` (default) or `.wheelchair`:
  the walking figure steps through its 8-frame walk cycle (110 ms a frame) while the position moves and for
  1.2 s after, and otherwise, with Reduce Motion on, on a static rail or with `motion: .none`, rests on frame
  3; the wheelchair is still. The figure is mirrored right to left. The step-disc form is unchanged.
- **RouteProgressRail's route form: passed waypoints stay gone, and a pause stops the walk.** With no
  position (no `progress`, a static rail, or `progress` outside the leg) and a valid `activeLeg`, a waypoint at
  or before the leg's start counts as passed and is drawn neither as the next symbol nor as a point; with a
  known position the rule is unchanged, and every label is still in the VoiceOver label. The walk cycle turns
  only while the position moves and `motion` is `.directional`: `motion: .none`, the default, stills the
  walker as it stills the flow. A change that is not a move (pausing, going static) now stops the walk, and
  it walks again only on the next move; before, resuming within 1.2 s walked with no move. The figure steps
  exactly on its 0.11 s frames. No API changes.
- **MapStatusPill takes route notices (GAP-338, decision 233).** `KozmosMapStatusPillTone.info` is new: a
  `switch` over the tones that has no `default` must add it. Every pill's words are 12 on 15, the caption
  style, beside a 20 mark (were footnote 13 on 16 and 24); a product's own `KozmosIcon` is drawn at 20 there
  whatever size it asks for. The words run to three lines, the last ending in "…", and VoiceOver hears all
  of them. `KozmosMapStatusPill.maxCharacters` is 60; a debug build logs once past it. `.warning`, Turn
  Back, draws `turn-back`, never mirrored.
- **AdaptiveMapShell keeps the status between the bottom corners.** With no 128-wide middle slot it is
  masked and still read, where it used to rise above them.
- **ManoeuvreCard sizes itself by its own width (decision 235).** From 343 points wide, a 375-point
  phone's card, the instruction is 24 medium on a 30 line, the detail 17 on 22 (the body style) and the arrow
  40 in a 40 box; below 343 the card keeps the sizes it had, title 3 semibold, the subheadline and the arrow
  in a 32 box. The card reads its own outer width, so a split screen or a narrow column gets the compact card.
  Both sizes grow with Dynamic Type. On a phone it starts from the window's width, so it is large from its
  first frame, and its own width corrects that guess in a narrower place. No API changes.
- **DynamicIsland at Apple's Live Activity sizes (decision 240; GAP-343, GAP-344, GAP-346).** Compact is a 240 × 36.67 capsule (was 44 tall), its leading glyph (36.67 − 16) / 2 from the round end; minimal is 36.67 tall and 36.67 to 45 wide by its content (was a 56 circle); expanded is the window less 11 at each side, at most 408 (371 on a 393 phone), 84 to 160 tall by its content, clipped beyond (was at most 360 wide, always 160 tall). A new initialiser takes ActivityKit's four regions, `expandedLeading:`, `expandedTrailing:`, `expandedCenter:` and `expandedBottom:` (leading and trailing at the ends of a top row, center under them, bottom across); the free-form expanded content stays. The spring between states now follows Reduce Motion: with it on, the island changes at once. `KozmosDynamicIslandTests`. Added to this snapshot on 10 Dec: #677 changed the source without an entry.

## 0.17.4 — repository snapshot

No native source change since 0.17.3. The 0.17.4 changes (React defects GAP-295–297 and GAP-303–312 found by the Vue port, FeedbackCard's comment box on the field wash for GAP-311, and the recipes waves V3 and V4 of the Vue port share with React) are in React and the stylesheet only. This entry does not announce a native registry release.

## 0.17.3 — repository snapshot

No native source change since 0.17.2. The 0.17.3 changes (the recipes wave V2 of the Vue port shares with React, and GAP-292's radio card edge in Safari) are in React and the stylesheet only. This entry does not announce a native registry release.

## 0.17.2 — repository snapshot

No native source change since 0.17.1. The 0.17.2 web fixes (GAP-287 to GAP-290) are in React and the stylesheet only. This entry does not announce a native registry release.

## 0.17.1 — repository snapshot

No native source change since 0.17.0. The GAP-206 sets' Code Connect (#602), recorded under 0.17.0 below, landed after the commit tagged `@kozmos-ds/react@0.17.0`: pin `@kozmos-ds/react@0.17.1` or later for it. This entry does not announce a native registry release.

## 0.17.0 — repository snapshot

Native source changes since the 0.13.0 repository snapshot below, at the commit tagged `@kozmos-ds/react@0.17.0` (`ecdcdb3a`, 22 Nov 2026). The 0.14.0 to 0.16.0 releases cut no native snapshot, so their native changes are here too: pin a tag at or after the release a change names. This entry does not announce a native registry release. The web package has its own [changelog](../react/CHANGELOG.md).

### Added

- **Code Connect for the GAP-206 sets:** Figma's new sets for the map and route parts now show SwiftUI in Dev Mode. `KozmosMapStatusPill` maps `Tone` to `tone`, `Status Text` to the words and `Show Mark` to `showsIcon`; `KozmosMapAttribution` its `Appearance`, both credits and `Show Brand`; `KozmosMapInfoPanel` its `Content` (Default, ExpandedFAQ with `expandedFAQ`, Minimal a title alone), `Title Text` and `Introduction Text`; `KozmosPOIResultGroup` its `State` (`defaultExpanded`) and `Hide Text`; `KozmosRouteLocationField` each `State` (Search, Loading, Empty and Error as `status` with no place, Resolved as the place with its label and description); `KozmosRouteSetupPanel` its `State` (`ready`, `pending`), `Presentation`, title and description, holding two fields; `KozmosArrivalPanel` its `State`, `Presentation`, words, metrics and image; `KozmosClientAppBanner` its words and `Show Dismiss`; and `KozmosSurface` its `Variant`. Not mapped, as a snippet cannot name them: the brand marks (`Show Brand` on MapInfoPanel), the nested buttons' labels, `Show More Text` (a function of the count) and ClientAppBanner's `Layout`, which is how the width falls.
- **Code Connect for 0.17.0's Figma properties, after the owner's Update:** Chip's `Emotion` maps to `emotion`, EmptyState's `Tone` to `tone`, Tooltip's `Tone` to `tone`, Avatar's `Size` to `size`, Select's `Variant` to `variant` (`.ghost`), PageHeader's `Show Title Addon` and `Addon Text` to `.titleAddon { KozmosTag(_:emotion: .alert) }`, Table's `Selectable` to the selecting `KozmosTable(_:selection:rowSelectLabel:)`, Tree's `RowFill` to `rowFill` and its parent and generic rows' `Mixed` to a parent with one of its two rows checked under `.independent`, Radio's and SegmentedControl's `Mixed Text` to `mixedLabel`, the pickers' and MultiSelect's `Reset Mixed`, `Mixed Text` and `Reset Mixed Text`, Combobox's, Listbox's and MultiSelect's `Show Media` and `Show Trailing` to each option's `media` and `trailing`, Dialog's `Content=Media` (`.media(bleeds: true)`) and `Content=Full` (`size: .full`), FileUpload's `Content=Button` (`variant: .button`), Input's `Action=Edit` (`.edit(onEdit:)`), and SplitButton's menu to the items its open menu draws. New connects for `KozmosChipInput`, `KozmosSpriteIcon`, `KozmosCodeBlock` and `KozmosDescriptionList`. Not mapped, as SwiftUI has no API for them: Table's `Sortable` and `Numeric Column`, a child tree row's `Mixed` (SwiftUI draws the dash from the rows under a row) and SplitButton's `Menu Open`.
- **What a travel time includes (GAP-047, decision 209):** `KozmosTravelEstimatePresentation` takes `breakdown`, a list of `KozmosTravelEstimatePartPresentation` (`kind`: `KozmosTravelEstimatePartKind` `.walking`, `.securityQueue`, `.liftWait` or `.other`; `durationSeconds`; `label`, already localized with the time in it), last with a default of nil, so every call compiles; `breakdownLabel` joins the parts' labels by " · ", leaving out empty ones, as React's cards do. `KozmosPOIResultCard` draws the line under the travel time, in caption type in foreground/400, trailing and wrapping within 128, and VoiceOver says it after the time; `KozmosPOIDetailPanel` draws it under its action strip when Navigate carries the estimate, in the card's muted colour and hidden from VoiceOver, and Go's value says it after the estimate ("12 min · 400 m, Includes security (about 8 min)"). Without a breakdown both draw and say what they did before, so no image test changes. `KozmosTravelEstimateBreakdownTests`; `AfterSecurityResult` compiles the docs tab.
- **`KozmosBadge` is on Chip's scale (decision 93, GAP-147):** `.sm` 28, `.default` 32 and `.lg` 36pt tall, an `.icon` Badge 32 square, where every size was 44. A status, not a control: nothing on it changes when pressed. Breaking for a layout that counted on 44. `KozmosBadgeScaleTests`.
- **`KozmosSpriteIcon`, new (decisions 86 and 219, GAP-150):** one cell of a published MapLibre sprite atlas drawn as published, the type's full-colour bubble, glyph and marker dot, never tinted. `KozmosSpriteIcon(sprite:name:size:label:)`: `sprite` is the atlas's version-pinned base URL (Kozmos names no version), `name` the cell, `size` `.s16`, `.s20` or `.s24` (the default), the cell scaled into it with its aspect ratio kept. It reads `@2x.json` and `@2x.png` on a 2x screen, each atlas once per URL and scale; while it loads, or where the cell is missing, the box stays empty at its size. Hidden from VoiceOver unless `label` names it, then one image element. `KozmosSprite` holds the suffix, index, fit and crop apart from any view. `KozmosSpriteIconTests`; `DeskType` compiles the docs tab.
- **`KozmosChipInput`, new (decision 216, GAP-222):** a field that takes free text and holds each entry as a removable `KozmosChip` inside it, beside `KozmosMultiSelect`, which picks only from its options. `KozmosChipInput(values: Binding<[String]>, label:, placeholder:, disabled:, readOnly:, status:, error:, helperText:, errorMessage:, initialText:, removeLabel:, addedLabel:, removedLabel:, duplicateLabel:)`. Return or a comma adds the trimmed text; pasted text with commas or line breaks adds each part; Delete in the empty field removes the last entry, from the on-screen keyboard too (the field is a `UITextField` underneath); an entry typed again is not added and its text stays. Each chip's remove is named by `removeLabel` ("Remove {entry}"), and each change is posted as a VoiceOver announcement in the product's words (`addedLabel`, `removedLabel`, `duplicateLabel`). The field is MultiSelect's, with no clear and no chevron. Code Connect maps its Figma set: Label, Placeholder, Helper and Error Text, State and Content. `KozmosChipInputTests` (hosted on the simulator); `PlaceKeywords` compiles the docs tab.
- **`KozmosChipInput` sends React's analytics events (GAP-234's follow-up):** `entry_added` for each entry an edit adds (a comma, a pasted list or Return), never for an entry already in the field, and `entry_removed` for each entry removed, by Delete in the empty field or by a chip's remove, each with the entry as `value` and `ChipInput` as the component, to `\.kozmosAnalytics`. A read-only or disabled field sends nothing, as it changes nothing. `docs/analytics-events.json` marks both sent on SwiftUI. `KozmosChipInputTests.testEachEntryACommaAPasteOrReturnAddsSendsEntryAddedAndADuplicateNone`, `testDeleteInTheEmptyFieldAndAChipsRemoveSendEntryRemoved`, `testAReadOnlyOrDisabledFieldSendsNothing` (hosted on the simulator).
- **Wave C1, fields, options and uploads (0.17.0):**
  - **`KozmosFileUpload` takes `maxSize`, `maxFiles` and `multiple` (GAP-280, decision 88):** a file over `maxSize` (bytes, `Int64`), or a pick past `maxFiles`, is turned away and the files held stay; the refusal is said under the part in danger/600, in `tooLargeLabel` (the file's name and the limit as React writes it, "2.0 MB") or `tooManyFilesLabel` (the count), React's English by default. The importer takes several files when `multiple` is true, or when `maxFiles` is over 1 and `multiple` is unset; each file held is listed with its own remove button, and `onFilesChange` is told the files held after each pick or removal. All are last in the initialiser with defaults, so every call compiles and draws as it did. Tests: `KozmosFileUploadLimitsTests`, `KozmosFileUploadLimitsHostedTests`; DocSnippet `FloorPlans`.
  - **An option's media and trailing words (decision 215, GAP-282, GAP-260):** `KozmosListboxOption(media: KozmosOptionMedia(imageURL:initials:), trailing:)`, drawn by `KozmosListbox`, and so by `KozmosCombobox` and `KozmosMultiSelect`: the `.sm` `KozmosAvatar`, 24, before the label (its initials by default the label's first letters), hidden from VoiceOver, and the trailing words muted before the check, said as the row's hint. Rows without them are drawn as before. Tests: `KozmosListboxOptionSlotsTests`, `KozmosListboxOptionSlotsHostedTests`; DocSnippet `ClientList`.
  - **`KozmosListbox(activeValue:)` (GAP-260):** the option a product has made active, drawn with the hover fill as React's active row; a chosen row keeps its own fill. Tests: `KozmosListboxOptionSlotsTests`.
  - **Read only and errors on the field (GAP-235, GAP-236; decision 222):** `KozmosInput`, `KozmosNumberInput`, `KozmosPasswordInput`, `KozmosCombobox`, `KozmosMultiSelect` and `KozmosOTPInput` say "Read only" (`readOnlyLabel`, last, for a product's own words) and their error message as the field's accessibility hint, after OTPInput's digit count. A read-only field is drawn read only, not disabled (decision 222): its value at full strength in place of the text field, selectable and copyable (a hidden password as dots, never copied), one VoiceOver element saying its name, value and "Read only", never "dimmed"; so are `KozmosDatePicker`, `KozmosTimePicker`, `KozmosDateRangePicker` (their value as the compact picker writes it) and `KozmosColorPicker` (its swatch and value, no button), each with `readOnlyLabel`. Disabled and read only draws disabled. No image test or snapshot draws a read-only field, so none changes. Tests: `KozmosFieldStateTests`, `KozmosReadOnlyFieldTests`, `KozmosReadOnlyFieldHostedTests`.
  - **`KozmosAvatar(size:)` (decision 221):** `KozmosAvatarSize.default`, 40, or `.sm`, 24 with its initials in the caption type, last with a default, so every call is unchanged. An option's media is the `.sm` Avatar, so a row with a logo keeps the list's row height (`KozmosListboxOptionMediaHeightTests`). DocSnippet `ClientMark`.
- **`KozmosToast` takes tones (GAP-167):** `tone: KozmosToastTone` (`.neutral`, the default, `.success`, `.info`, `.warning`, `.critical`), before `onAction`, as React's and Compose's toasts take them: a tone draws Notice's mark for it at the start, 16, in the tone's text colour, 16 from the words; neutral draws none and the toast is as it was. Code Connect maps Figma's `Tone` on both sets. `KozmosToastToneTests`; `LocationSavedToast` compiles the docs tab with `tone: .success`.
- **`KozmosPOIDetailPanel` takes the product's own content (GAP-131):** a trailing `content` view builder, drawn last in the body, inside its padding and its scroll: a place's QR code. With none the card draws as it did. `KozmosPOIDetailContentSlotTests`.
- **`KozmosBottomNavigation(inset:)` (GAP-245):** `true` puts 8 between the bar's top line and its tiles, where it is 4, so a selected tile's fill clears the line; `false` by default, before `onSelect`. `KozmosBottomNavigationInsetTests`.
- **`KozmosCheckbox` has a mixed state (decision 188):** `KozmosCheckbox(checked: Binding<KozmosCheckboxState>, …, mixedLabel:)`, beside the `Binding<Bool>` initialiser, which is unchanged. `KozmosCheckboxState` is `.unchecked`, `.checked` or `.indeterminate`, React's `checked="indeterminate"`. Mixed is painted exactly like checked, the theme fill with its edge, with React's dash (its `Minus` at 16: 28/3 long, 4/3 thick, round caps) for the tick, the one `KozmosMixedDash` Switch and ToggleButton draw, disabled and in error too. VoiceOver says its value as `mixedLabel`, "Mixed" unless the app gives its own word, and it is still a toggle; a tap on a mixed checkbox sets the binding to `.checked`, and `checkbox_toggled` reports `checked: true`, as React's does. Code Connect maps Figma's `Checked=Indeterminate` to `.indeterminate`. `KozmosCheckboxMixedTests` and `KozmosControlDescriptionAccessibilityTests.testAMixedCheckboxSaysMixedAndActivatingItChecksIt`; `FloorFilter` compiles the docs tab.
- **`KozmosSwitch` and `KozmosToggleButton` have a mixed state (decisions 188 to 190):** `mixed`, `mixedLabel` ("Multiple values"), `onResetMixed` and `resetMixedLabel` ("Reset to multiple values"), the last parameters of each initialiser, so every call that compiled still compiles and draws as it did. A mixed switch is its track filled with the theme fill as when on, no thumb, and Checkbox's dash (React's `Minus` at 16) in the thumb's colour in its middle; a mixed toggle is a dashed edge in the theme fill (3 and 3) on background/100 under foreground/0, with the dash before its label. iOS has no mixed state for a switch or a button, so both say `mixedLabel` as their value, where the switch says on or off, and the toggle is never selected. A tap turns either on; hold `checked` or `isOn` false while mixed, so the tap changes the binding and the product clears `mixed`. `onResetMixed` draws `KozmosMixedReset` under the control once it is no longer mixed (never while a switch is disabled); pressed, VoiceOver moves back to the control. Code Connect maps Figma's `Checked=Mixed` (Switch) and `State=Mixed` (ToggleButton).
- **MultiSelect, TimePicker, DatePicker and DateRangePicker can stand for several values at once (GAP-255, decision 188):** `KozmosMultiSelect`, `KozmosTimePicker`, `KozmosDatePicker` and `KozmosDateRangePicker` take GAP-153's `mixed`, `mixedLabel` ("Multiple values"), `onResetMixed` and `resetMixedLabel` ("Reset to multiple values"), after their other parameters, so every call that compiled still compiles and draws as it did. A mixed MultiSelect draws no chips and no clear, and the mixed label is its empty field's placeholder, which VoiceOver reads with it, once; its list checks no option, and a choice writes that option alone to the binding, never added to the values the field hid. A mixed time or date field keeps the system's compact picker (decision 104) under the mixed label, drawn in the placeholder's colour: the picker is all but clear and kept from VoiceOver, which hears one element, the field's name with the mixed label as its value, and a tap or VoiceOver's double tap on the words still opens the system picker, whose choice writes the binding. A mixed DateRangePicker is one mixed range: both fields show the mixed label, the preview does too, and one reset sits under the two. The product clears `mixed` when the binding is written. `onResetMixed` draws the reset under the field once it is not mixed, never while it is disabled or read-only, and moves VoiceOver to the field (a range's start field) when pressed. `KozmosMixedPickerTests` (hosted on the simulator).
- **`KozmosRadioGroup` and `KozmosSegmentedControl` take a mixed state (decisions 188 and 191):** `mixed`, `mixedLabel` ("Multiple values"), `onResetMixed` and `resetMixedLabel` ("Reset to multiple values"), React's names, with defaults, so every call that compiled still compiles and draws as it did. Mixed, no option shows as chosen, whatever the options' `selection` holds, and the mixed label is drawn under the options in a field's helper type and read after them: an option has no mixed state for VoiceOver to say. A choice writes the binding and the product clears `mixed`; once it is no longer mixed, `onResetMixed` offers the reset under the options, never while disabled (`KozmosRadioGroup` takes `disabled` for it), and VoiceOver goes back to the chosen option. Code Connect maps Radio's `Checked=Mixed` and SegmentedControl's `State=Mixed` to `mixed`, and `Mixed Text` to `mixedLabel`. `KozmosMixedGroupTests`, and the compiled docs snippets `AccessAcrossSelection` and `MondayAcrossSelection`.
- **`KozmosSegmentedControl`'s options shrink to their words in a narrow space (GAP-267, decision 201):** each keeps 97, 117 or 137 by `size` when there is room, or its words if wider, and short of room gives up its spare width down to its words, never past them, by the rule React's flexbox lays them out by (`kozmosSegmentWidths`). Three small options fit a 296 column at 95.7, 95.3 and 97; they ran 3 past it at 97 each, and German words were cut to 97. When the words alone are wider than the space the control runs past it, as it always did; it does not scroll. `KozmosSegmentedShrinkTests`, `KozmosSegmentWidthsTests`.
- **`KozmosTree(rowFill:)`, band rows (decision 196, GAP-217):** `.band` draws a selected row as the hover fill with no corners across the row and its `bleed` on both sides, over an open row's surface, with or without `divided`, and its focus ring square, as React's `rowFill="band"`. `.inset`, the default, is the pill on the control radius (16) inside the bleed, as React's inset row; it is drawn as before. Added after `disclosurePosition`, so every call compiles. `KozmosTreeRowFillTests`.
- **A checkable tree's parent can be mixed (decision 211, GAP-279):** under `checkRule: .independent`, a parent whose enabled rows below it (open or not, past any section) are some but not all checked draws `KozmosCheckbox`'s mixed look, the theme fill with its dash, and VoiceOver says "Mixed" as its value ("Mixed, Expanded"). A tap, Space or Return on a mixed parent checks it and all those rows; on a checked parent it clears it and them; an unchecked parent that is not mixed checks itself alone, as before. `.exclusive`, the default, never shows mixed and is unchanged. `KozmosTreeMixedTests`; `KozmosTreeCheckableTests.testIndependentChecksLeaveTheOthers` now checks a site and a client that is not mixed, since a mixed client checks its sites. `MixedSites` compiles the docs tab.
- **`KozmosTableRow(highlight:)` marks a row just added (GAP-276):** `KozmosTableRowHighlight.new` tints the row in the informative surface (`semanticsEmotionInformativeSurface`) when it appears, holds it three `KozmosMotion` deliberate durations and fades it over a fourth with the standard curve, 1.84 s in all; under Reduce Motion it shows and clears with no fade at the same mark. `KozmosTableRow { }` is unchanged. `KozmosTableRowHighlightTests`; `NewAccessRow` compiles the docs tab.
- **`KozmosListbox(embedded:)` (GAP-271):** `true` draws no box of its own, no surface, edge, corners or padding round the rows, for a list inside a sheet, a popover or a card (Switch client); the rows are drawn as before. `false` by default, before `onValueChange`, so a trailing closure is still `onValueChange`. `KozmosListboxEmbeddedTests`; `SwitchClientList` compiles the docs tab.
- **`KozmosDescriptionList`, new (decision 199, GAP-221):** a label over its value with no field chrome, a record's read-only view. `KozmosDescriptionList(layout:)` stacks its items (`.stack`, the default) or sets them side by side, wrapping (`.row`); `KozmosDescriptionListItem` takes a value in words (`label:value:`), a yes or no in words (`label:isOn:yesLabel:noLabel:`, "Yes" and "No"), or any view, tags among them (`label:value:` with a view builder), each with an optional trailing action, such as a Copy `KozmosIconButton`. The label is 12/16 in foreground 400 over the value, 14/20 in foreground 100, 4 apart, 16 between items. VoiceOver hears each item as one element, its label, then its value; the action is its own element. Code Connect maps its Figma set: Layout, each item's label and value, and Action. `KozmosDescriptionListTests`; `UnitDetails` compiles the docs tab.
- **`KozmosFileUpload` takes a button form (GAP-274, decision 88):** `variant: KozmosFileUploadVariant = .dropzone`, last, so no call changes. `.button` draws, in place of the drop area, the outline `KozmosButton` at its default size with the upload icon and `browseLabel`, "Choose file" unless the product passes its own ("Add logo"), as React's `variant="button"`. It opens the same importer, of the same types (images with `preview: .image`), and what is chosen shows as the drop area's does: the file's row, or the image preview, which gives way to the button again when removed. `browseLabel` is now `String?`, nil by default: the drop area's words stay "Tap to upload file". Tests: `KozmosFileUploadButtonTests`; DocSnippet `ClientLogoButton`.
- **`KozmosSelect` and `KozmosSelectField` take a ghost trigger (decision 151, CLOUD-UI-009, decision 88):** `variant: KozmosSelectVariant = .default`, last before the content. `.ghost` draws no edge and no fill at rest and is as wide as its value and chevron, as React's `SelectTrigger variant="ghost"`; its Menu draws the hover fill (`semanticsHoverFill`) while pressed, and in error it keeps danger/600's edge. Tests: `KozmosSelectGhostTests`; DocSnippet `LevelControl`.
- **`KozmosEmptyState` takes a `tone` (GAP-213, decision 194):** `tone: KozmosEmotion?`, after `listLabel` on both initialisers, nil by default, so no call changes. Set, the empty state is the emotion's card, as React's `tone`: the emotion's surface, a 1pt edge in its text colour, the container's corners (`semanticsRadiusContainer`), its padding as before; the title, the description, the list and the progress line's words in the emotion's ink (onSurface, 4.5:1 on the surface in both themes); the icon in the emotion's text colour on a disc of the page's colour (background/0), where text on the page clears 4.5:1. The bar and the action are unchanged. `KozmosEmptyStateToneTests` draws every emotion in light and dark; `MapContentEmpty` compiles the docs tab.
- **`KozmosChip` takes Tag's six emotions (GAP-170, decision 200):** `emotion: KozmosEmotion?`, after `variant` on both initialisers, nil by default, so no call changes. Set, it decides the colours whatever the variant: at rest the emotion's surface, its ink (onSurface) for the words, the icon and the remove mark, and a 1pt edge in its text colour; selected, filled and edged with its text colour, the words in the page's colour (background/0), the pair text-on-page already clears 4.5:1 in both themes. The variants keep their own drawing and map to emotions as neutral to `.neutral`, brand to `.themed` and destructive to `.danger`. Selection, removal and VoiceOver are as before. `KozmosChipEmotionTests`; `FieldStatusChips` compiles the docs tab.
- **`KozmosPageHeader` takes a `titleAddon` (decision 210):** `.titleAddon { … }`, a view beside the title such as a status `KozmosTag`, as `KozmosListItem`'s. It is 8 after the title and before the info button, centred on the title's first line, and makes the header no taller; where the line has no room for the title's own width and the addon, the addon goes under the title, 8 below, at its start (the right, right to left). It is its own VoiceOver element, read after the title: the heading is the title alone. Without it the header is drawn as before. `KozmosPageHeaderTitleAddonTests`; `MapContentHeader` compiles the docs tab.
- **`KozmosDialog` takes media above its title, and a full size (decisions 195 and 202, GAP-214 and GAP-259):** `.media(label:bleeds:_:)` sets an illustration or a photo above the title, 16 over it, inside the 24 of padding or, with `bleeds: true`, out to the dialog's edges and top corners, which the dialog's corner rounds; the close then keeps the dialog's top corner, 24 in, over the media on a surface of its own. Unnamed media is hidden from VoiceOver; `label` names it as one image. `size: .full` (`KozmosDialogSize`, on both initialisers, last, so every call that compiled still compiles) is the window less 16 on each side, the content taking what the header leaves; `.default` keeps 512 at most, 32 in. `KozmosDialogFullAndMediaTests` (drawn); `AnalyticsInvite` and `ImagePreview` compile the docs tabs.
- **The display size (decision 203, GAP-272):** `KozmosText(style: .display)` and `KozmosHeading(_:level:size: .display)` (`KozmosHeadingSize`) draw the one display size, 48pt bold, from the display type tokens (`KozmosDimensions.semanticsTypographyDisplaySize`, `…DisplayLineheight`, `…DisplayLetterspacing`; `KozmosTypography.displaySize`, `.displayLineHeight` and `.display`), growing with Dynamic Type along the large title's curve as Heading 1 does. Wrapped, its lines are SF Pro's own 57.3pt apart, not the web's 54: SwiftUI ignores a negative line spacing (measured on iOS 26). The heading keeps its level as its rank. `KozmosDisplaySizeTests`; `SignInHero` and `VisitorCount` compile the docs tabs.
- **A disabled Button is drawn from the disabled pair, not at half (decision 197, GAP-218):** `KozmosButton`, `KozmosIconButton`, `KozmosFloatingActionButton`, `KozmosSplitButton` and `KozmosMapControlButton` draw their words, icon, mark and spinner in `KozmosColors.semanticsDisabledForeground` (foreground/400 light, #A29D90 dark) while disabled, and no opacity is set, by them or their button style. A filled variant (default, destructive, secondary, subtle, and any emotion on a filled variant) takes `semanticsDisabledFill` (background/100) under them, and so does ghost (an emotion's ghost and the icon-only ghost IconButton too), so a disabled ghost never reads as an enabled grey one; outline keeps its ground and its edge takes the foreground; link gains no fill; glass keeps the glass. A map control's surface is its fill: disabled, on or off, tinted or filled, it is the disabled fill under the disabled foreground. A disabled IconButton's counter is the pair inverted, its pill the disabled foreground and its digits the disabled fill. Loading is busy, not unavailable: a loading Button, IconButton or map control takes no touch, and VoiceOver hears it dimmed, but it keeps its variant's fill, edge and words at full strength, the spinner in the words' colour; one both disabled and loading draws the pair. SplitButton's two halves both take the pair, their seam unchanged. Each also draws the pair under SwiftUI's own `.disabled(true)`, which is how `KozmosFloatingActionButton` and `KozmosSplitButton`, which take no disabled parameter, are disabled. They are still disabled: no touch, and VoiceOver hears them dimmed. At half, a white label on the theme fill read 2.24:1 on a white card. Other parts keep their own disabled looks. `KozmosDisabledPairTests` (drawn in light and dark; hosted on the simulator for the button styles and SplitButton's `Menu` half); `testADisabledResultActionIsDrawnFromTheDisabledPairInLightAndDark` replaces the result action's half-opacity test, and `KozmosButtonImageSnapshotTests`' `disabled` and `loading` references are recorded again on the pinned simulator. `TourNextButton` compiles the docs tab.
- **`kozmosTooltip` takes a tone (decision 192, GAP-210):** `.kozmosTooltip(_:side:tone:isAccessibilityHint:)` and `KozmosTooltip(text:side:tone:isAccessibilityHint:)` take `tone: KozmosTooltipTone`, `.default` (the popover surface, as before) or `.inverse`, React's `tone="inverse"`: the bubble and its tip in `KozmosColors.semanticsInverseSurface` (#2E3138 light, #D1CEC7 dark) under `semanticsInverseOnsurface` (white light, black dark), its 1 of edge in the surface, so it is the default bubble's size. The inverse bubble casts its shadow as one, so the shadow does not smudge its words. Defaulted, so every call draws as it did. `KozmosTooltipToneTests`; `SelectionHint` compiles the docs tab.
- **`KozmosFileUpload` shows a chosen image (GAP-270):** `preview: KozmosFileUploadPreview` (`.none`, as before, or `.image`), `changeLabel` ("Change") and `previewAlt`, after the labels, so a lone trailing closure is still `onFileSelected` and every call that compiled still compiles and draws as it did. With `.image` the importer offers images unless `allowedContentTypes` names others, and the chosen image is drawn, read inside its security scope, as a 40 round thumbnail on the file row's surface, KozmosAvatar's size and shape, beside its name, with an outline `KozmosButton` of `changeLabel`, which opens the importer again, and the remove button. VoiceOver reads the thumbnail as an image named `previewAlt`, the file's name unless one is given, then the name, Change and `removeLabel`; removing it brings the drop area back. `KozmosFileUploadPreviewTests` (hosted on the simulator, with a PNG on disk).
- **A checkable tree, and the disclosure at a row's end (GAP-277):** `KozmosTree(checkable:checkRule:disclosurePosition:)`. A checkable tree draws Checkbox's box on each row; its checks are the ids in `selection`. A tap, Space or Return checks or clears a row; a parent opens from its chevron, the arrows, or VoiceOver's Expand and Collapse actions. `.exclusive`, the default, clears a row's ancestors and descendants as it is checked; `.independent` leaves them. Each row is a toggle to VoiceOver, its value "Checked, Collapsed". `.end` draws the chevron at the row's end. `KozmosTreeCheckableTests`.
- **A read-only star rating shows a score to the nearest half (decision 181):** `KozmosRating(rating: Double, max:label:valueLabel:)`, new, read-only and on the stars, rounds the score to the nearest half, the doubled value rounded half up (4.3 is 4.5, 4.2 is 4, 4.25 is 4.5; `KozmosRating.roundedToHalf`), and draws the half as the filled star masked to its leading half over the empty star, the same SF Symbols, size and colours: the left half left to right, the right half right to left. VoiceOver hears the rounded value, "Rated 4.5 out of 5 stars" (`KozmosRating.defaultRatingLabel`), and a `valueLabel` you give is called with it. `init(value:)` is unchanged: editing stays whole stars. Code Connect maps `State=Default` to `init(value:)` and `State=Readonly` to `init(rating:)`, whose `Value` takes the halves. `KozmosRatingHalvesTests` (drawn, both directions).
- **`crop-01` by name:** `KozmosIcon("crop-01")` draws the Pointr Icon Library's crop outline, as the web's `<Icon name="crop-01" />` and Figma's curated icon do (the SwiftUI half of the web's `@kozmos-ds/icons` addition).
- **A tab can carry an icon, and a Select option a count (decision 132):** the SwiftUI halves of GAP-152 and GAP-164. Every call that compiled still compiles and draws as it did.
  - **`KozmosTabsTrigger(value:title:selection:icon:)`** (GAP-152): the icon is 20 square, 4 over the title, both centred, in the title's colour (foreground/0 selected, foreground/400 otherwise; a `KozmosIcon` at its default colour takes it too), and the track grows to hold the taller tab, decision 65's raised segment unchanged. Once one tab in a list has an icon, every tab in it takes that stacked height (decision 3): a tab with only words centres its title, and its raised segment fills the track whichever tab is chosen. Only a tab in a `KozmosTabsList` fills its row: one standing alone keeps its own height in a taller frame (`testATabStandingAloneKeepsItsOwnHeightInATallFrame`). A list with no icon keeps its 44 track. The stack is symmetric, so it reads the same right to left. The icon is hidden from VoiceOver: the tab is one button named by its title, selected or not. `KozmosTabsIconTests` (drawn, light and dark, both directions; `testEveryTabInAListWithAnIconTakesTheStackedHeight` chooses the word tab beside an icon tab) and `KozmosTabsIconAccessibilityTests`.
  - **`KozmosSelectItem` `count: Int?`** (GAP-164): the system menu draws only text and images, so the count is the item's subtitle, the number under its label, rather than a drawn Counter. VoiceOver reads the option as its label and count, "Gates, 12"; the menu alone would read a subtitled item by its title. The count is written once, grouped in the reader's own number format (decision 5b), and the subtitle and the spoken name take that one string: "Cafes, 1,234" in English. A chosen option is the same title and subtitle with the checkmark as its image, and the menu starts every row's words after one image column, so no count moves when the choice does (decision 1); the system menu starts a subtitle where its title starts, so counts line up at their start, not their end as on the web. The count is never part of `label`, so a trigger showing the chosen label does not repeat it. Without a count an option is drawn and read as before. `KozmosSelectItemCountTests`, and `testASelectOptionsCountIsReadWithItsLabelInTheSystemMenu` in the interaction host, which opens the real menu, reads each item's name and where it draws each count before and after the choice moves.
  - Code Connect maps Tabs' `Content` (`Label`, `Icon Over Label`) as one connection per value, with `Tab 1 Icon` to `Tab 4 Icon` as instance swaps, and Select's `Content` (`Closed`, `Open`), `Option 1 Text` to `Option 3 Text` and `Show Counts`. A text property reaches Swift as a string and `count` is an `Int`, so `Show Counts` writes the set's own counts, 128, 96 and 32, and the Figma `Option N Count` text is not carried to the snippet.
- **A field can stand for several values at once (GAP-153, decision 132):** `KozmosInput`, `KozmosNumberInput` and `KozmosCombobox` take `mixed`, `mixedLabel` ("Multiple values"), `onResetMixed` and `resetMixedLabel` ("Reset to multiple values"), with React's names. Mixed, the field shows none of its own value and the mixed label as its placeholder, which VoiceOver reads with the empty field, once (no value is set over the field's own, so an empty field that is not mixed keeps its placeholder); a mixed Combobox checks no option and empties a choice's label, though a query may be typed, and its clear empties only that query. A mixed NumberInput's steppers are disabled. The product clears `mixed` when the binding is written, so the field keeps its mixed state until it is edited. `onResetMixed` draws "Reset to multiple values" under the field once it is not mixed, never while it is disabled or read-only, and moves VoiceOver to the field when pressed. `KozmosSelect` takes `mixed`, `disabled`, `onResetMixed` and `resetMixedLabel`, and `KozmosSelect(value:placeholder:label:disabled:error:mixed:…)` draws its closed field itself: `KozmosSelectField`, new, Figma's Select, the choice, the placeholder or the mixed label, with a chevron, and `label` drawn over it, which VoiceOver says before the value. Its reset moves VoiceOver to the field. Every call that compiled still compiles. A mixed NumberInput keeps text typed into it, a "-5" or "-0.5", until it loses focus, writing the binding only once the text is a number; with a `unit` the unit stays drawn and VoiceOver hears "Multiple values, metres". `KozmosInput`'s copy action is disabled while mixed. `KozmosMixedValueTests` (the accessibility tests hosted on the simulator).
- **`KozmosEmptyState` takes `list` and `listLabel` (GAP-165, decision 132):** what to try, under the description, each item a bullet and its words in the muted foreground, from the leading edge of the 280 column, read by VoiceOver in order inside a container `listLabel` names. An empty list draws nothing. `KozmosEmptyStateListTests`.
- **A clearable `KozmosSearch` (GAP-161, decision 132):** `KozmosSearch(text:placeholder:clearable:clearLabel:onClear:)`. With `clearable: true` it draws a clear at its trailing end while it holds text and is enabled, as React's `clearable` Search: an `xmark` in foreground 400, its target the field's 44 and its height the field's. It is named by `clearLabel`, "Clear search" unless the product gives its own words. Pressing it empties the binding, calls `onClear`, sends `search_cleared` (component `Search`, no properties: the query is never sent) and gives the field the focus back. Escape from a hardware keyboard clears the field the same way while the field has the focus and holds text, and is consumed (iOS 17 and later, through `onKeyPress`), in a sheet or a popover as well, which stays up; with the field empty, Escape is left to what holds it, and a sheet or a popover is dismissed by it as it would be with no Search in it. `clearable` is `false` by default, so no call changes behaviour. `KozmosFieldEndsTests` presses the clear through VoiceOver's tree and reads the binding, the callback, the event and the focus; `InteractionTests.testSearchClearEmptiesTheFieldAndKeepsTheKeyboardInIt` and `testEscapeClearsAClearableSearchAndLeavesAnEmptyOneAlone` press it and the Escape key in the running app, and `testEscapeInASheetsSearchClearsItAndKeepsTheSheet` and `testEscapeInAPopoversSearchClearsItAndKeepsThePopover` in a sheet and a popover.
  - **`KozmosSearch` is now always 44 tall**, with the clear or without, so it does not grow when the first letter is typed. It was 38: a product's screenshots of a Search are 6 taller. `testTheFieldKeepsItsHeightWhenTheClearAppears`.
- **`KozmosNumberInput` takes a unit (GAP-098, decision 132):** `unit: String?`, drawn inside the field at its trailing end, after the value and before the increase stepper, in foreground 400 (500 disabled), and mirrored right to left; and `unitLabel: String?`, its spoken name in the product's language ("metres" for "m"), `unit` when left out. The unit is never part of the value: the field holds and parses the number alone, and the text keeps clear of the unit at any length. VoiceOver hears the value, then the unit's spoken name, once, as the field's value ("15 metres"); the drawn unit is hidden from it, and an empty field says nothing of the unit. Both are additive and defaulted. `KozmosFieldEndsTests`, and `InteractionTests.testNumberInputsUnitIsHeardAfterTheValue` and `testAnEmptyNumberInputSaysNothingOfItsUnit`, which read what VoiceOver is given in the running app.
- **`KozmosSlider`'s readout stays (GAP-163, decision 132):** `showValue: Bool` draws the value as text at the slider's trailing end, on its row, at rest as well as while it moves, as React's `showValue`: the subheadline step in tabular figures, foreground 400, dimmed to foreground 500 with the slider when it is disabled. `formatValue: ((Double) -> String)?` writes it ("60 %"); left out, the number, a whole number without a decimal point. The readout is hidden from VoiceOver, which hears the slider: with a `formatValue`, the formatted text as the slider's value in place of the number, so the two say the same once. Both are additive and defaulted; without `showValue` the slider is drawn as before. `KozmosFieldEndsTests.testTheReadoutIsDrawnBesideTheTrack`, `testADisabledSlidersReadoutIsDimmed` and `testTheReadoutIsTheNumberOrTheProductsFormat`, and `InteractionTests.testSliderReadoutIsHeardOnceFromTheSlider`.
- **`KozmosDrawer` has an inline placement (GAP-198, decisions 134, 139 and 148):** `placement: .inline` (`KozmosDrawerPlacement`, `.fixed` by default) draws the drawer in the region its parent gives it, with no scrim, as React's `placement="inline"` does: a panel beside the page, so a header above the region stays usable, the page keeps its touches, and nothing outside closes it. A left or right one floats 16 from every edge of the region, 420 wide or the region less 16 each side, as tall as its content up to the region less 16 above and below, and then scrolls, with the container's corners and its border all the way round; a top or bottom one stays at its edge, up to 360. It is a contained element named by its title (`label:` on the content-only initializer), not a modal, and VoiceOver's escape gesture closes it from inside. As the fixed drawer's are here, `left` and `right` are the leading and trailing sides and mirror right to left; React's are physical. `KozmosDrawerInlineTests`.
- **`KozmosTree` takes `divided` and `bleed` (GAP-201, decision 134):** a 1pt stroke in the border role under every row, outside its height, and an open parent row on background 50, as React's `divided` draws them; `bleed` takes both that far past the tree on each side, to the panel's edges, while the rows stay where they are. A divided tree draws its own rows, with a chevron and an "Expanded" or "Collapsed" value for VoiceOver, in place of the `List`'s, whose separators are not Kozmos's stroke; an undivided tree is the `List` it was. `KozmosTreeDividedTests`.
- **`KozmosInput` takes an `action` (GAP-154, decisions 134, 137, 164 and 165):** `KozmosInputAction.copy(label:copiedLabel:onCopy:)` copies the field's value to the pasteboard, from a read-only field too, announces "Copied" and shows a check for two seconds; `.toggle(label:icon:isPressed:)` is a button with its own name, selected to VoiceOver while pressed, drawn pressed as a pressed ToggleButton is: the theme fill 36 across inside the 44 button, 4 in from its edges, with the control radius less 4. Only `disabled` disables it. `KozmosInputActionTests`.
- **`KozmosAdaptiveMapShell` has a `status` slot and two top corners (GAP-123, SDK-UI-002, decisions 119 and 134):** `status` sits between the bottom corners, level with them, centred on the map, with the credits directly above it; with no middle slot it rises above the corners and the credits above it; with no room it is not drawn (masked, so it stays in VoiceOver's tree), and a `KozmosMapStatusPill` in it still announces. It never changes the collision insets, and it shortens only a side panel or a controls column it or the credits it raises reach. `controlsTopStart` and `controlsTopEnd` sit 16 under the top bar at the logical start and end, beside a side panel, wrap the end under the start when both do not fit, push the controls column 16 below them, and share one container named `topControlsLabel` ("Map top corner controls"). They pad the camera's top only with `controlsPadCamera`, React's name; the `controls` column pads it whatever that says, as it always has here. With no room above the sheet they stay in the hierarchy and leave the screen, interaction and VoiceOver, as the bottom corners do. `KozmosMapShellStatusTopCornersTests`.
- **`KozmosButton` takes `variant: .subtle`, `KozmosCardHeader` takes `tone:` and `KozmosCardTitle` takes `size:` (GAP-200, CLOUD-UI-001, GAP-035; decisions 132, 135 and 139), as React's do:** the subtle Button is a pale fill of its own token tier, `Components.Subtle Buttons`: theme 0 under theme 600 at rest, theme 100 under 700 focused and theme 200 under 800 pressed, its words stepping with its fill; with `emotion:` it is that emotion's pale fill, and `emotion: .danger` is the destructive tone of Pointr Cloud's Delete Feature, danger 0 under the danger text. `KozmosFillStates.subtleBackground` and `subtleForeground` choose each state's token, and the press draws its pressed token, as a filled Button's does. `KozmosCardHeader(tone: .subtle)` draws Pointr Cloud's form panel header: a theme 0 strip as wide as the card, inside its corners, at least 52 tall and taller as its content needs, 12 above and below its words, with the card's padding below the tint. `KozmosCardTitle(_:size:)` takes `KozmosCardTitleSize` `.lg` (`.title3`, the default), `.md` (`.headline`) and `.sm` (`.subheadline`), the platform's own styles, so they follow Dynamic Type (the owner's ruling of 9 Nov); unset, a title in a subtle header is `.sm`. Every new parameter is defaulted, so no call changes. `KozmosSubtleButtonTests` and `KozmosCardSubtleHeaderTests` draw them in light and dark; `FormPanelHeader` compiles the docs tab. With `actions:` (#514), the actions are centred on the line of the title's size, 24, 20 and 18 at the default text size, scaled with its style, which the title gives as an alignment guide, and in a subtle strip, `KozmosCardHeader(tone: .subtle) { … } actions: { … }`, on the strip's 28 line, centred with the title, as React's; `KozmosCardHeaderActionsTests` reads both.
- **0.15.0's layout and control props reach SwiftUI (decision 134):** the halves the web shipped in 0.15.0, with React's names, defaults and numbers. Every call that compiled still compiles and draws as it did.
  - **`KozmosNavbar` `navigationAlign`** (GAP-196): `.start`, `.center` (the default, as before) or `.end` (`KozmosNavbarNavigationAlign`), where the navigation sits in the room between the leading slots (logo, context, primary action) and the trailing ones (actions, utilities, account): right after the logo, in the middle, or beside the account, as Pointr Cloud draws its sections. Leading and trailing, so it mirrors right to left. VoiceOver's order is unchanged. `KozmosNavbarNavigationAlignTests`.
  - **`KozmosSidebar` `inset`** (GAP-199): `.flush` (`KozmosSidebarInset`, `.default` by default) drops the 24 above the first slot, on both initializers, so a rail's first item sits flush under a fixed header; the bottom keeps its 24, and with a header the 16 under it stays. React also drops its navigation's own 16 there; SwiftUI's navigation has none, and its items ring their focus on their own edge. `KozmosSidebarInsetTests`, hosted on the simulator, as ImageRenderer draws nothing in a ScrollView.
  - **`KozmosIconButton` `counter`** (GAP-197): `counter: Int?` and `counterLabel: (Int) -> String` draw a `KozmosCounter`, small, in the brand fill, over the icon's top-trailing corner: its bottom edge on the button's centre line and its leading edge 2 past it, at 44 and 48, mirrored right to left, dimmed with a disabled button, and taking no tap. VoiceOver hears the count as the button's value, after the name a caller gives with `accessibilityLabel`: "Help, 3", or `counterLabel`'s words; the drawn number is not an element. VoiceOver pauses between a name and a value itself, so React's `counterSeparator` has no counterpart. `KozmosIconButtonCounterTests` (the accessibility tests on the simulator).
  - **`KozmosCardHeader` `actions`** (GAP-169): `KozmosCardHeader { … } actions: { … }` puts what acts on the card at the header's trailing end, 16 after the title and description, which keep the room before it, 8 apart, and centred on the title's line (24 at the default text size, scaled with `.title3`), so a 44 icon button makes the header no taller. Right to left the actions are at the left. VoiceOver reads them after the title. `KozmosCardHeaderActionsTests`.
  - Code Connect maps Navbar's `NavigationAlign`, Sidebar's `Inset` and IconButton's `Counter` (and its `State` flags) as mapped properties, where it pinned the first two to their defaults. Card's `Header Actions` is not mapped: a slot has no SwiftUI mapping, so a Card instance with actions shows its snippet without them.

- **`KozmosTree` has sections, a set of selected rows, meta below the name, a menu per row, and draws only the rows in view (GAP-151 and GAP-107, decision 132):** `Node(id:value:children:meta:count:isSection:isDisabled:)` and `Node.section(_:id:count:children:)`; a section is a heading in the theme's colour with its count, the header trait for VoiceOver, over its items at its own depth, always open and never selected. `selectionMode: .multiple` (`KozmosTreeSelectionMode`, `.single` by default) with `selection: Binding<Set<String>>`: a tap adds or takes away a row (touch has no Command key); with a pointer and keyboard, Shift selects the range from the last row chosen and Command one row more, passing over sections and disabled rows; selected rows carry the selected trait. With a hardware keyboard (iOS 17 and macOS 14 on), the tree is one focus stop with the arrows, Home and End, Shift ranges, Space, Return, Command-A and type-ahead. `metaPlacement: .below` (`KozmosTreeMetaPlacement`) draws a row's meta on a line under its name, so the name keeps the row's width. `contextMenu:` and `onContextMenuSelect:` give each row Kozmos's context menu. Every tree, divided or not, is now one lazy stack over the rows drawn, so a tree of 13,031 makes only a screenful; an undivided tree is drawn by Kozmos rather than a `List`, with no list separators or grouped background, as React draws it. `Node.id` is a `String` (a UUID string when none is given); `Node(value:children:)` and every earlier `KozmosTree` call compile as before. `KozmosTreeSelectionTests` and `KozmosTreeDrawingTests`; Closing a parent lets go of the rows it hides, in one write to the binding; Left from a row in a section goes to its parent row; `*` opens every parent beside the row, PageUp and PageDown move a page of rows, and the same letter typed again moves to the next match; a section is read "POI, 3,257". `KozmosTreeKeyboardTests` and `KozmosTreeSectionNameTests`. **Migration:** an undivided tree no longer looks like a system `List`, and `Node.id` is a `String`. `MapContentTree` compiles the docs tab.
- **`KozmosIcon` draws the venue set (GAP-105, decisions 119 and 121):** 15 names for a place's categories, amenities and services, `utensils`, `medical-cross`, `plane`, `clapperboard`, `graduation-hat-01`, `beaker-01`, `accessibility`, `credit-card-01`, `battery-charging-01`, `droplets-01`, `luggage-01`, `passport`, `ticket-01`, `package` and `scissors-01`, with the web's artwork rather than an SF Symbol near-miss, and 40 aliases a product already holds, a taxonomy type such as `food-beverage-space`, `boarding-gate`, `atm` or `entrance-exit` among them. A POI tag or chip with one of these as its `iconName` draws it, where it drew nothing.
  - The aliases are generated from the web's list by `scripts/generate-native-icons.mjs`, into `PointrIcons.generated.swift`, so SwiftUI keeps no list of its own, and `pnpm icons:names:check` holds all three platforms to the same names.
  - `testTheVenueSetDrawsTheWebsOutlinesByName`, `testTheVenueSetsOwnArtworkDrawsByName` and `testEveryAliasTheWebRegistryAcceptsDrawsItsName` in `KozmosIconNamesTests`.

- **`KozmosAccordion` has a boxed form, and an item can be disabled or loading (decision 149):** `KozmosAccordion(variant: .boxed)` draws each section as a box of its own, 8 apart: a hairline while closed, theme 900 with its title in foreground 1000 and its label in theme 300 while open, and the content in the page's flow 8 under its header, at the control radius. A header is 44 tall at least, this platform's target, and grows with the text; React's is the density's control height, 40 compact and 44 touch, and the page this form comes from is compact. `KozmosAccordionTrigger` takes `label`, the small line over the title, and an `icon`, both the boxed form's. Both are new in a way the look is not: a trigger took every tap until now. `KozmosAccordionItem(disabled:)` takes no tap on the item's trigger, in either form, and VoiceOver reads it dimmed; in the boxed form it is greyed with no chevron. An open item stays open and its content is left alone, as React's is. `KozmosAccordionTrigger(loading:)` draws a spinner where the chevron is and disables the trigger while it is set, in either form, and as SwiftUI has no busy state, VoiceOver reads `loadingLabel`, "Loading" unless a product passes its own, as the trigger's value. Existing calls compile and draw as they did. The boxed form is still under Reduce Motion. `KozmosAccordionBoxedTests` draws the sections in light and dark, right to left and at accessibility3 and reads what VoiceOver is given, including that a disabled or loading trigger cannot be activated. `BuildingSections` compiles the docs tab.
- **A link that leaves the app says so (GAP-202, decision 122):** `KozmosLink(_:destination:external:externalLabel:)`. With `external: true` it draws the new-tab icon after its words: Pointr's `link-external-01`, the outline `@kozmos-ds/icons` exports as `LinkExternal01` and React draws at a link's end, generated into `PointrIcons.generated.swift` for the link alone (decision 121 keeps it out of `KozmosIcon`'s names). The icon is the link's text size in whatever `.font(_:)` it is given, 17pt at the default, and grows with Dynamic Type; it is the link's theme/600, stroked 2 on its 24 grid; it sits a no-break space after the words, beside their last line, so it never starts a line alone; and right to left it is mirrored, to point to the link's end, as `arrow.up.forward` is. VoiceOver hears the link's words, then the hint "Opens in your browser", or `externalLabel`, the product's own words (empty, no hint): on a phone a link that leaves the app opens the browser, not a tab, so the web's "opens in a new tab" would be the wrong words. The icon is hidden from VoiceOver. Opening is still the system's, through the environment's `openURL`. Without `external` the link is drawn and read as before. `KozmosLinkExternalTests` reads the element VoiceOver is given and what is drawn, hosted on the simulator; the tests do not compile against the old initializer, which had no `external`.

- **A circular Progress, for a count out of a total (decision 131, GAP-038):** `KozmosProgress` takes `shape: .circular` and `size` (`KozmosProgressShape`, `KozmosProgressSize`: `.sm` 48 and 4pt, `.md` 96 and 8, `.lg` 128 and 12, the layout spacing tokens), `tone` (a `KozmosEmotion`, `.themed` by default), and `KozmosProgress(value:total:shape:size:tone:labelPlacement:label:)` draws a label in its centre or, with `labelPlacement: .end` (`KozmosProgressLabelPlacement`), beside it at the inline end: MAP-64's Level Manager's levels added. `shape` is `.linear` by default, the `ProgressView` bar as it was, and `KozmosProgress(value:total:)` compiles as before. The ring is one circle's two strokes, drawn inside its dial: the arc is the tone's emotion text colour (`.themed` is theme 600, the bar's fill) on background 100, 4.80:1 or more for every tone in light and 5.18:1 in dark, from 12 o'clock clockwise, the same right to left; SwiftUI turns a rotation the other way right to left, so the ring is drawn in a left-to-right environment, as the AI search ring is, while a label beside it follows the reading direction in an HStack. The label is the caption step, 12 on 16 at the default text size, as React's is, unless its content says otherwise, so "75%" fits on one line in an `.sm` ring. A value over the total is a full ring, as it is on the web and in Compose. Under Reduce Motion a new value is drawn there at once; otherwise it sweeps over the standard duration. The ring is one accessibility element: the label's words, wherever they are drawn, its value as a percentage and `.updatesFrequently`; an `accessibilityLabel` or `accessibilityValue` of yours replaces Kozmos's. `KozmosProgressRingTests` walks the drawn ring clockwise from 12 o'clock in both directions, measures its band at each size, reads each tone's arc and its label in the hole and beside it, its 12 on 16 and "75%" in an `.sm` ring from the ink, and reads the element VoiceOver is given. A whole `.sm` ring with no label draws a check in its hole, `check`'s symbol in the ring's tone, because "100%" is 31.8 wide at 12 in the 28.28 square that hole holds; a value over the total counts. It says 100%, as the ring's value and, with no other name, its name, and a name of yours replaces that. A label of yours always wins, in the hole or beside the ring, and `.md` and `.lg` draw no check: `testASmallRingAtCompleteDrawsACheckInItsTone`, `testTheCheckDrawsOnlyAtASmallCompleteRingWithNoLabel` and `testASmallRingAtCompleteSays100Percent` read it from the pixels and the accessibility tree.
- **`KozmosNavbar` `logoInset`** (GAP-208, decisions 147 and 150): sets `logo` in a column as wide as `KozmosSidebar`'s rail, from the bar's edge, so a Home tile sits over the rail and what follows starts past it. The column mirrors right to left. It takes no number: the rail's width is one constant, read by both parts. Held by `KozmosNavbarLogoInsetTests`.
- **`KozmosOTPInput` reports a completed code to analytics, as React's does:** when the user's typing, paste or one-time code fills the last empty cell, it sends `otp_code_completed` (component `OTPInput`, properties `["length": <the cell count>]`) through `\.kozmosAnalytics`, once. It is not sent again while the full code is edited, it is sent again once the code has been cleared and completed, and it is never sent for a code the host puts in `value` or one a shorter `length` makes full; a partial code the host put there is sent when the user completes it. It is sent from the field's edit, compared with the code the field held, never from watching the binding, so the host's binding cannot send it twice: one that submits a full code and clears it hears one completion per typed entry, and one that keeps nothing hears its first paste's. Until the host changes `value`, though, the cells keep what the user entered, as React's do, so for either host a second paste or one-time code arrives over a full code and is not reported, as React's `trackCompletion` does not report it. Until now the field sent nothing. The analytics tests are `InteractionTests`, typed and pasted with the keyboard and the edit menu, with the code set as the host: `testTypingAnOTPCodesLastDigitReportsTheCodeOnce`, `testPastingAFullOTPCodeReportsItOnce`, `testASubmitAndClearHostHearsOneOTPCompletionPerEntry`, `testAHostThatIgnoresOTPWritesHearsOneCompletionPerPaste` and the rest.
- **`KozmosOTPInput` says how many digits it takes, in the product's words:** `digitCountLabel: (Int) -> String`, "6 digits" by default ("1 digit" for one cell), is the field's VoiceOver hint, as `countLabel` and `showMoreLabel` give other parts their counted words. It is additive and defaulted, so no call changes. React names each cell "Digit 1 of 6" and takes no words for it yet. `KozmosOTPInputFieldTests.testTheHintIsInTheProductsWords`.
- **`KozmosOTPInput` takes its name's words when no label is drawn:** `fieldLabel: String`, "Verification code" unless the product gives its own, names the field to VoiceOver without a `label`; a `label` wins. It is additive and defaulted, so no call changes. `KozmosOTPInputFieldTests.testTheFieldIsNamedByItsLabelOrItsFieldLabel`.
- **`KozmosInputAction.edit(label:onEdit:)`, an edit action (GAP-212, decision 224):** a pencil at the field's end that calls `onEdit`, as React's `{ kind: "edit" }`: for a read-only value whose editor is elsewhere, Map Personas' ID and Map Style. What editing means is the product's, a sheet or making the field editable. Drawn as the copy is, the platform's pencil at 16 in the field's muted foreground in its 44 end; named "Edit" unless `label` gives the product's words; a plain button, never selected; only a disabled field disables it, read only does not. `KozmosInputEditActionTests` (four tests, hosted on the simulator) did not compile on the unfixed code, which had no `.edit`, and pass now.
- **`KozmosCodeBlock`, new (GAP-216, decision 225):** a read-only block of code, as React's `CodeBlock`: `KozmosCodeBlock(_ code:, label:, wrap:, copyable:, copyLabel:, copiedLabel:, onCopy:)`, the code in `KozmosTypography.mono(.subheadline)` in foreground/0 on background/100, on the control radius, 12 inside, selectable. `wrap: true` (the default) breaks long lines; `false` keeps each whole in a sideways `ScrollView`. `maxHeight: CGFloat?` (nil by default) caps the block so a long value never pushes the screen: past it the code scrolls inside, and a value shorter than the cap keeps its own height. With `copyable`, a 44 copy 4 in from the top end puts the code on the pasteboard, announces `copiedLabel` ("Copied") and shows a check for two seconds; `copyLabel` ("Copy") is its name, and the code is kept clear of it. A VoiceOver container named `label`, holding the code and the copy. No syntax colouring. `KozmosCodeBlockTests` (seven tests, five hosted) did not compile on the unfixed code and pass now.
- **`KozmosTypography.mono(_:)` (GAP-216):** the mono family, Semantics / Typography / Family / Mono, as the platform's monospaced design at a Dynamic Type style, as Compose's `KozmosTypography.mono`.
- **`KozmosSurface` is a view (GAP-207, decision 70):** `KozmosSurface(variant:shape:) { … }`, placed as React's `<Surface variant>` is, on the container radius (`semanticsRadiusContainer`, continuous) unless given a shape: the same solid and glass surface as `kozmosSurface(_:style:)`, solid with Reduce Transparency, and what it holds reads its variant, so muted text on glass takes the foreground colour (decision 48). It adds no padding. `KozmosSurfaceViewTests` (five tests, four hosted) did not compile on the unfixed code and pass now.
- **`KozmosTable` selects rows (decision 209, GAP-171):** `KozmosTable(data, selection: Binding<Set<ID>>, selectAllLabel:, rowSelectLabel:, selectionAnnouncement:)`, beside the initialiser without one, which is unchanged. Each row starts with a checkbox named by `rowSelectLabel`, and a first row holds the select-all box, "Select all rows", unchecked, mixed (decision 188) or checked as none, some or all rows are selected; a tap on it selects every row or clears them, keeping ids of rows the table does not draw. A selected row is on the hover fill with no divider under it (decision 207). VoiceOver hears the count as the select-all box's value and is told it when it changes: "No rows selected", "1 row selected", "3 rows selected", or the app's own words. `KozmosTableSelection` holds the rules. `KozmosTableSelectionTests`; `UserSelection` and `FloorCounts` compile the docs tabs.
- **`KozmosSplitButton`'s menu takes full items (decision 209, GAP-168):** `KozmosSplitButton(label:mainAction:items:menuLabel:)` with `KozmosSplitButtonMenuItem`'s `.action(_:icon:disabled:action:)` and `.separator`, and a `menuContent` view builder drawn after them inside the system's `Menu`. An item's icon is drawn as its `Label`'s and not read; a disabled one is dimmed to VoiceOver and does not run. The `(String, () -> Void)` items are unchanged. `KozmosSplitButtonMenuItemsTests`; `PublishTargets` compiles the docs tab.

### Changed

- **Pointr's outlines regenerated from the icon library of 19 Nov (GAP-223):** `KozmosPointrIconPaths` and the navigation glyphs carry Figma's new export of bookmark, eye, phone, stars-01, droplets-01, medical-cross, plane and navigation-pointer-01, most as one path where there were several. Each was rendered old against new: the outlines lie on their predecessors, and only a few antialiased pixels differ where strokes overlap. No icon is added or removed on SwiftUI.
- **`KozmosLineSpacingTests` and `pnpm ios:line-spacing:check` (decision 203):** every `.lineSpacing` passes one of `KozmosTypography`'s spacings, and each is measured on the simulator: it takes away no more than its text style's leading, and SwiftUI moves two lines apart by all of it. SwiftUI ignores a negative spacing past the leading without a word. `KozmosColors.swift` writes eight colours' dark white as `#ffffff`, the case of the primitive they now refer to (GAP-281); the colours are unchanged.
- **`KozmosColors.primitivesColorsWhite`, white in both themes (decision 223):** the themed Button's words and marks refer to it, not to a ramp step white in one theme only.
- **The surface modifier's type is `KozmosSurfaceModifier` (GAP-207):** it was `KozmosSurface`, a name the new view takes. `kozmosSurface(_:style:)` is unchanged; a product that wrote `.modifier(KozmosSurface(shape:style:))` writes `.modifier(KozmosSurfaceModifier(shape:style:))`, or the `kozmosSurface` modifier.
- **The glass edge reads a colour token (GAP-229, decision 208):** `.kozmosSurface(.glass)`'s 1pt edge, and so every glass part's (the guidance cards, glass buttons), is `KozmosColors.semanticsEffectGlassBorderColor` at `KozmosEffects.semanticsEffectGlass.borderOpacity`, where it was `Color.white` written in. The token is white (#FFFFFF) in both themes, so nothing is drawn differently. `pnpm tokens:glass:check` holds the edge to the token.
- **A divided `KozmosTree` draws no stroke under a selected row (decision 207, GAP-250):** inset or band. The selected fill is the stroke's own colour in dark (background/200), so the stroke could not be seen there. The row keeps its 1pt, drawn in no colour, so no row moves when the selection does. `KozmosTreeDividedTests.testNoStrokeUnderASelectedRow`.

### Fixed

- **`KozmosDrawer` rounds only the corners that face the page (GAP-252):** a drawer at an edge, fixed or inline, draws the container's 20 on its two page-facing corners and square ones at the screen's edge, on logical sides, as Compose and React do (`KozmosDrawerShape`, never mirrored, so it holds in an app that deploys to iOS 16); a floating inline side drawer keeps all four. It drew all four round. `KozmosDrawerCornerTests`, left to right and right to left.
- **A chip's remove takes a tap 44 square:** `KozmosChip`'s remove, and so each chosen option's in `KozmosMultiSelect`, took a tap only on its drawn 20, under WCAG 2.2's 24 and Apple's 44. Its target is now 44 square, as Input's and SearchBar's clears are, while the mark is drawn 20 where it was and the chip keeps its 28, 32 or 36: the target starts where the chip's words stop, so they stay the chip's, and runs through the chip's end padding and past its end, centred on the chip. The button is laid over the chip, after the chip's capsule, which bounded every tap inside it, and the chip's words have a target of their own in front of it, so a tap on them is never a remove, whatever room iOS gives a touch round the remove's target. The pointer's hover is still the drawn 20 circle. VoiceOver still hears "Remove <label>". In a `KozmosChipGroup` at its default 8 apart, a small chip's target reaches 4 into the next chip, which keeps its taps there; `KozmosMultiSelect`'s chips, small and 6 apart, reach 6. `KozmosChipRemoveTargetTests` clicks across each size on a Mac; `InteractionTests.testAChipsRemoveTakesATap44SquareWhileTheChipKeepsItsHeight` taps the target's corners on the simulator. Compose's remove already reports a 48 touch target, Compose's minimum, as Tag's does.

- **Alert and Drawer have the container's corners (decision 156):** `KozmosAlert` and `KozmosDrawer` drew the control's 16; they draw 20, `semanticsRadiusContainer`, as React's `rounded-container` and as `KozmosCard` does. `KozmosContainerCornerTests` reads the curve off the drawing.

- **`KozmosOTPInput` is one field, and takes typing:** on `main` the field hung on the first digit typed, measured on iOS 18.2 and 26.5. Each cell was a `TextField`, and a cell writes its own text back to its binding when it takes the focus and when it loses it; the field took those writes for Backspace and for typing, and moved the focus back and forth without end. It is now one text field that holds the whole code, with the cells drawn from it, as Compose's is: typing, Backspace, a paste (which replaces the code, whatever its length, as React's does), the keyboard's one-time code (`textContentType` `.oneTimeCode`), a hardware keyboard and VoiceOver all edit that field. Any decimal digit is taken as its ASCII digit ("٣" and "३" are 3), up to `length`, read code point by code point as React and Compose read it, so a digit joined by a mark or a keycap into one character keeps its value ("1́" and "1️⃣" are 1); the host always receives ASCII. Backspace from an empty cell deletes the digit before it; after the host clears the code, typing fills from the first cell; a tap on any cell focuses the field. VoiceOver hears one text field, named by `label` (or `fieldLabel`, "Verification code", without one), with the code as its value and the number of digits as its hint, where it heard six unnamed text fields; React names each cell instead. A keyboard's composition, such as a Japanese keyboard's full-width "２", reaches the field as marked text, which its delegate never sees: once committed (by `unmarkText`, by text inserted over it, or by losing the focus), what it put in is typed into the code as it is drawn then: its digits, however many, are appended as ASCII up to `length`, as React enters a composed digit at `compositionend` (a paste and the one-time code, which never arrive as marked text, still replace the code). A code the host changed meanwhile is kept, a cancelled composition enters nothing, and the field always holds the code the cells draw. A redraw no longer ends a composition. Until now the field held "1２" while the code stayed "1" (`testAComposedDigitIsEnteredOnceItIsCommitted`, `testAHostsChangeMidCompositionIsKeptAndTheCommitJoinsIt`, `testACodeClearedMidCompositionLeavesTheFieldHoldingTheCode`, `testACompositionCommittedByInsertingTextIsEntered`, `testLosingTheFocusMidCompositionCommitsIt`, `testAComposedRunOfDigitsIsTypedNotPasted`, `testACancelledCompositionAfterAHostsClearLeavesTheFieldHoldingTheCode`). Read-only, the field is no longer disabled: it takes the focus, with no keyboard, is read without "dimmed", and refuses every edit, as React's read-only cells do; `disabled` stays dimmed. VoiceOver is not told the field is read-only: UIKit has no trait or property for it. The public API is unchanged apart from the added `digitCountLabel`. The cells and caret draw as on `main`, apart from the digits: each digit's line box is now centred in its cell, as Figma's painter centres it, where the old text fields drew it a device pixel lower; the caret is as tall as UIKit makes a text field's caret in the cells' font, at every Dynamic Type size (the pull request has the measurements). `testTypingAnOTPCodesFirstDigitDoesNotHang`, `testBackspaceFromAnEmptyOTPCellMovesBackAndDeletes`, `testAfterTheHostClearsAnOTPCodeTypingFillsFromTheFirstCell`, `testPastingReplacesAFullOTPCode`, `testAPasteReplacesTheOTPCodeWhateverItsLength`, `testOTPDigitsInAnyScriptArriveAsASCII`, `testAReadOnlyOTPFieldIsReadNotDimmedAndTakesNoEdit` and `testAnOTPInputIsOneFieldNamedByItsLabelWithTheCodeAsItsValue` in `InteractionTests`, and `KozmosOTPInputFieldTests`, which reads the content type, the keyboard, what VoiceOver is given, and the field's own handling of typed digits and of read-only.

- **Content or a footer that is the card's first child pays the top (GAP-194):** `KozmosCardContent` and `KozmosCardFooter` pad their sides and bottom only, because a header above them has already paid the top. With no `KozmosCardHeader`, the content, or a footer alone, touched the card's top edge. `KozmosCard` now pays its padding above its first subview when that subview is content or a footer: 24, or 16 with `padding: .compact`, as React's card does since #421.
  - **A header-led card is drawn as before**, and so is a part that is not the card's first subview: under a header, below other content, or inside a wrapper such as a `VStack` around the card's parts (Card's Header and Full Code Connect examples). A card nested in another's content reads only its own subviews.
  - **How:** the card lays its subviews out itself, with a `Layout` (`KozmosCardColumn`). Content and a footer carry a layout value that marks them; the layout reads its first subview's and, if it is set, places the column that far down. Below the top, the subviews are sized and placed as the `VStack(alignment: .leading, spacing: 0)` the card was: `KozmosCardColumnTests` holds it to that VStack drawing the same subviews, with a spacer, a flexible part, a part of higher priority, too little height and wrapping text, and beside text aligned by its first baseline. The top is the card's, above the part, so a background a caller puts on the part does not reach it; React's is the part's own `pt-*`.
  - **A caller's padding adds, as before:** SwiftUI has no class merging, so a `.padding` on a part is applied outside it, at the top as at its sides and bottom. It does not replace the top the card now pays.
  - `KozmosCardColumnTests` measures where each part's content starts in a window, in both paddings: a header-led card, content alone, content above a footer, a footer alone, parts in a wrapper, a view before the part, a caller's padding, a part built in a `Group`, an `if`, a `ForEach` or an `AnyView`, a nested card, and a card of a given height. On the unfixed code the header-less cases fail. The signatures are unchanged.
  - **Migration:** a header-less card that made its own room above the content, with a spacer or a top padding inside `KozmosCardContent` or `KozmosCardFooter`, or `.padding(.top, …)` on the part, now gets that room twice: remove it. A spacer placed before the part, as the card's first subview, keeps the part from being first: nothing changes until it is removed. A product's screenshots of a header-less card are 24 taller (16 compact).

- **A card's title is a heading (GAP-205):** `KozmosCardTitle` was plain text, so VoiceOver's headings rotor passed every card by, where a screen reader on the web stops on React's `CardTitle`, an `h3`. It now carries the header trait (`.isHeader`), so VoiceOver says "heading" after it and a visitor can move from card to card by its title. SwiftUI's header trait has no level, and the signature is unchanged. `KozmosCardTitleHeadingTests` reads the trait off VoiceOver's tree: on each title, at both paddings, and on nothing else in the card.

- **`KozmosNavbar`'s content starts at its leading edge when no slot fills the bar:** a `navigation` of `EmptyView` takes no room, so the bar's content sat in the middle of a wide bar, with the logo 110 from the edge of a 700 bar instead of 16. Held by `KozmosNavbarLogoInsetTests`.

- **The floor switcher's tile is one button to XCUITest, as it is to VoiceOver:** `KozmosFloorSelector`'s `.collapsible` tile is given to VoiceOver as a UIKit element laid over the map control, which says whether the column is open (from iOS 18). The map control under it was hidden with `.accessibilityHidden(true)`, which hides a view from assistive technologies but not from XCUITest: XCUITest still found it, with its short label and its two chevrons, beside the element at the same frame, so `app.buttons["First floor"]` matched two and a product's UI test could not tap the tile by its name. Its accessibility is now replaced by nothing, as the accordion trigger's is, and XCUITest finds one tile. The open column's Escape shortcut, hidden the same way, was an unnamed button to XCUITest, and is no element now. VoiceOver hears what it did: the tile's name, hint and (from iOS 18) expanded status and each level's name and selected state are unchanged; touches still reach the switcher, and the Escape key command is still offered while the column is open. Measured on iOS 26.5. `InteractionTests.testAFloorSwitchersTileIsOneButton` counts the buttons XCUITest finds, closed and open: unfixed, two tiles closed, and six buttons open where there are four. `KozmosFloorSelectorTests.testTheTileIsOneElementToUITestsToo` reads the tree XCUITest reads, in the test process.
  - `testALevelIsNotHintedWithItsOwnName` read the hidden map control as a stand-in for the column's levels, which no walk in a test process reaches. It is now `InteractionTests.testAFloorSwitchersLevelsAreNotHintedWithTheirOwnNames`, which reads the levels themselves as VoiceOver is given them in the running app.

- **A part said in another language is one element to XCUITest, as it is to VoiceOver:** when a `KozmosPOIResultCard`'s name or summary has a language (`nameLanguage`, `summaryLanguage`), or a part of a `KozmosDirectionStep`, `KozmosItinerary` row or `KozmosManoeuvreCard` instruction has one (`lang`), VoiceOver is given a UIKit element laid over the part, which says each phrase in its own language. The part under it was hidden with `.accessibilityHidden(true)`, which hides a view from assistive technologies but not from XCUITest: XCUITest still found it, with its texts, beside the element at the same frame. So `app.buttons["poi-result-…"]` matched two buttons and a product's UI test could not tap the result by its identifier, and a manoeuvre's instruction was two buttons. Its accessibility is now replaced by nothing, as the accordion trigger's is, and XCUITest finds one element. VoiceOver is given what it was: the same words, speech languages, hint, identifier, traits and named actions, read in the running app before and after the fix. Measured on iOS 26.5 and 18.2; iOS 16 and 17 and Mac Catalyst were not measured. `InteractionTests.testAPartSaidInItsOwnLanguageIsOneElement` counts each part's elements, at rest and again with the result selected: unfixed, two buttons for the result, four elements with the step's identifier, two static texts in the itinerary and two buttons in the manoeuvre that say the instruction; one each now.
  - Migration, for a product's UI tests: a tagged part is now found by its whole label or its identifier, as a static text (a step, an itinerary row) or a button (a result, a manoeuvre's instruction), and its separate texts are gone. A step's identifier matched four elements before (its glyph, its instruction, its distance and time, and the element) and matches one now, the static text with the whole label, so `app.staticTexts["20 m • 1 min"]` and `app.otherElements["<the step's identifier>"]` found a tagged step before and find nothing now; a manoeuvre's own "Then 40 m" text is gone too. An untagged part keeps its separate texts.

### Added and changed

- **Buildings and sites (GAP-175):** `KozmosBuildingPresentation(id:label:siteId:floors:)` and `KozmosSitePresentation(id:label:buildings:)`, both `Sendable`, `Hashable` and `Identifiable`, are the building and the site the live map reports, as the web's `BuildingPresentation` and `SitePresentation` and Compose's types of the same names. A building's `floors` are its levels top floor first (decision 38), each once: the order `KozmosFloorSelector` draws them, so a product hands `building.floors` to it as they are. `label` is already localized, as the venue titles it, and empty when it has none. `siteId` is the id of the site the building is in, which every building in a site's `buildings` carries. `defaultFloorId: String?` (`nil` by default, last in the initializer) is the level to start on, Pointr's default for the building, by its id in `floors`, when the venue's data marks one (decision 141); the docs' `startFloor(of:ground:)` starts there, else on the ground level the product names. New types only: nothing existing changes. The FloorSelector page's SwiftUI tab draws a building's floors (`BuildingFloors`, compiled in the test target), and `KozmosBuildingPresentationTests` draws it and reads its floors top first as VoiceOver is given them.

### Added and changed

- **A product's own actions on a result and on the details card (GAP-028, GAP-130):** `KozmosPOIHostActionPresentation(id:label:iconName:disabled:)` is an action the product names, as the web's `POIHostActionPresentation` and Compose's type of the same name: its own `id`, handed back when it is pressed and never shown, its words in `label`, already localized, and an optional `iconName`, a Kozmos icon name, and `disabled`. `KozmosPOIResultPresentation.hostActions` (kept by `selecting`) and `KozmosPOIDetailsPresentation.hostActions` carry them, and JSON may leave either out. `KozmosPOIResultCard` draws a result's after its own actions, on the selected, available result, in the order given and in the same row; `KozmosPOIDetailPanel` draws the details' last in its action strip, after book and call. Each is an outlined button whose label is its accessible name and wraps, with the icon before the words (20pt on a result, 24pt on the card) hidden from VoiceOver, and none for a name Kozmos does not draw. A press reaches the new `onHostAction(actionId, poiId)`, the last parameter of `KozmosPOIResultCard`, `KozmosPOIResultList`, `KozmosPOIResultGroup` and `KozmosPOIDetailPanel`, and never selects; without it they are drawn disabled, and `disabled` keeps one inert. On the card, `hostActionStates: [String: KozmosPOIActionState]`, by `id`, gives each the disabled, loading and message states a supplementary action has. On a result a press sends `poi_result_action` with `action: "host"` and `hostActionId`, beside `poiId` and `resultIndex`, as the web and Compose do; a disabled one sends nothing. Nothing changes for a product that passes no host actions, and calls written against 0.14.0 compile as they did. `KozmosPOIHostActionsTests` and `InteractionTests.testTheDetailsCardRunsTheProductsOwnActions` (the details card's strip is a scroll view, which no walk in the test process reaches) press them; the POIResultCard and POIDetailPanel pages' SwiftUI tabs are compiled in the test target (`ResultWithReservation`, `DetailsWithHandOff`).

- **A product's muted words on glass read at 4.5:1 (GAP-203):** `KozmosText(tone: .muted)` drew foreground/400 wherever it was, so a product's own muted words on a glass `KozmosSurface` stayed grey over the map: 3.76:1 over the theme's blue room in light (#5D626F over #B8CBF8) and 3.61:1 over the amber one in the dark (#A29D90 over #4B4332), where decision 48 asks 4.5:1 over any map. Kozmos's own parts already drew their muted lines through `kozmosMutedText()`, which reads the surface they sit on. The muted tone now draws through it too, as React's `Text color="muted"` does since #416 (the website's GAP-94): on glass the foreground colour, foreground/100; on a solid surface, or on none, foreground/400, as before. A `KozmosCard` is a solid surface of its own, wherever it sits, so its muted words keep foreground/400 on glass, as `KozmosCardDescription` beside them does and React's `.kozmos-card` has it: it now says so to what it holds. Inside a guidance appearance it takes the guidance foreground, as the parts' muted lines do, except in a `KozmosCard`, which clears it, so words in a card in a themed manoeuvre card's itinerary aren't white on the card's own fill. The other tones and the initializer are unchanged. `KozmosTextMutedOnGlassTests` draws a muted `KozmosText` on a glass and a solid `KozmosSurface` over the glass stories' blue and amber rooms, light and dark, hosted on the simulator, and reads the colour its glyphs draw: on glass it failed on the unfixed code, drawing foreground/400 at 3.76:1 and 3.61:1, and draws foreground/100 now, at 10.85:1 and 7.85:1 over the same pixels; the solid guard passed before and after. A third scene puts a `KozmosCard` on the glass: the words in it drew foreground/100 until the card said it was solid, and the line beside it, the positive control, stays foreground/100. A fourth puts a card in the guidance's foreground, where the words drew nothing visible in light and pure white in dark, until the card cleared it.

## 0.13.0 — repository snapshot

Native source changes since the 0.6.0 repository snapshot below, at the commit tagged `@kozmos-ds/react@0.13.0`. This entry does not announce a native registry release. The web package has its own [changelog](../react/CHANGELOG.md).

### Fixed

- **Twelve more parts take a tap across the whole of what they draw:** a plain button takes a tap only where its label draws something, and a frame or padding over a clear background adds nothing to its target, or to the frame VoiceOver outlines, without a content shape. Measured with XCUI, each took a tap only on its words or marks: `KozmosMultiSelect`'s clear and chevron (12.3pt square and 13.3 by 8pt, in 36pt frames), an inactive `KozmosPaginationLink` (its digit, 7 by 18pt, in a 36pt frame), an unselected `KozmosSegmentedControl` segment (its word, 38 by 17pt, of 117 by 44pt), an unselected `KozmosListbox` row (its words, 43.3 by 18pt of a 312 by 34pt row), an idle `KozmosNavigationItem` (its icon and label, 85.7 by 18pt of a 320 by 44pt side item), an unselected `KozmosBottomNavigation` tile (38.3 by 37.7pt of 64 by 64pt), `KozmosRadioGroupItem` and `KozmosCheckbox` (21pt tall with a label, of a 44pt row; without one a radio was its ring and a checkbox its box, 21pt square), `KozmosSwitch` (its track, 26pt tall with its edge, and its label's words; without a label its track, 46 by 26pt), `KozmosAccordionTrigger` (its title and chevron, 18pt tall, of a 50pt row), `KozmosRating`'s thumbs (their 40pt circles, in 44pt frames) and `KozmosColorPicker`'s format box (its word, 56 by 18pt, of 72 by 36pt). Each now takes a tap across its shape, the rounded rectangle, circle or row it draws, so the pointer's hover on an iPad keeps that shape too, and VoiceOver outlines all of it. Where the part is meant to be a 44pt target it is now one, the platform's minimum: the MultiSelect's clear and chevron are 44pt square, as `KozmosCombobox`'s and React's Combobox's are (React's MultiSelect draws 28px buttons, Compose's 36dp `IconButton`s); a page link is 44pt square and Previous and Next are 44pt tall, as React's touch links are (Compose's are 36dp); a list row is 44pt tall at least, as React's rows are since decision 115 (Compose's are 36dp); a radio or checkbox without a label is 44pt square, its mark at the leading edge (React's control is 20px plus its label; Compose's radio row is full width and 44dp tall, its checkbox row 44dp tall and 32dp wide without a label); a thumb is a 44pt circle, as React's 44px button is (Compose's is 40dp). The format box keeps React's 36px. `KozmosPagination` now wraps, as React's `flex-wrap` row does. With 44pt links, Code Connect's Ellipsis composition (Previous, 1, 2, 3, the ellipsis, 10, Next) is 385pt, where it was 353pt. That is wider than the 370pt column of a 402pt phone inside 16pt margins, and a row that could not wrap squeezed Previous from 88 to 70pt, breaking its word. Each part now keeps the size it asks for, a part that would pass the end of the row starts the next one, and each row is centred, as React's are; both of the layout's passes arrange the row for the width it was offered, so one rounded to the screen's pixels cannot narrow a part or push one onto the next row. A row that fits draws as before for Kozmos's own parts, but a `Spacer()` or a `.frame(maxWidth: .infinity)` a product puts inside `KozmosPagination` now keeps its own width, where the HStack stretched it. What changes on screen: the active page link's tint and edge grow from 36 to 44pt; the pagination row is 8pt taller and up to 8pt wider for each page link (the ellipsis, Previous and Next keep their widths), and a row wider than its space wraps, so in that 370pt column the Ellipsis composition puts Next on a second row; a list row with no description grows from 34 to 44pt, so a Combobox's or MultiSelect's list shows fewer such rows before it scrolls; the MultiSelect's chevron sits 4pt nearer the field's end and its clear 4pt further in, where `KozmosCombobox` puts its own, leaving 8pt less width for typing, and the field stays 48pt tall, where Figma and React draw 44pt, each target reaching 4pt above and below its row; a radio or checkbox without a label takes 24pt more width beside it. Colours, glyphs and every other size are unchanged. `InteractionTests` checks every target's size at the default text size. It also taps inside the part, clear of its words and marks, for the MultiSelect's clear and chevron, two page links, a segment, two list rows, the side and rail navigation items, a bottom navigation tile, a radio and a checkbox without a label, the accordion trigger and the format box. The rest are checked by size alone: Previous and Next, the top navigation item, the labelled radio, checkbox and switch, the switch without a label, and Rating's thumbs (a tap between a thumb's 40pt and 44pt circles is within SwiftUI's touch tolerance). The MultiSelect, page link, segment, list row, navigation item, bottom navigation, selection control and accordion tests run again at accessibility3 right to left, where grown words and marks can take the tap and the size check is the proof. A further test lays the Ellipsis composition in a 370pt column, at the default text size and at accessibility3 right to left, and checks that Previous and Next keep the size they have on their own, that every part stays inside the column, that Next is on a second row, that no two parts overlap, that the rows stay inside the size the row reports, and that Previous comes first in reading order. Each test failed on the code before its fix. `KozmosPOIDetailPanel`'s outlined actions are left as they are: a tap 7pt from an icon-only action's 1pt edge and its glyph, and one 7pt from a labelled action's edge and 6pt from its word, still landed on the unfixed code, inside SwiftUI's touch tolerance. The middle of a labelled action's 16pt side padding, about 8pt from both, was not tried, and an iPad pointer, which has no touch tolerance, can miss between the edge and the label.
- **A read-only or disabled MultiSelect shows no list, and a disabled or read-only colour picker's format box opens no menu:** `KozmosMultiSelect` with `readOnly` and `defaultOpen` showed its list, and a tap on a row changed `selectedValues`; with `disabled` it showed its list too, its rows dimmed. React's MultiSelect closes its list when it becomes disabled or read-only and ignores a toggle, and `KozmosCombobox` hides its list. The list now shows only while the field can be used, as Combobox's does, and it is disabled with the field. A list closed that way stays closed when the field can be used again, as React's does, until the visitor opens it. `KozmosColorPicker` with `defaultOpen` and `disabled` or `readOnly` shows its panel, and its format box still opened the format menu, where the sliders and the preset swatches were disabled with the picker. React's format select is disabled with the picker. The format box is now disabled with the picker, so VoiceOver hears it dimmed and its word is drawn at half, as a disabled plain button's is. It is also named "Color format", with the format as its value, as React's select is (`aria-label="Color format"`); VoiceOver heard only the format. `testAReadOnlyOrDisabledMultiSelectOpenedByDefaultShowsNoList` failed on the old code: read-only and disabled, the chevron read "Close options" and the list showed, and read-only, a tap where its second row was drawn reported `values lift,ramp`. `testAMultiSelectClosedByReadOnlyStaysClosedAfterwards` turns read-only on and off; with the list hidden while read-only but never closed, it opened again by itself, and the test failed. `testADisabledOrReadOnlyColourPickersFormatBoxOpensNoMenu` failed in both pickers, the format menu opening, and `testTheColourFormatBoxTakesATapAcrossItsWidth`, which now finds the box by its name and reads its value, HEX and then RGB, failed to find the name.
- **A MultiSelect or Combobox that starts read-only or disabled does not open its list by itself when it can be used:** `KozmosMultiSelect` closed its list when it became disabled or read-only through `onChange`, which does not run when a view first appears, so one that started disabled or read-only with `defaultOpen` hid its list but kept it open, and showed it by itself once it could be used. `KozmosCombobox` hid its list while it could not be used and never closed it, so it did the same, from `defaultOpen` and after being made read-only or disabled while open. React's MultiSelect and Combobox close their list on mount and whenever the field becomes disabled or read-only, through an effect. Both now close it when they appear unusable and when they become unusable, so the list opens again only when the visitor opens it. A Combobox's `expanded` binding is the host's: its list is still hidden while the field cannot be used, and the binding is never written. `testAMultiSelectOpenedByDefaultWhileUnusableStaysClosedWhenUsable` and `testAComboboxOpenedByDefaultWhileUnusableStaysClosedWhenUsable` start a field read-only, then disabled, with `defaultOpen`, make it usable and open it with its chevron; `testAComboboxClosedByReadOnlyStaysClosedAfterwards` turns read-only on and off on an open Combobox. All three failed on the old code, the chevron reading "Close options" once the field could be used, read-only and disabled alike.
- **Muted text and icons read at 4.5:1:** SwiftUI's muted colour was foreground/500, #747B8B in light: 4.24:1 on background/0 and 3.34:1 on background/100, under the 4.5:1 that the contrast contract (`packages/tokens/src/contrast-contract.json`) holds muted foreground to on both. React draws muted text and icons in foreground/400 (`text-muted-foreground`, `.kozmos-muted-text`), #5D626F: 6.10:1 and 4.80:1. The muted colour is now foreground/400 wherever SwiftUI draws it as React does (owner, 24 Oct):
  - **The defaults:** `kozmosMutedText()` and the surface-aware muted colour, so the muted lines of the route, arrival, feedback, save-location, manoeuvre, itinerary, route summary, client banner, gallery and POI detail parts off glass; `KozmosTextTone.muted`; `KozmosIconColor.muted`.
  - **The parts that set it themselves,** where React draws the same part muted: the helper, description and optional text of `KozmosFieldWrapper`, `KozmosInput`, `KozmosCombobox`, `KozmosMultiSelect`, `KozmosNumberInput`, `KozmosOTPInput`, `KozmosPasswordInput`, `KozmosDateRangePicker`, `KozmosColorPicker` and `KozmosLabel`; the password toggle; the clear and open buttons and empty text of `KozmosCombobox` and `KozmosMultiSelect`; `KozmosListbox`'s empty text and option descriptions; `KozmosSearchBar`'s magnifier and clear mark; the colour picker's open chevron and slider labels; the descriptions of `KozmosDrawer`, `KozmosDialog`, `KozmosToast` and `KozmosPopover`, and the drawer's close mark; `KozmosBreadcrumb`'s earlier crumbs and separators; a `KozmosNavigationItem`'s trailing content; a `KozmosSegmentedControl`'s idle segments, on background/100; `KozmosTimelineTime` and `KozmosTimelineDescription`; the distance of `KozmosDirectionStep` and `KozmosRouteOptionCard`; `KozmosPOICard`'s category; `KozmosPOIResultCard`'s secondary lines in the default presentation, which the SDK presentation already drew at 400; `KozmosMapInfoPanel`'s introduction and versions; the gallery's unavailable label; `KozmosItinerary`'s step marks and its origin; `KozmosSaveLocationCard`'s edit pencil; the date range's "to"; `KozmosFileUpload`'s upload mark and its words, which took the button's default tint, the system blue; and the BottomSheet and Pagination Code Connect examples.
  - **The switch's unchecked track** is foreground/400, as React's `border-muted-foreground bg-muted-foreground` is (owner, 24 Oct); it was foreground/500. A disabled switch keeps foreground/500, dimmed as before. `KozmosSwitchTrackTests` reads the track, enabled and disabled, light and dark.
  - In the dark both steps pass on background/0, 500 #8B8474 at 5.65:1 and 400 #A29D90 at 7.76:1, so muted ink is one step lighter there. On glass muted text is still the foreground colour (decision 48).
  - **Unchanged at foreground/500:** the edges of fields, checkboxes and radios, which are `Semantics.Border.Input` on the web too; the stepper's pending ring, which the web draws in foreground/500 too; disabled parts, whose muted sub-text (a disabled listbox option's description, a disabled label's optional text, a disabled date range's "to") takes the disabled text's foreground/500 beside it rather than the darker muted colour, as React keeps a disabled option's words one colour; the text area's placeholder; and the parts React draws in another role: the accordion's chevron and the pagination ellipsis (the text colour), the menu's label (foreground) and shortcut (the text colour at 50%), the close marks of `KozmosDialog`, `KozmosToast` and `KozmosWayfindingCard` and the file upload's remove mark (a button's ink), the floor selector's step chevrons (a ghost button's ink) and the colour picker's palette chevron (the browser's select arrow).
  - `KozmosMutedForegroundContrastTests` holds every muted default to the contract's muted pairs, light and dark, the ratio computed from the resolved colour and the pairs read from the contract, and `KozmosMutedPartsInkTests` reads the ink of five of the parts; both failed on the unfixed code at #747B8B. `KozmosDisabledMutedTextTests` holds a disabled part's sub-text to no more than its disabled text, light and dark; it failed with the sub-text at foreground/400. `KozmosFileUploadInkTests` reads the upload mark's and words' ink; it failed with the system tint. The glass suites' solid guards and the navigation item's trailing check compare with foreground/400. The map information panel's snapshot is re-recorded on the pinned simulator.
  - Migration: muted ink is darker in light (#747B8B to #5D626F) and lighter in dark (#8B8474 to #A29D90); review screenshot baselines that show it. Initializers are unchanged.
- **The save-location card's pencil is a 44pt target:** `KozmosSaveLocationCard`'s "Edit location note" button was a plain button whose label had a 36pt frame, but a plain button's frame adds nothing without a content shape: VoiceOver outlined only the 13.7pt pencil, and a finger hit only the glyph and SwiftUI's touch tolerance around it, so a tap in the frame's corners did nothing. React's is a Kozmos icon `Button`, 44px (the card keeps touch density, decision 89), and Compose's an `IconButton`, 48dp. The pencil's frame is now at least 44pt and is its shape, so all of it takes a tap and VoiceOver outlines all of it. The glyph's symbol, size and colour are unchanged, and the frame grows with the glyph at the largest text sizes. The frame is 8pt wider than the old one, so at every text size the title and description have 8pt less width and a long one may wrap a line sooner, and the pencil sits 4pt further in, centred in its target as React's is. `testSavedLocationActionsKeepSeparateCallbacksAndTelemetry` now checks the target's size and, at the default text size, taps it 18pt left of and above its centre, off the glyph.
- **The AI search button's ring turns clockwise in every language:** right to left, SwiftUI turns a rotation the other way, so `KozmosAISearchButton`'s rainbow ring turned anticlockwise, where React's `rotate(360deg)` turns clockwise in both. The ring is drawn in a left-to-right environment now, as the spinner is. `KozmosAISearchRingTests` draws it at rest and a quarter turned, both ways, and reads which way its colours moved.
- **The breadcrumb says which crumb is the current page, and reads no separators:** VoiceOver heard `KozmosBreadcrumb`'s last crumb only as a dimmed button, and read each separator's symbol as "Forward" between the crumbs. React's breadcrumb marks its page `aria-current="page"` and hides its separators. The current crumb is now selected, the platform's word for the current item of a set, as `KozmosBottomNavigation`'s current tab is, and the separators are decoration. VoiceOver walks "Home", "Terminal 2" and "Gate 14, selected, dimmed"; a double tap on an earlier crumb still calls `onSelect`. The look and the initializer are unchanged. `KozmosBreadcrumbAccessibilityTests` reads the trail with accessibility automation on.
- **Headings grow with the reader's text size:** `KozmosHeading` drew each level at a fixed `.system(size:)`, 36pt for h1 down to 16pt for h6, which Dynamic Type never touches. At the largest text sizes the body grew around headings that stayed as they were, where React's heading is sized in rem and Compose's in sp. Each level now grows with Dynamic Type along the curve of the text style nearest its size: h1 as the large title, h2 the title, h3 title 2, h4 title 3, h5 the headline and h6 the callout. At the default text size every level is exactly the size it was, and the levels keep their order at every size. The initializer, weight, colour and heading level are unchanged. `KozmosHeadingDynamicTypeTests` measures every level at the default size and at accessibility 3.
- **Radios and toggle buttons say their state:** VoiceOver heard `KozmosRadioGroupItem` and `KozmosToggleButton` as plain buttons, their names and nothing more; which radio was chosen and whether a toggle was on showed only in the dot and the fill. React's are Radix's radio with `aria-checked` and toggle with `aria-pressed`. The chosen radio and a toggle that is on are now selected, the trait VoiceOver says as "selected" in the visitor's own language, as `KozmosChip`'s `aria-pressed` and the tabs' `aria-selected` already are. A double tap still chooses the radio and turns the toggle on and off, and the trait follows. The look and the initializers are unchanged. `KozmosRadioToggleAccessibilityTests` reads the tree with accessibility automation on.
- **A navigation item's icon is the item's colour:** a `KozmosIcon` in a `KozmosNavigationItem` kept its own foreground/100, because the item did not set `kozmosIconHostInk`. So a selected rail item drew a theme/600 label under a near-black icon, and an item at rest a foreground/400 label under it. React's icon is `currentColor` inside the item, and Compose's `KozmosIcon` follows `LocalContentColor`. The item now gives its icon its own colour, as `KozmosButton` gives its icon its ink: in a rail, foreground/400 at rest and theme/600 selected; in a row, foreground/100 and theme/600; foreground/500 disabled. It gives its trailing content foreground/500, the colour it already drew it in. Icons that are not `KozmosIcon`, or that set a colour of their own, draw as before. The NavigationItem page's SwiftUI rail example draws `KozmosIcon` ("home-line", "navigation-pointer-01") now that it takes the item's colour. `KozmosNavigationItemIconInkTests` reads the icons' ink.
- **A toast tells VoiceOver it has appeared:** `KozmosToast` posted nothing, so VoiceOver said nothing when one appeared, and by default it was gone again in three seconds. React's toast is Radix's, which announces the toast's words through an assertive live region, `aria-live="assertive"`, for the default foreground toast. The toast now posts a VoiceOver announcement as it appears: its title, and its description on the next line. It is said over what VoiceOver is saying rather than queued behind it (`accessibilitySpeechQueueAnnouncement` false), as an assertive region is, the way `KozmosMapStatusPill` posts its assertive words. A toast that is not shown says nothing. The look, the timing and the initializers are unchanged. `KozmosToastAnnouncementTests` records what the toast posts.
- **A POI detail icon whose artwork fails to load falls back to its name (GAP-178):** a service's, a group item's or a tag's `iconUrl` that was unsafe fell back to its `iconName` (or `systemImage`) already, but one that failed to load left no icon. The owner's rule (21 Oct) is Compose's, on all three platforms: an unsafe or failed `iconUrl` falls back to the `iconName`'s icon, and a summary fact to its kind's symbol. `POIDetailIcon` now draws that fallback once `AsyncImage` reports a failure; while the asset loads it draws nothing, as before, and with no name or symbol the label stands alone. `KozmosPOIDetailIconFallbackTests` fails the load through a URL protocol and reads the drawn icon.
- **The stepper says which step is current:** VoiceOver walked `KozmosStepper`'s circles and then its names as separate words ("Selected", "2", "3", "Search", "Route", "Go"), with nothing of which step was current. "Selected" was the checkmark symbol's own name, read on every done step. React's stepper now marks its current step `aria-current="step"`. Each step is now one element, its number and name together ("2, Route"), and the current step is selected, the platform's word for the current item of a set, as the breadcrumb's current page is. The check is decoration, as React's is, so a done step is read by its name. The look and the initializer are unchanged. `KozmosStepperAccessibilityTests` reads the tree with accessibility automation on.
- **An alert's variant reaches its icon, title and description:** `KozmosAlert`'s variant coloured only its edge. `KozmosAlertIcon` drew the default's info symbol in foreground/0 unless given the variant again, and its `variant` is typed `KozmosAlert<AnyView>.KozmosAlertVariant`, so an alert's own variant, typed for its content, could not be passed to it. `KozmosAlertTitle` drew foreground/0 and `KozmosAlertDescription` foreground/500 in every alert. React's parts inherit the alert's colour (`text-destructive-text` and the rest), and Figma binds all three to the variant's foreground, as SwiftUI's own Code Connect passes it. Inside a `KozmosAlert`, the icon now draws the alert's symbol and colour, and the title and description its colour: theme/600 in an info alert, success/900, alert/900 and danger/600 in the others, and foreground/0 in a default alert. `KozmosAlertVariantTests` reads each part's ink in each variant.
  - **Changed:** `KozmosAlertIcon(variant:)` is optional and nil by default, meaning the alert's. `KozmosAlertTitle` and `KozmosAlertDescription` take `color: Color? = nil`, meaning the alert's colour. A variant or colour passed still wins, so a call that passed them draws as before.
  - Migration: a default alert's description is foreground/0, as Figma and React draw it, where it was foreground/500; pass `color:` to keep the muted colour. A call that left the icon's variant out now draws its alert's symbol, not always the info one.
- **A result's tab and the route track draw right to left in an app that deploys to iOS 17:** SwiftUI mirrors a shape or a path in a right-to-left layout by itself when the app deploys to iOS 17 or later, and not when it deploys to iOS 16. `KozmosPOIResultCard`'s tab and `KozmosProgressTrack`'s line (in `KozmosRouteProgressRail`) mirror themselves, as an app that deploys to iOS 16 needs, so in an app that deploys to iOS 17 they were mirrored twice: the tab rounded its start corner and squared its end, and the track's fill ran from the end, in the gradient's last colour. Both now tell SwiftUI not to mirror them, and draw the same whatever the app deploys to. Xcode 27.1's simulator test host deploys to iOS 17 and showed it; CI's Xcode 26.6 host draws them as an app that deploys to iOS 16. `testDotAndWaypointFollowTheFillInBothDirections` now runs in `swift test` too, whose host deploys to macOS 14, and `testTheTabsCornersFollowTheReadingDirectionWhateverTheAppDeploysTo` is new.
- **A selected navigation item says it in the person's language:** `KozmosNavigationItem` gave a selected item the accessibility value "Selected", which VoiceOver read in English whatever the language, and no selected state. It now has the platform's selected trait, which VoiceOver says in the person's language, as a selected tab and a selected chip do; React's item is `aria-current`. It has no value. `KozmosNavigationItemAccessibilityTests` reads the tree.
- **An empty state draws as React's and Figma's do:** `KozmosEmptyState` drew its icon and its description in foreground/300, with nothing round the icon, and its title in foreground/100. React and Figma draw the icon and the description in the muted foreground, foreground/400 (`text-muted-foreground`), the icon on a muted circle, background/100 (`bg-muted`), 64 across and 40 compact, and the title in the foreground, foreground/0 (`text-foreground`, Figma's `Colors/foreground/0`). It now does too, in both themes; a `KozmosIcon` in it takes foreground/400. A progress line says what is in progress in foreground/0 and how far in foreground/400, as React's does; they were foreground/100 and 300. And it is padded 32 round its content, as React's `p-8` and Figma's are; it was 24 (compact stays 16). `KozmosEmptyStateAppearanceTests` reads the circle, the inks and the padding.
- **Six more parts draw a `KozmosIcon` in their own colour:** `KozmosChip`, `KozmosCategoryTile`, `KozmosCategoryField`, `KozmosEmptyState`, `KozmosMapControlButton` and `KozmosRouteOptionCard` coloured the icon they are given with `foregroundColor`, which a `KozmosIcon` overrides with its own foreground/100, because none of them set `kozmosIconHostInk`. So a `KozmosIcon` in them drew near-black: on a selected chip's theme fill, in a map control that is off (foreground/400) or on (theme/600), in a category tile or field whose accent is theme/600 or the category's, in a route option (theme/600) and in an empty state (foreground/300). React's icon is `currentColor` inside each, and Compose's `KozmosIcon` follows `LocalContentColor`. Each now gives a `KozmosIcon` the colour it already gave its icon, as `KozmosButton` gives its icon its ink: the chip's foreground, the tile's and the field's accent, the empty state's foreground/300, the map control mark's tone and the route option's theme/600. Icons that are not `KozmosIcon`, or a `KozmosIcon` with a colour of its own, draw as before. `KozmosPartIconInkTests` reads the icons' ink.
- **The bottom navigation says a selected tile once, in the person's language:** `KozmosBottomNavigation`'s selected tile had the platform's selected state, which VoiceOver says in the person's language, and also the accessibility value "Selected", English in every language, which VoiceOver said after it. The value is gone; the selected state stays, as React's tile is `aria-current="page"`. `KozmosBottomNavigationAccessibilityTests` reads the tree.
- **A tooltip sits beside its view, not over it:** `kozmosTooltip`'s bubble was drawn against its view's edge, over the view, on every side and in both directions, so it covered what it explained, the floor selector's levels among them. The guides that put it beside the view were set inside a `switch`, on a bubble inside its `if`, and SwiftUI drops a guide set inside a conditional view. They are now all set, each for its own side, on a container round the bubble, and the bubble sits 4 from the view, as React's Radix tooltip does. `KozmosTooltipPlacementTests` draws every side in both directions, without a window and hosted in UIKit.
- **Right to left, five parts draw as React does, whatever the app deploys to:** SwiftUI mirrors a shape right to left by itself only in an app that deploys to iOS 17 or later, and turns a rotation the other way right to left in any app.
  - **`kozmosTooltip`'s side tip points at its view.** A `.left` or `.right` tip is at the bubble's trailing or leading end, so right to left it is on the other side, and in an app that deploys to iOS 16 it pointed into its own bubble. It now mirrors itself and is never mirrored by SwiftUI, as React's Radix arrow always points at its trigger.
  - **`KozmosSplitButton` is rounded at its ends.** Its halves were `UnevenRoundedRectangle`s, which name their corners leading and trailing but draw them left and right unless SwiftUI mirrors them: in an app that deploys to iOS 16, right to left, the button was rounded where its halves meet and square at its ends. Each half now places its own corners from the layout direction, as React's `rounded-e-none` and `rounded-s-none` do.
  - **`KozmosUserLocationMarker`'s heading cone points along the heading.** Right to left, a heading of 60 pointed to 300: the cone now turns in a left-to-right environment, as React's `rotate(heading)` does.
  - **`KozmosMapControlsGroup`'s compass turns by the map's bearing**, the same way, as Compose's `rotate` does.
  - **`KozmosSpinner` is drawn and turns as React's arc does:** right to left, its gap sat at the bottom right and it turned anticlockwise.
  - Measured unchanged, at both deployment targets: `KozmosIcon`'s Pointr artwork and `KozmosDirectionGlyph`, never mirrored; the location pin's pointer, teardrop and label sides; the detail panel's outline; the map attribution's halo, which follows its text. `KozmosRightToLeftDrawingTests` draws each part both ways and, for the two shapes, checks the behaviour they declare.
- **Accordion triggers say whether their panel is open:** from iOS 18, VoiceOver hears each `KozmosAccordionTrigger` as a button, named by its title, that is collapsed or expanded, in the visitor's own language, as React's trigger with `aria-expanded` tells a screen reader. Before, it was a plain button: its name and nothing more. SwiftUI has no modifier for that state, so the trigger is given to VoiceOver as a UIKit element laid over it, with `accessibilityExpandedStatus`, as the floor switcher's tile is. The SwiftUI button under it has no accessibility element of its own, so VoiceOver and XCUITest each find the trigger as one button named by its title, as before (`app.buttons["Hours"]`). Touches still reach the button, and VoiceOver's double tap still opens and closes the panel. Before iOS 18 UIKit has no such status either, and VoiceOver hears the trigger as it did. The rule under each trigger is no longer an accessibility element: it is decoration, as React's item border is. The look and the initializers are unchanged. `KozmosAccordionAccessibilityTests` reads the tree with accessibility automation on.
  - From iOS 18, an accessibility modifier applied to `KozmosAccordionTrigger` from outside, such as a value or a hint, no longer reaches VoiceOver: VoiceOver reads the UIKit element, which a SwiftUI modifier does not reach. `KozmosMapInfoPanel`'s questions put their `expandedLabel` or `collapsedLabel` on the trigger as a value. From iOS 18 they say the platform's state instead, once; before iOS 18 they say the words, as before. The words also landed on the rule under each question, an unnamed element that said "Collapsed". It is gone on every version.
  - **Added: `accessibilityIdentifier: String? = nil`**, the initializer's last parameter, so a call written before compiles as it did. It is set on the trigger's one button alone: the UIKit element from iOS 18, the button before. A product's UI tests find the trigger by it (`app.buttons["faq-floors"]`). A SwiftUI `.accessibilityIdentifier` applied to the trigger from outside does not set the UIKit element's own: XCUITest finds it on that button, but on the rule under the trigger as well.
- **The batching analytics modifier delivers events as React's `AnalyticsProvider` does:** `.kozmosAnalytics(batchDelayMs:onDispatch:)` never called `onDispatch`. It put a `KozmosAnalytics` engine in the environment as an `environmentObject`, which no part reads: every part sends to the `\.kozmosAnalytics` tracker. It now puts a tracker that feeds its engine in `\.kozmosAnalytics` for the view it modifies, so every part inside sends to it, and it keeps one engine for as long as that view is in the hierarchy (it made a new one, with an empty queue, each time the view above redrew).
  - **A batch is delivered `batchDelayMs` after its first event** (2000 by default), with every event sent meanwhile, in the order sent, as React's timer runs. The engine restarted its timer on every event, which made it a debounce: one event a second for five seconds was delivered once, at six. An event after a delivery opens the next batch.
  - **What is waiting when the view leaves the hierarchy is delivered then,** as React's provider delivers on unmount, and so is what a `KozmosAnalytics` of your own holds when it is released. Its `deinit` captured `[weak self]`, which is already nil there, so those events were dropped.
  - A nested modifier takes the events of the parts inside it, and the one above it gets none of them, as a nested React provider does. A tracker set inside it with `.environment(\.kozmosAnalytics, …)` takes its own subtree's events in the same way. Like React, it does not deliver early when the app moves to the background.
  - `onDispatch` is called on the main thread. `trackEvent` and `flushQueue()` act at once on the main thread, and from another thread go through the main queue; `flushQueue()` delivered later on the main queue even when called there. With no `onDispatch`, a `KozmosAnalytics` prints each event of a batch as the default tracker prints it, as React's provider logs a batch it has nowhere to send; it dropped them. The engine no longer publishes a change for each event, so a view that observes it no longer redraws for each one.
  - The signatures are unchanged. The engine stays in the environment as an `environmentObject`, so a product's own events can join the batches through `@EnvironmentObject var analytics: KozmosAnalytics` and `trackEvent`. `KozmosAnalyticsBatchingTests` runs the engine on a clock the test moves by hand, and `KozmosAnalyticsProviderTests` presses a real `KozmosCheckbox` and `KozmosSwitch` inside the modifier. The AnalyticsProvider page in Storybook (Foundations/Analytics) is new, with its SwiftUI tab compiled in the test target.
- **POI detail tags draw Kozmos icons:** a service's tag in `KozmosPOIDetailPanel` draws its `iconName` through `KozmosIcon`, as the web's chip draws `Icon` and Compose's draws the Pointr outline. `KozmosPOIDetailTag(service:)` turned the name into an SF Symbol name and the tag drew that with `Image(systemName:)`, so it drew the `questionmark.circle` stand-in for every name SF Symbols has nothing for: the 19 Pointr outlines `KozmosIcon` draws (arrow-down, arrow-up, bookmark, calendar-check-01, clock-plus, compass-01, eye, feather, flip-backward, globe-02, heart, layout-alt-02, loading-01, mail-01, phone, share-01, shopping-bag-02, stars-01 and switch-vertical-01), bluetooth-off and the 23 wayfinding glyphs. A name Kozmos does not know drew the stand-in too; it now draws no icon, only the label, as on the web and in Compose. Go's `navigation-pointer-01` draws Pointr's pointer, as `KozmosIcon` does, not the `location.north` symbol. A name SF Symbols has a symbol for draws exactly as before: 16pt, at the regular weight, in the label's colour. `KozmosPOIDetailTagIconTests` measures each name's tag in light and dark, left to right and right to left.
  - **Added: `KozmosPOIDetailTag.iconName`**, a Kozmos icon name or an alias for one, and `iconName:` in its initializer, after `label:` and defaulting to nil, so a call written before compiles and draws as it did. A tag decoded from JSON keeps the contract's `iconName`, as the web and Compose spell a group's item or a tag; it was dropped. A tag draws `iconUrl`, else `iconName` where Kozmos knows the name, else `systemImage`. To draw a Kozmos icon in a tag you build, pass its name, `iconName: "phone"`, rather than an SF Symbol in `systemImage:`, which still works.
- **A service's POI detail tag draws the service's own artwork:** `KozmosPOIDetailPanel` draws a service's `iconUrl`, tinted to the label's colour when `iconMonochrome` is set, before its `iconName`, as the web's and Compose's chips do. `KozmosPOIDetailTag(service:)` kept only the name and dropped `iconUrl` and `iconMonochrome`, so a service with its own asset drew its Kozmos name, or no icon, on iOS only. A service without an `iconUrl` draws as before. `KozmosPOIDetailTests.testAServiceTagKeepsTheServicesArtwork` holds the tag to the service's three fields.
- **`KozmosIcon` draws every Kozmos icon name:** all 80 names on the Icons page, the web registry's 57 and the 23 wayfinding glyphs, draw their own artwork, as they do on the web and in Compose. 18 drew the `questionmark.circle` stand-in an unknown name gets: arrow-down, arrow-up, bookmark, calendar-check-01, clock-plus, eye, feather, flip-backward, globe-02, heart, layout-alt-02, loading-01, mail-01, phone, share-01, shopping-bag-02, stars-01 and switch-vertical-01. compass-01 drew nothing: its SF Symbol, `compass`, is not one iOS has. The 19 now draw Pointr's own outlines, generated from `packages/icons` by `pnpm icons:native:generate` (which Compose's 18 come from too), stroked 2 on the 24 grid at any size, in the icon's colour and never mirrored, as `bluetooth-off` is. `KozmosIconNamesTests` holds `KozmosIcon` to the web registry's names and aliases, as Compose's `IconNamesTest` does. The Icon page's SwiftUI example names `bell-01`, which draws a bell, not `bell`, which is not a Kozmos name and drew the stand-in.
- **The colour picker's format row fits a phone's width:** the open `KozmosColorPicker`'s row of the format menu, the value boxes and the opacity box was an HStack whose boxes could not shrink below 328pt. With the panel's padding the open picker needed 352pt, so on a 375pt phone with 16pt margins (343pt) it grew 9pt past its frame, and 32pt at 320. Where the boxes do not fit on one line, the row now wraps as React's format grid does, `repeat(auto-fit, minmax(3.5rem, 1fr))`: equal columns, at least 56pt (96 for HEX) and at least as wide as the widest box's text, as many to a line as fit. At 343 that is five 59pt boxes on one line; at 320, four on the first line and the opacity box at the start of a second. Where the row fitted before with every box's text on one line — from 352pt at the default text size — it is laid out as before: frame for frame at 359, 390 and 430 at the default, xxxLarge and first accessibility sizes, in both directions and both appearances.
  - At accessibility text sizes the row wraps rather than squeezing its text. A value box stopped at 72pt, so its digits stood one above another, the menu's label became an ellipsis and "100%" broke across lines, at every width; the menu now grows taller with its label rather than staying 36pt. The boxes, their words and what VoiceOver reads are unchanged.
- **The colour picker's square keeps its handle on its colour right to left:** `KozmosColorPicker`'s saturation and lightness square is drawn left to right in either reading direction, white at the left and the hue at the right, as React draws it, but its handle was placed by a top-leading alignment and an offset, which mirror right to left. So right to left the handle stood at the wrong end: a fully saturated colour's handle sat over the white. The square is now laid out left to right, so the handle sits over its colour in both directions, and VoiceOver reads the same saturation and lightness. Left to right it draws exactly as before, and the swatch, the open button and the sliders still follow the reading direction.
- **A Tag's remove button is named in the product's words:** `KozmosTag` takes `removeLabel` ("Remove" by default, as React's), before `onRemove`, so a trailing closure still compiles. VoiceOver read the symbol's own "Close". Its 24pt target is unchanged.
- **A CJK category name gets three lines (decision 78, GAP-010):** `KozmosCategoryTile` gives a name in Han, kana or Hangul a third line, so a long word such as カスタマーサービス shows whole rather than cut; other scripts keep two.
- **The map shell's panel ends its content 16 above its edge (GAP-085):** `KozmosAdaptiveMapShell` leaves 16pt below the panel's content, as it does above it. In a side panel the content ends 16 above the panel's bottom edge; in the docked sheet, 16 above the bottom safe area, with the sheet's surface still reaching the screen's edge. It ran to the edge: a two-result list ended against the panel's bottom edge. A fitted sheet and a fitted side panel are 16pt taller.
  - A `KozmosPanelScrollView` still runs under that space, and under the home indicator, to the edge while it scrolls, and scrolled to its end its last row stops 16 above it. It no longer ignores the safe area the shell gives it: that took its content inset away, and a long list's last row stopped on the home indicator.
  - The content is told the space, `kozmosPanelInsetBottom` (16 in the shell, 0 outside), as it is told `kozmosPanelInsetTop`. `KozmosPOIDetailPanel` in its sheet presentation, `KozmosBrowseCategoriesPanel` on the panel's surface and `KozmosRoutePreviewPanel` top their own 16 up to it rather than adding to it, so they end where they did. A product that puts one of them above a row of its own sets it to zero for it.
- **Tabs say which tab is selected:** VoiceOver hears the selected `KozmosTabsTrigger` as selected, and only that one, as React's `aria-selected` tells a screen reader (WCAG 4.1.2). `KozmosTabsList` is a container that keeps each tab its own element and, from iOS 17, a tab bar, as React's `tablist`. Before, every tab was a plain button and the selected one was shown only by its segment. Each tab is still a button that a double tap chooses. The look, the initializers and the 44pt target are unchanged.
- **Disabled parts are dimmed once:** SwiftUI's plain button style already draws a disabled button at half (measured on iPhone 17 Pro, iOS 26.5, and on a Mac), and these parts set their own opacity on top of it, so they were dimmed twice.
  - Now at 50%, as React and Compose draw them, from 25%: `KozmosNavigationItem`, `KozmosCategoryTile`, `KozmosRouteOptionCard`, `POIDetailPanel`'s actions, a disabled `KozmosChip`'s remove mark, and a `KozmosPOIResultCard`'s disabled outline action.
  - A disabled `KozmosSegmentedControl` draws each part at 50%, as Compose draws the control: its track on the page, and its segments and their words on the track. The segments and words were at 25%.
  - A disabled `KozmosFloorSelector` level and a stepper chevron with nowhere to step are at 40%, as Compose's are; they were at 20%. An unavailable `KozmosPOIResultCard` row is at 60%, as React's is; it was at 30%.
  - A disabled or loading `KozmosMapControlButton` is drawn at 50% as one. Its mark was at 25%, and its surface, four copies one over another, at 68% tinted and 94% filled.
  - The tinted map control, the chip's remove button, the floor selector's levels and steppers and the result's row keep the plain style's press and pointer hover, without its disabled dimming. A result's outline action takes the borderless style, the press every other outline `KozmosButton` has. Every disabled part still takes no touch, and VoiceOver still hears it as dimmed. The initializers are unchanged.
- **POI details summary tones:** a fact's value and icon use the emotion's text role for success, warning and danger (`semanticsEmotionSuccessText`, `semanticsEmotionAlertText`, `semanticsEmotionDangerText`) and `primitivesColorsTheme600` for brand, as the web's summary names them. Each now reads at 4.5:1 or more on the card's white and the sheet's grey in both appearances. The fill colours they used read as low as 1.57:1 (warning on the sheet), and brand read at 3.74:1 on black.
- **Map credits are never clipped (GAP-135, decision 58):** `KozmosAdaptiveMapShell` no longer shrinks the attribution into a scroll region when an opened top-bar card and the sheet leave it too little room. The Pointr logo gives way first: `KozmosMapAttribution` leaves out its brand and the credits keep their full height. The panel's sizing still reserves the whole attribution (at most half the band below the top bar), so the logo giving way never moves the sheet. The room counts the lift above the bottom corners when they leave no 128pt middle slot. Credits still too tall to sit above the corners send the corners away (hidden, not hit-testable and hidden from VoiceOver, as when they do not fit), and the credits return to the bottom row. The logo comes back once it fits again: while it has given way, the shell measures an unseen, unreachable copy of the whole attribution.
- **Arrows follow the reading direction:** `KozmosPaginationPrevious` and `KozmosPaginationNext`, `KozmosBreadcrumb`'s separator and `KozmosRoutePreviewPanel`'s Back draw `chevron.backward`, `chevron.forward` and `arrow.backward`, which SwiftUI mirrors right to left. They pointed left or right in either direction.
- **Progress takes the theme:** `KozmosProgress` tints its bar with `primitivesColorsTheme600` through `.tint`, as React's bar is drawn. It drew the system blue, whatever the theme, through the deprecated `LinearProgressViewStyle(tint:)`.
- **The default analytics tracker prints the event:** with no tracker in `\.kozmosAnalytics`, every event printed `[Kozmos Analytics] \(event.component) -> \(event.eventName)`, those words, because the string escaped its interpolations. It prints the component and the event, `[Kozmos Analytics] LocationPin -> location_pin_clicked`, the line Compose's `LocalKozmosAnalytics` default prints.

### Added and changed

- **A tooltip opens on the side of its view that `side` names, as React's and Figma's do:** `.top`, `.right`, `.bottom` and `.left` are the view's own sides in every language, as Radix's `side` and Figma's Side are, and the new `.leading` and `.trailing` follow the reading direction. Until now `.left` and `.right` followed the reading direction, so right to left a `.right` tooltip opened on the view's left. Its tip points at the view on every side, in both directions, and its words keep the reading direction. `KozmosFloorSelector`'s level tooltips use `.leading`, before the selector, as React's are. `KozmosTooltipPlacementTests` and `KozmosTooltipSideTests` draw every side in both directions.
- **Pagination's Previous and Next take the product's words (GAP-182):** `KozmosPaginationPrevious` and `KozmosPaginationNext` take `label: String`, "Previous" and "Next" by default, as React's `label` prop. It is the word drawn beside the chevron and what VoiceOver says. It comes before `action`, so a trailing closure still compiles and a call that leaves it out draws and says what it did. Code Connect passes the Figma set's Previous Text and Next Text to it.
  - Migration: SwiftUI looked the fixed words up as keys in the app's own strings, so an app that translated "Previous" and "Next" in its `Localizable.strings` passes those translations as `label`; the label is now used as given.
- **SplitButton's menu half is named, in the product's words (GAP-168, GAP-182):** `KozmosSplitButton` takes `menuLabel: String = "More options"`, last, as React's and Compose's `menuLabel`. The menu half shows only a chevron, and VoiceOver read the symbol's own name, "Go Down"; it now hears `menuLabel`.
- **POICard's close button is named in the product's words (GAP-182):** `KozmosPOICard` takes `closeLabel: String? = nil`, before `onClose`, as Compose's `closeLabel` and `KozmosTag`'s `removeLabel`; a trailing closure binds as it did. The button had no name of its own, only its `xmark.circle.fill` symbol's, which VoiceOver says in the reader's language ("Close" in English, "Schließen" in German). Left out, that is still its name, so a product that passes nothing loses no language; set, it is the product's words.
- **The toast's close is named in the product's words (GAP-182):** `KozmosToast(isPresented:title:…)` takes `closeLabel: String = "Dismiss notification"`, after `showsCloseButton`, as Compose's `closeLabel` and React's `ToastClose` `aria-label`. VoiceOver heard a fixed "Dismiss notification".
  - Migration: SwiftUI looked the fixed words up as a key in the app's own strings, so an app that translated "Dismiss notification" in its `Localizable.strings` passes that translation as `closeLabel`; the label is now used as given.
- **The date and time pickers are Kozmos fields around the system pickers (decision 104):** iOS keeps its own pickers, which open the system calendar and the system time wheels, and Kozmos draws the field around them, as React's pickers sit in its fields. `KozmosDatePicker` and `KozmosTimePicker` were the system's compact picker on a grey fill, with their label hidden and no status, helper, disabled, read-only or bounds.
  - **Added:** `helperText`, `status`, `disabled`, `readOnly`, `minimumDate` and `maximumDate`, after `label`, every one defaulted, so a call written before compiles. `minimumDate` and `maximumDate` bound the picker, as React's `min` and `max` do. Disabled or read-only, the picker takes no change.
  - **Drawn as React's:** the label is drawn above the field, which is Kozmos's own: Kozmos's calendar or clock icon, the picker, and a border the status colours. The helper is drawn below in the status's colour, and with none in the muted colour, foreground/400, as `KozmosFieldWrapper`'s helper is (disabled, foreground/500, as the dimmed label beside it). The picker carries the label as its VoiceOver name (SwiftUI's `labelsHidden` keeps it) and the helper as its hint, as React's input takes its `<label>` and `aria-describedby`, and the drawn label and helper are not said apart from it.
  - **`KozmosDateRangePicker`:** each end bounds the other, as React's do: the start can be no later than the end, and the end no earlier than the start. The new `minimumDate` and `maximumDate` bound both. Its fields draw Kozmos's calendar icon, where they drew the SF Symbol, and each picker is named by its field's label, where it was unnamed. The summary that `showsCalendarPreview` draws is the locale's own interval (`Date.IntervalFormatStyle`), its separator and order included. It was `en_US_POSIX` "MMM d, yyyy" with a fixed English "to".
  - Migration: a label is now drawn, so drop a `KozmosFieldWrapper` that drew it around the picker, as the DatePicker and TimePicker pages' SwiftUI tabs now do. The field is the Kozmos field: 44pt or taller, on the page's fill, where it was the picker on a grey fill. `KozmosTemporalFieldTests` reads the system pickers' bounds, mode and enabled state, and the summary, on the simulator. `KozmosMutedPartsInkTests` reads the date and time pickers' helper ink, light and dark. The range preview's "to" is gone, so `KozmosDisabledMutedTextTests` reads the summary's ink, foreground/0 and disabled foreground/500, in both themes, and holds a disabled date picker's helper to its label.
- **FileUpload tells the product when the visitor removes the file, and takes its words (GAP-185, GAP-182):** `KozmosFileUpload` takes `onFileRemoved: ((URL) -> Void)? = nil`, told the URL of the file removed, as React's `onFilesChange` is told the files left; a product never heard of a removal. It takes `browseLabel: String = "Tap to upload file"`, the drop area's words, as React's `browseLabel`, and `removeLabel: String = "Remove"`, the remove button's spoken name, as Compose's: VoiceOver read the button by its `xmark.circle.fill` symbol's "Close". The file's icon is decoration, as React's: VoiceOver read it as "Document" before the file's name. The order is `allowedContentTypes`, `onFileSelected`, `onFileRemoved`, `browseLabel`, `removeLabel`: with a `String` last, a lone trailing closure is still `onFileSelected` in Swift 5 and Swift 6 alike, where with the two callbacks last Swift 5's backward matching would give it to `onFileRemoved`.
- **`KozmosIcon` draws the layers glyph and the walking figure by name (GAP-181):** `layers-three-01`, Pointr's outline, stroked 2 on the 24 grid, and `walking`, the SDK's walking figure, solid on its own squared viewBox, never mirrored. React's map control passes them as `LayersThree01` and `Walking` from `@kozmos-ds/icons`; `pnpm icons:native:generate` now generates both from that artwork, as it generates the Pointr outlines, and they drew the question-mark stand-in. The MapControlButton and MapStatusPill pages' SwiftUI tabs draw them in place of the system's `square.3.layers.3d` and `figure.walk`.
- **Code Connect maps the library icons:** every `Icon / *` component on the Icons page, the 80 React maps, reads in Dev Mode as `KozmosIcon("<name>")` with `import Kozmos`, a Pointr Maps - Express wayfinding glyph by its name too. An icon nested in a set read back as React's `<Icon name=…/>` with no import, because SwiftUI mapped none of them. `Sources/Components/Icon/IconLibrary.figma.swift` is generated with React's by `pnpm figma:iconconnect`; nothing a product calls changes.
- **LocationPin draws the SDK's map result markers (decisions 71, 79–81, GAP-120):** `KozmosLocationPin` draws one of three markers, measured against the MAP-474 boards, from Kozmos's tokens in both appearances.
  - **Result**, the default: a 32pt pill, at least 32 wide, with `number` (14pt semibold, tabular figures) 8 in from each side, or an 8pt dot with no number, and a 12 × 7 pointer whose tip is 6 below the pill. At rest it is background/0 inside a 2pt theme-600 border, the number theme 600; `selected` fills it with theme 600 under a foreground/1000 number. Selected fills; it no longer grows.
  - **Featured** (`featured`): a 44pt tile (52 selected), radius 16, with a 3pt foreground/0 rim on background/0, and a 6pt foreground/0 dot 4 below. `markerContent` is the tile's logo and nothing else: scaled to fit inside the rim, never cropped, clipped to the inner radius 13. With no logo the tile is empty. No number, no star and no accent colour (decision 81). VoiceOver hears `label`, then `featuredLabel`.
  - **Place**, the new `place: Bool = false`: a place on its own, its details open. It is a 40pt teardrop in emotional success 800 with a 20pt background/0 disc, and a 6pt dot 6 below. It wins over `featured` and `number`, `selected` changes nothing, and VoiceOver hears it as selected.
  - The md shadow (`semanticsElevationFloating`) falls from the body only (the pill and its pointer, the tile, the teardrop), never from a dot.
  - **The anchor** is the pointer's tip on a result and the dot's centre otherwise. The marker lays itself out with the anchor at the centre of its frame (`KozmosLocationPin.anchor`), so `.kozmosLocationPinAt(point)`, new, puts the anchor on the map's point in either direction (`.position(point)` lands on the mirrored point in right-to-left). The frame is taller than the drawing, and `externalLabel` is drawn outside it, 4pt from the marker, so it never moves the anchor.
  - **Pressing:** a tap now runs `onSelect`; before, only VoiceOver could. The target is at least 44pt square, centred on the body. The new `onOpen: (() -> Void)? = nil` opens the place's details on a double tap, as a result card's does (`KozmosDoubleTapGate`): the first tap selects at once, a second within 0.3 s opens and is not a second `onSelect`, and a third quick tap does nothing. With `onOpen`, VoiceOver offers an action named by the new `openLabel: String = "Open details"`; its own double tap is one activation, which selects.
  - **Naming (Olcay, 15 Oct 2026):** `label` is the marker's whole spoken name, as the product writes it, its number included ("Result 3, Burger King"), and it is no longer drawn. Kozmos adds nothing to it but `featuredLabel` on a featured tile ("Burger King, Featured"). The new `externalLabel: String? = nil` is the words drawn beside the marker at `labelPlacement`, as React's and Compose's are; without it nothing is drawn.
  - **`externalLabel`** is drawn beside the marker at `labelPlacement`. `.left` and `.right` are the map's left and right, physical in every language, as MapLibre places a symbol's text; `.top` and `.bottom` are unchanged. In a right-to-left layout a `.right` label used to draw on the left.
  - **Analytics:** a tap sends `location_pin_clicked` (with `kind`, `number` and `selected`) and an open `location_pin_opened` (with `kind` and `number`) through `\.kozmosAnalytics`, as React and Compose send them.
  - A marker with an action (`onSelect` or `onOpen`) is a button, and an image without one. A disabled marker is drawn at half once, as a whole, and takes no touch; with an action it is a disabled button, which VoiceOver hears as dimmed, as React's aria-disabled button and Compose's disabled button are.
  - The number is written as the result card's tab writes it, `"12"`, with no grouping separator.
  - **In production, the map draws these markers** from its style's sprite sheet, and featured tiles with their logos from a featured sprite Pointr's back end generates. Kozmos draws the same markers for prototypes and boards.
  - Code Connect maps the LocationPin set's new axes: Kind (Result, Featured, Place), State (Default, Selected) and Content (Number or Dot on a Result, None on a Featured tile or a Place), with Number Text and Label Text.
- **A double tap opens a result (decision 72, GAP-143):** `KozmosPOIResultList`, `KozmosPOIResultGroup` and `KozmosPOIResultCard` take `onOpen: ((String) -> Void)? = nil`, told the POI's ID, as React's `onOpen` is.
  - A double tap on a result, selected or not, a group's branch included, calls it once. The first tap still selects at once, with no wait; the second, on the same result within 0.3 s, opens it and is not a second `onSelect`, so the first tap's selection stands. A third quick tap does nothing. A tap after a pause, or on another result, selects. An unavailable result neither selects nor opens.
  - A VoiceOver double tap is one activation, which selects. With `onOpen`, VoiceOver offers an action named by the new `openLabel: String = "Open details"` that opens the result, on the row spoken in the interface's voice and on the one spoken in its name's language alike. Without `onOpen` there is no such action.
  - Analytics: an open is reported as `poi_result_opened` with `poiId` and `resultIndex`, as React reports it, and not as a selection.
  - Without `onOpen` every tap selects, as before. Both parameters come after the released ones, with defaults, so existing calls compile; on the list they come before the `emptyState` builder.
- **ManoeuvreCard is tighter, its grab bar lower and quieter (decision 74, GAP-140):**
  - Below the instruction row come the card's 12pt, the 36 × 5 grip and 4pt to the card's bottom edge, 21pt in all, as an iOS sheet's grabber sits. The bar's row is the grip alone: it was a 44pt row with the grip in its middle, 60pt below the content, about 50pt of it empty. Open, a fixed 23pt more lies under the itinerary (below). The closed card is 39pt shorter, the open card 16pt shorter.
  - The bar's activation area stays 44pt tall: it lies over the card and reaches up from its bottom edge over the 4pt, the grip, the 12pt and 23pt more, and wins there. Closed, those 23pt are the foot of the instruction row, which opens the card too. Open, they are a fixed space between the itinerary and the 12pt, outside its scroll view, scrolling or not: the itinerary's viewport ends 44pt above the card's edge, so the bar never covers a row at any scroll position, and a tap or a drag low in the list, a destination's Change button among it, reaches the itinerary.
  - On the theme appearance the grip is the guidance foreground at 62%, 3.09:1 on `#135BEC` (WCAG 1.4.11's 3:1 for a control's only visual), where it was full white, as loud as the instruction. On the background appearance it stays background/300 at full strength.
  - The bar's name, VoiceOver's order and focus, and what it does are unchanged.
- **Featured is the accent (decisions 67, 68):**
  - `KozmosPOIResultCard`'s Featured tab and a featured card's edge draw `semanticsAccentFill` / `semanticsAccentOnfill`. That is `#FAB735` under black by default, in both appearances and both presentations. They drew the alert fill pair (`#F9A707` light, `#FBC459` dark).
  - `KozmosLocationPin` takes `markerContent: AnyView? = nil`, the place's logo, and `featuredLabel: String = "Featured"`, which replaces the hard-coded "Featured" in what VoiceOver says. How a featured pin is drawn is now the SDK's featured tile, with no accent (decisions 79 and 81, below).
  - Both parameters come last, with defaults, so existing calls compile.
  - Migration: review screenshots with featured cards. MapStatusPill's Turn Back stays on the alert colours.
- **SplitButton's menu half keeps the system press (decision 64):** a deliberate platform difference, not a gap. `KozmosSplitButton`'s menu half is a `Menu`, which does not run a custom button style's pressed state, so it draws SwiftUI's own press. The action half draws the themed pressed token, `#0D44C2`, as React and Compose draw both halves.
- **The secondary button's ink is the neutral token's (decision 61):** `KozmosButton` and `KozmosIconButton` with `.secondary` draw their words and mark in `componentsPrimaryButtonsNeutralButtonForegroundContent*` in every state: black in light and white in dark, as React and Compose do. They drew `primitivesColorsForeground100`, `#17191C` and `#E8E6E3`. The fill was already the neutral token.
- **Emotion states step away from the page (decision 60):** a filled emotion part's hover and focus are one step, and its pressed two steps, further along the emotion's own ramp: darker in light, lighter in dark. This covers `KozmosButton`, `KozmosIconButton` and every part drawn through `KozmosFillButtonStyle`.
  - Danger in light is `#B01736`, then `#8C132B`, then `#670E20` (the hover was `#D41C42`, lighter than the fill).
  - In dark, danger, success, alert and informative step lighter, 700 → 800 → 900. Light neutral presses to `#9095A2`, where it went lighter (`#E3E4E8`).
  - Dark neutral keeps darkening, `#464A53` → `#2E3138` → `#17191C`, because white reads 3.72:1 on its lighter step.
  - The colours come from `KozmosColors`, which `pnpm tokens:native:copy` regenerated.
- **Brand variant 1's 500 is `#4135F1` (decision 63):** `primitivesColorsThemeVariant1500` is lightened from `#4134F1` just enough to read 3:1 on the dark page (3.00:1). White on it reads 6.99:1.
- **Tabs draw React's raised segment (decision 65):**
  - `KozmosTabsList` is a background/100 track with the control radius.
  - The selected `KozmosTabsTrigger` is a background/0 segment 4pt inside it, its corner concentric (12pt in the 16pt track), raised by `semanticsElevationRaised`, with foreground/0 words.
  - The other tabs' words are foreground/400. All tabs use subheadline medium on one line.
  - Before, the list was background/0 with a 2pt theme-500 underline under semibold foreground/100 words; the other tabs were regular foreground/500. Nothing on tabs is the theme's colour now.
  - The track is 44pt tall, and all of it is each tab's target. A disabled tab is drawn at half, as React draws it. The initializers are unchanged.
  - Migration: review screenshot baselines for screens with tabs. A long label now truncates on one line instead of wrapping.
- **Result summaries and their language:** `KozmosPOIResultPresentation.summaryLanguage` names the language of `summary` when it differs from the interface's (GAP-125). `KozmosPOIResultCard` now draws `summary`, muted and two lines at most, after the location, as the web card does, and VoiceOver hears it after the location. When `nameLanguage` or `summaryLanguage` is set, the select row is spoken through a UIKit element whose label carries each tagged phrase's speech language, with the same words, traits, action and `kozmosPOIResultIdentifier` as the untagged row.
- **Container inset (GAP-134):** `KozmosContainer(inset:content:)` takes `KozmosContainerInset`, as React's `inset` does. `.window` pads the sides 16, 24 or 32pt with the width it is given (from 640 and from 1024pt), for a page; `.panel` keeps 16 at any width, for a sheet or side panel. It fills the width and pads the sides only, and several views stack top to bottom with no spacing, as a React Container's children do. `KozmosContainer(content:)` is unchanged: it still pads all four sides by the platform default.
- **Empty state progress (GAP-115):** `KozmosEmptyState` takes `progress: KozmosEmptyStateProgress(value:label:valueText:)`, a long wait it explains, such as a download. It is drawn under the description and above the action, at most 280pt wide: `label` above the bar, and `valueText` ("12 of 30 MB") beside it when given. `value` runs from 0 to 1; outside that it is clamped, and NaN is 0. VoiceOver hears one element that updates frequently: the label, then `valueText` or the rounded percentage. Both initializers take it, before the view builders.
- **RouteSummary actions and route preview (GAP-110, GAP-111, decision 57):** the navigation initializer is now `init<Actions: View>(destination:locationText:durationText:distanceText:arrivalText:endLabel:surface:presentation:destinationImage:onEndRoute:progress:actions:)`.
  - `actions` comes after `progress`: the journey's actions, Previous and Next in static wayfinding, Go and Details in the route preview. They are laid out in equal columns in reading order, as tall as the tallest, and a `KozmosButton` there fills its column, its label wrapping. The host owns what they do, when they are disabled, and announcing the new step.
  - `onEndRoute` is optional, `(() -> Void)? = nil`. Without it there is no End: the route preview, where `locationText` is the place's muted line under the destination. The preview passes `progress: { EmptyView() }`.
  - The estimate layout's initializers take `endRouteLabel` (End's accessible name) and `startNavigationLabel` (Start's label), as React's props of the same names, before `transportModeIcon`. They default to the words drawn before, "End route" and "Start Navigation".
- **Itinerary Change actions (GAP-104):** `KozmosItinerary` takes `onEditOrigin` and `onEditDestination`. Each ends its endpoint's row in a ghost Change button, drawn only when passed, at the row's trailing end on the name's first baseline; the host opens the endpoint for editing and moves focus there. `changeLabel` is the visible verb ("Change"). `editOriginLabel` and `editDestinationLabel` name the buttons, by default the verb and the row's caption, "Change From" and "Change To". The new parameters follow the released ones.
- **Client app banner (GAP-127):** `KozmosClientAppBanner(appName:actionLabel:promotionText:description:appIconURL:dismissLabel:onAction:onDismiss:)` draws Express's banner for the map shell's top bar, on its own solid surface. It shows the customer's promotion, the app's icon, name and description, and one action. Without an icon, or until it loads, the app's initial stands in for the 48pt icon. `onDismiss` adds a 44pt dismiss button named by `dismissLabel`. The banner never removes itself: the product does.
- **Theme fill (decision 59):** every prominent filled part draws the themed primary button's fill, theme 500 (`#135BEC`), with its foreground, white, on it in both appearances: the primary Button (the default variant, or a filled variant with `emotion: .themed`) and IconButton, FloatingActionButton, SplitButton, a checked Checkbox and its check, a checked Switch (a white thumb), Radio's dot (its ring is 600), a selected Chip, the default Tag and Badge, the brand Counter, FloorSelector's selected tile and result count, SaveLocationCard's saved disc, CategoryField's count pill, POIDetailPanel's primary and pressed actions, a filled MapControlButton, ToggleButton on, POIResultCard's selected number tab, the Stepper's completed step and the guidance theme appearance (the ManoeuvreCard). What changes depends on where a part was: those already on theme 500 (Checkbox, Switch, Tag, FloatingActionButton, SplitButton, ToggleButton, FloorSelector's tile) keep their colour and turn their dark-appearance marks from black, which read 3.74:1, to white; those on the button token (Button, IconButton, Chip, Badge, Counter, the saved disc, the count pill, POIDetailPanel's actions, MapControlButton) were `#0D44C2` in light and `#7EA2F6` under black in dark; FloorSelector's count, POIResultCard's tab, the Stepper and the theme ManoeuvreCard were theme 600 under black in dark. A count on the fill inverts, white with its number in the fill: FloorSelector's on its selected list tile and the default Badge's counter (it was a black pill in dark). The themed button tokens themselves change: the dark foreground from black to white, hover and focus to `#1051E8` and pressed to `#0D44C2` in both appearances (dark hover was `#5887F3`, dark pressed `#A4BEF9`, light pressed `#0B369C`). Theme-coloured text, icons, edges and rings that drew theme 500 now draw theme 600, as React does (500 reads 3.13:1 on the dark sheet and 3.74:1 on the black page): Link, brand Text, Icon primary, the Toast action, BottomNavigation, Pagination, NavigationItem and its focus ring, Itinerary, DirectionStep, RouteSummary, RouteOptionCard, Timeline, POIResultCard's edge and dot, the AI search icon, the Listbox check, Tree, FileUpload, the OTPInput focus, CategoryField's and CategoryTile's accent, Radio's ring and the `.background` ManoeuvreCard's glyph. Slider and RouteProgressRail move to 600 too. Outline, ghost and link Button and IconButton text take the Secondary Buttons token in place of theme 500, as React and Compose draw it. **SwiftUI has no runtime colour override:** the fill is Pointr's `#135BEC` for every app; a client's Dashboard colour does not reach it yet (the web takes one override of theme 500).
- **Text on a fill:** `KozmosTextTone.onEmphasis` is now the theme foreground, white in both appearances, for text on the theme fill. It was background/0, black in the dark, which reads 3.74:1 on the fill. A new `KozmosTextTone.onDanger` keeps background/0 for text on a danger fill (the Primary Buttons danger fill and emotional danger 600), where the dark appearance's light reds take black and not white.
- **Pressed and focused fills (decision 59):** a filled part draws its own emotion's Primary Buttons pressed and focus tokens, with that emotion's ink, as React and Compose do: `KozmosButton` `.default` (themed: `#0D44C2` pressed, `#1051E8` focused), `.destructive` (danger) and `.secondary` (neutral; its foreground/100 words are unchanged), and any of them with an `emotion`; `KozmosIconButton` `.default`, `.destructive` and `.secondary`; `KozmosFloatingActionButton`; `KozmosSplitButton`'s action half; and a `.filled` `KozmosMapControlButton` while it is on. They drew SwiftUI's highlight over the idle fill. Layout, hit area and traits are unchanged, and the parts keep the pointer hover effect. A `.filled` map control that is off dims to 75% under a press, as `.plain` does. SplitButton's menu half keeps SwiftUI's press: a `Menu` does not run a custom button style's pressed state.
- **Loading:** a loading Button, IconButton or MapControlButton is drawn at 50%, as a disabled one is; it was drawn at full strength.
- **Badge:** the counter on a default Badge inverts, white with its number in the theme fill, in both appearances; it was a black pill in the dark. A destructive Badge is unchanged.

### Migration notes

- **Tooltip sides (an API change):** right to left, `.left` and `.right` now open on the view's own left and right. If you passed `.left` or `.right` to mean before or after the view in the reading direction, pass `.leading` or `.trailing`, which are new: left to right they draw as `.left` and `.right` did. `KozmosTooltipSide` has two new cases, so a `switch` over it that has no `default` no longer compiles: add `.leading` and `.trailing`.
- **Analytics:** `.kozmosAnalytics(batchDelayMs:onDispatch:)` now calls `onDispatch`, with every Kozmos part's events inside the modified view, which it never did. Check what your `onDispatch` sends before taking this commit. A view inside it that sets `.environment(\.kozmosAnalytics, …)` keeps its own tracker for its parts. Code that called `flushQueue()` and read the result on a later turn of the main queue now gets it before `flushQueue()` returns.
- **LocationPin (decisions 79 and 80):** the initializer changes in a way that breaks source (a 0.x minor).
  - `variant:` with `KozmosLocationPinVariant`, `size:` with `KozmosLocationPinSize`, and `tint:` are removed, with no replacement: the SDK's markers have one look. Delete the arguments.
  - `offFloor:` is removed, with no replacement. Don't mark results on other levels: draw markers for the level in view only, and let the level switcher count the rest (`KozmosFloorSelector`'s `showResultCounts`). VoiceOver no longer hears "On another floor".
  - The frame is centred on the anchor. Place a marker with `.kozmosLocationPinAt(point)` and drop any offset that put a circle's centre or bottom on the point.
  - A featured marker draws no accent disc and no star: pass the place's logo in `markerContent`. `markerContent` on a result or a place is ignored.
  - The number is no longer added to the marker's name: include it in `label`.
  - `label` is now the spoken name only; pass `externalLabel` for the words drawn beside the marker.
  - Review screenshot baselines with pins.
- **ManoeuvreCard (decision 74):** the closed card is 39pt shorter and the open card 16pt shorter. Review screenshot baselines, and anything placed under the card by its height.
- **Map shell (GAP-085):** panel content you host ends 16pt above the panel's bottom edge, or above the sheet's bottom safe area, and a fitted panel is 16pt taller. Remove a bottom padding of your own that stood in for it, and review screenshot baselines for panels and sheets. Content that drew a fill to the panel's edge now stops 16 short of it: let the panel's surface (`panelSurface`) draw it.
- Toned summary values are darker in light and lighter in dark. Review screenshot baselines for details cards that set `tone`.
- A result that already passes `summary` now draws it: its card is taller. Review screenshot baselines and any layout that assumes a fixed row height, or leave `summary` unset to keep the old card.
- **RouteSummary:** existing navigation calls compile and draw as before. `onEndRoute` keeps its place and `progress` stays required, so a trailing closure still fills `progress`. Leaving `onEndRoute` out now compiles and draws no End: pass it wherever End should show. Pass translated `endRouteLabel` and `startNavigationLabel` to the estimate layout: VoiceOver said "End route" and Start read "Start Navigation" in every language.
- **Map shell:** where the credits had too little room, the shell now draws them whole without the Pointr logo, and it may hide the bottom corners on a phone with a tall top-bar card. Review screenshot baselines for those layouts. The extreme case, credits that do not fit even without the corners, still reaches the top bar's card: decision 58 rules out clipping them.
- **Arrows and Progress:** Pagination, Breadcrumb and RoutePreviewPanel arrows now point the other way right to left, and `KozmosProgress` draws the theme's colour, not the system blue. Review screenshot baselines for right-to-left screens and for anything that draws a progress bar, `KozmosEmptyState`'s included.
- Supply translated words for the new labels: `openLabel` (the results' "Open details"), `changeLabel` (and the endpoint captions it is joined with), `dismissLabel`, and the empty state's progress `label` and `valueText`.
- **Theme colours change (decision 59).** In light, the button-token parts move from `#0D44C2` to `#135BEC` and the 600 parts from `#1051E8`; in dark, filled parts move from `#7EA2F6` or `#5887F3` with black on them to `#135BEC` with white. Review screenshot baselines. A view of your own that draws `primitivesColorsTheme500` as text or an edge reads 3.13:1 on the dark sheet: use `primitivesColorsTheme600`. A view that reads the themed button tokens directly gets white ink in dark and the new hover and pressed values.
- **`onEmphasis` on a danger fill:** text with `tone: .onEmphasis` on a danger fill is now white in the dark, which reads 3.39:1 there. Use `tone: .onDanger`. A `switch` over every `KozmosTextTone` needs a case for `.onDanger`.
- **Your `.buttonStyle(_:)` no longer reaches the filled parts,** which now set their own: `KozmosButton` with `variant: .default`, `.destructive` or `.secondary` (with or without an `emotion`), `KozmosIconButton` with `.default`, `.destructive` or `.secondary`, `KozmosFloatingActionButton`, `KozmosSplitButton`'s action half, and `KozmosMapControlButton` with `emphasis: .filled`, on or off. Outline, ghost, link and glass variants and SplitButton's menu still take it; a tinted MapControlButton keeps `.plain`.
- **Review image baselines:** loading parts are at half, pressed parts draw their pressed token, and a filled Button's label can rasterise a fraction of a pixel differently.

## 0.6.0 — repository snapshot

Native source changes since the repository snapshot tagged `@kozmos-ds/react@0.5.0`. This entry does not announce a 0.6.0 tag or completed release validation. The web package has its own [changelog](../react/CHANGELOG.md).

### Added and changed

- **Map status pill:** `KozmosMapStatusPill` provides neutral, progress, success, danger and warning tones, optional custom marks, and off/polite/assertive announcement policies. Warning uses the named alert fill/on-fill pair. Words wrap instead of being cut; the default minimum height is 48pt. The product supplies the status text and chooses when it changes.
- **Travel-time bands:** `KozmosTravelTimeBand(durationSeconds:)` classifies a non-negative finite duration as Nearby, 1–2, 2–5, 5–10 or more than 10 minutes. Result cards use a band only when it is supplied on the travel estimate, with Nearby in the success colour. Without a band they retain the exact duration label; details continue to show the exact duration.
- **Result-card numbering:** `numbered` opts a card or list into displaying `resultIndex` in an inside-card, top-leading tab. The tab follows layout direction and leaves clearance above the title. Featured takes precedence over a number, and a number over a badge. Numbers are quiet at rest and filled when selected; Featured uses amber with dark words and a star; badges use a quiet grey treatment. An unselected Featured card has an amber edge; the selected card's theme-colour edge takes precedence.
- **Numbered map pins:** a non-Featured numbered pin on the current floor is outlined at rest and filled when selected. Off-floor pins retain a dashed outline, including when selected. Selected pins also grow. Selection is exposed in accessibility traits even when the pin is disabled or has no selection callback; this does not make it actionable.
- **Floor switcher:** the existing `.collapsible` variant now uses the SDK-style tile and expanding level column. `userFloor`, `userFloorLabel` and `expandHint` support a visitor-level marker and product-supplied wording. Floor IDs remain selection keys; display labels do not replace them.
- **Location state:** `KozmosUserLocationState.headingPaused` represents heading remembered while the map is away from the visitor. `KozmosMapControlsGroup` renders its distinct paused-heading mark and description. Map-state transitions remain the product's responsibility.
- **Map controls and navigation:** map controls use a 48pt base surface, no border in either theme, and the map-control elevation role. Rail labels use scalable `caption2` text on nominal 14pt lines, with a two-line limit, and the rail adopts the side-menu treatment.
- **Hosted panels:** browse and route-preview components reuse the map shell panel's surface instead of painting another fill. Their first rows account for the panel's existing top inset and grip clearance. Detail-header buttons align to the side inset where space permits, retaining extra clearance when they would collide with the grip target.
- **Glass text:** the public `EnvironmentValues.kozmosSurfaceStyle` signal describes the surrounding Kozmos surface. Participating muted text switches to foreground ink on glass. Standalone browse surfaces retain their own fill.
- **Manoeuvre disclosure:** `KozmosManoeuvreCard` now displays the full instruction by default; `instructionLines` opts into truncation. Disclosure changes request accessibility focus on the replacement part only when focus belonged to the part being removed.
- **Icons:** `KozmosIcon("bluetooth-off")` uses the Pointr outline. Status-pill examples use an explicit walking mark for walking guidance; progress still defaults to the spinner.

### Migration notes

- Add `.headingPaused` to exhaustive switches over `KozmosUserLocationState`; its raw value is `"heading-paused"`. Handle the location button's existing callback in the product to resume heading. Kozmos does not perform that SDK transition itself.
- Pass floors in the desired display order. The selector **does not sort** them. Supply highest-to-lowest order if the up chevron should mean a higher physical level; `userFloor` marks a level without selecting it.
- Set `numbered: true` only when the list should match numbered map markers. Supply matching, one-based `resultIndex` values yourself; cards do not assign or renumber them. A custom `selectionLabel` replaces the generated accessible description, so include the number in that label if needed.
- Set `travelEstimate.band` explicitly to opt into banded result text. Supply translated `travelTimeBandLabels`; the helper classifies seconds, not already-rounded labels. Exactly 2, 5 and 10 minutes remain in the lower band; negative or non-finite durations produce `nil`.
- Pass `instructionLines: 2` to retain the old manoeuvre instruction limit. Without it, allow the surrounding layout to grow. A limit under one also means no limit.
- Review screenshot baselines for tabs, pins, control surfaces, rail labels, hosted fills and header spacing. Native selected-card edges are not the web's separate selection ring.
- Rebuild consuming apps against the exact source revision and review their initializer calls. This candidate does **not** guarantee all 0.5.0 native call sites remain source-compatible; the broader native compatibility follow-up is not included.

### Limits and validation scope

- This source review does not establish human VoiceOver behaviour. The manoeuvre disclosure requests focus on the itinerary container when opening and the instruction when closing; verify the resulting experience with the product's actual itinerary and VoiceOver on a device.
- Glass uses the system material plus Kozmos tint and edge. Its blur and saturation are system-defined, not pixel-identical to the web. Reduce Transparency uses a solid surface; the stronger glass-text treatment remains.
- Dedicated Turn Back U-turn and Wayfinding Unavailable marks are not supplied here. Use an appropriate custom icon, or `showsIcon: false`; do not treat the default warning triangle as those dedicated marks.
- The iOS harness is configured to run the complete test target on a pinned simulator. A macOS `swift test` result alone does not validate iOS-only tests, and this changelog is not proof that the final candidate passed that simulator run.
- Held follow-ups [#160](https://github.com/vodoco/kozmos-design-system/pull/160), [#164](https://github.com/vodoco/kozmos-design-system/pull/164), [#166](https://github.com/vodoco/kozmos-design-system/pull/166) and [#168](https://github.com/vodoco/kozmos-design-system/pull/168) are outside this candidate. Their proposed fixes are not claimed here.
