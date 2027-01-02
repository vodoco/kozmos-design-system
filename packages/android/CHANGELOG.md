# Changelog: Kozmos for Android (Jetpack Compose)

Kozmos is consumed from this repository's `packages/android` source as an Android library module in the `com.kozmos` namespace. It is not a published Maven/registry release. Pin a reviewed repository commit when adopting these changes; the version headings below follow the web release plan, not a separate native package publication.

## Unreleased — repository source

Native source changes on `main` after the 0.21.0 snapshot below. Nothing here is tagged yet.

- **If your app runs on a tablet, its map looks different** (decision 337). `KozmosAdaptiveMapShell`'s panel was beside the map from 600 wide.
  It is now a sheet on every screen: 402 wide, in the middle, with the turn in `topBar` as wide over it.
  - **To keep the panel beside the map,** pass `panelPresentation = KozmosMapPanelPresentation.Side`. It is then as it was, and
    `panelPlacement` picks its side. Without it `panelPlacement` does nothing on a tablet.
  - The sheet has a grip and rests at `panelDetents`. Yours were never used on a tablet before, so look at them there. Fitted to what it holds
    (`KozmosMapPanelDetent.Content`), it is never taller than that.
  - The corners stand at the map's own corners, beside the sheet, while they fit there. One too wide for it puts them all over the sheet.
  - Any other `topBar` is as wide as before, and `controls` stand at the end of reading.
  - The logo is on the sheet, and the map's written credits are no longer drawn there: show them in `KozmosMapInfo`, or pass
    `showCredits = true` to `KozmosMapAttribution`.
- **A phone on its side has its sheet in a column** (decisions 336 and 349): 353 wide, 48 in from the start, or at the device's own safe area where
  that is more, on the foot of the map, with its grip. It was a panel beside the map.
  - The turn, a `KozmosManoeuvreCard` in `topBar`, stands over it in the same column. Pulled up, the sheet covers the turn, which is then not
    drawn and not read.
  - The map beside the column has everything else: the corners, the status, any other `topBar`, and the logo, always in the middle of it, with no
    written credits.
  - A route's summary in `panelHeader` has the sheet's corner there, and on a tablet: its End is beside the grip.
- **The shell says what screen it is on.** `KozmosAdaptiveMapLayout` has a `screen`, a `KozmosMapScreen`: `Phone` under 600 wide, or under 480 tall and
  under 1024 wide, and `Tablet` for anything larger. It is the shell's own box that is measured, not the device. Draw a language switcher, Exit
  building and written credits unless it is `Phone`. An app that makes this value itself still compiles.
- **An upright phone is as it was,** and so are a map folded at a hinge, `usableRegions`, `safeAreaInsets` and the keyboard.
- **`KozmosMapInfo` opens over the map from 600 wide,** a phone on its side too: 384 wide, at the end. It was beside the map from 1104 wide, which
  made the map narrower, and over the whole screen below that. The map now keeps its size, and what the information doesn't cover is still in use.
- **`KozmosMapInfo` can put its button in the map shell's own corner** (GAP-557): `triggerPlacement = KozmosMapInfoTriggerPlacement.Shell` stands it
  under what `controlsTopEnd` holds, so Exit building and the button never cover each other. Without it the button is over the map's corner, as before.
  Closing the information gives the button the focus back wherever it stands.
- **A notice on the map is one line where there is room** (`KozmosMapStatusPill`): it wraps at 416 wide, as the web's does, and was 256.
- **A category's name has its tile's whole width, and 3 past it at each side** (`KozmosCategoryTile`), as on the web. It kept 4 clear at each side, so a
  long word broke sooner.
- **A whole example to copy from:** `packages/android/src/debug/java/com/kozmos/example/Wayfinding.kt` is a place, From and To, and a route step by step, on
  every screen, with previews.
- **`KozmosScannerViewfinder` and `KozmosCameraViewfinder` fit a phone on its side** (decision 362): in a box 600 wide or more and under 480
  tall the clear square keeps its size in the middle, with the close button and title at its start and the card, and the shutter under it, at
  its end. It shrank to 90 there, and the shutter could be off the screen. Upright nothing changes, but for a title of two lines or more:
  the close button keeps its corner beside it, where it sank to the lines' middle.
- **A tooltip's tip and a tour step's pointer carry the bubble's thin line** (GAP-665). In dark mode, over a page as black as the bubble, the
  pointer could not be seen: it was only a gap in the line. It now has the line down both its sides. The tip also lies 1 over the bubble's
  edge, as the web's does, so the line no longer runs across where they meet, and its point is 1 further from the content it explains. An
  inverse tooltip has no line, so its tip has none. A tour pointer's soft shade no longer falls on its card.
- **Fixed: a list that pulls its sheet up pulls it from where the sheet stands.** The sheet counted from the height it had when the finger came
  down, so a list dragged right after the sheet moved could send it a height too far.
- **Fixed: a map's top corner stands beside the turn on a phone on its side with no panel open** too, as it does with one under it. It was
  drawn over the card's start.

## 0.21.0 — repository snapshot

- **`KozmosRoutePreviewPanel` and `KozmosRouteOptionCard` are marked "Not in the SDK yet"** (decision 357). Use them only when they are
  asked for by name: directions go from From and To (`KozmosRouteSetupPanel`) straight to the route (`KozmosRouteSummary`), and
  step-free is a button on the map (`KozmosMapControlsGroup`). Their names and behaviour are as they were.
- **What `KozmosRouteSetupPanel` says stands right under its title,** 4 below it, as one block beside the close. `description` was
  under the close's row, 24 below the title. It now wraps before the close, and a panel with one is 20 shorter.
- **`KozmosMapInfoPanel`'s close is black in the pale edge**, as a place's and the assistant's are, its cross at 20. It was a blue cross at
  24 with no edge. It stands where it did, and its `button_clicked` says `outline` and `neutral`.
- **A long name in a list takes up to three lines** (decision 352, GAP-669) in `KozmosListbox`, `KozmosCombobox`, `KozmosMultiSelect` and a
  route's places, then ends in "…". It was cut at one, through a letter and with no "…", and so was a `description`, which now ends in one too.
  What stands at the row's end, `trailing`, stays there. A word wider than its line ends in "…" on that line, as on the web, and the words
  after it follow; TalkBack reads the whole name.
- **`KozmosQRCode(value, label)`** draws a text, usually a web address, as a code to scan (GAP-126): black squares on a white tile of 132 in
  every theme, never mirrored, with every square the same whole number of the screen's pixels. `label` is required and says what the code
  opens, in your words: TalkBack finds one image with that name. `size` is the tile's, and `errorCorrection`, a `KozmosQRErrorCorrection`, is
  how much of it can be covered and still be read. A text no code can hold draws nothing, and a debug build logs it.
- **A place's card keeps what it says to its four corners** (decision 359, GAP-674): `KozmosPOIResultCard`, and the rows of
  `KozmosPOIResultGroup` and `KozmosPOIResultList`, in the SDK presentation, as on the web and iOS.
  - The name is at the top: 4 under the tab, or 12 from the top with no tab. Every line after it, and the time with what it includes, ends
    12 from the foot. They were in the middle of the card.
  - The logo is in the top end corner, 16 from the top and from the end, with a number or without one.
  - 80 tall at least is the whole press, its tab included: a result with a number, a logo and a time is 106 tall with its line, and was 122.
    Measure the cards again if your app gives them a height.
  - A long badge wraps beside the logo and the time, never under them, and a long time wraps in its half of the card.
  - `KozmosPOIResultPresentationStyle.Legacy` is as it was, and TalkBack says what it said.
- **`KozmosLocationPin(label, route)`** marks a route's points on the map with the marks the web's list of points gives them
  (decision 350): `KozmosLocationPinRoute.Start` a ring of 20 in the theme's colour, `Stop` a grey ring of 16, each centred on its
  point, and `End` a pin of 32 whose tip is on its point. No letters or numbers. `label` is required and says which point it is, in
  your words: "Start, Main entrance". Place it with `Modifier.kozmosLocationPinAt { point }` as any pin.
- **A route can have stops, as React's can** (decision 345, GAP-653). A new overload of `KozmosRoutingInputGroup` takes `onEditPoint`, and each
  point is then a place in a field of its own, with its name and level in a small line over it ("From · Ground floor"). A circle marks the
  start, a smaller one a stop and a pin the end. A call without `onEditPoint` draws and does what it did.
  - **Change a place** with a press on its field. Set `editingPointId` and the field is typed in, with your `options` under the points: what
    is on the way, say, and what each adds to it. A press, Enter or the keyboard's Search chooses one, and the X, Escape or Back gives up.
    `query`, `onSelectPlace`, `onCancelEdit` and `statusText` are the rest of it.
  - **Add a stop** with `onAddPoint`, take one out with `onRemovePoint`, and turn two points round with `onSwap`.
  - **Move any point** with `onMovePoint`: drag its handle, press the arrow keys on it, or press it for Move up and Move down. TalkBack has both
    as actions of the point, and hears where it went once your app has moved it.
  - `presentation = KozmosRoutePresentation.Hosted` draws the points alone, for a `KozmosRouteSetupPanel` or a sheet that is the card.
  - Every word is in `labels`, a `KozmosRoutePlaceLabels`, in English until you give yours. `KozmosRoutePoint` has a `description`, the place's
    level or building.
- **`KozmosRouteSetupPanel`'s `onContinue` may be `null`** (decision 345): a step that ends by itself, such as choosing a stop, then has no Continue.
- **`KozmosRoutePreviewPanel` shows two ways side by side** (GAP-653), for every app: in a panel under 381 wide each takes half the row, and is no
  narrower than 136. Each was 224 wide or 0.78 of the row, so the second was cut at the panel's edge. One way, three or more, and a wider
  panel are as they were.
- **Options under their groups** (GAP-192): give a `KozmosListboxOption` a `group`, and `KozmosListbox`, `KozmosCombobox` and `KozmosMultiSelect` list
  it under that name, as React does. Options with none come first. TalkBack finds each name as a heading, and it is no option.
- **The parts of an app that installs beacons, as React has them.** All are new: nothing you have changes.
  - **`KozmosLocationPin(label, status)`** (GAP-240): a pin that isn't a search result but a thing with a state, a
    `KozmosLocationPinStatus`. It is a disc of 28 in the state's tone with a ring of 2 round it, its centre on the point:
    `Success` a check, `Alert` a cloud struck through, `Danger` a struck circle, `Neutral` a skip. `icon` stands in for the
    glyph, at 16. Chosen, it is the numbered pin. The label says the state in words, so the form that takes one doesn't compile
    without the other.
  - **`KozmosLocationPinMove(from, to, label)`** (GAP-249): where a thing stood before it was moved, a dashed ring of 26 on its
    old point and a dashed line to its new one. Put it before the pins. It takes no press, and TalkBack hears the ring's label.
  - **`KozmosSignalMeter(label, value)`** (GAP-242): how strongly a thing is heard now, from 0 to 100: Progress's bar in its
    `tone`'s colour, its `reading` in a Tag over it and a line of muted words, `description`, under it. The bar moves in 0.15 s,
    and at once with the phone's animations off. TalkBack hears one thing that says one sentence, "Signal strength, strong,
    about 2 metres" (`valueText`), and is not told each time it changes.
  - **`KozmosMapHeaderScrim { map }`** (GAP-243): a blur of the map under the words at its top, 180 tall, whole for 55 % of that
    and fading out, with no tint and no edge. Under the status bar its height starts below the bar. Give it the map to draw:
    Compose blurs only what it is given. It is a plain fade of surface 0 on Android 11 and before, with transparency reduced, and
    over a map on its own, `KozmosMapHeaderScrim()`. A map that draws in a `SurfaceView` can't be blurred: use a `TextureView`.
    Write on it in the text ink.
  - **`KozmosCompletionBurst()`** (GAP-244): the moment a long piece of work is done. A mark of 96 in the success colours, with a tick
    or an `icon` of yours, and sparks that fly out from it once, in 0.46 s, and stay. It is still from the start with the phone's
    animations off, and a screen that turns doesn't play it again. TalkBack never meets it: say what is done in your own words.
  - **`KozmosScannerViewfinder(title, closeLabel, onClose, hint) { feed }`** (GAP-241): what is drawn over a camera while a person
    scans a code. Your picture, dimmed but for a clear square 250 wide; a close button and a title; and a card with the hint and one
    `action`. With `detected` the square's edge is green, with a tick. It opens no camera and reads no code: both are your app's.
    The square stays where it is when the hint changes, gives way in a low box or to large text, and then it all scrolls. TalkBack
    hears a new hint where the reader is.
  - **`KozmosCameraViewfinder(title, closeLabel, onClose, hint, shutterLabel, onShutter) { feed }`** (GAP-246): the same over a
    camera while a person takes a photo, with a clear square 326 wide and a shutter of 72 under the card. With `busy` an arc turns
    on the shutter and a second press does nothing; it keeps focus, and the close button still works. Your app opens the camera and
    takes the picture.
- **`KozmosChipInput`'s events no longer carry what was typed** (decision 348). `entry_added` and `entry_removed` are still sent, one for each
  entry, without the entry in `value`, which is often an e-mail address. `onValuesChange` tells your app as before. `KozmosSearchBar`'s
  `search_initiated` still carries the words searched for, in `query`: drop it in your tracker if you may not keep them.
- **`KozmosMapControlsGroup` sends its events as `MapControls`, and the floor tile's press sends `button_clicked`** (GAP-661), as the web's.
  They were sent as `MapControlsGroup`: change any report that counts by that name.

- **Charts** (GAP-038), as `@kozmos-ds/charts` draws them for the web: `KozmosBarChart`, `KozmosLineChart` and
  `KozmosDonutChart`, in the same colours, sizes and words, in `com.kozmos.components.charts`.
  - A chart takes its `data` as `KozmosChartPoint`s, one a step, and its `series` as `KozmosChartSeries`; a donut takes
    `KozmosDonutPart`s, six at most (`foldSmall` folds the rest). Bars stand or lie (`direction`), as the parts of one bar or
    beside one another (`layout`); a line breaks where nothing was measured, and `area` fills under it.
  - A standing bar's number keeps clear of the gridlines: a line stops 4 before it and goes on 4 after it (GAP-666).
  - A series keeps its colour by its place in the list. One with a `tone` takes that state's colour, and always its sign and
    its name, so no state is told by colour alone.
  - A finger, a pointer or the arrows read one step at a time; Escape ends it. A drag that goes up or down scrolls the page.
    TalkBack has the chart as one value it moves through, with its summary; `view = KozmosChartView.Table` shows the numbers
    to everyone.
  - Numbers are written in the configuration's language, or in `locale`, or by `formatValue`.
- **Charts on a map** (GAP-038): `KozmosMapChart.spacesByValue`, `.heatmap`, `.placesByValue` and `.flows` reckon the
  sources (GeoJSON) and layers of a MapLibre style, and `KozmosMapChartLegend` says what the colours and sizes mean, or shows
  the numbers as a table. Kozmos loads no map: your app adds the layers to the one it has. A map's layer cannot follow the
  theme, so its colours are read from it, and the chart reckoned again when it changes.
- **More of what product teams asked for, as React has it.** Every option is new and off until you pass it: a call that
  compiled before draws and says what it did, unless the line says "for every app".
  - **`KozmosEmptyState`** (GAP-326): `titleLevel`, a `KozmosHeadingLevel`, makes the title a heading, for a page's main
    message such as "Page not found". TalkBack says so and its headings navigation stops there. It looks the same.
  - **`KozmosPageHeader`** (GAP-327): `leading`, a client's logo or a `KozmosAvatar` before the title, 12 before it and on the
    middle of its first line, which grows to hold it. It is no part of the heading. TalkBack reads it before the title.
  - **`KozmosDescriptionListItem`** (GAP-331): `maxLines` holds a long value of text to its first lines, with a link under it,
    "Read more", that shows the rest and folds it again. Where the words fit there is no link. The link's words are English:
    give yours with `readMoreLabel` and `readLessLabel`.
  - **`KozmosTree`'s selected band has a mark at its start** (GAP-329), for every app with `divided = true` and
    `rowFill = KozmosTreeRowFill.Band`: 2 wide, the row's height, in the theme's colour, at the bleed's edge. The fill alone hardly
    showed beside an open row. No other tree changes.
  - **`KozmosPasswordInput`'s reveal works in a read-only field** (GAP-639), for every app. It was disabled there, so a
    password that is only to be read could not be. In a disabled field it is disabled, as it was.
  - **`Modifier.kozmosHotspot(visible)`** (GAP-324), new: a dot on the corner of the control to press, for a tour's step that
    waits for a press or a hint on a screen without a tour. 8 across in theme 500 on the top corner at the line's end; three
    ripples as it arrives, then a circle 24 across that stays; one ripple more when the control is hovered or focused. Still with
    the phone's animations off. It is drawn over the screen: over a `KozmosTourStep`'s dim and under its card. It takes no touch
    and TalkBack hears nothing of it, so say what to press in words.
  - **`KozmosTreeSelect`** (GAP-322), new: a field that picks one item of a tree, as a client's type under its sector. It is
    `KozmosSelectTrigger`'s field, showing the path to the choice, "Healthcare › Clinic", and a `KozmosTree` in the panel a
    select opens, with a select's check at the chosen row's end. It opens at the choice, with the branches over it open and its
    row in view. Every row can be chosen and a parent opens by its arrow, 44 by 44; with `leavesOnly` only a row with nothing
    under it can be, and a press on a parent opens it. A path longer than the field is cut at its start, which is the
    right in a right-to-left app, in Latin letters too. `value` is a node's `id`
    or `""`, and `onValueChange` is given the id and its node.
- **A `KozmosDrawer` at a side leaves a strip of the page beside it** (GAP-573). For every app. At least 48 of the page stays in
  view at every width and text size, clear of a cutout or a bar there, and a press in it closes the drawer. On a phone 360 wide the
  drawer is 312, where it covered the whole screen; from 432 up it is 384, as it was. With `dismissible = false` the strip is there and
  a press does nothing. A drawer at the top or the bottom, one in place and `KozmosBottomSheet` are as they were. The drawer that takes
  Material's `DrawerState` still leaves 64, and now 48 where a bar or a cutout hides some of that.
- **A `KozmosDrawer` at a side starts 16 under the status bar and runs to the foot** (decision 341). For every app. It started on the
  status bar's own edge and stopped over the navigation bar, with the dimmed page above and under it. Its top has the drawer's line
  now, and what it holds keeps clear of the navigation bar, as does a drawer at the bottom, which runs to the foot too. The phone's own
  buttons are dark on a light drawer and light on a dark one. With no status bar it is as tall as the window. The drawer that takes
  Material's `DrawerState` starts there too, but where a page's own bar already keeps it under the phone's.
- **A menu inside a menu opens** (decision 342, GAP-419, GAP-437). For every app with a menu of `KozmosMenuContentType.Submenu`. A row with
  `submenuItems` drew its arrow, but a press closed the menu and gave `onItemClick` the row. In `KozmosMenu` and
  `KozmosContextMenuArea` it shows its items now, in the menu's own place: first a row with an arrow back and the row's own words,
  which goes back, as the phone's Back does, then the items. A press outside closes it all, and a menu opened again starts at its own
  list. From a keyboard the arrow keys go in and back.
  - `onItemClick` is given the item picked, never the row it is under. `parent`, new on `KozmosMenuItem`, has that row's words, so two
    items of the same name can be told apart. If your app opened a list of its own from the row, take that out.
  - TalkBack says that the row is collapsed, and reads the row back as "Back, Move to". The word is English: give yours with
    `backLabel`, new on `KozmosMenuContent`.
- **`KozmosTree` says its rows' states in your language** (GAP-644): `stateLabels`, new, a `KozmosTreeStateLabels`, on
  `KozmosTree`, `KozmosTreeItem` and `KozmosTreeSelect`, as SwiftUI's. A parent's "Not checked, Collapsed" and "Selected, Expanded" were English in every
  app. Given, every row says your words, and the actions that open and close one have your names, as `showMenu` names the long press of a `contextMenu`. What you leave out is in
  English. Without `stateLabels` a tree says what it did.
- **`KozmosPageHeader` at large text, and as TalkBack reads it** (GAP-645). For every app. The info button, a tag and the actions stand on
  the middle of the title's line at every text size; from 1.3 times the text they stood above it. At the ordinary size nothing
  moves. TalkBack reads the title, the tag, the info button and the description, then the actions, which it read before
  the description.
- **`KozmosDescriptionListItem`'s value and action** (GAP-646). For every app. A Link or Ghost button in `value` keeps its own colour; it
  was drawn in the value's ink. The action stands on the middle of a value of any height, as on the web and the iPhone; it
  stood on the last line. Beside one line of text nothing moves. An icon of yours in `value` with no colour of its own takes the
  value's ink.
- **A checkable `KozmosTree`'s chevron is 44 by 44 to a press, and no stop of its own** (GAP-647). For every app. It took a pointer 32
  wide, and a finger over 8 of the check beside it. It reaches 14 past the tree's edge now, into the room you give the tree
  there, and nothing it draws has changed. TalkBack and the Tab key stopped at it, unnamed, after each parent; they stop at the row, which has
  Expand and Collapse and the arrow keys.
- **More parts send React's analytics events** (GAP-648), to the tracker you give `LocalKozmosAnalytics` or `KozmosAnalyticsProvider`: each once for what
  the visitor does, never for a change your app makes, with React's names and properties. An app that counts events will see new ones.
  - `KozmosCombobox` sends `option_selected` with the option's `value`, as React's does unless it is told not to, and `selection_cleared`. If
    your values are sensitive, drop the property in your tracker. `KozmosRouteLocationField`'s choice is sent without its place.
  - `KozmosMultiSelect` sends `option_selected` and `option_removed` with the `value`, a chip's remove too, and `selection_cleared`.
  - `KozmosCalendar` sends `date_selected` or `date_range_changed` with its days, as `2026-05-14`. `KozmosDatePicker` and
    `KozmosDateRangePicker` send their calendar's and then their own, so a day chosen there is two events, as on the web: count by the
    component. `KozmosTimePicker` sends `time_selected` as `09:30`. A day or a time chosen again that the field has already is no change of the field's.
  - `KozmosFileUpload` sends `files_selected` with the `count`, and `file_removed`. Neither carries a file's name, which can be personal: take it
    from your own callbacks where you need it.
  - `KozmosMenu` and `KozmosContextMenuArea` send `menu_item_selected`, not for a ticked row or one that opens a submenu. `KozmosSplitButton`
    sends `split_button_main_clicked`, and for an item its menu's event and then `split_button_menu_item_clicked` with the `label`.
  - `KozmosBottomNavigation` sends `bottom_nav_item_clicked` with the `label`; `KozmosRating` `rating_changed` with `value`, `max` and `variant`, in
    `KozmosFeedbackCard` too; `KozmosSegmentedControl` `segmented_control_toggled` with the item's `value`, or its words where it has none;
    `KozmosTag` `tag_removed` with the `label`; `KozmosWayfindingCard` `wayfinding_card_closed`; and `KozmosNavigationAnnouncer`
    `navigation_announced` with the `message`, once for each message it speaks.
  - Every Kozmos button sends `button_clicked` as the component `Button`, with its `variant`, its `emotion` where it has one, and `disabled`, always
    `false`: `KozmosButton`, `KozmosIconButton`, `KozmosFloatingActionButton`, `KozmosMapControlButton`, and the buttons Kozmos's own parts draw, such
    as a panel's close or `KozmosAIInputBar`'s Send, by the keyboard too. It comes before your `onClick` runs. A button that is off or loading sends nothing.
  - A press its part has an event for is sent as that event alone, as on the web: `KozmosSaveLocationCard`'s Save, `KozmosPOIResultCard`'s actions,
    `KozmosFeedbackCard`'s Submit, `KozmosWayfindingCard`'s close, `KozmosFileUpload`'s buttons and a collapsible `KozmosFloorSelector`'s tile.
    `KozmosMapControlsGroup`'s controls send both, as the web's do: count by the component.
  - `KozmosLink` sends `link_clicked`. `KozmosMapAttribution`'s credits and `KozmosMapInfoPanel`'s links send it with their `href`.
  - `KozmosDialog` sends `dialog_closed` and `KozmosDrawer` `drawer_closed` when the visitor closes one: by its close, its scrim, back or a
    press outside, before your app is asked. `KozmosBottomSheet` sends `drawer_closed` as `Drawer`, React's name for it, for its close, its scrim,
    back and a drag down. One your app opens or closes by itself sends nothing, and neither does a dismissal that is refused. The drawer that takes Material's
    `DrawerState` sends nothing but its `KozmosDrawerHeader`'s close: your app holds the state, so a swipe and your own `close()` look alike.
- **Opened on a choice, a `KozmosCombobox` lists every option** (GAP-588), the chosen one marked and in view, as the web's. For
  every app. It was filtered by the choice's own name, so to change a choice the visitor had to empty the field first. The first
  letter typed starts a search. A choice whose option leaves `options` keeps its name. With
  `KozmosComboboxPopupLayout.Overlay` a keyboard's arrow goes in at the choice. With `filterLocally = false` the list is yours, as before.
- **Progress's bar moves to a new value** (GAP-668), in 150 ms, as the web's does and as the ring already did. It
  jumped there. With the phone's animations off it is there at once.
- **The assistant says what it is doing** (GAP-619). `KozmosAIMessage(activity = "Looking through this building", status = KozmosAIMessageStatus.Streaming)`,
  new: until the reply's first word is here the bubble holds those words, with a light in the assistant's colours passing over them
  from the reading side. They are plain and still with the phone's animations off, and from the first word
  the reply stands alone.
  - **Changed look, for every app:** the three pulsing dots are gone, before the first word and beside the words. A
    streaming turn with no `activity` and no words says "Thinking".
  - **"Thinking" is English.** Pass `activity` in your product's language. It is drawn and not read: TalkBack hears
    `streamingLabel` as before.
  - In a `KozmosAIMessageList` the activity is read after "Assistant is replying", and again each time it changes.
  - If you streamed an acknowledgement as the reply's first words, pass it as `activity`: as words of the reply it is
    drawn as an answer is.
- **A field's hidden label and its read only are said.** Both are for every app, with no change of yours.
  - **`KozmosFieldWrapper` with `hideLabel`** (GAP-493), and `KozmosFormField`: TalkBack hears the label, which was gone for
    it too. It names a `KozmosSearch`, `KozmosTextarea`, `KozmosCombobox`, `KozmosOTPInput`, `KozmosChipInput`,
    `KozmosSlider` or `KozmosFileUpload` that has no label of its own, and is said right before any other control. If you named such a control yourself to make up for it, take one of the two away, or it is
    heard twice.
  - **`KozmosSearch`** (GAP-490) says "Read only" when it is, as every field does; `readOnlyLabel`, new, says it in your words.
- **`KozmosOTPInput` is offered the code of a message** (GAP-632), as the web's and the iPhone's are: it fills every box, in
  place of what they held. For every app, with no change of yours.
- **FileUpload's image preview is drawn as the web's** (GAP-631), for every app: a row of its own file list, 62 tall across the
  whole part, with a container's corners. It was 88 with the space round it, and Change and Remove touched. From 1.5 times the text
  the two buttons go under the file's name.
- **A pointer over the button of a read-only field shows** (GAP-635). In light its grey was the field's own; it is the next
  grey there now.
- **The phone offers what it has saved** (GAP-474). `autoComplete`, new, a `KozmosAutoComplete`, on `KozmosInput`,
  `KozmosPasswordInput`, `KozmosSearch` and `KozmosSearchBar` says what the field holds, as React's does:
  `autoComplete = KozmosAutoComplete.Email`. A user name and its password on one screen are filled together, `maxLength`
  limits what is filled as it limits a paste, and a disabled or read-only field is offered nothing, nor is one that says
  nothing, as before. It does not ask to save what was typed: Compose UI 1.6 cannot. `KozmosSearchBar` keeps the call that
  passes everything by position, its `trailing` last.
- **`KozmosNumberInput` takes `maxLength`** (GAP-471): at most that many characters typed into a mixed field, which is text
  until it is left. A number is bounded by `min` and `max`, as in the browser, where `maxlength` does nothing on one.
- **`KozmosPOIDetailPanel`'s gallery can be translated** (GAP-487): `mediaPreviousLabel`, `mediaNextLabel`,
  `mediaControlsLabel` and `mediaUnavailableLabel`, new, and the English words it had until you pass them.
- **`KozmosFileUpload`'s image preview says which file and how large** (GAP-400). For every app: TalkBack hears "Change:
  acme-logo.svg", where it heard "Change", and the size, "12 KB", stands under the name, which is medium now and no longer
  regular, as in the list of files. A UI test that finds the button by "Change" as its description finds it by the whole name; its text is the same.
- **`KozmosDynamicIsland` says a new state to TalkBack** (GAP-333), politely and once: the words that come in as it grows or
  shrinks, and never words that change in place, a distance counting down. For every app. **If yours says its turns itself,**
  with `KozmosNavigationAnnouncer`, pass `live = false`, new, or a turn is heard twice.
- **`KozmosAIMessageList` keeps the reader's place as the thread changes above it** (GAP-393). For every app that has
  `followLatest` on, the default: older turns loaded, the row that said they were loading gone, an earlier turn growing, the
  turns rewrapping, and what the reader reads stays where it is, at the very top of the thread too. It went down by what
  was added. None of it brings the jump control's dot any more, and an old message in history taller than the thread is no
  longer taken for one just sent. Give each turn a `key(id)`, or Compose cannot tell which one it was. **If yours moves `scrollState` itself as it adds older turns, take that out**, or the thread moves twice.
- **`KozmosBackdrop`'s and `KozmosTourStep`'s cut-out is round to a finger too** (GAP-383). For every app: a tap between a
  corner's curve and the cut-out's box is the dim's, which calls `onTap` or `onInteractOutside`. It went through to what is
  under the dim.
- **"No results found" is said to TalkBack** (GAP-224), once and politely, as typing leaves nothing in the list of a
  `KozmosCombobox`, a `KozmosMultiSelect` or a `KozmosRouteLocationField`. For every app. If yours announces it itself, take that out.
- **A button at a field's end keeps the field's edge whole under a mouse** (GAP-227): the copy, edit and toggle of
  `KozmosInput`, `KozmosPasswordInput`'s eye, `KozmosSearch`'s clear and the clear and open of `KozmosCombobox` and
  `KozmosMultiSelect` draw a hover and a press in a square 4 in from their edges, as the web's do. They were a grey square
  over the field's corner and past it, or a circle. Nothing at rest moves.
- **The arrows go round `KozmosCombobox`'s list** (GAP-628) where it is open over the page
  (`KozmosComboboxPopupLayout.Overlay`): from its last row to its first and back, as the web's. They stopped at each end.
- **TalkBack hears `KozmosFileUpload`'s second line** (GAP-579), "Max 2.0 MB" or your `emptyDescription`, with the drop
  area's name. It was drawn and never read.
- **The assistant's looks, and lists of words, as React has them.** Every option is new, off until you pass it, and comes last or
  just before a part's content: a call that compiled before draws and says what it did.
  - **`KozmosList` with a marker** (GAP-502): `KozmosList(marker = KozmosListMarker.Number)` or `Bullet` is a list of words in place
    of rows in a frame, for steps in order or things in none, in the colour of the text round it. `start` is the first number.
    Numbers stand dot under dot to 99, a wrapped line goes on under its words, and all of it grows with the reader's text. A
    `KozmosListItem` in it is its words, and its new `content` what stands under them, a list of its own. TalkBack hears a list
    of so many and each item with its number, "1. Open the map".
  - **`KozmosAIMessage` with a list in it** (GAP-502): a second form takes `content` in place of `text`, its paragraphs each a
    `KozmosAIMessageText` and its steps a `KozmosList` with a marker. TalkBack stops at each, and the thread says the reply once,
    numbers too.
  - **`KozmosAICompanionPanel`** (GAP-501): `actions`, your own buttons in the header before the close, 8 apart, New conversation
    as a ghost `KozmosIconButton`. TalkBack reaches them before the close. The title gives way to them, cut short, and actions
    that still do not fit go on under one another at the header's end.
    At a text size of 1.5 or more they stand under the title instead, which is then whole, on as many lines as it needs.
    `headerVariant = KozmosAICompanionPanelHeaderVariant.Panel` (GAP-506) heads it as a side panel of your own is headed: no
    assistant's mark, no line, and the title in a level 5 heading's type. Keep the default over a map.
  - **`KozmosButtonVariant.Ai`** (GAP-532), and `KozmosIconButtonVariant.Ai`: for what calls the assistant. A ghost in the ordinary
    ink with the ring of `KozmosAISearchButton` for an edge, 2 wide and still, and your icon in the same six colours, each 3:1 or
    more on the page. It is a ghost's size, takes no emotion, is the one grey when disabled, and keeps its colours while it loads.
    `KozmosSplitButton` draws one edge round its halves. It has no fill: over a map use `KozmosAISearchButton`. **A `when` over
    every `KozmosButtonVariant` or `KozmosIconButtonVariant` in your app needs a branch for it, or an `else`, to compile.**
- **What product teams asked for, as React has it.** Every option is new, comes after those that were there and before a part's
  content, and is off until you pass it: a call that compiled before draws and says what it did, but for a
  checkable tree's menus and a tree's words below a name.
  - **`KozmosIconColor.Warning`** (GAP-531): Alert's warning ink, which reads on a page and on a dialog's warning tint. It comes
    last, so an exhaustive `when` over the colours needs a branch for it.
  - **`KozmosDialog` and `KozmosDialogContent`** (GAP-531): `tone`, `KozmosDialogTone.Warning`, `Critical`, `Success` or `Info`,
    puts the status's mark, 20, before the title and a tint of its colour behind it, which fades out where the title's area
    ends; `toneLabel` is what TalkBack says before the title, "Warning", "Critical", "Success" and "Information" by default.
    Over media there is no tint. The form whose content is all yours takes neither.
    `primaryActionVariant` draws the first button in another variant, `KozmosButtonVariant.Destructive` for what cannot be
    undone. A tone leaves the buttons as they are.
  - **`KozmosRating`** (GAP-507): `size = KozmosRatingSize.Sm`, a star or a thumb of 16 and a thumb's disc of 28, each still 44 to
    touch; and `thumbsUpFirst`, which draws and reads thumbs up before thumbs down. The values keep their meaning.
  - **For every app: a rating's thumbs take the room the web's do.** A thumb to choose is laid out 44 square round its disc (40),
    so the row is 4 taller and 4 wider, its discs still 8 apart; thumbs only to read stand 4 apart (8). Stars are as they were.
    Screenshot tests of thumbs change.
  - **For every app: opening a row's menu in a checkable tree leaves the checks as they are.** It checked that row and cleared
    the others.
  - **`KozmosTreeNode`** (GAP-533): `checkDisabled`, a row of a checkable tree whose check cannot be changed, but which opens:
    its box alone is drawn disabled, a press, Space and Enter open it, and no parent counts it. TalkBack hears "Not checked,
    Disabled, Collapsed".
  - **For every app: a tree's `meta` below a name (`KozmosTreeMetaPlacement.Below`) stands 4 under it (0),** so a row that has one is
    4 taller (GAP-505). Screenshot tests of such a tree change.
  - **`KozmosTable`** (GAP-503): `density = KozmosTableDensity.Compact`, 8 over a row's words and under them (16). A row with a
    checkbox and the header are 44.
  - **`KozmosNavigationItem`** (GAP-504): `badgeVariant`, `Count` or `Dot`, which draws a rail item's badge on its icon's top end
    corner. It is read after the name. The default, `Pill`, is what was: after a side or a top item's label, and none in a rail.
  - **`KozmosContextMenuArea`** (GAP-499): `header`, a Combobox or a Select of the things a press can mean, over the menu's rows.
    Choosing in it leaves the menu open. `menuLabel` is the menu's name, which TalkBack says as it opens and when it changes.
- **Words, names and what is announced.** Every option is new, off until you pass it, and comes last or just before a part's
  content or callback: a call that compiled before draws and says what it did, but for a photo that cannot be loaded.
  - **`KozmosAlert`** (GAP-405): `live`, a `KozmosAlertLive`: `Polite` has TalkBack say the alert as it appears and as its
    words change, `Assertive` interrupts what it is saying. It is then one stop, its title and description together.
  - **`KozmosAvatar`** (GAP-406): `delayMs`, how long the initials wait for the picture, so that a fast one never flashes
    them; nothing is drawn in its place until then. And `onLoadingStatusChange`, told `KozmosAvatarLoadingStatus.Loading`,
    `Loaded` or `Error` as the picture goes.
  - **`KozmosClientAppBanner`** (GAP-415): `appIconAlt`, for an icon that says something the app's name does not. TalkBack
    then reads the icon, or the initial in its place, as an image with that name.
  - **`KozmosFeedbackCard`** (GAP-423): `submitLabel`, `submittingLabel` and `commentPlaceholder`, its words in your language;
    `variant`, Rating's `KozmosRatingVariant.Thumbs` for a yes or a no, 1 down and 2 up; and `count`, a
    `KozmosCharacterCount` drawn under the comment. Past its limit the comment is in error, and Submit still works.
  - **`KozmosProgress`** (GAP-445): `getValueLabel`, given the fraction, writes how far it has got in your words, "11 of 15",
    which TalkBack says in place of the percentage, for the bar, the bar on top and the ring.
  - **`KozmosPOIMediaGallery`** (GAP-441): a photo that cannot be loaded says so. **Your app will notice this one:** its tile
    was empty and said its words alone; now it is muted, with `unavailableLabel` on it, "Image unavailable" by default,
    and TalkBack hears "The terrace: Image unavailable". Pass it in your language. `controlsLabel` names the arrows' group.
    A photo on its way stands on the same muted ground, as on the web; it was the page's.
  - **`KozmosTooltip`** (GAP-466): `onOpenChange`. Given it, the tooltip watches its content and asks your app for `visible`:
    true as a pointer rests on it, the keyboard's focus reaches it or a finger holds it, which is then no click; false as
    they leave, 1.5 seconds after the finger lifts, and at a press or Escape. Without it nothing is watched, as before.
    And `contentDescription`, what TalkBack reads in place of the bubble's words.
- **Small parts take more of what React's do.** Every option is new, off until you pass it, and comes last or just before a
  part's content: a call that compiled before draws and says what it did.
  - **`KozmosBadge`** (GAP-407): `icon`, drawn before the words, 16 across in their colour, as far from the end as from the top
    and bottom. TalkBack hears the words alone. In a Badge of size `Icon` it is drawn in the words' place, and they name it.
  - **`KozmosBottomNavigation`** (GAP-408): `inset`, 8 between the bar's line and its places, which meet it otherwise.
  - **`KozmosBreadcrumb`** (GAP-410): `separator`, drawn between two names in the chevron's place, in its colour. A
    `KozmosIcon` takes the chevron's size, 14. TalkBack does not hear it. One that points is yours to turn right to left.
  - **`KozmosChipGroup` and `KozmosChip`** (GAP-413): `selectionMode = KozmosChipGroupSelectionMode.Single`, with `value` and
    `onValueChange`, makes the group one choice of several, and `KozmosChip(text, value)` is an option of it, which TalkBack
    hears as a radio. A press on the chosen one keeps it, and an option has no remove.
  - **`KozmosFloatingActionButton`** (GAP-426): `emotion`, which decides the fill over the variant, and `isLoading`, a spinner in
    the icon's place and no press, with `loadingLabel`, what TalkBack says its state is then, "Loading" by default.
  - **`KozmosIconButton`** (GAP-430): `emotion`, Button's own `KozmosButtonEmotion`, which decides the colour over the variant:
    a filled one's fill, an outline's icon and edge, a ghost's and a link's icon. Glass keeps its own.
  - **`KozmosLink`** (GAP-433): `variant = KozmosLinkVariant.Subtle`, muted and underlined, and in full ink under a pointer.
  - **`KozmosMetaStripItem`** (GAP-438): `icon`, drawn 4 before the value in its colour. TalkBack hears the label and the value.
    And **`KozmosMetaStrip`**'s facts share a strip with room to spare, as the web's do: two were 128 each at its start.
  - **`KozmosSegmentedControl`** (GAP-450): a second function takes `items`, each a `KozmosSegmentedControlItem` with its
    `value`, its `label` and `disabled`, and `value` and `onValueChange` for the chosen item's value: so its words may
    change, and one option may be disabled alone. The one that takes a list of words is as it was.
  - **`KozmosSplitButton`** (GAP-455): `variant` and `size`, Button's own, for both halves: an outline has one edge round the
    pair, and `Ghost` and `Link` a thin pale one, so the halves read as one button. The size is the room beside the words,
    and every size is 44 tall; `Icon` is drawn as the default.
  - **`KozmosStepper`** (GAP-457): `variant = KozmosStepperVariant.Dots`, one dot a step and no names, as a tour's progress is,
    the current dot the long one. `positionLabel` writes what TalkBack hears it as, "Step 2 of 5" by default.
- **Fields take more of what React's do.** Every option is new, comes after those that were there and before a part's
  content, and is off until you pass it: a call that compiled before draws and says what it did.
  - **`KozmosFieldWrapper` and `KozmosFormField`** (GAP-424): `labelAction`, a link or a button at the end of the label's
    line, in the optional text's place; `group`, for several controls under one label, which TalkBack hears as one named
    group; `count`, the words of a count ahead of the message, "28/512 · Too short."; and `mixed`, `mixedLabel`,
    `onResetMixed` and `resetMixedLabel`, for a control of your own that stands for several values.
  - **`KozmosDatePicker` and `KozmosTimePicker`** (GAP-420, GAP-463): `description`, the words between the label and the
    field, grey whatever the field's status.
  - **`KozmosDateRangePicker`** (GAP-421): `description`, and `hideFieldLabels`, for a filter bar one field tall whose one
    label names the range. TalkBack still names each field, and an empty one draws its label as its hint.
  - **`KozmosColorPicker`** (GAP-416): `description`; `onFormatChange`, with which `format` is followed as you change it;
    `onOpenChange`, to go with `expanded`; `placeholder`, for an empty `value`; and `showPickerPanel`, which false leaves
    the swatch and a hex that is typed in the field. `readOnlyLabel` is what TalkBack says of that field while it is read only.
  - **`KozmosFileUpload`** (GAP-425): `value`, the files held by your app, or `defaultFiles` to start from, each a new
    `KozmosFileUploadFile(uri, name, size)` whose name and size may be your own; `accept`, the MIME types the picker offers;
    `description`; `emptyDescription`, a second line in the drop area, or `maxSizeLabel` to write `maxSize` there, for
    which `kozmosFileUploadMaxSize` gives React's words; and `listLabel`, the list's name to TalkBack.
  - **`KozmosChipInput`** (GAP-414): a second function takes `inputValue` and `onInputValueChange` after `onValuesChange`,
    for an app that holds the text being typed.
  - **`KozmosCombobox`** (GAP-417): `popupLayout`, `KozmosComboboxPopupLayout.Overlay` for a list that opens over the
    page, in a window of its own, and moves nothing. It opens as the field takes the focus, and focus that leaves, a press
    outside, Back and Escape close it. The down and up arrows open it again and go into its rows. `Inline` is the
    default, in the page, where it was.
  - **`KozmosMultiSelect`** (GAP-439): `maxSelected`, at which every option not chosen is disabled, and
    `maxSelectedLabel`, what TalkBack hears then, "Limit of 3 reached"; and `filterOption`, your own rule for which
    options are listed for what is typed.
  - **`KozmosRadioGroup`** (GAP-446): `label`, drawn over the options and the group's name to TalkBack, with the
    required mark; and `error` or `errorMessage`, which draws the label in the danger text and its words under the group.
  - **`KozmosSelectItem`** (GAP-451): `enabled`, false for an option that is listed and cannot be chosen.
  - **A press on `KozmosCombobox`'s or `KozmosMultiSelect`'s field opens its list,** as on the web, TalkBack's too: on the
    field's words, a chip's and all round them but its buttons, and in `KozmosRouteLocationField`, which has a Combobox. It
    took typing or the chevron. A field that is disabled or read only still opens nothing.
  - **A row the keyboard reaches keeps the list's room,** 12 from the panel's edge, over the first and under the last, in
    every list a field opens and in `KozmosListbox`, where it stood on the edge.
  - **A required field's mark stays by a long label.** A label that filled its line or broke over two left the "\*" no
    room and lost it, on every field that draws a label; it follows the last word now, as on the web. And
    `KozmosFieldWrapper`'s label keeps 12 from the words at its line's end, which it could touch.
- **Lists and menus take more of what React's do.** Every option is new, off until you pass it, and comes last or just before a
  part's content or callback: a call that compiled before draws and says what it did.
  - **`KozmosTableCell` and `KozmosTableHeaderCell`** (GAP-458): `numeric`, at the column's end in figures of one width. A number
    stops 32 before the next column's words, as on the web, and the last column's ends the row.
  - **`KozmosTable`'s columns are 8 apart,** as on the iPhone: long words could touch the next column's. And a header with
    `KozmosTableSelectAllCell` is 48 tall, as one without it and as the web's; it was 52.
  - **`KozmosTableHeaderCell`** (GAP-458): `onSort` makes the column's name a button that asks for its order, 44 to touch in
    a header no taller, with an arrow for `sortDirection`: `KozmosTableSortDirection.Ascending`, `Descending` or `None`.
    TalkBack hears `sortLabel` of it, "Sorted ascending", "Sorted descending" and "Not sorted" by default.
  - **`KozmosTableRow` and `KozmosTableSelectAllCell`** (GAP-458): `selectEnabled` and `enabled`, false for a checkbox that cannot
    be pressed. The row's words keep their ink.
  - **`KozmosTree` and `KozmosTreeItem`** (GAP-467): `expandedIds`, the rows that are open, held by the app, which a press, a key or
    TalkBack then only asks to change in `onExpandedChange`. Without it the tree holds them, as it did, and
    `onExpandedChange` says what it did.
  - **`KozmosTree` and `KozmosTreeItem`** (GAP-467): `renderActions`, a row's own buttons at its end, 44 apart in a row no taller.
    They always show; `actionsVisibility = KozmosTreeActionsVisibility.Auto` keeps them for the row that is chosen, has the
    keyboard's focus or is under a pointer. `renderMeta` draws a node's meta where it has no words for it, a Tag say.
  - **`KozmosTree`, `KozmosTreeItem` and `KozmosTreeSectionRow`** (GAP-467): `indent`, a level's step in from the one over it, 20.
  - **`KozmosToast`** (GAP-464): `duration`, how long it shows before `onDismiss` runs, which stops while it is pressed, hovered or
    focused and is as long as Android asks for TalkBack's users. With none, the default, it stays, as it did. `live` lets
    TalkBack finish what it is saying first, as `toast()`'s does.
  - **`KozmosToast` and `KozmosToastAction`** (GAP-464): `actionAltText`, on the action `altText`, what TalkBack says of the action as it
    announces the toast; `actionEnabled` and `closeEnabled`, on the action `enabled`, grey while they cannot be pressed.
  - **`KozmosToaster`** (GAP-464): `toastLabel`, said before each toast's words, "Notification" say. None by default.
  - **`KozmosAccordionTrigger` and `KozmosAccordionContent`** (GAP-403): a form with `selectedValues`, a set, and `onValuesChange`, for
    several sections open at once.
  - **`KozmosAccordion`** (GAP-403): `collapsible = false` keeps the open section open until another is opened. Its header looks and
    keeps its focus as before; TalkBack says that it is open, in the trigger's `expandedLabel`, and disabled.
  - **`KozmosMenuItem`** (GAP-437, GAP-419): `enabled = false` lists an item that cannot be picked, in grey with its mark, its shortcut
    and its icon, and a press on it leaves the menu open. `inset = true` starts its words where a ticked item's do, 32 in. Both
    are for Menu's items and a context menu's, a submenu's row too.
  - **`KozmosMenuContent`** (GAP-437): `labelInset`, the same for the label over the items.
  - **A checkbox or a radio menu's item** says to TalkBack whether it is ticked, or the one chosen. The mark was drawn and nothing was
    said, in a menu and in a context menu.
  - **A context menu** fades away where it stood. It went to its area's corner for the length of the fade.
  - **`KozmosContextMenuArea`** (GAP-419): `enabled = false` turns the menu off on its area, to a press, a click, a key and TalkBack, and
    leaves what is in it as it was. `expanded` lets the app hold whether it is open, and `onOpenChange` tells it as the menu
    opens and closes, or asks it to.
  - **`KozmosDialog` and `KozmosDialogContent`** (GAP-422): `footerLayout = KozmosDialogFooterLayout.Stacked` draws the buttons one under
    the other at every width, each as wide as the contents, the main one first, and TalkBack reads them in that order.
  - **`KozmosBottomSheet`**: reads right to left in an app that sets that direction itself. Its window followed the phone's alone.
  - **`KozmosBottomSheet`** (GAP-409): `title` is drawn at the sheet's top and is its name to TalkBack; `label` is the name alone, for a
    sheet whose own words show it. `showCloseButton` draws the web's close in the corner beside the grip, named by `closeLabel`; it closes
    a sheet that is not `dismissible` too. A sheet given none of them is what it was.
  - **`KozmosSidebar`** (GAP-453): `collapsible = true` moves its width between 256 and the rail's 96 as `variant` changes, in 150 ms as
    the web's does, and changes at once where the phone's animations are off.

- **Places and the map take more of what React's do.** Every option is new, off until you pass it, and comes last or just
  before a part's content: a call that compiled before draws and says what it did.
  - **`KozmosPOICard`** (GAP-440): `badges`, your own, 12 under the subtitle, 8 apart, on as many lines as they need;
    `onClick`, which makes everything but the close and the actions one press that chooses the place, told to analytics as
    `poi_selected`; and `selectionLabel`, what TalkBack calls that press in place of the words in it. Under a pointer the
    picture grows a little, and a keyboard's focus is a ring inside the press.
  - **`KozmosPOIResultList`** (GAP-442): `header`, your own notice or sort, first in the list, 12 over its first result or its
    empty state, and scrolled with them. `items` may hold groups among the results, each a new
    `KozmosPOIResultListGroup(id, items)` drawn as `KozmosPOIResultGroup` is, with `showMoreLabel`, `hideLabel` and
    `onGroupExpandedChange`, which is told the group's `id`. And `scrollSelectedIntoView`, which brings the selected result
    into view in what scrolls the list, once for each selection. It is off by default, where React's is on: an app that
    scrolls its list itself would find it moving. It waits for a finger to leave the list, and a finger ends it.
  - **`KozmosCategoryField`** (GAP-412): `trailing`, what sits at the end of the search row, the assistant's button say, as
    `KozmosSearchBar`'s does: 8 from the field, which takes what is left. It comes before `icon`, which is still the trailing
    lambda.
  - **`KozmosListbox`** (GAP-434): `onActiveValueChange`, told the option a hardware keyboard's focus comes to, the one a
    mouse comes over and the one that is chosen, for a product that holds `activeValue`. Home and End now move the focus to
    the first and the last option that can be chosen, asked for or not.
  - **`KozmosMapOverlay`** (GAP-436): `collisionInsets`, what the map draws at its own edges, each added to the 16 and the
    safe area the overlay keeps. What is centred stays on the map's middle line, and the two sides make it narrower.
  - **`KozmosAdaptiveMapShell`** (GAP-404), each optional and before `onPanelDetentChange`:
    - `panelPresentation`, `Bottom` or `Side` whatever the width, `Auto` by it, as it was;
    - `safeAreaInsets`, what you keep for yourself at the shell's edges: the map, the panel and all that stands over the map
      are laid out in what is left;
    - `usableRegions`, the parts of the shell either side of a hinge, which you read: the map takes one and the panel the
      other;
    - `onLayoutChange`, told where the map and the panel are, a new `KozmosAdaptiveMapLayout`, once for each change;
    - `followsKeyboard`, off as it was: on, the sheet and the controls stand on the on-screen keyboard;
    - `panelHandleLabel` and `panelDetentLabel`, the grip's words for TalkBack in your language.

    A `controls` column too tall for its room is not drawn, with a logo or without (GAP-548): without one it was held to the
    room and drew past its margin. A column that scrolls and is longer than its room is such a column.

    What the panel holds is no longer started again when the shell turns from a sheet to a side panel: what was typed or
    scrolled in it stays.

  - **For every app: a place's opening hours, opened, stand as the web's do.** 4 over and under each day and 12 more before
    the note, so the box is 8 taller, or 16 with a note. The note is in the card's black (it was the muted grey), a day and
    its hours keep 16 between them, and hours under their day are 4 below it.

- **The theme takes what React's does.** Every option is new and off until you pass it: `KozmosThemeProvider { }` draws what
  it did and remembers nothing.
  - **`KozmosThemeProvider`** (GAP-462): `theme`, for an app that holds the theme itself, and `onThemeChange`, told what something
    inside asks for with `LocalThemeManager.current.setThemeMode`; held by the app, that only asks. `storageKey` remembers the
    theme chosen inside under your key, in the app's own preferences, as `light`, `dark` or `system`: it is read before the
    first frame, and two screens with one key follow each other.
  - **`tokens`**, a new `KozmosThemeTokenSets`: your own colours for the palette's, a set for each theme or one map for both,
    `KozmosColors::primitivesColorsTheme500 to Color(…)`. A colour reaches every token that names it, so a brand's theme 500
    is every prominent fill, the filled Button's too, and Material's own roles follow. Sizes, corners and type stay Kozmos's.
  - **`initialConfig`, or `config` and `onConfigChange`, and `persistKey`**, for a new `KozmosDesignConfig`, read and set inside as
    `LocalThemeManager.current.config`: `glassEnabled = false` or `reduceTransparency = true` draws a glass surface whole, and
    `reduceMotion = true` keeps Kozmos's parts still, as the phone's own setting does. Material's own controls, a switch or a
    bottom sheet, still follow the phone's setting alone.

- **A short word's button is as wide as its word.** `KozmosButton` is its words and its padding wide, never under 44 and 48 to
  touch, as React's: "Go" is 50 (58, Material's least width). A button wider than 58 is as it was (GAP-612).
  `KozmosRouteSummary`'s "End" is 48 (58), still 8 from the card's edge. Screenshot tests of a short button change.

- **The slider takes what React's does.** Every option is new and off until you pass it; the call with one `value` compiles as
  it did, and draws the same but in error.
  - **`KozmosSlider`** (GAP-454): `step`; `inverted`, the least value at the end; `showValueTooltip`, the value in a bubble over
    the thumb while it is touched, dragged, pointed at or has the keyboard; and `onValueCommit`, told the value once as a drag, a
    key or a TalkBack adjustment ends, for what is slow or saved.
  - **Several thumbs:** a second function takes `values` and `onValuesChange`, a thumb for each, with `minStepsBetweenThumbs`
    and `thumbLabels`, what TalkBack calls each; a third takes a range, `value = 20f..80f`.
  - **For every app: in error the track's line is danger 600,** as its range and its thumb's ring are, and there is no box round
    the slider (GAP-397). Screenshot tests of a slider in error change.
  - **For every app: the arrow keys, Page Up, Page Down, Home and End move a slider,** and `slider_value_changed` is sent
    only when the value is not what it was before the drag; it was sent at every touch.

- **For every app: `KozmosColorPicker`'s open panel looks and works as React's does.** One option is new, `labels`, and a call
  compiles as it did. Screenshot tests of an open picker change.
  - **The square is chosen from (GAP-615).** It showed the colour and took no press. A press moves the ring there at once and a
    drag moves it on, held to the edges when the finger leaves; one begun on the square scrolls no page and moves no sheet. The
    arrow keys move it by 1 and by 10 with Shift, up to lighter and right to more saturated, whichever way the language is
    read. TalkBack hears one control, "Choose saturation and lightness, 85 percent saturation, 50 percent lightness", whose
    swipes move the saturation by 10, and whose actions are Lighter, Darker, More saturated and Less saturated.
  - **Every word is yours to give (GAP-623).** `labels`, a `KozmosColorPickerLabels`, holds the picker's own words, "Hue" and
    "Opacity" and all that TalkBack alone is told; one left out stays English. **Two that TalkBack is told changed for every app:**
    the field's button says "Show color picker" and "Hide color picker", as on the web (it was "Open" and "Close"), and a
    picker with no `label` says "Color" before its value. A test that finds the field by the old words needs the new ones.
  - **The values are typed in their boxes (GAP-615).** They were words. Each is a field with the name it had: a number brings a
    number pad and counts as it is typed, one past the end as the end; an emptied box waits for a number, and the colour with
    it; a hex is three digits or six, with "#" or without, and can be pasted. What was typed stays as it was typed until the
    box is left, or the colour is moved from elsewhere; then the box shows the colour that stands. A read-only one says so, in
    `readOnlyLabel`.
  - **`color_changed` is sent,** with the colour, as on the web and the iPhone: once as a drag of the square or the hue ends, and
    at each key, preset and typed colour that is a new one. It was never sent.
  - **Its hue and its opacity are painted sliders:** every hue, and clear to the colour. They were filled in the theme's colour.
    Each is told to your app in whole numbers.
  - **The hue is held on a grey and on black (GAP-604),** and comes back with the colour, whichever control moved it. It went to
    red. A new colour from your app brings its own hue, and a dark colour's hue no longer slips as it is moved.
  - **The format and the palette are `KozmosSelect`'s own lists,** 36 tall and 44 to touch. The format was a box that moved on at
    each press; now a press lists HEX, RGB and HSL, and the one chosen already, chosen again, tells your app nothing.
  - **The numbers fill the panel's width in one row,** 8 apart (6), and wrap where large text needs it. The opacity is "100", with no
    "%" after it. TalkBack hears each by its name, "Hue value", where it heard a bare number.
  - **The square's handle is a ring round the colour itself,** its middle on it (up to 9 off), cut by the square at its edges.
  - The panel is 8 under the field (6) and its contents 13 in (12), and TalkBack hears a preset as "Use #135BEC", and which is
    chosen; it heard a button without a name.

- **For every app: `KozmosDrawer` slides in and out (GAP-620).** As `open` turns true it comes from its edge in 300 ms, and as it
  turns false it goes in 200, its scrim fading, as the web's; it was there, and gone, at once. An inline one slides too. With
  the phone's animations off it does not move, and one that is open from the start is there. No call changes. **Three things to
  look at:**
  - **`drawerContent` stays composed for the 200 ms it takes to go.** Contents that read what you clear as you close it,
    `selected!!.name`, can now fail, or show empty as they leave: keep the last one, or clear it later. The overload that
    takes a `KozmosDrawerContent` keeps its own words.
  - `if (open) KozmosDrawer(open = true, …)` takes the drawer away with its movement: pass `open` instead.
  - A UI test that looks for the drawer to be gone right after it closes must wait for it.

  On its way out it is closed already: the page has its touches, its keys and back, TalkBack does not find it, and
  `onDismissRequest` is not called again.

- **For every app: a `KozmosBottomSheet` is fully open while a keyboard is up (GAP-621).** One taller than half the room went to half
  open as the keyboard came, even from fully open, and left the field typed in under it. Now one that is fully open does not move,
  and one that is half open rises with the keyboard. It stays fully open once the keyboard has gone, until it is moved. While the
  keyboard is up a drag, back or TalkBack's Collapse does not take it to half open; a long drag, the scrim and its close still
  close it. No call changes.

- **Routes and the assistant look as React's do.** Sizes are at the default font size; what was is in brackets.
  - **`KozmosRouteLocationField`'s buttons are drawn on the label's line, over the field, which does not move when they
    appear (decision 321).** Clear, once something is typed, was a button as wide as the field under it, and Cancel was under
    that. The line stays 20, as tall as the label. Each button takes a press in 44, from the field's edge up, so 16 over the
    line: keep 16 between a field and what stands over it. Where the label leaves the buttons no room, they are together
    under it.
    **`clearSearchLabel`, new and last, names that Clear, "Clear search" by default (decision 322);** `clearLabel`, "Clear
    location", names a chosen location's alone. If you pass `clearLabel` in your own words, pass this one too.
    In a chosen location with no `onEdit`, Clear is level with the label (in the middle of the box), so the box is 122
    (96). Change stays in the middle and takes half of the box at most.
  - **The commands under a list of options are rows (`popupActions`, `actions`):** as wide and as tall as an option, the first
    under a line, their words 14 medium at the start, in the ink. They were buttons of the brand's colour, in the middle.
    **`KozmosPickerAction.icon`, new,** is an icon of 16 before the words, decoration; "Select from the map" has a pin. A call
    by position still compiles. `component4()` is the icon now and `component5()` the action.
  - **The swap in `KozmosWayfindingCard` and in `KozmosRoutingInputGroup` is a rounded square of 44, its corner 16 (decision
    302):** a circle of 48 and a square of 48. Swap, add and remove take a press in 48, as before. Nothing in the group is
    over its line.
  - **`KozmosWayfindingCard`'s close, `KozmosAICompanionPanel`'s and `KozmosRoutePreviewPanel`'s Back are black in the subtle
    edge, as a place's buttons are (decision 319),** so the one button in colour is the one that goes on. The card's had no
    edge, and its X is 20 (16); the assistant's was grey, and Back in the theme's colour.
  - **`KozmosRoutingInputGroup`'s marks each stand in the middle of their own field (decision 320),** and the line between two
    fills what is left, 8 clear of both (36). The end's pin stood 14 under its field's middle, and further with every stop. The
    card is as tall as its fields: 12 less with three points, and 2 with two and no Add.
  - **`KozmosFeedbackCard`:** the question is 6 under the title (16), the stars have 32 over and under them (16), and Submit is
    12 under the comment (18). The thanks have 24 more over and under them.
  - **`KozmosRouteProgressRail`'s bar, start, end and stops are background/100,** the greys of a form's track; they were
    background/300, and a stop's edge background/400.
  - **`KozmosDirectionStep`** has the container's corner, 20 (16), and the subtle edge, and is 2 taller, since its contents stand
    inside its line. So do those of `KozmosManoeuvreCard` on the background, `KozmosRouteOptionCard`, `KozmosAIMessage` and
    `KozmosAIInputBar`, whose own line over it is 1 more.
  - **`KozmosRoutePreviewPanel`'s options are 224 wide (208)** and all as tall as the tallest; in a panel under about 320 they are
    78 % of its room, so the next one shows. What stands in for them has the corner 20 (24) and grey words (the ink), unless
    yours name a colour. `KozmosArrivalPanel`'s Done and this panel's two buttons stand 16 from the edges to what is drawn
    (18), and each panel's foot is 4 shorter.
  - **A distance in `KozmosItinerary` and a detail in `KozmosManoeuvreCard` are 2 under their words,** and an itinerary's row with
    Change is 44 (48).
  - **`KozmosRouteSummary`'s Start is an ordinary button,** its words 14 medium (16 semibold), "Start navigation" by default as on
    the web ("Start Navigation").
  - **`KozmosDynamicIsland` casts no shadow.**
  - **`KozmosAISearchButton` is grey all over when it is disabled,** and its ring stands still. The ring kept its colours and
    turned.
  - **`KozmosAICompanionPanel`'s header and banner** have 12 over their line (11), and its close takes 44 of the row (48).
  - **What to check.** Screenshot tests; a command you found by its button; a Clear or a Start you found by its words; a
    swap or a close you found by its size.
- **Places and the map look as React's do.** Sizes are at the default font size; what was is in brackets.
  - **At the top of `KozmosAdaptiveMapShell`'s panel, `KozmosPOIDetailPanel` in its sheet presentation, a hosted
    `KozmosRouteSetupPanel` and a hosted `KozmosRouteSummary` stand in the panel's corner (decision 316).** They start at its
    very top, with the sheet's handle drawn over them, and their button is 8 from the top and the side (16 from the side,
    under the handle's row). A place's card too narrow to hold its buttons beside the handle has them under it, 20 down and
    16 in: under 356 with three buttons, 256 with two and 156 with one. Under a `panelHeader`, or a row of your own, each
    keeps its own 16. In a sheet that is not the shell's, a place's card has its buttons in its own corner.
  - **A `KozmosRouteSummary`'s End is whole on its line.** Where it would leave the name under 160, or reach a sheet's handle,
    it is under the name.
  - **A sheet's handle has a target of 48 (GAP-543),** from 29 over the sheet, on the map, to 19 under its edge; it was its row
    alone, 16 tall. It never lies over a button, and what stands on the sheet's edge, a credit or a status, keeps its press.
  - **A sheet fitted to its content is as tall as it from its first frame:** one opened at medium and shrank to it. With no
    detent but `Content` it grows with what it holds up to the largest (GAP-545); it stopped at medium.
  - **Over a map with an attribution the tallest sheet may be 16 taller:** it leaves the logo's height and 32 over it (48).
  - **What the shell's panel holds is inside its line,** so all of it is 1 further in from each edge, and a fitted sheet is 2
    taller. So are the contents of a place's own card, a result card, a result group, a `KozmosPOICard` and a
    `KozmosClientAppBanner`, and the start of a `KozmosCategoryField`.
  - **A place's buttons are black in the subtle edge, and Go is the one in colour (decision 303):** save, favourite and close in
    the header, the strip's actions, a result's, the gallery's arrows and a quick card's outlined button. They were theme
    blue. A button of a quick card you colour yourself keeps its colour. **`KozmosRouteSetupPanel`'s close is one of them,**
    its X 20 (24), and so is `KozmosSaveLocationCard`'s Remove Location; Save Location and Guide Me keep their colours.
  - **A `KozmosLocationPin`'s name has a thin line of the ground's colour round it (decision 305),** as the map's own names
    have, and is medium (semibold). It is read over any map, by day and by night.
  - **`KozmosFloorSelectorVariant.CompactStepper` is deprecated (decision 304)** and looks as it did. Use `Collapsible`: one
    tile that opens into every level. The lists' levels are 4 apart (8), and a level's number of results is 2 in from its corner
    (0).
  - **A chosen `KozmosCategoryTile`** has an edge of 1 (2) and a faint line round that. The icon you pass is 24 whatever size
    it asks for. **`KozmosCategoryField` says "1 place"** (1 places); pass `countLabel` in another language, as before.
  - **`KozmosSaveLocationCard`: `saveLabel`, `removeLabel`, `routeLabel` and `editNoteLabel`** take your words for its buttons
    and for the note's button, whose names were English in every language. They are before `onEditNote`, which is still last,
    and a call that passes everything by position still compiles. The disc is 48 inside its line, and casts the raised
    shadow, and the buttons are 24 under it (16).
  - **`KozmosUserLocationMarker`: `offFloor` and `offFloorLabel`,** new and last, for a visitor on another level than the map
    shows. The dot turns inside out, with no halo, pulse or heading, and TalkBack says "User location, on another level".
  - **`KozmosPOIResultCard`'s actions have 12 over and under them (8),** a status is 4 under the line over it (2), and a logo has
    the subtle line. A `KozmosPOIResultGroup`'s Show more is 44 tall (48). `KozmosPOIResultList` with no results is a box of
    80 from its first frame, its corner 20 (24).
  - **`KozmosPOIDetailPanel`'s opening hours** are in a box of 46 with a grey chevron of 16 (48, and 20 in the ink), services are
    6 apart (8), and Read more is theme/700 and 44 under its words. What went wrong is said in red words with no grey behind
    them, a restriction's box is the whole grey (40 %), sections are 20 apart (16) and start 32 under the actions (16).
  - **`KozmosPOICard`'s description is grey,** foreground/400, where words of yours name no colour (the ink); it is 12 under
    the titles (8) and the actions 12 under it (16).
  - **`KozmosMapAttribution`'s credits are black on a surface** (grey). **`KozmosMapInfoPanel`'s** headings are grey, its
    first question is 8 under its heading (16), and its cross is 16 from the end (24). **`KozmosMapView`** has the subtle
    line and no veil of grey over your map. **`KozmosMapOverlay`** keeps 16 under what it holds (48). **`KozmosMetaStrip`**
    is 64 with its lines (66). **`KozmosMapControlsGroup`'s** controls stand on one edge, the end's, when one of them has
    words, and its zoom pair is 96 tall (97). **`KozmosClientAppBanner`'s** action is 12 under its words (14).
  - **What to check.** Screenshot tests of anything in the shell's panel; a panel whose first part drew a space of its own for
    the handle; a place's buttons you found by their colour; a map you darkened to make up for the veil; and warnings where
    you use the stepper.
- **Lists, notices, ways about and what opens over a page look as React's do.** Sizes are at the default font size; what was
  is in brackets.
  - **`KozmosMenu`, `KozmosContextMenuArea` and `KozmosSplitButton` open one Kozmos panel (decision 307),** where it was
    Material's menu: its corner 16, a subtle line, the overlay's shadow, 12 round its rows and 128 wide at least. A row is
    48 tall. Room for a tick is kept only in a menu whose rows can be ticked, and shortcut keys are at half the words'
    strength. A split button's menu opens under its menu half, from that half's end. A `DropdownMenuItem` of Material's
    that you draw in `menuContent` still works, and stands 4 further in than Kozmos's rows.
  - **`KozmosSelect` and `KozmosLanguageSwitcher` open the panel `KozmosCombobox` does,** where it was Material's menu: 12
    round its rows, 4 from the trigger (0), and as wide as its longest row where that is wider than the trigger, 128 at
    least, so words that broke over lines may not. A row is 44 tall (48), 2 apart, its words regular (medium). A select's
    list is 384 tall at most, then it scrolls. It opens from the field, over an error's words, not from under them.
    **`selected`, new and last on `KozmosSelectItem`,** draws the option on the chosen row's fill with the check, and TalkBack
    says whether it is selected; left out, the row says neither, as before. **So your select shows its choice in the open
    list once you pass it,** `selected = option == value`, and not before. A press outside the list now only closes it,
    where it also pressed what it fell on, and a press on the trigger closes it, where it did not. A `DropdownMenuItem` of
    Material's that you draw in it still works.
  - **An open list starts with its chosen row in view,** `KozmosSelect`'s, `KozmosLanguageSwitcher`'s, `KozmosCombobox`'s and
    `KozmosMultiSelect`'s (its first), as `KozmosTimePicker`'s did: each opened at its first row. It is there from the start,
    with no movement, and a row that is seen already moves nothing.
  - **A menu, a context menu, a split button's menu and a select's list keep 16 clear of the window's sides:** long words
    touched both. They take another line there, and a panel opened nearer a side than that comes in from it, so under a
    field that reaches the window's edge the list is narrower than the field.
  - **`KozmosContextMenuArea`'s menu opens where it was asked for right to left too,** where it opened as far again to the
    right as the press was from the area's left.
  - **`KozmosBottomSheet` is the page's own fill,** with top corners of 24 (28), a line along its top and a grip of 48 by 5
    (32 by 4) with 8 over and under it (22), over the overlay scrim. It drags, folds and closes as it did. The room round
    its contents is still yours.
  - **`KozmosBottomNavigation` is 64 tall over the system's bar (80),** with a line along its top. The chosen place's tile is
    behind its icon and its word, which are theme/600, where a pill was behind the icon alone. A word may take two lines, and
    an icon is 20 (24).
  - **`KozmosList` has a frame:** a subtle line round its rows, corner 16, on the page's own fill, so it is 2 wider and taller.
    Its rows are 48 from line to line (53), with words 16 in, and the last row's line is the frame's own, whatever its
    `showDivider`. A row's `meta` is 4 under what is over it (2). Take away a frame or a `clip` of your own round one.
  - **`KozmosTree`'s rows are 44 at both densities:** a `Compact` one was 28, under a finger's target. An item has an icon,
    16 and grey, before its name: a folder with children and a file without. **`icon`, new and last on `KozmosTreeNode`,**
    takes your own `ImageVector`, and `null` draws none, as before. A level steps in by 20 (16), the chevron is grey in 16
    (24, in ink), a count is beside its name (at the row's end), and a tree with its chevrons at the end starts 8 in (16).
  - **`KozmosPagination` is in the middle of the room it is given,** and takes all of it: it was as wide as its parts, at the
    start. Its words are black, and the current page is white with a blue edge and a blue number (decision 308). **`enabled`,
    new and last on `KozmosPaginationLink`, `KozmosPaginationPrevious` and `KozmosPaginationNext`:** false, the part is grey,
    takes no press, and TalkBack says it is disabled.
  - **`KozmosBreadcrumb` goes on to another line** where its names do not fit, with the page the visitor is on whole; that was
    the one cut off. It starts at the edge (4 in), and a name is 8 from its chevron (6).
  - **`KozmosAlert`'s icon is 16 (24)** and 8 before the words (12), level with their first line, an icon of your own too. Its
    title is 14, as its description, and a `Default` alert's edge is the subtle line.
  - **`KozmosAccordion`'s answer and chevron are grey,** foreground/400, where both were the ink. A question that is loading is
    grey as a disabled one is.
  - **`KozmosTimeline` draws one blue dot for each event (decision 309),** level with its first line, and a line from dot to
    dot. **`KozmosStepper`'s** line has round ends, clear of the steps.
  - **`KozmosDialog`'s actions are 8 apart (12),** and where they do not fit in a row they stack at the end, the main one on
    top; each broke over lines of its own. The main action is the ordinary button, 16 at its words' sides (32), so it is 32
    narrower. A dialog you fill yourself is as wide as the others, the window less 16 each side
    and 512 at most: it was as narrow as what it held.
  - **A side `KozmosDrawer` is 384 wide, or a narrower phone's whole width (88 % of it),** and a top or bottom one grows to 80 %
    of the window (360). A fixed one's line is on the edge that faces the page alone, and it keeps 16 between what it holds
    (24).
  - **`KozmosToaster`'s toasts are 8 apart,** where they touched, and stand inside the system's bars. With more than there is
    room for, the newest is whole.
  - **A `KozmosNotice`'s contents are inside its line,** so it is 2 taller. A `KozmosDescriptionList` in rows has an item's
    action at that item's end. A `KozmosTabsTrigger`'s icon is 20 whatever size it asks for.
  - **A `KozmosTabsList` with one long name fills its track:** the long tab is as wide as its words and the others share the
    rest. Every tab was as wide as its words, and the track's end was empty.
  - **What to check.** Screenshot tests; a select's options, which show no choice until you pass `selected`; a layout that
    counts on a bar of 80, on a list row of 53 or on a compact tree row of
    28; padding of your own under a toaster for the system's bars, which is now there twice; a pagination in a row beside
    something else, which it leaves no room for (give it a `weight` or a width); and a tree that drew its own icon in the
    name.
- **The small parts look as React's do.** Sizes are at the default font size; what was is in brackets.
  - **`KozmosToggleButton`** is 44 tall at every `size` (32, 36 and 40), as a button is; `size` is the room beside its words,
    12, 16 or 24. `Outline` has the subtle border on the page's own fill, is 2 wider, and on it is the theme fill, as the other, where it was grey. It is still pressed in 48.
  - **`KozmosSplitButton`** is 44 tall (40), its words 16 from its sides (24) and the menu's half 44 wide (72). A line of 1
    parts the halves on their fill, in the words' colour at 32 %, where the page showed between them. The caret and its
    half grow with the font size, both halves stay one height, and words too long for the room wrap beside the menu's
    half, which they pushed out.
  - **`KozmosIconButton`** is a rounded square, its corner 16 as a button's (decision 302), at every size and in every
    variant, its press too, where it was a circle. The assistant's Send is still round, in its round field.
  - **An `Outline` `KozmosButton` and `KozmosIconButton`** are filled with the page's own colour, `background/0`, disabled
    too, as React's and Figma's are. They were clear: the same on a page, but not on a grey card or over a map.
  - **`KozmosChipGroup`'s rows are 16 apart** (8), so each chip has a target of 48; `verticalSpacing` still sets it. A
    `KozmosChip`'s line is the subtle border, and a `Brand` chip's words are theme/700.
  - **`KozmosBadge`**: `Ghost`'s words are in the ink, and `Link`'s in theme/600 with no line under them (both were the
    themed button's, `Link`'s underlined). A counter on a `Secondary` badge is a white pill in the light, where it was
    the badge's own grey. `Outline` is 2 wider.
  - **`KozmosLink`** with `external` has its line under the words alone, not on to the icon.
  - **`KozmosAvatar`'s initials** are 14 on 20 medium (16 on 24 regular); `Sm`'s are as they were.
  - **`KozmosCardDescription`** is 6 under the title (4), so a card with one is 2 taller.
  - **`KozmosSkeleton`'s band** is surface/300 (white at 40 %, which glared in the dark). It takes 1.5 s from left to right,
    in a right-to-left app too, as it did.
  - **`KozmosProgress`'s bar** has a round moving end, which was square. `Top` is square as it was.
  - **What to check.** Screenshot tests; a row that counts on a toggle of 32 or a split button's width; and chips that
    wrap in a box of a fixed height.
- **`enabled`, new, on `KozmosToggleButton`, `KozmosFileUpload` and `KozmosTabsTrigger`** (GAP-465, GAP-425, GAP-459). False,
  the part is grey (decision 301), takes no press, and TalkBack says it is disabled; a file field then picks, changes and
  removes no file. It is `KozmosToggleButton`'s last parameter and comes before `onFileSelected` on `KozmosFileUpload`. A tab
  takes it fifth, in a second form of `KozmosTabsTrigger`. Every call that compiled before means what it did.
- **A double tap opens a place however busy the app is (GAP-569).** On a `KozmosPOIResultCard`, in a `KozmosPOIResultGroup` or
  on a `KozmosLocationPin` with `onOpen`, the time between two taps is now the time between the touches. It was the time
  between their handling: an app busy after the first tap selected the place twice and never opened it. TalkBack's and a
  keyboard's presses are timed as before.
- **What is disabled is one grey, never faded (decision 301), as React's.** The disabled fill, words and icons in the
  disabled foreground, and a line in the subtle border: chips, tiles, pins, rows, tabs, a slider and a calendar were drawn
  at half, or in a second, paler grey. Nothing disabled is blue. A checkbox or a radio that is off has no fill; one that
  is on has the grey one. A field keeps its own edge, its label and its status. A shadow stays whole. A picture has no
  grey: a place's logo or photo, a radio card's media and a `KozmosSpriteIcon` are still dimmed. An icon an app gives a
  `KozmosCategoryTile` or a `KozmosRouteOptionCard` is grey when it takes the content colour; an app's own `Image` there
  keeps its colours, so dim it yourself.
- **A read-only field has the disabled fill under full ink (decision 310), as React's,** `KozmosTextarea` and
  `KozmosSearch` too, which were white. Its chips are grey with their words in full ink. `KozmosSearchBar` stays white.
- **A star to choose is a target of 44 and the next one touches it (decision 311), as React's.** It was 32, so five are 220
  wide, 60 more. Stars that are only read are 28 apart, and were 32.
- **Every field is 44 tall.** `KozmosCombobox`, `KozmosMultiSelect` and `KozmosChipInput` were 48, `KozmosSearch` 56, and
  `KozmosOTPInput`'s cells 50. A `KozmosTextarea` is 80 at least, and was 92. The clear and the chevron of a Combobox and a
  Search's clear are still pressed in 48. `KozmosNumberInput` has a line between each button and the number.
- **What is chosen and what is typed share a line in `KozmosMultiSelect` and `KozmosChipInput`.** With one line of chips
  both are 44 tall, and were 82. A chip stands 8 from the field's top, start and foot, in one row or in several. The hint
  starts 12 in, and was 8.
- **`KozmosChip`'s words stand 12, 16 and 20 from the line at its ends, by size,** and were 8, 12 and 16 from its edge; its
  icon is 6 from them (4). A chip is 10 wider.
- **`KozmosCheckbox` is Kozmos's own box:** 20, its corner 4 and its line 1, where Material's was squarer with a line of 2.
  A table and a tree draw the same one. A radio's ring is 1 too.
- **`KozmosSlider` is a track of 8 with a line round it, and a thumb of 20 ringed in the theme,** where it was Material's
  thin track and filled thumb. It answers and says what it did.
- **`KozmosSlider` is 20 tall in a layout, its thumb's height, and was 48,** so its label and its message stand 6 from the
  thumb, as every field's do; the label was 20 away. What answers a finger is 48 still, 14 past the slider above and
  below: keep a button you put right over or under one that far away. A height you set yourself is kept.
- **A list of options stands 12 inside its panel, each row's corner 4,** where they were 4 and 16, and its panel casts the
  overlay's shadow: `KozmosListbox`, and what `KozmosCombobox`, `KozmosMultiSelect` and `KozmosTimePicker` open.
- **An empty `KozmosDatePicker` and `KozmosTimePicker` say "Choose date" and "Choose time",** in the hint's colour, where the
  field was blank. `placeholder`, new and last, takes your words; it is `chooseDateLabel` or `chooseTimeLabel` until then,
  so an app that translates those has it translated. TalkBack says it as the field's words.
- **`KozmosDateRangePicker` writes its dates as `KozmosDatePicker` does,** "May 25, 2026", where it wrote "5/25/26". Where
  one does not fit, at a large font size, both take the short date.
- **`KozmosColorPicker`'s presets are rounded squares of 32, corner 8,** as its swatch is at 24 (decision 318), where they
  were 4 at the corner and eight to a row: the first and the last column stand on the panel's edges, 12 or more between,
  each in a target of 44, and the chosen one is ringed in the theme. A value stands in the middle of its box, in the text's
  own face, and was at the top in a code face. "Hue" and "Opacity" are in full ink, 6 above their sliders, and TalkBack
  names each slider by them. A disabled field keeps the colour's swatch whole.
- **A calendar's month arrows are in full ink,** where they were the muted one; at its limit, or in a disabled calendar, an
  arrow is the disabled foreground, and was that at half. In `KozmosCalendar`, and what the date pickers open.
- **`KozmosRouteOptionCard`'s corner is 20,** the container's, and was 24.
  - **What to check in all of these.** Screenshot tests; a layout that counts on a field of 48 or 56 or on five stars in
    160; and an app that dims a disabled Kozmos part itself, which now does so over the grey.
- **Every text takes the web's size, line and weight (decision 300), and still grows with the reader's font size.** The
  parts drew Material's nearest step, and a line was drawn shorter than its style said: a 14 text stood 19 tall where
  its line is 20, and a 16 text 21.7 where it is 24. The sizes below are at the default font size, as size on line.
  - **Lines.** Every line is now as tall as its style says, one line or many, so most rows, buttons, fields and cards
    are 1 to 3 taller for each line of text in them. A row or a button keeps its 44 or 48 at least.
  - **Labels and rows.** A Checkbox's, a Switch's and a Radio's label is 14 on 20 medium (a Radio's was 16), and the
    description under it 14 on 20 (12). A row in a Listbox, a TimePicker and a Menu is regular (medium), a Menu's
    shortcut 12 on 16 (14), and a row in a List 14 on 20 (16). A page in Pagination is medium (regular), and a Link is
    medium.
  - **Fields.** The words typed in a Textarea, a Search and a SearchBar are 14 on 20 (16), and an OTP digit 18 on 28 (22).
  - **Titles.** A Card's is 24, 18 or 14 (22, 16, 14), each on a line as tall as itself. A place's name on its card, the
    detail, arrival, route setup and map information panels' titles and a route summary's time are 20 on 28 (22). A
    search result's name is 18 on 22.5 (16), a Navbar's title 20 on 28 bold (16 medium), a feedback card's 18 on 28
    semibold (16 medium), a WayfindingCard's 14 on 20 (16), an Accordion's is medium (regular), and an Alert's 14
    on 20 medium (16 bold on 24).
  - **The rest.** A Dialog's and a Drawer's body text is 16 on 24 (14), a Dialog's description 14 on 22.75, a table's
    header 12 on 16 (14), an itinerary's stops 15 on 22.5 (16), and a route option's time 20 on 20 (22).
  - **Type scale.** `KozmosTypography.titleLarge` is 20 on 28, the web's step, where it was Material's 22. A text an app
    draws with `MaterialTheme.typography` inside `KozmosMaterialTheme` changes with it, and stands on its whole line. An
    app that sets its own `typography` keeps its own sizes where a part draws in one of Material's roles.
  - **What to check.** A fixed height round a Kozmos part, a screenshot test, and a layout that depended on a title of 22.
- **At the largest font sizes nothing Kozmos draws in a pill, a tile or a strip is cut.** A Counter's, a Badge's, a tree's and
  an icon button's count grow with their number; a Stepper's names share the row, and wrap, where the last ones were
  squeezed to a letter a line; a MetaStrip's names and a folded FloorSelector's level have their whole height; and a
  category tile's icon stays clear of its count.
- **A `KozmosListItem` that is only `selected` is the plain row, tinted, as React's.** It took the row with a title and a
  description's padding and medium title, so selecting a row moved its words.
- **A Toast has React's room and its action is a small outlined button (decision 306).** 24 over the words and under them
  (16), so a title alone is 68 tall (76) and a title with a description 92. The action's words are the ink colour in a
  pale outline, 32 tall, where they were the theme's blue alone, and its target is 48 (44).
- **A button in a card's corner follows the card's curve (decision 313), as React's.** It is drawn 8 from the top and 8 from
  the end, measured inside the card's line; the card's corner is 24, its contents stand 16 in, and its title's first
  line is level with the button. Every target is 48, as it was, and reaches past what is drawn.
  - **`KozmosDialog`** and **`KozmosDrawer`**: the corner is 24 (20) and the contents 16 in (24), so both are narrower round
    their words and shorter. The close was 24 in on a dialog and 16 on a drawer. An open drawer's edge and an app's own
    content in either start 7 further out. `KozmosDrawerHeader`'s close reaches 8 past the header's top and end, into the
    16 a drawer keeps round its content: a header in a box that clips needs that much round it.
  - **`KozmosWayfindingCard`**'s corner is 24 (20), and **`KozmosSaveLocationCard`**'s contents are 16 in (24). The saved place's
    title is at its row's top, with the note's button beside it, saved or not.
  - **`KozmosPOIDetailPanel`**'s buttons are in the corner, 8 and 8 (16), inline and in a panel. On a sheet nothing moved.
  - **`KozmosRouteSetupPanel`**'s close is a rounded square of 44 (a circle of 48), and **`KozmosRouteSummary`**'s End is at the
    top end beside a destination. On a card of their own both are in its corner; hosted, the host's padding is as it was.
  - **`KozmosTourStep`**: the corner is 24 (16), and Close 8 and 8 (7 from the top and 1 from the end with no tour's name).
    A step whose arrow is near a corner may stand up to 8 further along.
- **`KozmosRouteSummary`'s estimate draws End only when asked, in the middle of the card's height (decision 314), as
  React's.** End is a rounded square of 48, 8 from the top, the foot and the end, where it was a circle of 44, 18 and
  16; the card is 66 tall with it (80) and 82 without. New: an overload with every word named,
  `KozmosRouteSummary(etaText = "6 min", distanceText = "320 m")`, has no End, and its `onEndRoute` may be null. A call
  that compiled before takes the layout it took: with no names, two words alone are still a destination and its time.
- **A direction's symbol has no circle behind it (decision 315), as React's.** `KozmosDirectionStep`'s and the symbol in
  `KozmosRouteSummary`'s estimate stand on the card itself, 24 in the middle of a space of 32, where a tinted circle of 40 was;
  the words start 8 sooner and the cards are as tall as they were. `transportModeIcon` is drawn at 24, in the theme's
  colour where it names none (it took the ink's): a `KozmosIcon` is 24 there whatever its `size`, and an `Icon` of your own
  that names a size keeps it, so give it `Modifier.size(24.dp)`. Content larger than 32 is held to 32 (40).
- **A `KozmosListItem`'s mark is level with its title beside a tag or a button.** It was 2 high beside a tag and 12 beside a
  button of 44 or more, and is on the first line of a title that wraps.
- **`KozmosMapInfoPanel`'s cross is level with its title.** It stood 8 under it.
- **A RouteOptionCard's name is at its top and its time at its foot, as React's.** Both stood at the top, over the room a
  short card has left. A warning is 8 under the time (12).
- **Pagination's parts are 4 apart, as React's.** They were 8, and its medium words would have sent Next to a second line on
  a 360 wide phone.
- **Every icon Kozmos draws is Kozmos's own (decision 299, GAP-552), as React's.** The parts and `KozmosIcon` drew
  Material's. Each now draws the outline React draws in the same place, from the same path and at React's size: 16
  beside words, in a field and in a row, where many were 18, 20 or 24, 20 in a gallery's and a route preview's buttons,
  and 24 on a map control, a floating action button and a star. Rows and buttons that a 24 mark made wider are
  8 narrower: a page's Previous and Next. The location control draws React's mark for each mode. Marks do not grow with
  the font size, as they did not, but for a split button's caret. The chevrons and arrows that mean back or on still turn
  round right to left in the parts.
- **`KozmosIcon` never turns an icon round right to left,** as React's and SwiftUI's do not: `chevron-left`, `chevron-right`,
  `arrow-left`, `arrow-right` and `activity` did. An app that draws a back arrow by name turns it itself:
  `Modifier.scale(scaleX = if (LocalLayoutDirection.current == LayoutDirection.Rtl) -1f else 1f, scaleY = 1f)`.
- **`kozmosIconVector(name)`, new** (`com.kozmos.components.icon`), is a Kozmos icon as an `ImageVector`, for what takes
  one: `KozmosIconButton(icon = kozmosIconVector("home-line"), ...)`.
- **`material-icons-extended` is no longer a dependency.** An app that draws Material's icons names it in its own build.
- **A name `KozmosIcon` does not know draws nothing and takes no room (decision 299), as React's.** It drew Material's
  filled Info, at the icon's size. A debuggable app logs each such name once, as a warning tagged `Kozmos`.
- **`KozmosSearchBar` is outlined (GAP-556), as React's,** in the input border's colour, 1 thick. On a dark sheet, where its
  shadow does not show, it had no edge.
- **A `KozmosEmptyState`'s description is at most 280 wide (GAP-555), as React's.** It ran the whole width of its card.
- **`KozmosPOIDetailPanel` draws no pin beside where a place is (decision 299), as React's and SwiftUI's:** the line starts
  under the place's name.
- **Breaking default: `KozmosAdaptiveMapShell`'s side panel opens at the start (decision 297), as React's.** The left in
  English, the right in a right-to-left app; it opened at the end. With no side named the `controls` column changes
  sides too, and on a phone as well: over a bottom sheet it moves from the top start to the top end, as it does beside
  a side panel, and the camera's padding for the panel goes with it. To keep both as they were, pass
  `panelPlacement = KozmosMapPanelPlacement.End`. An app that names a side sees no change. The top start is now the
  panel's, so Exit building goes to `controlsTopEnd`, in a `Column(horizontalAlignment = Alignment.End)` above the map's
  information, and the search goes inside the panel. A phone shows no Exit building, and no search or categories over
  the map (decision 298): the search is the first thing in its sheet. The shell enforces neither.
- **`KozmosAdaptiveMapShell`'s logo and credits never move (decision 296), as React's.** They stand centred at the bottom
  of the map, with its whole width, or 16 above the sheet and move with it, in one box with and without controls and a
  status. Every control keeps its own place, as if there were no logo. A status is drawn over the logo and credits
  instead of raising them, and corners that leave them no room are drawn over them, where the credits stood above the
  corners. What is on top takes the press: the whole of a status, and a corner's whole box, where a press on a part with
  no action went through to the map. A status that is not drawn takes none; what was in it could still be pressed. The
  logo gives way only to a map too short for it, never for a control or a status. `onCollisionInsetsChange` pads the
  camera for the logo where it stands, so by less than before where corners lifted it, and by the same everywhere else.
- **TalkBack and a hardware keyboard reach a covered credit.** The bottom corners' one name no longer spans the map, so
  it does not hide what stands between them, and it is still read first. While a keyboard's focus is in the credits they
  come in front of a corner that covers them, and a status stands 16 above them, or is not drawn where that leaves it no
  room.
- **`KozmosMapAttribution`'s credits are only as wide as they are,** so a press or a drag beside them is the map's. Wider
  than the map, they scroll sideways as before.
- **`KozmosPOIDetailPanel` ends 16 under its last row (GAP-546), as React's,** when a place has nothing under its header:
  49 were left under the level line in the shell's panel, with a line across the card.
- **An empty field's hint is foreground/400 (GAP-549), as React's,** in light and dark. `KozmosSearchBar` drew
  foreground/500, 4.2:1 on white, enabled and disabled. `KozmosSearch` and `KozmosTextarea` left it to Material's
  `onSurfaceVariant`, which is foreground/400 inside `KozmosMaterialTheme` alone: inside an app's own `MaterialTheme` it
  was that theme's.
- **The info mark is outlined (GAP-551), as React's and SwiftUI's:** a ring round an "i", where it was the filled disc. That
  is `KozmosIcon("info-circle")` and its aliases, so an Info `KozmosNotice` and an Info `KozmosMapStatusPill` too, and
  `KozmosAlertIcon` in a Default and an Info alert.
- **Every field's label is 14 semibold (decision 291, GAP-396), as React's and SwiftUI's,** from one shared style. It was
  regular. That is Input, PasswordInput, NumberInput, OTPInput, Textarea, Search, Slider, SegmentedControl, FileUpload,
  Combobox, MultiSelect, ChipInput, ColorPicker, the date, time and range pickers, and `KozmosFieldWrapper`, whose label
  names Select; the required mark takes its weight from the label. A checkbox's, a radio's and a switch's label is not a
  field's, and is as it was.
- **`KozmosSaveLocationCard`'s disc is ringed in the subtle border (decision 295), as React's,** one dp inside its edge,
  saved or not. It was foreground/900 at 8 %, which no theme names. The fills are as they were: the background, and the
  theme fill once saved.
- **`KozmosColorPicker`'s field swatch is Figma's (decision 294), as React's.** A 24 square with corners of 6, 10 from
  the field's start edge, filled with the colour to its one ring; it was 32 with corners of 4, 12 in. The value starts
  48 in, where React's does, and was 52. The whole field is still the button, 44 tall.
- **An open `KozmosPOIResultGroup` scrolls inside itself (decision 293), as React's.** Show more turns into Hide in its
  place, and the members scroll between the group's top and it: at most as tall as what its list shows, less when it needs
  less, and in full, as before, where one whole member and Hide do not fit. Opening brings its top to the list's, Hide
  folds it back into view, and a result newly selected comes into view in the group, and the group in the list, a
  `Column` in `verticalScroll` or a `LazyColumn` alike. Height and list go as one on `KozmosTransitions.standard()`, turn
  back from where they are when pressed again, and are there at once with animations removed. A finger, or a product that
  scrolls the list on the way, has it. At the members' end the same drag, or fling, goes on to the list, as Compose's
  nested scrolling has it. The members are lazy: of 250, what comes into view is composed; where one member and Hide do
  not fit nothing scrolls inside the group, and all of them are. TalkBack folds the group from any member, by an action
  with `hideLabel`'s words, and on a keyboard Escape goes from a member to Hide. In the map shell's sheet Hide stays in
  view at every detent, a drag down at the largest scrolls the group back before the list and the sheet, and a sheet
  folded to its peek keeps where the group was scrolled to. There is no new parameter.
- **Text and glyphs are drawn in foreground/0, as React's (decision 284, the owner's ruling of 20 Dec; GAP-520,
  GAP-396).** `KozmosInk.Default` (`com.kozmos.components.surface`), new, is the default ink, foreground/0: #000000
  in light and #ffffff in dark, where the parts drew foreground/100 (#17191c and #e8e6e3). `KozmosHeading` at
  `Default`, `KozmosText`, which drew the content colour around it (Compose's black outside a Surface, in dark too),
  every field's label, the glass surface's muted text and every other part whose ink React draws in
  `text-foreground`, or inherits from the page, read it. Material's `onSurface` and `onBackground` in
  `KozmosThemeProvider` are `KozmosInk.Default` too, so Material's own text inside Kozmos draws it; `inverseSurface`
  is unchanged. Muted, tone, on-colour and disabled inks are unchanged, and so is the route form's next waypoint,
  foreground/100 as React's. **Breaking for a `KozmosText` that took its colour from what is around
  it:** it no longer reads `LocalContentColor`, so inside a filled Surface, a Material Button or a
  `CompositionLocalProvider` that sets it, its words are now the default ink; draw them with Material's `Text`, or
  `KozmosHeading` with a `tone`. `pnpm native:ink:check` fails on a part that names foreground/100 or
  foreground/0 past `KozmosInk`, or reads Material's `onSurface` or `onBackground`, unless `scripts/native-ink.json`
  says why. 79 goldens in 26 classes change, by the ink's step alone.
- **`KozmosThemeProvider` gives the default ink, foreground/0, to words and icons that name no colour (decision 284).**
  On a page with no Material `Surface` round it they were black in the dark too: a `KozmosIcon` in its default colour,
  an app's own `Text`, and what an app puts in a part's slot. A colour the app set stands, round the provider and inside
  it. An app that relied on black in the dark names it.
- **The titles and chevrons of `KozmosAccordion` and `KozmosTree`, `KozmosTable`'s cells, the titles of `KozmosNavbar`,
  `KozmosPOICard` and `KozmosWayfindingCard`, and `KozmosMapInfoPanel`'s questions and answers name that ink
  themselves,** so they read in the dark in an app's own `MaterialTheme` too.
- **Text sits on its own size's line, with no added tracking, as React's, SwiftUI's and Figma's.**
  `KozmosThemeProvider`'s scale was Material's: up to 0.5 between letters, and 11 on 16 where Kozmos sets it on 14. A
  part that named only a size kept the text round it, 16 on 24, so a wrapped `KozmosHeading` set its 36 on a 24 line,
  one line over the next: its levels now sit on 40, 36, 32, 28, 28 and 24, and badges, chips, counters, segments, empty
  states, trees, category fields, description lists and meta strips on their own. Words are a little narrower.
  `KozmosTypography.typography(base)` with a scale of the app's own keeps that scale's lines and tracking.
- **`KozmosDialog`'s, `KozmosDrawer`'s and `KozmosPopover`'s words, `KozmosMenu`'s label, `KozmosTooltip`'s words and
  `KozmosAccordion`'s titles have Figma's size:** 14 on 20, a dialog's and a drawer's title 18 on 24 semibold, a
  popover's medium and a menu's label semibold. They named no style and drew as body text, 16 on 24.
- **An outline `KozmosIconButton`'s edge is its icon's colour, as React's and Figma's.** It was the content colour round
  the button: black, and nothing to see on a dark page.
- **`KozmosToggleButton`'s line and a glass `KozmosIconButton`'s are on their own edge.** They ran round the 48 touch
  target, with the page showing between the line and the fill. The target is still 48.
- **Every shadow is its role's, drawn from the tokens as React and SwiftUI draw it:** the token's colour, offset and
  blur, all three layers under a map control, and the darker one in the dark theme. They were Material's elevation, a
  tighter and darker rim that did not change with the theme. `KozmosCard` casts the raised one, where it cast none, and
  `KozmosFloatingActionButton` the overlay's. A dialog, a popover, a picker's panel, a drawer (which cast two), the map
  shell's panel and sheet, the route's panels, `KozmosFeedbackCard`, `KozmosRouteSummary`, `KozmosRoutingInputGroup` and
  `KozmosSaveLocationCard` cast the overlay's too, where each had a number of its own from 4 to 24. On Android 8 (API 26
  and 27), which cannot blur a shape's shadow on the GPU, a part keeps Material's elevation at its role's height, and a
  glass one has none. `KozmosShadows`' heights are unchanged. A menu, a bottom sheet and the bottom bar are still
  Material's.
- **The popup of `KozmosPopover`, a picker and the level switcher's column has room for the shadow.** The window is
  larger than the panel by the shadow's reach, up to the screen's size; the panel is where it was and the size it was,
  and a press beside it closes it as before.
- **`KozmosPOIDetailPanel` casts no shadow, as React's and SwiftUI's.** The panel or sheet it stands in casts one.
- **A side `KozmosNavigationItem` that shows only its icon is a 44 square, as SwiftUI's,** so the next one stands beside
  it: it filled its row and pushed the next out of view. An app that wants it as wide as its list says
  `Modifier.fillMaxWidth()`.
- **A fading part's shadow fades with it.** A toast had none until it had faded in.
- **`KozmosCheckbox`, a `KozmosRadioGroupItem`'s ring and `KozmosSwitch` start at their own edge, as React's and
  SwiftUI's,** in line with the fields above and below them: they stood 6, 2 and 4 in. Their words are 8 after them. An
  app that pulled one back with a negative offset takes it out.
- **The lines of `KozmosNavbar`, `KozmosAccordion`, `KozmosList`, `KozmosTable`'s frame, `KozmosTimeline` and
  `KozmosSeparator` are the subtle border, as React's and Figma's.** They were background/300, a step darker.
- **A row's words stand level with what is beside them, as React's.** A `KozmosListItem`'s one line sat at the top of a
  taller row, 13 above a settings row's switch. A selectable `KozmosTable`'s rows and header hung their words 12 above
  the checkbox and were 77 tall: they are 53, as every other row, with 16 from the box to the first cell. The checkbox's
  touch target is still 44.
- **A disabled part looks disabled, as React's.** `KozmosChip`, `KozmosCategoryTile`, `KozmosRouteOptionCard`, a
  disabled `KozmosTree` row, an unavailable `KozmosPOIResultCard`, `KozmosAISearchButton`, `KozmosSlider`, a disabled
  option of `KozmosListbox`, `KozmosAccordionTrigger` and `KozmosColorPicker` drew as ones that can be pressed, or faded
  some of their words: they are grey, as above. `KozmosRadioGroup(enabled = false)` draws its options disabled.
- **`KozmosChip`'s icon is 16,** as React's, and was 20 beside words of 14.
- **`KozmosProgress` is as wide as its room and 8 tall, as React's:** it was 240 by 4, whatever it stood in.
  `KozmosProgressTrack` is 6 tall, was 10, and draws its fill inside its own box, not over what is beside it.
- **A `KozmosButton`'s words are centred when they wrap, a `KozmosToggleButton`'s icon is 16, and a `KozmosLabel`'s star
  is 4 after its word, on its line,** as React's.
- **A `KozmosAvatar` with no picture has Figma's fill and ink,** background/200 under the default ink, where its
  initials were grey on a paler grey.
- **The fields' insides are React's.** `KozmosTextarea`'s words start 12 in, as every field's, and were 16;
  `KozmosSearchBar`'s clear button stands inside its end, and its words before it; `KozmosOTPInput`'s next cell is
  ringed only while the field has the focus, and in its status's colour when it has one. The panels of `KozmosCombobox`,
  `KozmosMultiSelect` and `KozmosColorPicker` have the subtle border, `KozmosColorPicker`'s the overlay's shadow too,
  and `KozmosLanguageSwitcher`'s placeholder a placeholder's grey.
- **A `KozmosRadioGroup`'s options are 8 apart, as React's.** They touched, each 44 tall. A group in a room of its own
  height is that much taller.
- **A glass part's shadow is round it and no longer seen through it.** `KozmosRouteSummary`, `KozmosFeedbackCard`,
  `KozmosSaveLocationCard`, `KozmosRoutingInputGroup`, `KozmosManoeuvreCard` and the map shell's panel and sheet had a
  darker frame inside their edge on glass.
- **`KozmosPOICard` fills the width it is given and has the container's corner, the subtle border and the raised shadow,
  as React's.** It was 300 wide; an app that wants that says `Modifier.width(300.dp)`.
- **A `KozmosPOIResultList`'s first result is at its top.** The announced count stood over it and pushed it 13 down.
  Under a sheet's handle the list keeps the handle's clearance, 4. A `KozmosEmptyState` in its empty slot is the compact
  one, with no second padding round it.
- **`KozmosSaveLocationCard`'s two actions stand on one line, each as wide as its words need,** and wrap only where they
  do not fit. They were halves, and "Remove Location" broke in two.
- **`KozmosMapInfoPanel`'s links stand side by side in the theme's colour, medium and underlined, its answers are muted,
  `KozmosMetaStrip` has its lines over and under the facts, and a `KozmosCategoryField`'s icon fills its 28 box,** as
  React's.
- **`KozmosFloorSelector`'s two lists are React's box:** the subtle border, the container's corner, 4 inside it, and
  levels of 44 at the control's corner, which were 40. The stepper and the collapsible one are as they were.
- **`KozmosMapControlsGroup` draws a zoom button only for a handler it is given, as React's and SwiftUI's.** `onZoomIn`
  and `onZoomOut` are `(() -> Unit)?` and default to null: they defaulted to a press that did nothing, and drew the pair
  for a map that has no zoom. A call that passes them is as it was.
- **`KozmosPOIDetailPanel`'s header is React's.** Whether the place is open stands at the end of the line that says
  where it is, 12 semibold, and goes under it only where the two do not fit; a long level is read whole. The description
  is the default ink, 12 under that line, with no line across the card between the two: one shows only once the card has
  scrolled under its header. A fact's icon in the strip is the theme's, or its tone's.
- **A link under text starts where the text starts.** `KozmosPOIDetailPanel`'s Read more stood 16 in from the description
  and `KozmosTourStep`'s dismiss 12 in from the card's words, by a button's padding. Both keep their target.
- **`KozmosPOIResultCard` draws and says a result's `unitLabel`, before its level, and the place's access restriction
  and services, as small chips under its summary, as React's.** It was given them and drew neither.
- **`KozmosAccordion`'s answers are level with their titles, 14 on 20, 16 over the line that closes the item, as
  React's.** Titles and answers stood 16 in from the lines, and an open item's line ran between its title and its
  answer. A `KozmosAccordionTrigger` outside a `KozmosAccordionItem` still draws its own line.
- **`KozmosDialog` stands 16 from each side of a narrow window, as React's,** and was 10. **A fixed `KozmosDrawer`'s close
  is at its panel's top end on every side, and its title and description stop at it:** on a left and a bottom one it was
  over the title.
- **`KozmosMenu` keeps a column for marks only when it is a checkbox or a radio menu.** Every other menu's words now
  start 12 in, and were 48. A `KozmosNavigationItem`'s badge sets its count 12 on 16, and an expanded `KozmosSidebar`
  has the line at its edge that the rail has.
- **`KozmosStepper`'s line runs through the middles of its circles, which stay level when a name wraps.**
- **A `KozmosTree`'s rows are 44 tall by default, as React's and for a finger, and were 32;**
  `KozmosTreeDensity.Compact`'s are 28 as before, and a page of rows is counted with the height drawn.
- **`KozmosRoutePreviewPanel`'s notice is 14 on 20 with 8 above and 12 beside, `KozmosRouteProgressRail`'s arrow is 16
  in its 34 disc, and `KozmosWayfindingCard` has the subtle border,** as React's: the arrow was 24, and in the dark the
  card had no edge.

## 0.20.0 — repository snapshot

- **`KozmosHeading` takes a colour, `tone`, and `KozmosText` a `weight` (decision 269, the owner's ruling of 20 Dec;
  GAP-428, GAP-460).** `KozmosTextTone`, new, is SwiftUI's eight tones from the theme's tokens: React's Heading
  `color` default, muted, primary, destructive and white are `Default`, `Muted`, `Brand`, `Danger` and `OnEmphasis`,
  and `Success`, `Warning` and `OnDanger` are three React's Heading does not take.
  `weight: FontWeight?` is laid over the style's, as SwiftUI's KozmosText takes `weight`. Both defaulted, so every
  call draws as it did.
- **Accordion's trigger, FeedbackCard's title and an AlertTitle with a `level` are headings (decision 270, GAP-470).**
  Each is `semantics { heading() }`, with no rank (decision 263), so TalkBack's heading navigation finds it.
  `KozmosAlertTitle` takes `level: KozmosHeadingLevel? = null`, a heading when set, as React's is with a `level` of 2
  to 6.
- **The parts name the regions and groups React names (decision 271, GAP-472).** `KozmosNavbar`'s `navigationLabel`
  ("Main navigation", on the form with `navigationAlign` and, required, on a form of its own for the centred
  navigation, which took no name; named only when it draws a navigation, so the title form takes none),
  `KozmosMapControlsGroup`'s `label` ("Map controls"), `KozmosMapView`'s `mapLabel` ("Map"), `KozmosManoeuvreCard`'s
  `itineraryLabel` ("Itinerary"), `KozmosPOIDetailPanel`'s `actionsLabel` ("Place actions"), `KozmosPagination`'s
  `label` ("pagination"), `KozmosTree`'s `label` ("Tree") and `KozmosToaster`'s `label` ("Notifications", while it
  holds a toast), each React's default words: a traversal group with that content description, its children still
  their own nodes. Compose UI 1.6 gives a group no container title, but its content description makes it a TalkBack
  stop that says the name, as TalkBack focuses a node with text and no focusable ancestor (decision 285, GAP-519):
  Android's nearest thing to a landmark. A map that fills the window, and the tree, a collection whose name TalkBack
  says as focus enters it, are not stops. Every new parameter is defaulted, and each signature before it is kept for a call that
  passes every argument by position.
- **`KozmosDialog`, `KozmosDrawer`, `KozmosBottomSheet` and `KozmosPopover` take `dismissible` (decision 273,
  GAP-476), as do `KozmosDialogContent`, `KozmosDrawerContent` and `KozmosPopoverContent`.** True by default; false,
  the dialog stays open on back and a press outside, the fixed drawer on back, its scrim drawn with no close action,
  the popover on back and a press outside, and the sheet on back, a tap on its scrim, a drag down and TalkBack's
  Dismiss, while each one's own close still closes it. A sheet that refuses offers TalkBack no Dismiss on its grab
  bar, only its expand and collapse, in Material's words and the phone's language. The signatures before it are kept for calls by position. Focus and the other
  dismissal events stay the platform's.
- **The Kozmos prefix on the tree's types (decision 274, GAP-484).** `TreeNode`, `TreeItem` and `TreeSectionRow` are
  `KozmosTreeNode`, `KozmosTreeItem` and `KozmosTreeSectionRow`; the old names stay one minor, deprecated with
  ReplaceWith (a typealias and two wrappers).
- **The Kozmos prefix on the other public types (decision 274, GAP-513).** `AlertStatus`, `BadgeSize`, `BadgeVariant`,
  `BottomNavigationItem`, `ChipSize`, `ChipVariant`, `CounterSize`, `CounterTone`, `OverlayPosition`,
  `SegmentedControlSize`, `SeparatorOrientation`, `SplitContextMenuEntry`, `SplitContextMenuItem`,
  `SplitContextMenuSeparator`, `StackDirection` and the generated `GlassEffectToken` take the prefix; `TimelineItem`,
  the data class, is `KozmosTimelineEntry`, as `KozmosTimelineItem` is already the composable that draws one;
  `DrawerHeader` is `KozmosDrawerHeader`; and `DirectionType` is deprecated for the contracts' `KozmosDirectionKind`.
  The old names stay one minor, deprecated with ReplaceWith, so a call compiles with a warning. The `toast` object
  keeps React's `toast()` name (decision 286).
- **Notice's More sits on the summary's first line (GAP-356).** Its 48 target was its laid-out size, so on a one-line
  notice More sat below the summary's line and the notice grew from 35 to 64 dp. Its words and chevron are now centred
  on the first line, as React's are, in a box one summary line tall; the 48 target reaches past the row instead of
  growing it, as the close's does (`targetReaching`, now both's). They start 4 in, React's `px-1`. With a close after
  it, More's target ends at More's own end, where the close's begins: centred, it reached under the close's with words
  under about 26 dp wide, and the close took the press.
- **The text fields take React's field state (the text-fields batch, decision 265; GAP-432, GAP-449, GAP-461, GAP-469,
  GAP-471, GAP-473, GAP-485, GAP-489).** `required` and `requiredLabel` ("Required") on every form control: Checkbox,
  ChipInput, ColorPicker, Combobox, DatePicker, DateRangePicker, Input, MultiSelect, NumberInput, PasswordInput,
  RadioGroup and RadioGroupItem, Search, SearchBar, Select (KozmosSelectTrigger), Switch, Textarea and TimePicker; a
  part that draws its own label draws FieldWrapper's mark after it, seen and not heard, and TalkBack hears "Required"
  with the control. `maxLength` on Combobox, Input, PasswordInput, Search, SearchBar and Textarea, as the browser's
  `maxlength`: counted in UTF-16 units, a keystroke past it refused, a paste cut to the room left with the caret after
  it, never a character cut in two, what a keyboard is composing limited only once committed, and a value set past it
  can be edited down. `count`, a `KozmosCharacterCount`, draws React's character count under Input and Textarea, a soft
  limit whose going over is the error. PasswordInput's `onVisibleChange` tells a caller who holds `visible` that its
  toggle was pressed. `keyboardOptions` and `keyboardActions` on Input, PasswordInput, NumberInput, Search, SearchBar and
  Combobox, React's `type`, `inputMode`, `autoCapitalize` and `enterKeyHint`: a password keeps a password's keyboard, a
  number a number's unless another is asked for, a search's key searches by default and while the caller's names none,
  and any action key that ends a SearchBar's query reports `search_initiated`. Textarea takes `enabled`, `readOnly` and
  `readOnlyLabel`; SearchBar takes `clearLabel`, `enabled`, `readOnly` and `readOnlyLabel`, its clear taking no press
  while disabled or read only. KozmosFormField takes `hideLabel`, `error` and `errorMessage`. Every new parameter is
  defaulted, so every call compiles and draws as it did.
- **`KozmosSearchBar` draws its clear as React's does (GAP-521).** It draws it whenever the query is not empty, where
  it needed an `onClear`, and a press calls `onValueChange("")`, then `onClear` if there is one, as React's calls
  `onChange("")`, then `onClear`; a caller who needs nothing more passes no `onClear`. Its 24 disc is background/100
  under the X's foreground/400, React's muted pair, in light and dark; it was background/300.
- **`KozmosFloatingActionButton` is named by its `contentDescription`, never "Action" (GAP-389), and takes React's small
  size and its neutral variant, round (GAP-392).** It called itself "Action", in English, whatever it did; now
  `contentDescription` names the button, as IconButton's does, and given none it has no name of its own.
  `size = KozmosFloatingActionButtonSize.Sm` is React's `sm`, 48 across, beside the default 56;
  `variant = KozmosFloatingActionButtonVariant.Secondary` is React's `secondary`, the neutral fill states. All three
  come after every parameter it had, so a call by position still compiles. It is round, as React's and SwiftUI's are,
  where Material's shape drew a square with 16 corners, and its icon is 24, as React's is.
- **`KozmosAIMessageList` floats "Jump to latest" while the reader is away from its end (decision 261, GAP-390).**
  `jumpToLatest`, on by default whatever `followLatest` is, shows the small `KozmosFloatingActionButton` in its
  Secondary fill with the Pointr arrow down, centred 16 dp above the thread's bottom, whenever the reader is more than
  16 dp from the end, including where decision 262 has stopped following at the visitor's question. Once the turns have
  grown below the reader at the width they had, it carries FloorSelector's dot (decision 38) and TalkBack hears
  `newActivityLabel` ("New messages below") as its state; `jumpToLatestLabel` ("Jump to latest") names it. Rewrapping
  taller as the thread narrows is not news, nor are older turns inserted above or an earlier turn growing (GAP-393).
  Activated, it scrolls to the end, at once with the system's animations off; the dot clears and following resumes as the scroll ends, to the end itself until the
  next send: the reader chose the end, so decision 262's hold at the question is released. A keyboard's focus on it
  goes to the thread as it goes, pressed or not, and the thread is focusable only for that. The three parameters come
  after `scrollState`, defaulted, so a call with its turns as the trailing lambda compiles. FloatingActionButton's Code
  Connect names its control (`contentDescription`), which TalkBack read only as "Button".
- **The assistant on Compose: `KozmosAICompanionPanel`, `KozmosAIMessageList`, `KozmosAIMessage`,
  `KozmosUserMessage`, `KozmosAIInputBar` and `KozmosActionCard`, new (decision 70, GAP-141).** React's parts, with
  its words and defaults. The visitor's turn is a theme-fill bubble at the end side and the assistant's a bordered card
  at the start side, each at most 85 % of the thread wide and read as one element, the speaker first ("You said, …",
  "Assistant said, …"), never drawn. A streaming reply leads with three theme/600 dots that pulse as React's
  `animate-pulse` and rest at full with the system's animations off, as React's do (decision 260); a timed-out one is muted,
  with `timedOutLabel` when it has no words. `trailing` sits beside the bubble at its own width and `actionCard` under
  it. The thread is a traversal group named by `label` with one polite region: a turn that arrives says itself once, a
  reply again once when its status changes, never for the words it grows by nor for the turns it appeared with, and
  `live = false` quiets it, wherever the reader has scrolled. With `followLatest` on it keeps the reader's place by
  React's rule (decision 259): it follows its growth only while the reader is within 16 dp of the end, which they leave
  with any move up, leaves a reader who scrolled up where they are until a scroll down brings them back within 16 dp,
  keeps a reader at the end there as its own height shrinks, as far as decision 262 allows, goes to its end when a
  `KozmosUserMessage` is added below its turns (answered by the owner, 17 Dec), or to the message 16 dp below the top
  where the end would put it above, and opens the same way; older history inserted above, or a message composed anew
  where it was, is not a send. It stops with the visitor's lowest message 16 dp below the top while it is in view, so
  a long reply is read from its question (decision 262, GAP-064). Unlike React, it never moves against a scroll in
  progress, the reader's drag or fling or the product's own: it judges the thread again as the scroll ends, and a
  message sent during one lands then. `scrollState` is a Compose addition. The input bar's field, microphone and send follow React's
  rules: only trimmed words are sent, never from a disabled bar; the microphone is named for what a press does, is
  said to be off but stays a Tab stop when it cannot start one, and a live conversation can always be ended; the empty
  field says where a live one is, and a polite region says each state it moves to, and that it ended. The panel fills
  its box on the background fill under a header (Pointr's stars, the title as a heading, the close); `paneTitle` names
  it. It moves focus in only when the visitor opens it, never when given `open = true` from the start (decision 16),
  and `onOpenAutoFocus` and `onCloseAutoFocus` return true where the product moved focus itself. Given `covering`, it
  is laid over that content, which is measured but not placed while it is open — not drawn, not pressed, passed by Tab
  and gone from TalkBack's tree — and focus that went down with the panel goes back to what had it there. Escape and
  the system's Back close it when `onClose` is given.
- **`KozmosAdaptiveMapShell`'s panel is filled by the assistant (GAP-124).** While a `KozmosAICompanionPanel` in it is
  open, the side panel takes its full height rather than its content's, the sheet measures its content at the sheet's
  height, and neither keeps 16 below the content: the input bar ends the panel, the safe inset still under it in a
  sheet.
- **`KozmosTourStep`, new (decision 70, GAP-188).** React's `TourStep` on Compose, drawn last in the `Box` it dims:
  `target` and `anchor` are `KozmosTourTarget`s (`rememberKozmosTourTarget()`, put on a control with
  `Modifier.kozmosTourTarget`), Backdrop's new cut-out lights the target, which still takes taps, and `anchor` places
  the card beside another control while the target stays lit (GAP-220). The tour's name and position, Close, the
  title, the body, the instruction (an info Notice with Pointr's cursor-02 pointer, or a warning), any content, the
  progress bar and the footer (dismiss link, Back, secondary action, Next), with React's words and defaults;
  `positionLabel` is a function, React's function form. With no `stepCount` no position or progress; with no Back
  and no Next a coachmark (GAP-157). The card is placed as React's: on `side`, else the other side where it fits
  better; beside a target no wider than the room on that side, above or below one no taller than the room there, where
  it scrolls. A side is used only where it has room for the card 240dp across (or the card's own width, where that is
  less) and 120dp down (GAP-382); else the roomier side of the other axis; and where neither axis has that room, or the
  target is wholly outside the box, the card sits in the middle with no arrow, as wide as with nothing to point at
  (420dp, or the box less its 16dp edges, so less than 240dp in a box under 272dp across), so it is always seen and can
  be closed. That floor is the room a side must give, not the card's size: the card is as tall as its content, up to
  the room, so a coachmark with a title alone is shorter than 120dp, and one in the middle of a box under 152dp tall is
  shorter than the floor too. Lined up by `align` (start and end follow the layout direction) and slid along its side
  to keep 16dp from the edges, never off its target, its arrow pointing at it; with nothing on screen to point at it
  sits in the middle, 420 wide. A target can
  be in another composition, a popup's or a dialog's, and one marked on several controls is lit and pointed at as one
  box round them, a control of no size left out; a target takes presses only while a step lights it. The cut-out
  glides when what is lit changes (a new target, or a control marked with it coming or going) over the standard
  duration and curve, and the card arrives with each step as React's popover (from 95 % and clear, 8dp from its side,
  over the quick duration); both follow the animator duration scale, and neither moves with the system's animations
  off. Drawn in the window, not a popup, so it is in the same frame as the screen. A pane named by its title for
  TalkBack; from a keyboard focus goes to Next, else the card, as it opens and with each step, and back to the anchor,
  else the target, when the step closes with focus in it; in touch mode it moves only while TalkBack is on (into the
  card, and back), so a finger's user keeps focus where it is and a text field its keyboard. The instruction is a
  polite live region mounted with each step, so a new step's is read with it and one that changes within the step is
  announced. Escape and Back call `onClose`; a tap on the dim or on the lit target, and focus moving from a keyboard to
  something outside the card (not focus cleared as the control that had it, the card's or the content's, goes with its
  step), call `onInteractOutside`, and the target still takes its tap; a press in the card never does.
- **`KozmosBackdrop`'s cut-out (GAP-189).** `target` (a rect in the backdrop's pixels), `targets` (a list, lit as one
  box round them all and `target`), `targetPadding` (8dp) and `targetRadius` (16dp), as React's: the dim covers
  everything but the target grown by the padding, ringed 2dp in theme/600, and a tap inside it reaches what it shows.
  Null and none, the one scrim it always was.
- **`KozmosCalendar`, new (decisions 70 and 258).** React's `Calendar` on Compose, Kozmos's own month grid drawn and
  behaving as React's (decision 258, 15 Dec: "our own calendar everywhere that looks the same"), in place of
  Material's date pickers: React's sizes with its touch spacing (GAP-313), the chosen day and a range's ends theme/500
  under the themed button's words, the days between theme/100, today on the muted surface, other months' days and
  closed days foreground/400, no surface, in `KozmosThemeTokens`' light and dark. A day (`value: LocalDate?`) or a
  range (`value: KozmosDateRangeValue`), both controlled, reported to `onValueChange` on every choice, the chosen day
  again too, a range as its start alone and then both ends in order. `months` (one, or two 12 apart, stacked where
  they do not fit side by side, and a month with no room scrolls sideways), `month` with `onMonthChange`,
  `defaultMonth`, `min` and `max` (the months stop at them and their days are reached but not chosen),
  `isDateUnavailable`, `locale` (the months' and weekdays' names, the digits and the first day of the week, through
  ICU on a Gregorian grid), `today`, `disabled` (at half, nothing reached or chosen), `readOnly` (reached and read,
  nothing chosen), `autoFocus` and `previousMonthLabel` and `nextMonthLabel`, with React's defaults. TalkBack reads each
  month's title as a heading (a new one announced), a grid of six weeks by seven days, and each day as one element
  named by its full date, selected, today, closed or read only said as React's; a keyboard has React's keys (the arrows,
  mirrored right to left, Home, End, Page Up and Down, with Shift a year, Enter and Space), its ring drawn only while a
  keyboard is in use, and a day a key moves to out of view, at the largest font scales, is brought into view. The grid
  takes its keys only while it has the keyboard's focus itself, as React's takes them on its table: a key on a month
  button is the button's (Space on one chose the keyboard's day, and the arrows moved it), and the month buttons draw
  the days' ring while a keyboard has them. A tap on a read-only or a closed day moves the keyboard's day there, as a
  click does in React's grid, and chooses nothing; TalkBack still reads a closed day as disabled. Tab goes as React's DOM
  does: each month's grid is a focus target of its own, the stop the month that holds the keyboard's day, after its
  month's header, so after the month buttons on the last month, and a key that moves the day to the other month takes
  the focus with it. No animation between months.
- **The date and time pickers open Kozmos's own calendar and time list (decision 258).** `KozmosDatePicker`,
  `KozmosDateRangePicker` and `KozmosTimePicker` opened Material 3's pickers in a dialog (decision 106); each now opens
  Kozmos's Popover under its field, as React's do, a chevron at the field's end pointing up while it is open: the
  date picker `KozmosCalendar` on the chosen day, the range picker one range calendar, two months where the window is
  662 wide or more, as React's, and else one on the month of the field it opened from, and the time picker React's
  list of times, as wide as the field, every `step` from `min` to `max` on `hourCycle`'s clock, else the device's,
  the chosen time marked and scrolled into view, with React's keys, the keyboard's row in Listbox's inset ring while a
  keyboard is in use. Opened from the range's end field, the keyboard starts on the end's day, and each opening starts
  from `value`, however the last closed. A choice is reported and closes the panel (the range's on its end); Back,
  Escape or a press outside changes nothing more, and focus goes back to the field. The
  functions keep every parameter they had, so existing code compiles, and add React's: on all three `locale`, `open`
  and `onOpenChange`; `min`, `max`, `isDateUnavailable`, `today`, `previousMonthLabel`, `nextMonthLabel` and
  `chooseDateLabel` (`chooseDatesLabel` on the range, which also takes `months`); `step` (a `Duration`), `min`, `max`,
  `hourCycle` (`KozmosTimePickerHourCycle`) and `chooseTimeLabel` on the time picker. The fields cannot be typed in
  (decision 105), and a time is not stepped by the arrow keys (GAP-256). Mixed, the panel opens with nothing chosen;
  the time list no longer opens at 00:00. The fields, the range's two and the time list write the locale's own
  digits, as React's do (Egyptian Arabic's ٠ to ٩); java.time wrote ASCII digits in every locale.
- **The focus ring is drawn outside its control only.** React's ring, 2dp of theme/600 2dp outside a control with the
  page's colour between, was two strokes centred on the control's edge, their inner halves left for the control's
  fill to cover: a control with no fill, a calendar's day, or a translucent one showed a second band of theme/600 2 to
  4dp inside its edge. Nothing of the ring is drawn inside the shape now. Every control that draws it changes where
  its fill let the inner band through: Button, SplitButton, FloatingActionButton, IconButton and MapControlButton's
  fills, and the calendar's days.
- **`KozmosLanguageSwitcher`, new (decision 70).** The map's language control on Compose, for tablets and other
  large-screen apps, as React's `LanguageSwitcher`: `languages` (`KozmosLanguageOption`, each named in its own
  language, with an optional `direction` and `disabled`), `selectedLocale`, `onLocaleRequest`, `disabled`, `pending`,
  `error`, `onRetry`, `label`, `placeholder`, `pendingLabel` and `retryLabel`, with React's defaults. It never changes
  the language itself: a choice is a request, made only for an enabled language that is not the committed one, while
  a change can be made. A map control 48 high and at least 128 wide on Material's exposed menu (through
  `KozmosSelect`), each row's name tagged with its language, so TalkBack says it in that language, the committed one
  checked and selected; dimmed to half, its shadow with it, and disabled for TalkBack but still focusable while
  pending, with the pending words as its state; the pending words and an error are polite and assertive live regions,
  mounted throughout and taking no place while empty, the error with a ghost Retry that waits while disabled or
  pending. Material places the menu, below the trigger when there is room.

- **Fields in error, FileUpload's status, Select's words, the compact ManoeuvreCard and MapView's fill (N3, #709;
  GAP-375, GAP-376, GAP-377, GAP-339, GAP-187).** `KozmosTextarea`, `KozmosSearch`, `KozmosSlider` and
  `KozmosSegmentedControl` take `label`, `error` and `errorMessage`, as React's `error`: the words alone put a part in
  error, on the field frame they share (`FieldFrame.kt`). `KozmosFileUpload` takes `label`, `helperText`, `status`,
  `error` and `errorMessage`: its drop area and button take the status colour, its drop area is React's box, each held
  file is React's row, with its size and a remove button that names it, and it asks a file's provider once, with
  `maxSize` (GAP-280). `KozmosSelectTrigger` says its error's words. `KozmosManoeuvreCard`'s compact size is the web's:
  the instruction 20/25 semibold, the detail 14/20, a 24 glyph in a 32 box. `KozmosMapView` takes a `variant`,
  `KozmosMapViewVariant.Framed` by default or `KozmosMapViewVariant.Fill`. A disabled Input, and every part on its
  frame, keeps its status in its label and message (decision 255); Textarea takes React's control radius. A caller's
  `semantics`, `clearAndSetSemantics` and `testTag` reach the node TalkBack focuses, the rest of its modifier the frame.
  `KozmosMapControlsGroup`'s `locationRevealOnChange` doc comment says what it does (decision 135, GAP-117). Every new
  parameter is defaulted. This entry was added after the snapshot was cut: #709 had changed the source without one.

## 0.19.0 — repository snapshot

- **A visible change in dark: success and warning text read green and amber (the owner's ruling of 13 Dec, decision 250,
  GAP-373).** In dark, `KozmosThemeTokens.semanticsEmotionSuccessText` is success 600 (#4BDC93), where it was success
  900 (#CBF5E0, near-white), and `semanticsEmotionAlertText` alert 500 (#FAB735), where it was alert 900 (#FEEED0);
  light is unchanged. Everything drawn in the two roles follows: Notice, Toast's icon, the map status pill's success,
  Tag, Chip, EmptyState and the progress ring in those emotions, a result's Nearby walk and opening hours,
  POIDetailPanel's toned summary, and a place's live status. On glass, `KozmosRouteSummary`'s Available takes the role
  in dark (5.57:1 over a saturated map, as the web measures), where success 1000 read near-white; light keeps
  success 1000. `KozmosAlert`'s success and warning words and icon take the two roles, where they took the primitives'
  900 in both themes: unchanged in light, green and amber in dark. Its destructive words and icon take the danger text
  role, 700, where they were danger 600. Its edge is decision 256's, below.
- **A field in a status: its label and its message take the status, its typed value stays plain (decisions 250 and
  255).** Compose's fields drew a status's label, message and edge in each ramp's 600, words that read 2.8:1 (success)
  and 1.9:1 (alert) on white, and coloured an error's typed value, OTP digits in every status, a stepper's glyph and the
  password toggle too. By the owner's ruling of 13 Dec (decision 255, Material's convention, on every platform), a
  field's label and message are the status's text role (`semanticsEmotionDangerText`, `semanticsEmotionAlertText`,
  `semanticsEmotionSuccessText`), and its typed value, OTP digits included, its placeholder, its steppers' glyphs and
  the password toggle are as at rest: the field's foreground, and the toggle foreground 400. The edge is React's
  `border-destructive`, `border-warning` and `border-success` (decision 250): danger 600, alert 800 and success 800. It
  shows in light: success words were #23B26B and are #14653D, warning words #F9A707 and are #744D03, error words #D41C42
  and are #B01736; an error's typed value was #D41C42 and is the field's foreground; success and warning edges are
  #197F4C and #A06B04. Input, PasswordInput, NumberInput, OTPInput, Combobox, MultiSelect, ChipInput, ColorPicker,
  DatePicker, TimePicker, DateRangePicker and FieldWrapper move. `KozmosSelectTrigger` in error keeps its choice,
  placeholder and chevron as at rest; a `KozmosFieldWrapper` around it draws the label and message in the danger text
  role. ColorPicker's labels take the status, where they were foreground 100. DateRangePicker's Start and End labels
  take it too, as React's and Vue's now do. A required mark, a FileUpload's refusal, and the label of a Checkbox, Radio
  or Switch in error take the danger text role. RouteOptionCard's warning takes the alert text role, as React's does.
- **A status Alert and a chosen Radio in error draw as React's (decision 256).** `KozmosAlert`'s `Info`, `Success`,
  `Warning` and `Destructive` have no fill of their own, where they drew the surface, and their edge is their emotion's
  fill step at 50 %, info 700, success 800, alert 800 and danger 600, as React's `border-info/50` and the rest, where it
  was the words' colour. `Info`'s words and icon are the informative text role, `semanticsEmotionInformativeText`, where
  they were theme 600. `Default` is unchanged. A chosen `KozmosRadio`'s dot in error is the danger text role, where it
  was danger 600; its ring stays danger 600. A checked `KozmosCheckbox` in error already kept the theme fill, as React's
  does.
- **FeedbackCard's thanks and a place's status words, as React's.** `KozmosFeedbackCard`'s thanks mark is React's: a
  check circle in the success text role on a 48 disc of success 800 at 10 %, where it was a filled check circle in
  success 600. Its question and its thanks are foreground 0, React's `text-foreground`, where they were foreground 100.
  `KozmosPOIDetailPanel`'s error message is the danger text role, where it was danger 600, and its Open the success text
  role, where it was success 800, a Button's fill. `KozmosPOIResultCard`'s opening hours outside the SDK presentation
  take the roles as the other presentations do: Open in success's, Opening soon and Closing soon in alert's, where they
  were success 800 and alert 800.
- **MultiSelect keeps its height in a parent that bounds it.** `KozmosMultiSelect`'s search field is its own height,
  centred in its row, where it filled the height the row was given: in a scrolling column, as a form lays it out, that
  was no bound and nothing changes, but in a box of fixed height the field stretched to the box's foot and pushed its
  message off it. `KozmosMultiSelectBoundedTest`.
- **Tag, Badge, Counter, Chip and Icon draw React's recipes for their status variants (decision 256).** Read
  through to the token: Tag `Secondary` is background/200 under foreground/0 (it was foreground/900 on
  background/100, 1.00:1 light and 1.02:1 dark), and `Outline` foreground/0 edged in the container edge,
  `semanticsBorderSubtle` (its words were foreground/900, 1.27:1 on white; its edge was background/200).
  Destructive Badge, Counter and Tag are the danger fill, danger 600, under foreground/1000, 5.19:1 light and
  6.19:1 dark: Badge and Counter drew the Button's danger fill, danger 700, and Tag drew `semanticsDataRed`, a
  chart colour. A destructive Chip at rest is danger 600 at 10 %, edged in it at 30 %, under danger's onSurface
  (10.75:1 light, 12.91:1 dark; it was danger 0 edged in danger 200 under the Button's danger words), and
  selected the danger fill under foreground/1000 (it was danger 700). `KozmosIconColor.Destructive` is the
  danger role, `semanticsEmotionDangerText`, where it was danger 600, the fill. The status-colour audit of
  13 Dec, items 1 and 2.
- **Badge `Secondary` and `Outline` draw React's recipe too (decision 256, extended on 13 Dec).** `Secondary` is
  background/200 under foreground/0, 12.80:1 light and 13.02:1 dark; it was the neutral Button's fill,
  background/300 in the dark (8.88:1). `Outline` is React's `border border-input bg-background` under the page's
  words: foreground/0 on background/0, 21:1, edged in `semanticsBorderInput` (4.24:1 light, 5.65:1 dark on the
  page). It was theme 700 words and edge on no fill. Ghost and link are unchanged.
- **RoutePreviewPanel's alert slot is the alert emotion's surface under its onSurface words**, 6.54:1 in both
  themes, as React draws it: the slot's words take `semanticsEmotionAlertOnsurface` as their content colour.
  It was alert 500 at 15 % under the page's words (audit item 6).
- **RouteSummary's End is the filled destructive icon button React and SwiftUI draw**, `KozmosIconButton` in
  its `Destructive` variant: the danger Button's fill, 44 across, under its foreground, in the 48dp target the
  row kept for it. It was a bare X in danger 600 (audit item 7).
- **On a phone MapAttribution draws the Pointr logo alone unless the product turns the credits on (decision
  246).** This changes what a phone shows by default. `KozmosMapAttribution` takes `showCredits: Boolean?`,
  its last parameter, `null` by default: a product whose map data's licence asks for a visible credit
  (OpenStreetMap's, for one) passes `showCredits = true`, and `false` turns them off anywhere. A phone is
  `KozmosAdaptiveMapShell`'s bottom-sheet layout, under 600dp wide, which the shell now tells its attribution;
  outside a shell, a window under 600dp wide. Beside a side panel (600dp and wider: a tablet, and a phone in
  landscape), outside a shell in a wider window, and with no brand drawn (`showBrand = false`), an unset
  `showCredits` shows the credits as before: a white-label attribution keeps its credits on a phone too. On a
  phone the logo no longer gives way to the credits (decision 58's logo-first order now holds beside a side
  panel only): with no room for the logo and the credits under it, the whole attribution gives way, as a logo
  alone always did, and comes back once it fits; credits drawn alone, with `showBrand = false`, keep their
  full height and send the corners away, as before.
- **A place's live status, apart from its opening hours (decision 241, GAP-348, GAP-349).** The contracts add
  `KozmosLiveStatusPresentation` (`state`: `Available`, `Busy` or `Unknown`; `label`; `staleLabel` once it is
  out of date), with `tone` (success, danger, warning; neutral whenever it is out of date), `text` and `isStale`.
  `KozmosPOIPresentation` and `KozmosPOIResultPresentation` take it as `liveStatus`. `KozmosPOIResultCard` draws
  the result's status, or its place's, on its own line after the opening hours, read after them by TalkBack, and
  `KozmosRouteSummary`'s full navigation overload takes `destinationStatus`, drawn on the line under the destination's name,
  before `locationText`. Out of date it reads "Busy · As of 09:36" in the muted grey; an empty label draws nothing.
  The product clears an expired status on the result and on its place alike: the card draws the place's when the
  result has none. The card is a surface of its own (it provides `LocalKozmosSurfaceStyle` `Solid`), so in a glass
  panel its out-of-date status is the card's grey. On glass itself, RouteSummary's, Available and Busy take
  `primitivesColorsEmotionalSuccess1000` and `primitivesColorsEmotionalDanger800`, the steps that read 4.5:1 there
  over a saturated map, where their Text roles read 4.35:1 and 4.26:1; Status unknown keeps its Text role. In dark,
  Available takes its Text role, success 600 (decision 250, below).
- **Go says what it waits for after a tap (decision 248, GAP-370).** `KozmosPOIActionState` takes
  `loadingLabel` (default `null`, added last). With `loading`, Go draws the words on its second line in the
  estimate's place, "Finding your location…" and then "Finding your route…"; blank words are none. TalkBack hears
  them as Go's state, in a polite live region while it waits, and the header's favourite and bookmark toggles say
  theirs the same way. Every action in the strip draws its spinner in its icon's place while it loads (it was
  drawn beside it); the header's toggles already did.
- **Go is 56dp tall always (decision 249).** With its estimate, with the wait's words or with neither: with nothing
  under its label, the label sits centred. It was 44 without an estimate.
- **`KozmosListItemStatus` is the one step status (GAP-357, decision 244).** `KozmosListItemStatusValue` gains
  `Running` (Spinner's arc in theme 600, at rest when the system's animations are off; its row's title
  semibold), `Failed` (the outlined error icon in the danger text colour) and `Skipped` (the 1dp foreground 500
  ring with an 8 by 2 dash), read "Running", "Failed" and "Skipped" by TalkBack, or the `label` given. `Todo`,
  `InProgress` and `Done` are unchanged; only the mark is coloured.
- **Notice can be dismissed (decision 243, GAP-356).** `onDismiss` and `dismissLabel` ("Dismiss notice" by
  default) are new on both `KozmosNotice` overloads, before `action`. Given `onDismiss`, a close (`x`, 16) ends
  the summary's row, after More, so it sits at the top end either way, in the tone's colour; its 48 target is
  laid out at the ×'s 16, so the row keeps its height. TalkBack reads it as a button named `dismissLabel`. The
  notice does not hide itself: the product takes it away. No swipe.
- **KozmosDialog's close is Drawer's (decision 245, GAP-360).** Its glyph is Foreground/400, muted grey, as
  Drawer's is (was Foreground/500), and over media it sits on the dialog's surface with no edge (it had the
  subtle border). `showCloseButton`, true by default, already drew no close when false, as React's new `showClose` does.
- **KozmosDialog takes `closeLabel` (review of decision 245).** `KozmosDialogContent` and the title overload of
  `KozmosDialog` (last, so calls by position still compile) take `closeLabel`, "Close dialog" by default as
  before, to name the close in the product's words, as React's `closeLabel` does. Nothing is drawn differently.
- **A fixed KozmosDrawer closes on back, names its scrim and its pane (review of decision 245, GAP-372).**
  While it is open, back, and so TalkBack's back gesture, calls `onDismissRequest`, as its scrim and its close
  do. The scrim is a button named "Close drawer", the close's own words, where it was an unnamed node, and the
  panel is a pane named by its title or `label`, so a drawer with `showCloseButton = false` has a named way
  out. Nothing is drawn differently.
- **An open fixed KozmosDrawer is a window of its own, so TalkBack stays in it (GAP-372).** It is hosted in a
  window while it is open, as `KozmosDialog` is, so TalkBack no longer reaches the page's controls under its
  scrim. It now covers the whole window, its scrim edge to edge and its panel inside the system bars, where it
  covered the box its caller's `modifier` gave; a drawer in a box smaller than the window should be
  `KozmosDrawerPlacement.Inline`. Its look, side, scrim, pane name and inline mode are unchanged: the window
  draws no dim and no motion of its own, so it appears at once, as it did. Back reaches it through its window
  wherever it is shown; it needs no back dispatcher from the host.
- **Drawer's and Dialog's close are one close, Figma's (decisions 251 and 253, GAP-372).** Both draw Pointr's
  `x-close`, the cross Figma draws for every close and the web now draws, at 16, stroked 2 × 16 / 24 with round
  caps (about 9.3dp across), in Foreground/400, centred in a 48dp target, Compose's minimum touch target, where
  the web and SwiftUI draw 44. It was Material's `Icons.Default.Close` at its own 24 (14dp across), and TalkBack
  read a 44dp target. The glyph is `KozmosPointrIcons.XClose`, `x-close` by name, generated from
  `@kozmos-ds/icons` (decision 251 drew Pointr's `x`, 8dp across, until decision 253 ruled every close
  `x-close`). A drawer's own close keeps its centre 38dp from the panel's top and end; the close's colour and
  Dialog's 48dp circle over media are unchanged.
- **Every close, remove and clear draws Pointr's `x-close`, at the size the web draws it there (decision 253).**
  Each drew Material's `Close`, mostly at its own 24; each now draws Figma's cross, stroked 2 × size / 24 with
  round caps, in the colour it had: Chip's and Tag's remove at 12 (Tag's inside its 16 disc), SearchBar's clear
  at 14, Search's, Combobox's, MultiSelect's and CategoryField's clear, Toast's and WayfindingCard's close,
  Notice's dismiss and RoutingInputGroup's remove at 16, POIDetailPanel's close, ClientAppBanner's dismiss and
  RouteSummary's End at 20, and MapInfoPanel's and RouteSetupPanel's close at 24. FileUpload's remove, a
  Material `IconButton`, is the web's: `x-close` at 16 in the ghost `KozmosIconButton`, in the theme's ink.
  POICard's close, which the web's card does not have, draws as the web's card closes do, WayfindingCard's: the
  same ghost button, a 44dp target where it was 24dp, and 16 cross.
- **`KozmosIcon(name = "x-close")` draws Pointr's cross, not Material's `Close` (decision 253),** and so does
  its alias `close`, at the icon's size.
- **`KozmosIcon` no longer takes the names `x` and `delete` (decision 253).** The web registry dropped the
  aliases `x` → `x-close` and `delete` → `trash-01`: Pointr's `x` is another cross and Pointr's `delete` a
  backspace key, so each drew another icon than Figma's under its name. Pass `x-close` (or `close`), or
  `trash-01`. Notice's dismiss names `x-close`.
- **KozmosDrawer takes `closeLabel` (GAP-372).** `KozmosDrawerContent` (last), `DrawerHeader` (last), and the
  `drawerContent` and title overloads of `KozmosDrawer` (before their lambdas; the signatures before it are
  kept, so calls by position still compile) take `closeLabel`, "Close drawer" by default as before. It names the
  close and a fixed drawer's scrim in the product's words, as React's `closeLabel` and KozmosDialog's do.
- **KozmosCard is a solid surface of its own, as SwiftUI's Card is.** It provides `LocalKozmosSurfaceStyle`
  `Solid` and clears `LocalKozmosGuidanceForeground` for what it holds, so in a glass panel, or a themed guidance
  card, its muted text and a live status keep the card's own colours (Foreground/400 and the emotion Text
  roles), not the glass's, on the card's solid fill. SwiftUI's Card and React's `.kozmos-card` did already.

## 0.18.0 — repository snapshot

- **RouteProgressRail's route form draws the next waypoint and the visitor walking (decision 237).** With
  `activeLeg`, only the next waypoint carries its symbol (the host's `activeWaypointId` while it is still
  ahead, else the first ahead); the rest ahead are 6dp dots, a passed waypoint is no longer drawn, and
  nothing is drawn at 0 or 1, where the bar ends in its plain 10dp dots. Every valid label is still in the
  content description. The bar is 4dp tall (was 6dp), centred in the 48dp, and the axis is inset 14dp (was
  12dp). The location dot is now a 28dp disc in the themed primary button's colours with a 2dp ring of
  background/0, drawn over every waypoint. `traveller` is new, `KozmosRouteTraveller.Walking` (default) or
  `Wheelchair`: the walking figure steps through its 8-frame walk cycle (110 ms a frame) while the position
  moves and for 1.2 s after, and otherwise, with the system's animations off, on a static rail or with
  `KozmosProgressMotion.None`, rests on frame 3; the wheelchair is still. The figure is mirrored right to
  left. The route form no longer measures through `BoxWithConstraints`, so a parent asking its intrinsic
  size gets one; the step-disc form is unchanged. `KozmosRouteProgressRailGeometry.visibleRouteWaypoints`
  stays but the route form no longer draws from it.
- **RouteProgressRail's route form: passed waypoints stay gone, and a pause stops the walk.** With no
  position (no `progress`, a static rail, or `progress` outside the leg) and a valid `activeLeg`, a waypoint at
  or before the leg's start counts as passed and is drawn neither as the next symbol nor as a point; with a
  known position the rule is unchanged, and every label is still in the content description. The walk cycle
  turns only while the position moves and `motion` is `KozmosProgressMotion.Directional`:
  `KozmosProgressMotion.None`, the default, stills the walker as it stills the flow. A change that is not a
  move (pausing, going static) now stops the walk, and it walks again only on the next move; before, resuming
  within 1.2 s walked with no move. The marker recomposes when the walk's frame changes, about nine times a
  second, not on every display frame. `KozmosRouteProgressRailGeometry.visibleRouteWaypoints` is deprecated:
  nothing draws from it since decision 237. `railWaypoints` takes an optional `passedThrough`.
- **MapStatusPill takes route notices (GAP-338, decision 233).** `KozmosMapStatusPillTone.Info` is new: a
  `when` over the tones that has no `else` must add it. Every pill's words are 12sp on 15sp beside a 20dp
  mark (were 13 on 16 and 24). The words run to three lines, the last ending in "…", and TalkBack hears all
  of them. `MapStatusPillMaxCharacters` is 60; a debuggable app logs once past it. `Warning`, Turn Back,
  draws `turn-back`, never mirrored.
- **AdaptiveMapShell keeps the status between the bottom corners.** With no 128-wide middle slot it is
  drawn at alpha 0, takes no room and stays in the semantics, where it used to rise above them.
- **ManoeuvreCard sizes itself by its own width (decision 235).** From 343dp wide, a 375dp phone's card,
  the instruction is 24sp medium on a 30sp line, the detail 17sp on 22sp and the arrow 40dp in a 40dp box;
  below 343dp the card keeps the sizes it had, title large semibold, body medium and the 24dp arrow in a 32dp
  box. The card reads its own width as it is laid out, so a split screen or a narrow column gets the compact
  card. On a phone it starts from the screen's width, so it is large from its first frame, and its own width
  corrects that guess in a narrower place. No API changes.
- **DynamicIsland at Apple's Live Activity sizes (decision 240; GAP-343, GAP-344, GAP-346).** Compact is a 240 × 36.67dp capsule (was 44dp tall), its leading glyph (36.67 − 16) / 2 from the round end; minimal is 36.67dp tall and 36.67 to 45dp wide by its content (was a 56dp circle); expanded is the window less 11dp at each side, at most 408dp (371 in a 393 window), 84 to 160dp tall by its content, clipped beyond (was at most 360 wide, always 160 tall). `KozmosDynamicIsland` takes ActivityKit's four regions, `expandedLeading`, `expandedTrailing`, `expandedCenter` and `expandedBottom`, each optional (leading and trailing at the ends of a top row, center under them, bottom across); with none, the free-form expanded content is drawn as before. The size moves by `animateContentSize`, on the system's animator duration scale. `KozmosDynamicIslandSizeTest`. Added to this snapshot on 10 Dec: #677 changed the source without an entry.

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

- **Code Connect for the GAP-206 sets:** Figma's new sets for the map and route parts now show Compose in Dev Mode. `KozmosMapStatusPill` maps `Tone` to `tone`, `Status Text` to the words and `Show Mark` off to `icon = null`; `KozmosMapAttribution` its `Appearance`, both credits and `Show Brand`; `KozmosMapInfoPanel` its `Content` (Default, ExpandedFAQ with `expandedFAQ`, Minimal a title alone), `Title Text` and `Introduction Text`; `KozmosPOIResultGroup` its `State` (`defaultExpanded`) and `Hide Text`; `KozmosRouteLocationField` each `State` (Search, Loading, Empty and Error as `status` with no place, Resolved as the place with its label and description); `KozmosRouteSetupPanel` its `State` (`ready`, `pending`), `Presentation`, title and description, holding two fields; `KozmosArrivalPanel` its `State`, `Presentation`, words, metrics and image; `KozmosClientAppBanner` its words and `Show Dismiss`; and Surface's `Variant` maps to `Modifier.kozmosSurface(style =)`, as Compose's Surface is a modifier. Not mapped, as a snippet cannot name them: the brand marks (`Show Brand` on MapInfoPanel), the nested buttons' labels, `Show More Text` (a function of the count) and ClientAppBanner's `Layout`, which is how the width falls.
- **Code Connect for 0.17.0's Figma properties, after the owner's Update:** Chip's `Emotion` maps to `emotion`, EmptyState's `Tone` to `tone`, Tooltip's `Tone` to `tone`, Avatar's `Size` to `size`, Select's `Variant` to `KozmosSelectTrigger(variant =)`, PageHeader's `Show Title Addon` and `Addon Text` to `titleAddon = { KozmosTag(text, emotion = KozmosEmotion.Alert) }`, Table's `Selectable` to `KozmosTableSelectAllCell` and each `KozmosTableRow(selected, onSelectedChange, selectLabel)`, Tree's `Mixed` and `RowFill` to `TreeItem(mixed =, rowFill =)`, Radio's and SegmentedControl's `Mixed Text` to `mixedLabel`, the pickers' and MultiSelect's `Reset Mixed`, `Mixed Text` and `Reset Mixed Text`, Combobox's, Listbox's and MultiSelect's `Show Media` and `Show Trailing` to each option's `media` and `trailing`, Dialog's `Content=Media` (`KozmosDialogMedia(bleed = true)`) and `Content=Full` (`KozmosDialogSize.Full`), FileUpload's `Content=Button` (`KozmosFileUploadVariant.Button`), Input's `Action=Edit` (`KozmosInputAction.Edit`), and SplitButton's menu to the items its open menu draws. New connects for `KozmosChipInput`, `KozmosSpriteIcon`, `KozmosCodeBlock` and `KozmosDescriptionList`. Not mapped, as Compose has no API for them: Table's `Sortable` and `Numeric Column`, and SplitButton's `Menu Open`.
- **What a travel time includes (GAP-047, decision 209):** `KozmosTravelEstimatePresentation` takes `breakdown`, a list of `KozmosTravelEstimatePartPresentation` (`kind`: `KozmosTravelEstimatePartKind` `Walking`, `SecurityQueue`, `LiftWait` or `Other`; `durationSeconds`; `label`, already localized with the time in it), last with a default of an empty list, so every call compiles; `breakdownLabel` joins the parts' labels by " · ", leaving out empty ones, as React's cards do. `KozmosPOIResultCard` draws the line under the travel time, in `bodySmall` in foreground/400, end-aligned and wrapping within 128dp, and TalkBack hears it in the row's words after the time; `KozmosPOIDetailPanel` draws it under its action strip when Navigate carries the estimate, in the card's muted colour and left out of semantics, and Go's state says it after the estimate ("12 min, 400 m, Includes security (about 8 min)"). Without a breakdown both draw and say what they did before, so no golden changes. `KozmosTravelEstimateBreakdownTest`; `AfterSecurityResult` compiles the docs tab.
- **`KozmosBadge` is on Chip's scale (decision 93, GAP-147):** `BadgeSize.Sm` 28, `Default` 32 and `Lg` 36dp tall, an `Icon` Badge 32 square, where every size was 44. A status, not a control. Breaking for a layout that counted on 44. `KozmosBadgeScaleTest`.
- **`KozmosSpriteIcon`, new (decisions 86 and 219, GAP-150):** one cell of a published MapLibre sprite atlas drawn as published, the type's full-colour bubble, glyph and marker dot, never tinted. `KozmosSpriteIcon(sprite, name, modifier, size, label)`: `sprite` is the atlas's version-pinned base URL (Kozmos names no version), `name` the cell, `size` `KozmosSpriteIconSize.S16`, `S20` or `S24` (the default), the cell scaled into it with its aspect ratio kept. It reads `@2x.json` and `@2x.png` at 2x density, each atlas once per URL and scale; while it loads, or where the cell is missing, the box stays empty at its size. No TalkBack node unless `label` names it, then an image. The app needs the INTERNET permission for a remote atlas. `KozmosSprite` holds the suffix, index, fit and crop apart from any view. `KozmosSpriteIconTest`; `DeskType` compiles the docs tab.
- **`KozmosChipInput`, new (decision 216, GAP-222):** a field that takes free text and holds each entry as a removable `KozmosChip` inside it, beside `KozmosMultiSelect`, which picks only from its options. `KozmosChipInput(values, onValuesChange, modifier, label, placeholder, enabled, readOnly, status, error, helperText, errorMessage, removeLabel, addedLabel, removedLabel, duplicateLabel)`. The keyboard's Done, Enter or a comma adds the trimmed text; pasted text with commas or line breaks adds each part; Backspace in the empty field removes the last entry where the keyboard sends it; an entry typed again is not added and its text stays. Each chip's remove is named by `removeLabel` ("Remove {entry}"), the field is named by its label for TalkBack, and each change is said in a polite live region in the product's words. `KozmosChipInputEdit` holds the edits apart from any view. Code Connect maps its Figma set: Label, Placeholder, Helper and Error Text, State and Content. `KozmosChipInputEditTest`, `KozmosChipInputTest`, `KozmosChipInputLiveTest`; `PlaceKeywords` compiles the docs tab.
- **`KozmosChipInput` sends React's analytics events (GAP-234's follow-up):** `entry_added` for each entry an edit adds (a comma, a pasted list, Enter or the keyboard's Done), never for an entry already in the field, and `entry_removed` for each entry removed, by Backspace in the empty field or by a chip's remove, each with the entry as `value` and `ChipInput` as the component, to `LocalKozmosAnalytics`. A read-only or disabled field sends nothing, as it changes nothing. `docs/analytics-events.json` marks both sent on Compose. `KozmosChipInputAnalyticsTest` (semantics only, no snapshot).
- **Wave C1, fields, options and uploads (0.17.0):**
  - **`KozmosFileUpload` takes `maxSize`, `maxFiles` and `multiple` (GAP-280, decision 88):** a file over `maxSize` (bytes, `Long`), or a pick past `maxFiles`, is turned away and the files held stay; the refusal is drawn under the part in danger/600, in `tooLargeLabel` (the file's name and the limit as React writes it, "2.0 MB") or `tooManyFilesLabel` (the count), React's English by default (`kozmosFileUploadTooLarge`, `kozmosFileUploadTooManyFiles`). Sizes come from the provider (`OpenableColumns.SIZE`) off the main thread, before the pick is held. The picker is `GetMultipleContents` when `multiple` is true, or when `maxFiles` is over 1 and `multiple` is unset; each file held is listed with its own remove button, and `onFilesChange` is told the files held after each pick or removal. The new parameters come before `onFileSelected`, so a trailing lambda is unchanged, and a part with none draws as it did. Tests: `KozmosFileUploadLimitsTest`; DocSnippet `FloorPlans`.
  - **An option's media and trailing words (decision 215, GAP-282, GAP-260):** `KozmosListboxOption(media = KozmosOptionMedia(imageUrl, initials), trailing =)`, drawn by `KozmosListbox`, and so by `KozmosCombobox` and `KozmosMultiSelect`: the `Sm` `KozmosAvatar`, 24, before the label (its initials by default the label's first letters), cleared from TalkBack, and the trailing words muted before the check, said after the label. Rows without them are drawn as before. Tests: `KozmosListboxOptionSlotsTest`, `KozmosListboxOptionSlotsSemanticsTest`; DocSnippet `ClientList`.
  - **`KozmosAvatar(size =)` (decision 221):** `KozmosAvatarSize.Default`, 40, or `KozmosAvatarSize.Sm`, 24 with its initials small, after `modifier` with a default, so every call is unchanged. An option's media is the `Sm` Avatar, so a row with a logo keeps the list's row height (`KozmosListboxOptionSlotsSemanticsTest.aRowWithMediaIsAsTallAsOneWithout`). DocSnippet `ClientMark`.
  - **`KozmosListbox(activeValue =)` (GAP-260):** the option a product has made active, drawn with the hover fill as React's active row; a chosen row keeps its own fill. Tests: `KozmosListboxOptionSlotsTest`.
  - **Read only and errors on the field (GAP-235, GAP-236):** `KozmosInput`, `KozmosNumberInput`, `KozmosPasswordInput`, `KozmosCombobox`, `KozmosMultiSelect` and `KozmosOTPInput` put "Read only" in the field's state description (`readOnlyLabel`, last, for a product's own words; Compose 1.6 has no `isEditable`), after a mixed field's label or OTPInput's digit count, and set `error(message)` on the field while it is in error. Test: `KozmosFieldStateSemanticsTest`.
- **`KozmosPOIDetailPanel` takes the product's own content (GAP-131):** `content: (@Composable ColumnScope.() -> Unit)?`, last, drawn last in the body, inside its padding and its scroll: a place's QR code. Null by default; the card draws as it did. `KozmosPOIDetailPanelContentSlotTest`.
- **`KozmosCheckbox` has a mixed state (decision 188):** `KozmosCheckbox(state: ToggleableState, onCheckedChange, …)`, a new overload beside the `checked: Boolean` one, which is unchanged. `ToggleableState.Indeterminate` is React's `checked="indeterminate"`: drawn with Material's `TriStateCheckbox` on the same theme fill as checked, disabled and in error too, with the one mixed dash Switch and ToggleButton draw (`KozmosMixedDash`, React's `Minus` at 16) in place of Material's, and heard by TalkBack as a checkbox that is partly checked. A click on a mixed checkbox calls `onCheckedChange(true)` and `checkbox_toggled` reports `checked: "true"`, as React's does; checked, a click calls it with `false`. Code Connect maps Figma's `Checked=Indeterminate` to `ToggleableState.Indeterminate`. `KozmosCheckboxMixedSemanticsTest` and `KozmosCheckboxMixedPixelsTest`; `FloorFilter` compiles the docs tab.
- **`KozmosSwitch` and `KozmosToggleButton` have a mixed state (decisions 188 to 190):** `mixed`, `onResetMixed` and `resetMixedLabel` ("Reset to multiple values") on both, and `mixedLabel` ("Multiple values") on the switch, the last parameters, so every call that compiled still compiles and draws as it did. A mixed switch is its track filled with the theme fill as when on, no thumb, and Checkbox's dash (React's `Minus` at 16) in the thumb's colour in its middle; TalkBack is given Compose's mixed state, `ToggleableState.Indeterminate`, with `mixedLabel` as the state it says, never "partially checked". A mixed toggle is a dashed edge in the theme fill (3 and 3) on background/100 under foreground/0, with the dash before its label, and Indeterminate, which TalkBack says as "Partially checked". A click turns either on: `onCheckedChange` gets `true`, and the product clears `mixed`. `onResetMixed` draws the reset under the control once it is no longer mixed (never while a switch is disabled); pressed, focus goes back to the control. Code Connect maps Figma's `Checked=Mixed` (Switch) and `State=Mixed` (ToggleButton).
- **MultiSelect, TimePicker, DatePicker and DateRangePicker can stand for several values at once (GAP-255, decision 188):** `KozmosMultiSelect`, `KozmosTimePicker`, `KozmosDatePicker` and `KozmosDateRangePicker` take GAP-153's `mixed`, `mixedLabel` ("Multiple values"), `onResetMixed` and `resetMixedLabel` ("Reset to multiple values"), with React's names, after their other parameters. Mixed, the field shows none of its own value and the mixed label in the placeholder's colour, and TalkBack hears it once, as the field's state (the drawn words are not said again). A mixed MultiSelect draws no chips, checks no option in its list and offers no clear; a choice reports that option alone. A mixed date or range picker's Material dialog opens with no date chosen; a mixed time picker's starts where it does for no time. A mixed DateRangePicker shows the label on both ends and offers one reset, under the range. The product clears `mixed` in its change callback, so the field keeps its mixed state until it is edited. `onResetMixed` draws "Reset to multiple values" under the field once it is not mixed, a button to TalkBack, never while it is disabled or read-only; pressed, focus goes back to the field (a range's start field). Code Connect maps each set's `State=Mixed` to `mixed`, `Reset Mixed` to `onResetMixed`, `Mixed Text` to `mixedLabel` and `Reset Mixed Text` to `resetMixedLabel`. `KozmosMixedPickerTest`.
- **`KozmosRadioGroup` and `KozmosSegmentedControl` take a mixed state (decisions 188 and 191):** `mixed`, `mixedLabel` ("Multiple values"), `onResetMixed` and `resetMixedLabel` ("Reset to multiple values"), React's names, with defaults, so every call that compiled still compiles and draws as it did. Mixed, no option is selected, whatever `selectedValue` or `selectedIndex` holds, and the mixed label is drawn under the options in a field's helper type and read after them: a radio has no mixed state for TalkBack to say. A choice calls back and the product clears `mixed`; once it is no longer mixed, `onResetMixed` offers the reset under the options, never while disabled (`KozmosRadioGroup` takes `enabled` for it), and focus goes back to the chosen option. `KozmosSegmentedControl`'s options are now radios in a selectable group, selected when chosen; they were plain clickables. Code Connect maps Radio's `Checked=Mixed` and SegmentedControl's `State=Mixed` to `mixed`, and `Mixed Text` to `mixedLabel`. `KozmosMixedGroupTest`, and the compiled docs snippets `AccessAcrossSelection` and `MondayAcrossSelection`.
- **`KozmosSegmentedControl`'s options shrink to their words in a narrow space (GAP-267, decision 201):** each keeps 97, 117 or 137dp by `size` when there is room, or its words if wider, and short of room gives up its spare width down to its words, never past them, by the rule React's flexbox lays them out by (`kozmosSegmentWidths`); when the words alone are wider the track scrolls, as React's does. Three small options fit a 296dp column at 95, 95 and 98; at 97 each, "Always open" was ellipsised, and German words were cut short. `KozmosSegmentedShrinkTest`, `KozmosSegmentWidthsTest`.
- **`KozmosTree(rowFill =)` and `TreeItem(rowFill =)`, and the selected row's default fill is React's pill (decision 196, GAP-217):** `KozmosTreeRowFill.Inset`, the default, draws a selected row's fill (`semanticsHoverFill`) on the control radius, 16dp, across the tree's own width and inside any `bleed`, as React's `rounded-control` row does. Until now Compose drew it square, reaching the bleed: that drift is gone, and the default looks changed for a selected row. `KozmosTreeRowFill.Band` draws the old square fill across the row and its `bleed`, with or without `divided`, for a list of records such as the Dashboard's Map Content tree. Both appended last, so every call that compiled still does. `KozmosTreeRowFillTest`.
- **A checkable tree's parent can be mixed (decision 211, GAP-279):** under `KozmosTreeCheckRule.Independent`, a parent whose enabled rows below it (open or not, past any section) are some but not all checked draws Checkbox's mixed box, the dash on the theme fill, and TalkBack hears it as a checkbox in `ToggleableState.Indeterminate`, "Partially checked". Checking a mixed parent checks it and every enabled row below it; unchecking a checked parent unchecks them; an unchecked parent that is not mixed checks only itself, as before. `Exclusive`, the default, is unchanged and never mixed. A composed `TreeItem` takes a trailing `mixed: Boolean = false`. `KozmosTreeMixedTest`; `MixedSites` compiles the docs tab.
- **`KozmosTableRow(highlight = KozmosTableRowHighlight.New)` marks a row just added (GAP-276):** the row is drawn on the informative surface (`semanticsEmotionInformativeSurface`), held three deliberate durations (460 ms each) and faded over a fourth on the standard curve; with the system's animations off it shows and clears at the same mark with no fade. `highlight` follows `modifier`, so `KozmosTableRow(Modifier) { }` still compiles, and a row without it is drawn as before. `KozmosTableRowHighlightTest`; `NewAccessRow` compiles the docs tab.
- **`KozmosListbox(embedded = true)` (GAP-271):** for a list inside a Dialog, Popover or Card, it draws no box of its own: no surface, edge, radius or inset; its rows are unchanged. Appended last, so every call that compiled still does. `KozmosListboxEmbeddedTest`; `SwitchClientList` compiles the docs tab.
- **`KozmosDescriptionList`, a read-only record (decision 199, GAP-221):** `KozmosDescriptionList(modifier, layout, content)`, its items `KozmosDescriptionListItem` with a text `value`, a yes/no `checked` (said as `yesLabel` / `noLabel`, "Yes" and "No"), or any `value` content such as tags, each with an optional trailing `action` such as a Copy `KozmosIconButton`. Each value sits under its label, 12sp foreground 400 over 14sp foreground 100, with no field chrome; `KozmosDescriptionListLayout.Stack` puts the items one under another, `Row` side by side, wrapping. TalkBack hears each item as its label and value in one node; the action is its own. Code Connect maps its Figma set: Layout, each item's label and value, and Action. `KozmosDescriptionListTest`; `UnitDetails` compiles the docs tab.
- **`KozmosFileUpload` takes a button form (GAP-274, decision 88):** `variant: KozmosFileUploadVariant = Dropzone`, before `onFileSelected`, so a trailing lambda is still the pick. `Button` draws, in place of the drop area, the outline `KozmosButton` with the upload icon and the browse words, "Choose file" unless the product passes its own ("Add logo"); it opens the same picker for the same files (images only with `preview = Image`), and the chosen file, or the image preview, takes its place as on the drop area. `browseLabel` is now `String?`, null meaning each form's own default ("Tap to upload file" on the drop area, as before). Tests: `KozmosFileUploadButtonTest`; snippet `ClientLogoButton`.
- **`KozmosSelectTrigger` takes a ghost variant (decision 151, CLOUD-UI-009):** `variant: KozmosSelectTriggerVariant = Default`, last. `Ghost` draws no edge and no fill at rest, as wide as its value and chevron, the hover fill (`semanticsHoverFill`) under a pointer, the theme/600 edge focused and the danger edge in error: the map's level control. `Default` is the field it was. Tests: `KozmosSelectTriggerGhostTest`; snippet `LevelControl`.
- **`KozmosEmptyState` takes a `tone` (decision 194, GAP-213):** `tone: KozmosEmotion?`, last and `null` by default, so every call that compiled still compiles and draws as it did. Set, the empty state is a card of its own: the emotion's surface, edged 1dp in the emotion's text colour, at the container radius (`semanticsRadiusContainer`, React's `rounded-container`), its padding unchanged. The title, description, list and progress words are the emotion's onSurface, 4.5:1 or better on the surface in both themes; the icon's circle is the page (background/0) and the icon the emotion's text colour. The progress bar and the action are unchanged. `KozmosEmptyStateToneTest`; `NoMapContentCard` compiles the docs tab.
- **`KozmosChip` takes Tag's six emotions (decision 200, GAP-170):** `KozmosChip(text, emotion: KozmosEmotion?, modifier, …, removeLabel = "Remove $text", onClick)`, a new overload with `emotion` second, so the other overloads' positional arguments and trailing `onClick` keep their meaning; `emotion = null` draws the variant. Set, the emotion decides the colour whatever the variant, selected and removable included: at rest the emotion's surface under its onSurface, edged in its text colour; selected filled with its text colour under the page's background (background/0). The variants read as emotions this way, each keeping its own drawing: `Neutral` is `KozmosEmotion.Neutral`, `Brand` is `Themed` and `Destructive` is `Danger`. `KozmosChipEmotionPixelsTest` (both themes, each pair at least 4.5:1); `FieldStatusChips` compiles the docs tab.
- **`KozmosPageHeader` takes a `titleAddon` (decision 210, owner, 17 Nov):** `KozmosPageHeader(title, titleAddon: (@Composable () -> Unit)?, modifier, …, actions)`, a new overload with `titleAddon` second, so the first overload's positional arguments and trailing `actions` keep their meaning. The addon, such as a status `KozmosTag`, sits on the title's line 8 after the title and before the info button, centred on the line as the info button is, and wraps under the title, 8 below and at its start, where the line has no room for it. It is outside the heading: TalkBack hears the title alone as the heading, then the addon. Without it the header is laid out as before. `KozmosPageHeaderTitleAddonTest`; `MapContentHeader` compiles the docs tab.
- **`KozmosDialog` takes media above its title, and a full size (decisions 195 and 202, GAP-214 and GAP-259):** `media = KozmosDialogMedia(label, bleed) { … }` sets an illustration or a photo above the title, 16 over it, inside the 24 of padding or, with `bleed = true`, out to the dialog's edges and top corners, which the Surface's shape clips; the close then keeps the dialog's top corner, 24 in, over the media on a surface of its own. Unnamed media is hidden from TalkBack; `label` names it as one image. `size = KozmosDialogSize.Full` (on every overload, after the existing parameters, so every call that compiled still compiles) is the window less 16 on each side, the body taking what the header leaves; `Default` keeps 512 at most. `KozmosDialogFullAndMediaTest`; `AnalyticsInvite` and `ImagePreview` compile the docs tabs.
- **The display size (decision 203, GAP-272):** `KozmosTextStyle.Display` and `KozmosHeading(size = KozmosHeadingSize.Display)` draw the one display size, `KozmosTypography.display`: 48sp bold on 54sp lines with no added tracking, from the display type tokens (`KozmosDimensions.semanticsTypographyDisplaySize`, `…DisplayLineheight`, `…DisplayLetterspacing`). The heading keeps its level. `KozmosDisplaySizeTest`; `SignInHero` and `VisitorCount` compile the docs tabs.
- **`KozmosTooltip` takes a `tone` (decision 192, GAP-210):** `KozmosTooltipTone` `Default`, as before, or `Inverse`, Pointr Cloud's dark info and guidance tooltip, as React's `TooltipContent` `tone="inverse"`: the bubble and its tip in `semanticsInverseSurface` (foreground/200, #2E3138 light and #D1CEC7 dark) and the words in `semanticsInverseOnsurface` (background/0, white and black), its 1dp edge in the surface's own colour, so it is the same size. After `visible`, so a trailing `content` lambda still compiles; unset, a tooltip draws exactly as before. `KozmosTooltipToneTest`; `ShiftToMultiSelect` compiles the docs tab.
- **`KozmosFloatingActionButton` and `KozmosSplitButton` take `enabled` (decision 197):** `enabled: Boolean = true`, last, so a call by position still compiles, as React's `disabled`. Disabled, a FloatingActionButton, and both halves of a SplitButton, take no press, are disabled to TalkBack and are drawn from the disabled pair, as a disabled Button is (below); the SplitButton's seam is unchanged.

- **`KozmosFileUpload` shows a chosen image (GAP-270):** `preview: KozmosFileUploadPreview` (`None`, as before, or `Image`), `changeLabel` ("Change") and `previewAlt`, after `removeLabel` and before the callbacks, so a trailing lambda is still `onFileSelected` and every call that compiled still compiles and draws as it did. With `Image` the picker is asked for `image/*`, and the chosen image is drawn with Coil as a 40dp round thumbnail, KozmosAvatar's size and shape, on the muted fill until it draws, beside its name, with an outline `KozmosButton` of `changeLabel`, which opens the picker again, and the remove button. TalkBack reads the thumbnail as an image named `previewAlt`, the file's name unless one is given, then the name, Change and `removeLabel`; removing it brings the drop area back. `KozmosFileUploadPreviewTest`.
- **A checkable tree, and the disclosure at a row's end (GAP-277):** `KozmosTree(checkable = true, checkRule, disclosurePosition)`, and `TreeItem(checked, onCheckedChange, disclosurePosition)`. A checkable tree draws Checkbox's box on each row; its checks are `selectedIds`. A tap, Space or Enter checks or clears a row; a parent opens from its chevron, Right and Left, or TalkBack's expand and collapse. `Exclusive`, the default, clears a row's ancestors and descendants as it is checked; `Independent` leaves them. Each row is a checkbox to TalkBack. `End` draws the chevron at the row's end. `KozmosTreeCheckableTest`.
- **A read-only star rating shows a score to the nearest half (decision 181):** `KozmosRating(rating: Float, modifier, max, valueLabel)`, a new overload, read-only and on the stars, rounds the score to the nearest half, the doubled value rounded half up (4.3 is 4.5, 4.2 is 4, 4.25 is 4.5; `kozmosRatingRoundedToHalf`), and draws the half as the filled star clipped to its start half over the empty star, the same icons, size and colours: the left half left to right, the right half right to left. TalkBack hears the rounded value, "Rated 4.5 out of 5 stars" (`kozmosRatingScoreLabel`), and a `valueLabel` you give is called with it. The `value` overload is unchanged: editing stays whole stars. Code Connect maps `State=Default` to the `value` overload and `State=Readonly` to the `rating` one, whose `Value` takes the halves. `KozmosRatingHalvesTest`, `KozmosRatingHalvesSemanticsTest` and `KozmosRatingHalvesPixelsTest` (both directions).
- **`crop-01` by name:** `KozmosIcon(name = "crop-01")` draws the Pointr Icon Library's crop outline, as the web's `<Icon name="crop-01" />` and Figma's curated icon do (the Compose half of the web's `@kozmos-ds/icons` addition).
- **A tab can carry an icon, and a Select option a count (decision 132):** the Compose halves of GAP-152 and GAP-164. Both are defaulted parameters after `modifier`, so every call that compiled still compiles and draws as it did.
  - **`KozmosTabsTrigger` `icon: (@Composable () -> Unit)?`** (GAP-152): the icon is 20dp, 4dp over the title, both centred, in the title's colour through `LocalContentColor` (foreground/0 selected, foreground/400 otherwise), and the track grows to hold the taller tab, decision 65's raised segment unchanged. In a `KozmosTabsList` every tab is as tall as its tallest (decision 3): beside a tab with an icon, a tab of words alone takes the same stacked height with its title centred down it, so the selected segment fills the track whichever tab is selected; a list with no icon keeps its 44dp tabs. The column is symmetric, so it reads the same right to left. The icon is decorative: TalkBack reads the tab, a `Role.Tab` with its selected state, by its title alone. `KozmosTabsIconTest`, and `KozmosTabsSegmentPixelsTest.theSelectedWordTabsSegmentFillsATrackAnIconTabMadeTallerInLightAndDark`.
  - **`KozmosSelectItem` `count: Int?`** (GAP-164): a neutral `KozmosCounter` at the row's end, outside the label. The count is written in the current locale's grouping (`NumberFormat.getIntegerInstance`), "1,234" in English and "1.234" in German, and TalkBack hears that same text: the row is one stop named "Cafés, 1,234", the label, a comma and a space, and the count (decision 5b). The counters form one column, each at its row's end; an option draws no mark of its selection, so a counter's end edge is the same on every row and does not move as the selection changes (decision 1). The count belongs to the open list: pass `KozmosSelectTrigger` the label alone, so the closed select never repeats it. Without a count an option is drawn and read as before. `KozmosSelectItemCountTest`.
  - Code Connect maps Tabs' `Content` as two variants: `Label`, the words alone, and `Icon Over Label`, where each trigger's `icon` is the instance in its `Tab 1 Icon` to `Tab 4 Icon`, so the snippet draws that icon in the slot. Select maps `Content` (`Closed`, `Open`), `Option 1 Text` to `Option 3 Text` and `Show Counts`. A text property reaches Kotlin as a string and the count is an `Int`, so `Show Counts` writes the set's own counts, 128, 96 and 32, and `Option N Count` is not carried to the snippet.
- **`toast()` and `KozmosToaster`, a Kozmos host with the web's queue (GAP-167, decision 145):** `toast(title, description, tone, live, duration, action, id, toaster, onDismiss)` shows a toast from anywhere, on any thread, and returns its id; `toast.dismiss(id)` closes it, and `toast.dismiss()` every one. One `KozmosToaster(modifier, id, duration, limit, closeLabel)` over the screen's content draws them at its bottom end, 16 from its edges and at most 420 wide, oldest first: `limit` (3) at once, the rest waiting their turn, as React's `<Toaster>` (#426). A call with an existing `id` replaces that toast where it is, drawn, timed and announced again; its `onDismiss` is kept and runs once, when the replacement closes, before the replacement's own. Each closes after `duration` (the Toaster's 5 seconds unless the toast gives its own; `Duration.INFINITE` keeps it), paused while the toasts are pressed, hovered or focused, and given the longer time Android asks for TalkBack's users, as Material's snackbars are; or on its close button (`closeLabel`, "Dismiss notification"), its action (`KozmosToastAction(label, onClick)`, which closes it as it runs), Escape while focus is in it, or a swipe toward the inline end past half its width. It slides out toward the inline end, and arrives and leaves without moving when the system's animations are off. Each toast is its own live region: assertive for a `Critical` toast, polite for every other tone, unless `live` (`KozmosToastLive`) says otherwise. Of two Toasters with one `id`, the first composed draws and the other stays empty; a toast names its Toaster with `toaster`. It is not Material's snackbar host: `KozmosToast(hostState)` still draws a `SnackbarHostState`'s snackbars as before. The web's `label`, `toastLabel`, `hotkey` and an action's `altText` have no Compose counterpart. `KozmosToasterTest`.
- **`KozmosToast` takes a `tone` (GAP-167):** `KozmosToastTone` `Neutral` (the default, no icon), `Success`, `Info`, `Warning` and `Critical`, on `KozmosToast(title, …, tone = …)` (last, so a call by position still compiles) and `KozmosToastContent(tone = …)`, as React's `tone`: a 16 icon at the start, 24 in and 16 before the words, in the tone's text colour (`semanticsEmotionSuccessText`, `…InformativeText`, `…AlertText`, `…DangerText`), on the toast's own background. Code Connect maps Figma's `Tone` to it, where it pinned `Tone=Neutral`. `KozmosToastToneInkTest`; `KozmosToastTonesPaparazziTest` draws the five in both themes. `ToastFromACall` compiles the docs tab.
- **A field can stand for several values at once (GAP-153, decision 132):** `KozmosInput`, `KozmosNumberInput`, `KozmosCombobox` (every overload) and `KozmosSelectTrigger` take `mixed`, `mixedLabel` ("Multiple values"), `onResetMixed` and `resetMixedLabel` ("Reset to multiple values"), with React's names, after their other parameters. Mixed, the field shows none of its own value and the mixed label as its placeholder, and TalkBack hears it once, as the field's state (the drawn placeholder is not said again; on Select, the trigger's words); a mixed Combobox checks no option, though a query may be typed, and its clear empties only that query. A mixed NumberInput's steppers are disabled. The product clears `mixed` in its change callback, so the field keeps its mixed state until it is edited. `onResetMixed` draws "Reset to multiple values" under the field once it is not mixed, a button to TalkBack, never while it is disabled or read-only; pressed, focus goes back to the field. `KozmosSelectTrigger`'s `modifier` is still the field's. A mixed NumberInput keeps text typed into it, a "-5" or "-0.5", until it loses focus, reporting only once the text is a number; with a `unit` the unit stays drawn and TalkBack hears "Multiple values, metres". `KozmosInput`'s copy action is disabled while mixed. `KozmosMixedValueTest`.
- **`KozmosEmptyState` takes `list` and `listLabel` (GAP-165, decision 132):** what to try, under the description, each item a bullet and its words in the muted foreground, in the 280 column from the start; TalkBack hears a list of so many items, each in its place, the bullets unsaid, named by `listLabel`. An empty list draws nothing. `KozmosEmptyStateListTest`.
- **`KozmosSearch` clears, with a button and Escape (GAP-161, decision 132):** `clearable`, `false` unless a product asks, so no Search grows a button it did not have; `clearLabel`, "Clear search" unless the product gives its own words; and `onClear`. While a clearable field holds text and can be edited, a Close icon at its end, 16 in a 48 button in foreground/400, as Combobox's clear is, and mirrored right to left, empties it through `onValueChange("")`, calls `onClear`, sends `search_cleared` (component `Search`, no properties: the query is never sent) through `LocalKozmosAnalytics`, and hands focus back to the field. Escape from a keyboard in a field holding text does the same, and the press is the field's, down and up, so a `KozmosDialog` around it stays open; in an empty field Escape is passed on, so the dialog closes on it as it did, and Back is never the field's, so a `KozmosBottomSheet` still closes on it (Material's sheet in Kozmos's BOM closes on Back, not Escape). The search also takes `enabled` and `readOnly`, `true` and `false` by default, and a disabled or read-only field shows no clear. All are additive and defaulted, after `modifier`, so no call changes. `KozmosSearchClearTest` and `KozmosSearchEscapeTest`.
- **`KozmosNumberInput` takes a unit (GAP-098, decision 132):** `unit`, "m", drawn inside the field after the value, before the increment stepper, in foreground/400, at the field's end and so on its left right to left; the value takes the rest of the field, so it never runs under the unit. It is never part of the value: `onValueChange` and the text are as they were. `unitLabel`, the unit's spoken name, "metres", `unit` unless the product gives its own words, is the field's state description, so TalkBack reads the value once, as the field's text, then the unit once, "15, metres"; the drawn unit is not heard again. Both are additive and defaulted. `KozmosNumberInputUnitTest` reads the merged field.
- **`KozmosSlider`'s value stays in view (GAP-163, decision 132):** `showValue`, `false` by default, draws the value at the slider's end, beside the track, at rest and while it moves, in body type with tabular figures in foreground/400 (500 disabled), on the left right to left. `formatValue: ((Float) -> String)?` writes it, "60%"; unset, it is the number, a whole number without ".0", as React shows it. The readout is for the eye: TalkBack hears the slider's own value, which `formatValue`, when given, words as its state description, so the value is said once. Without `showValue` the slider is laid out as before. `KozmosSliderReadoutTest` and `KozmosSliderReadoutPixelsTest`.
- **`KozmosDrawer` has an inline placement (GAP-198, decisions 134, 139 and 148):** `placement = KozmosDrawerPlacement.Inline` (`Fixed` by default) draws the drawer in its box with no scrim, as React's `placement="inline"` does: a panel beside the page, so a header above the box stays usable, the page keeps its touches, and nothing outside closes it. A left or right one floats 16 from every edge of the region, 420 wide or the region less 16 each side, as tall as its content up to the region less 16 above and below, and then scrolls, with the container's corners and its border all the way round; a top or bottom one stays at its edge, up to 360. It is a pane named by its title (`label` on the content-lambda overload) and a traversal group; through the title overload its close is the header's own, in its row. As the fixed drawer's are here, `Left` and `Right` are the start and end and mirror right to left; React's are physical. `KozmosDrawerInlineTest`.
- **`KozmosTree` and `TreeItem` take `divided` and `bleed` (GAP-201, decision 134):** a 1dp stroke in the border role under every row, outside its height, and an open parent row on background 50, as React's `divided` draws them; `bleed` takes both that far past the tree on each side, to the panel's edges, while the rows stay where they are. `KozmosTreeDividedTest`.
- **`KozmosInput` takes an `action` (GAP-154, decisions 134, 137, 164 and 165):** `KozmosInputAction.Copy(label, copiedLabel, onCopy)` copies the field's value to the clipboard, from a read-only field too, says "Copied" in a polite live region and shows a check for two seconds; `KozmosInputAction.Toggle(label, icon, pressed, onPressedChange)` is a toggle with its own name, on to TalkBack while pressed, drawn pressed as a pressed ToggleButton is: the theme fill 36 across inside the 44 button, 4 in from its edges, with the control radius less 4. Only `enabled = false` disables it. `KozmosInputActionTest`.
- **`KozmosAdaptiveMapShell` has a `status` slot and two top corners (GAP-123, SDK-UI-002, decisions 119 and 134):** `status` sits between the bottom corners, level with them, centred on the map, with the credits directly above it; with no middle slot it rises above the corners and the credits above it; with no room it is not drawn and stays in the semantics, so a `KozmosMapStatusPill`'s live region still announces. It never changes the collision insets, and it shortens only a side panel or a controls column it or the credits it raises reach. `controlsTopStart` and `controlsTopEnd` sit 16 under the top bar at the logical start and end, beside a side panel, wrap the end under the start when both do not fit, push `controls` 16 below them, and share one traversal group named `topControlsLabel` ("Map top corner controls"). They pad the camera's top only with `controlsPadCamera`, React's name; on Compose the `controls` column never pads the camera, whatever that says, as before (the side insets are the safe area and a side panel). With no room above the sheet they stay composed but are not placed. The new parameters come before `onPanelDetentChange`, so a trailing detent callback still compiles. `KozmosAdaptiveMapShellStatusTopCornersTest`.
- **`KozmosButton` takes `KozmosButtonVariant.Subtle`, `KozmosCardHeader` takes `tone` and `KozmosCardTitle` takes `size` (GAP-200, CLOUD-UI-001, GAP-035; decisions 132, 135 and 139), as React's do:** the subtle Button is a pale fill of its own token tier, `Components.Subtle Buttons`: theme 0 under theme 600 at rest, theme 100 under 700 hovered and focused and theme 200 under 800 pressed, its words stepping with its fill, drawn on Kozmos's fill surface with no ripple, as a filled Button is; with `emotion` it is that emotion's pale fill, and `KozmosButtonEmotion.Danger` is the destructive tone of Pointr Cloud's Delete Feature, danger 0 under the danger text. `KozmosCardHeader(tone = KozmosCardHeaderTone.Subtle)` draws Pointr Cloud's form panel header: a theme 0 strip as wide as the card, inside its corners, at least 52 tall and taller as its content needs, 12 above and below its words, with the card's padding below the tint. `KozmosCardTitle(size = …)` takes `KozmosCardTitleSize` `Lg` (`titleLarge`, the default), `Md` (`titleMedium`) and `Sm` (`titleSmall`), Material's own styles (the owner's ruling of 9 Nov); unset, a title in a subtle header is `Sm`. Every new parameter is defaulted, so no call changes. `KozmosSubtleFillPixelsTest` and `KozmosCardSubtleHeaderTest` read them in light and dark; `FormPanelHeader` compiles the docs tab. With `actions` (#514), the actions are centred on the line of the title's size, its Material style's line height, which the title gives as an alignment line, and in a subtle strip, `KozmosCardHeader(actions = { … }, tone = KozmosCardHeaderTone.Subtle)`, on the strip's 28 line, centred with the title, as React's; `KozmosCardHeaderActionsTest` reads both.
- **0.15.0's layout and control props reach Compose (decision 134):** the halves the web shipped in 0.15.0, with React's names, defaults and numbers. `navigationAlign` and `inset` are required parameters of new overloads, beside the old signatures, which are unchanged: every call that compiled still compiles and draws as it did, by position, by name or with a trailing lambda (`KozmosCallFormsTest` compiles each form). `counter` and its words follow `interactionSource`, and `actions` is a `KozmosCardHeader` overload.
  - **`KozmosNavbar` `navigationAlign`** (GAP-196): `KozmosNavbarNavigationAlign.Start`, `Center` (the default, as before) or `End`, where the navigation sits in the room between the leading slots (logo, context, primary action) and the trailing ones (actions, utilities, account). Start and end follow the layout direction. TalkBack's order is unchanged. `KozmosNavbarNavigationAlignTest`.
  - **`KozmosSidebar` `inset`** (GAP-199): `KozmosSidebarInset.Flush` (or `Default`), on the short and the slotted form, drops the 24 above the first slot and gives the sheet no window insets, where Material's drawer padded the top by the status bar, so a rail's first item sits flush under a fixed header that has already taken the status bar; the bottom keeps its 24, and with a header the 16 under it stays. By default the sheet keeps Material's insets, as before, so a sidebar at the top of the screen still clears the status bar. React also drops its navigation's own 16 there; Compose's navigation has none, and its items draw their focus border inside themselves. `KozmosSidebarInsetTest`.
  - **`KozmosIconButton` `counter`** (GAP-197): `counter: Int?`, `counterLabel: (Int) -> String` and `counterSeparator: String` (", " by default), after `interactionSource`, draw Counter's small brand pill over the icon's top-end corner: its bottom edge on the button's centre line and its start edge 2 past it, at 44 and 48, mirrored right to left, dimmed with a disabled button, and taking no tap. It is drawn over the button rather than composed, so Material's clip does not cut it and it is no node of its own. TalkBack hears it in the button's name, "Help, 3", in `counterLabel`'s words after `counterSeparator`, as React's name reads. `KozmosIconButtonCounterTest`.
  - **`KozmosCardHeader` `actions`** (GAP-169): `KozmosCardHeader(actions = { … }) { … }` puts what acts on the card at the header's end, 16 after the title and description, which keep the room before it, 8 apart, and centred on the title's line (`titleLarge`'s line height, which grows with the font scale), so a 44 icon button makes the header no taller. Right to left the actions are at the left. TalkBack reads them after the title. `KozmosCardHeaderActionsTest`.
  - Code Connect maps Navbar's `NavigationAlign`, Sidebar's `Inset` and IconButton's `Counter`, where it pinned the first two to their defaults. Card's `Header Actions` is not mapped: a slot has no Compose mapping, so a Card instance with actions shows its snippet without them.

- **`KozmosTree` has sections, a set of selected rows, meta below the name, a menu per row, and composes only the rows in view (GAP-151 and GAP-107, decision 132):** `TreeNode` takes `meta`, `count` and `section`; a section is a heading (TalkBack's `heading()`) in theme 600 with its count, over its items at its own depth, always open and never selected; `TreeSectionRow` draws one alone. `selectionMode = KozmosTreeSelectionMode.Multiple` with `selectedIds` and `onSelectedIdsChange`: Ctrl or Meta with a click adds or takes away a row, Shift with a click or with the arrow keys selects the range from the last row chosen, Ctrl+A selects every row, passing over headings; a single tree with no `onSelectedIdsChange` selects nothing, as before. Type-ahead moves focus by a row's name. `metaPlacement = KozmosTreeMetaPlacement.Below` draws a row's meta under its name. `contextMenu` and `onContextMenuSelect` open Kozmos's context menu on a row, by a right click, a long press, the Menu key or TalkBack's "Show menu". The tree is one `LazyColumn` over the rows drawn, keyed by id, with which rows are open held by the tree, so a tree of 13,031 composes only a screenful and a row scrolled away and back stays open; children no longer animate in. TalkBack reads each row's place ("3 of 9") from `CollectionInfo`. New parameters follow the old ones, so every call that compiled still compiles. `KozmosTreeSelectionTest`, `KozmosTreeRowsTest` and `KozmosTreeDocSnippetTest`; `TreeNode` takes `disabled` (last), which takes no press, selection or menu and is passed over by keys and ranges; the open rows survive a rotation; closing a parent lets go of the rows it hides, in one `onSelectedIdsChange`; `*`, PageUp and PageDown, and the same letter again cycling type-ahead; a long press on a row opens its menu; a section is read "POI, 3,257". `MapContentTree` compiles the docs tab.
- **`KozmosIcon` draws the venue set (GAP-105, decisions 119 and 121):** 15 names for a place's categories, amenities and services, `utensils`, `medical-cross`, `plane`, `clapperboard`, `graduation-hat-01`, `beaker-01`, `accessibility`, `credit-card-01`, `battery-charging-01`, `droplets-01`, `luggage-01`, `passport`, `ticket-01`, `package` and `scissors-01`, with the web's artwork rather than a Material near-miss, and 40 aliases a product already holds, a taxonomy type such as `food-beverage-space`, `boarding-gate`, `atm` or `entrance-exit` among them. A POI tag or chip with one of these as its `iconName` draws it, where it drew nothing.
  - The aliases are generated from the web's list by `scripts/generate-native-icons.mjs`, into `PointrIcons.generated.kt`, so Compose keeps no list of its own, and `pnpm icons:names:check` holds all three platforms to the same names.
  - `IconNamesTest.theVenueSetIsDrawnByNameAsTheWebDrawsIt` and `IconNamesTest.everyAliasTheWebRegistryAcceptsDrawsItsName`.
- **`KozmosOTPInput` reports a completed code to analytics, as React's does:** when the user's typing or paste fills the last empty cell, it sends `otp_code_completed` (component `OTPInput`, properties `length` to the cell count as a string, `"6"`, as Compose's event properties are) through `LocalKozmosAnalytics`, once. It is not sent again while the full code is edited, it is sent again once the code has been cleared and completed, and it is never sent for a code the host passes as `value` or one a shorter `length` makes full; a partial code the host passed is sent when the user completes it. It is sent from the text field's `onValueChange`, which the field calls only with what the user typed or pasted, never for a `value` the host passes. Each edit is compared with the code the field last passed on, reset when the host's `value` is drawn, so two edits before a recomposition, or a host that takes the code a frame or more later, still count one completion. Until now the field sent nothing. `KozmosOTPInputAnalyticsTest` types and clears through the field's SetText action, pastes through its PasteText action, and sets the code as the host, at once and late.
- **`KozmosOTPInput` says how many digits it takes, in the product's words:** `digitCountLabel: (Int) -> String`, "6 digits" by default ("1 digit" for one cell), is the field's state description, which TalkBack reads with it, as `countLabel` and `showMoreLabel` give other parts their counted words. It is additive and defaulted, so no call changes. React names each cell "Digit 1 of 6" and takes no words for it yet. `KozmosOTPInputFieldTest.theFieldSaysHowManyDigitsInTheProductsWords`.
- **`KozmosOTPInput`'s field is named, as SwiftUI's is:** TalkBack hears one field named by `label`, with the code as its text and `digitCountLabel` as its state; the drawn label is no longer heard again before it. Without a `label`, `fieldLabel: String`, "Verification code" unless the product gives its own words, names the field; a `label` wins. Until now the field had no name. `fieldLabel` is additive and defaulted, so no call changes. `KozmosOTPInputFieldTest.theFieldIsNamedByItsLabelWithTheCodeAndTheDigitCount` and `withoutALabelTheFieldIsNamedByItsFieldLabel`.
- **`KozmosInputAction.Edit(label, onEdit)`, an edit action (GAP-212, decision 224):** a pencil at the field's end that calls `onEdit`, as React's `{ kind: "edit" }`: for a read-only value whose editor is elsewhere, Map Personas' ID and Map Style. What editing means is the product's. Drawn as the copy is, `Icons.Default.Edit` at 16 in the field's muted foreground in its 44 end, a button TalkBack names "Edit" unless `label` gives the product's words; never a toggle; only a disabled field disables it, read only does not. `KozmosInputEditActionTest` (three tests) did not compile on the unfixed code, which had no `Edit`, and passes now.
- **`KozmosCodeBlock`, new (GAP-216, decision 225):** a read-only block of code, as React's `CodeBlock`: `KozmosCodeBlock(code, label, modifier, wrap, copyable, copyLabel, copiedLabel, onCopy)`, the code in `KozmosTypography.mono` at `bodyMedium` in foreground/0 on background/100, on the control radius, 12 inside, selectable. `wrap = true` (the default) breaks long lines; `false` keeps each whole and scrolls the block sideways. `maxHeight: Dp?` (null by default) caps the block so a long value never pushes the screen: past it the code scrolls down inside. With `copyable`, a 44 copy 4 in from the top end puts the code on the clipboard and says `copiedLabel` ("Copied") in a polite live region, with a check for two seconds; `copyLabel` ("Copy") is its name, and the code is kept clear of it. A group TalkBack walks together, named `label` as a pane, Compose's nearest to a named region. No syntax colouring. `KozmosCodeBlockTest` (seven tests) did not compile on the unfixed code and passes now.
- **A selectable table (decision 209, GAP-171):** `KozmosTableRow(selected:, onSelectedChange:, selectLabel:)` starts the row with a checkbox named `selectLabel`, and draws a selected row on the hover fill with no divider under it (decision 207); `RowScope.KozmosTableSelectAllCell(selectedCount, rowCount, onSelectAllChange, label, announcement)` is the header's checkbox, off, mixed (decision 188) or on as none, some or all rows are selected, with the count in a polite live region: "No rows selected", "1 row selected", "3 rows selected", or the app's own words. `kozmosTableSelectAllState` and `kozmosTableSelectionAnnouncement` hold the rules. The `KozmosTableRow(modifier, highlight, content)` call is unchanged. `KozmosTableSelectionTest`; `UserSelection` and `FloorCounts` compile the docs tabs.
- **`KozmosSplitButton`'s menu takes full items (decision 209, GAP-168):** `menuItems` is a list of `SplitContextMenuEntry`: `SplitContextMenuItem` takes an `icon`, drawn as the item's leading icon, and `enabled`, and `SplitContextMenuSeparator` draws a divider; `menuContent` draws after them and is given the function that closes the menu. `SplitContextMenuItem(label) { … }` and `SplitContextMenuItem(label = …, onClick = …)` still compile. `KozmosSplitButtonMenuItemsTest`; `PublishTargets` compiles the docs tab.

### Changed

- **Pointr's outlines regenerated from the icon library of 19 Nov (GAP-223):** `PointrIcons.generated.kt` and `NavigationGlyphs.generated.kt` carry Figma's new export of bookmark, eye, phone, stars-01, droplets-01, medical-cross, plane and navigation-pointer-01, most as one path where there were several. Each was rendered old against new: the outlines lie on their predecessors, and only a few antialiased pixels differ where strokes overlap. No icon is added or removed on Compose.
- **`KozmosColors.primitivesColorsWhite` and `KozmosThemeTokens.primitivesColorsWhite`, white in both themes (decision 223):** the themed Button's words (`@color/primitives_colors_white`) refer to it, not to a ramp step white in one theme only.
- **Button colour resources refer to their primitives (GAP-281):** in `res/values/colors.xml` and `res/values-night/colors.xml`, 198 light and 208 dark component colours that were hex copies of a primitive are now `@color/` references to it, so a ramp's change reaches every Button state drawn from it. Every colour resolves to what it did; the Compose sources gain only `primitivesColorsWhite`.
- **The glass edge reads a colour token (GAP-229, decision 208):** `KozmosSurfaceDefaults.border(KozmosSurfaceStyle.Glass)`, and so every glass part's edge (glass `KozmosButton` and `KozmosIconButton`, the guidance cards), is `KozmosThemeTokens.semanticsEffectGlassBorderColor` at `KozmosEffects.semanticsEffectGlass.borderOpacity`, where it was `Color.White` written in. The token is white (`0xFFFFFFFF`) in both themes, so nothing is drawn differently. `pnpm tokens:glass:check` holds the edge to the token.
- **The token resources' lengths are dimens (GAP-237, decision 206):** `res/values/colors.xml` and `values-night/colors.xml` write the layout spacing, sizing and radius primitives, `semantics_motion_slide_sm`/`_md` and `semantics_effect_glass_blur` as `<dimen>` in dp, and the type scale as `<dimen>`: font sizes, line heights and letter spacing in sp, paragraph spacing in dp, the `components_html_elements_headings_*` tokens with them. They were `<integer>`s and unitless `<string>`s, which an XML layout could not use as `@dimen/`. Breaking for an app reading them as `@integer/` or `@string/` (`R.integer`, `R.string`): read `@dimen/` (`R.dimen`) instead. Compose reads `KozmosDimensions` and is unchanged. `pnpm tokens:android:refs:check` fails on any length written as an `<integer>` or a unitless `<string>`.
- **A divided `KozmosTree` draws no stroke under a selected row (decision 207, GAP-250):** inset or band, as React's. The selected fill is the stroke's own colour in dark (background/200), so the stroke could not be seen there. The row keeps its 1dp, drawn in no colour, so no row moves when the selection does. `KozmosTreeDividedTest.noStrokeUnderASelectedInsetRow` and `noStrokeUnderASelectedBandRow`.

### Fixed

- **A loading `KozmosIconButton` keeps its name and its counter (GAP-253):** the name and count are the button's semantics, not the icon's, which the spinner replaced, so a loading button read as nameless. While loading, TalkBack says it is busy as its state description, `loadingLabel` ("Loading", a new last parameter a product that translates sets). Nothing drawn changes. `KozmosIconButtonLoadingSemanticsTest`.
- **A disabled Button is drawn from the disabled pair, not at half (decision 197, GAP-218):** at half, a white label on the theme fill read 2.24:1 on a white card. Disabled, `KozmosButton`, `KozmosIconButton`, `KozmosFloatingActionButton`, both halves of `KozmosSplitButton` and `KozmosMapControlButton` draw their label and icon in `semanticsDisabledForeground` (foreground/400, #5D626F light and #A29D90 dark), with no alpha anywhere, as React's do. A filled variant (default, destructive, secondary, subtle, or any emotion's fill), a ghost (with or without an emotion, and a ghost IconButton), a FloatingActionButton and a SplitButton are on `semanticsDisabledFill` (background/100, #E3E4E8 and #17191C), so a disabled ghost never reads as an enabled grey one; an outline, with or without an emotion, keeps its ground and draws its edge in the foreground too; a link stays on no fill; glass keeps its glass. A MapControlButton's surface is its fill, so disabled it is on the disabled fill, its words and mark in the foreground, on or off, tinted or filled. A disabled IconButton's counter is the pair inverted: a `semanticsDisabledForeground` pill under `semanticsDisabledFill` digits (4.80:1 light, 6.51:1 dark). Loading is busy, not unavailable: a loading Button, IconButton or MapControlButton keeps its variant's own fill, edge and label at full strength, its spinner in the label's colour, and takes no press; disabled and loading, it draws as disabled. Each stays disabled to presses and to TalkBack. Checkbox, Switch and Radio keep their own half look. `KozmosButtonDisabledPairPixelsTest` reads every case in light and dark; `KozmosThemeFillInteractionPixelsTest` and `KozmosThemeFillStatesPixelsTest` now read the pair, or a loading part's own fill, where they read the half look. Seven Paparazzi goldens draw a disabled or loading Button-family part and are re-recorded in the Linux container: Button's loading arc, the MapControlsGroup modes (light and dark), the cards on the solid surface and on glass, the edge roles, and the navigation summary with step actions.
- **A long chip keeps its remove:** `KozmosChip`'s words were measured first with the whole row, so a label wider than its room took all of it and left the remove 0dp wide: in a narrow `KozmosMultiSelect` a chosen chip had no remove to press. The words now take what the icon and the remove leave and end in an ellipsis there; the remove keeps its 24dp, in both directions. In a row that sets no width, one that scrolls sideways, a chip is as wide as its words, as before. A chip that fits is laid out as it was. `KozmosMultiSelectLongChipTest`.
- **A long press opens `KozmosContextMenuArea`'s menu over pressable content:** over a button, a row or anything clickable inside the area, a long press opened nothing, because the child's click took the press as it went down and the area read that as another handler's press. Only a press whose movement another handler takes (a scroller, a drag) is now not the menu's; a long press anywhere in the area opens it where it was pressed, its release clicks nothing, and a tap still clicks the child. `KozmosTree` no longer gives its rows a long click of their own for it: its rows open their menu through the area. `KozmosContextMenuAreaTest.aLongPressOverAClickableChildOpensTheMenuAndATapStillClicks` and `KozmosTreeSelectionTest.aFingersLongPressOnARowOpensThatRowsMenuWhereItWasPressed`.
- **An expanded sidebar is 256 wide (decision 157):** `KozmosSidebar`'s expanded variant was 280; it is 256, as React's `w-64` and SwiftUI draw it, and as Figma's token is. A rail stays 96. A product's screenshots of an expanded sidebar are 24 narrower. `KozmosSidebarInsetTest.anExpandedSidebarIs256`.
- **Alert and Drawer have the container's corners (decision 156):** `KozmosAlert` and `KozmosDrawer` drew the control's 16; they draw 20, `semanticsRadiusContainer`, as React's `rounded-container` and as `KozmosCard` does. A drawer still rounds only the two corners that face the page. `KozmosContainerCornerTest` reads the alert's corner off what it draws.

- **The library's resource lengths are dp, not device pixels:** `res/values/colors.xml` and `res/values-night/colors.xml` wrote nine lengths in `px`: the full radius, the four border widths, the grid gutter and margin, and the two touch sizes. Android reads `px` as device pixels, so `primitives_touch_min`, 44px, was about 15dp on a 3x phone. Each is now the same number in dp, as `KozmosDimensions` has its lengths; Kozmos's own parts never read these resources, so nothing Kozmos draws changes. `pnpm tokens:android:refs:check` now also fails on a `<dimen>` in `px`, and CI builds the playground app, which links the library's resources, where the library's own build does not.
- **An app built against the library links (its resources):** `res/values/colors.xml` and `res/values-night/colors.xml` named six semantic radii, `semantics_radius_none`, `_marker`, `_control`, `_container`, `_panel` and `_pill`, as references to `@dimen/primitives_layout_radius_*`, which are `<integer>`s, so no such dimen existed. The library's own build never links its resources and passed; every app built against it failed to link (`resource dimen/primitives_layout_radius_200 … not found`), as the Android playground did. Each is now its value in dp (0, 4, 16, 20, 24 and 9999), as `KozmosDimensions` has them. `pnpm tokens:android:refs:check` fails on any resource reference that names nothing, in CI.
- **`KozmosOTPInput` takes a digit in any script, as ASCII, and a paste replaces the code:** any Unicode decimal digit typed or pasted is the code's ASCII digit ("٣" and "३" are 3), and `onValueChange` always receives ASCII; a `value` with such digits is drawn as ASCII too. Until now an Arabic-Indic or Devanagari digit was passed on as typed. A paste replaces the code, whatever its length, a single digit included, as React's does; it was inserted at the cursor and the code cut to `length`, so a paste into a full code changed nothing. A paste with no digit changes nothing. The field knows a paste by the clipboard read just before its edit, through a `LocalClipboardManager` it provides around the text field, and only when that edit put the clipboard's text in: a paste that changed nothing, from an empty clipboard, no longer swallows the next keystroke. More than one character a keyboard inserts in one edit with no clipboard read, as Gboard's clipboard chip and SMS-code suggestion insert a code, also replaces the code, as SwiftUI's field takes it; it was put in at the cursor and cut to `length`, so "12" and an inserted "789012" made "127890" and reported it complete. Each edit is read exactly, against the text and selection the field's editor held (the field is now the `TextFieldValue` `BasicTextField`), so what went in over the selection is known wherever it went, and a host that keeps its `value` has each next edit read against that value, not against the text it turned down. Set text (TalkBack's, an accessibility service's) is the whole new text as digits, whatever the field held: "456712" set over "12" is "456712". A code the host sets puts the cursor after it, and an IME's composition and cursor are kept when the edit's text is the code. Read-only, the field is still read and not disabled, as before, and takes no edit. TalkBack is not told it is read-only: Compose 1.6's text field offers SetText either way, and the semantics that says so (`isEditable`) arrives with Compose 1.7. `digitsInAnyScriptArriveAsASCII`, `aHostsDigitsInAnyScriptAreDrawnAsASCII`, `aPasteReplacesTheCodeWhateverItsLength`, `aCodeTheKeyboardInsertsReplacesTheCode`, `aPasteThatChangesNothingLeavesTheNextKeystrokeTyped`, `aPasteOverTheSameDigitLeavesTheNextKeystrokeTyped`, `setTextIsTheWholeCodeWhateverTheFieldHeld`, `aCodeInsertedBeforeTheDigitsIsReadWhole`, `aHostThatKeepsItsValueHearsTheNextEditWhole`, `typingEditsAtTheCursor`, `anEditIsReadAgainstItsSelection`, `aCodeTheHostSetsPutsTheCursorAfterIt`, `anImesCompositionIsKeptAcrossEdits`, `aReadOnlyFieldIsReadNotDimmedAndTakesNoEdit` and `aDisabledFieldIsDimmed` in `KozmosOTPInputFieldTest`.

- **Content or a footer that is the card's first child pays the top (GAP-194):** `KozmosCardContent` and `KozmosCardFooter` pad their sides and bottom only, because a header above them has already paid the top. With no `KozmosCardHeader`, the content, or a footer alone, touched the card's top edge. `KozmosCard` now pays its padding above its first child when that child is content or a footer: 24dp, or 16dp with `KozmosCardPadding.Compact`, as React's card does since #421.
  - **A header-led card is drawn as before**, and so is a part that is not the card's first child: under a header, below other content, or inside a wrapper such as a `Column` around the card's parts. A card nested in another's content reads only its own children.
  - **How:** the card lays its children out itself, with a `Layout` of its own. Content and a footer mark themselves in parent data; the card reads its first child's and, if it is marked, places the column that far down. Below the top the children are measured and placed as the `Column` the card was, with the `ColumnScope` its content has always had (`weight`, `align`, `alignBy`): Column's measure policy and parent data are internal to foundation-layout, so the card records them itself and follows Column's arithmetic, intrinsic sizes included. `KozmosCardColumnTest` holds it to a Column in a Material card drawing the same children: given a height, with weights that fill and that don't, aligned to the centre, the end and a line, wrapping text, both directions, and in a row as tall as its tallest card. The top is the card's, above the part, so a background a caller puts on the part does not reach it; React's is the part's own `pt-*`.
  - **A caller's padding adds, as before:** a `Modifier.padding` passed to a part is applied outside it, at the top as at its sides and bottom. It does not replace the top the card now pays.
  - `KozmosCardColumnTest` measures where each part's content starts, in both paddings: a header-led card, content alone, content above a footer, a footer alone, parts in a wrapper, a composable before the part, a caller's padding, a nested card, and a header-less card of a given height with weighted content. On the unfixed code the header-less cases fail. The signatures are unchanged.
  - **Migration:** a header-less card that made its own room above the content, with a spacer or a top padding inside `KozmosCardContent` or `KozmosCardFooter`, or `Modifier.padding(top = …)` passed to the part, now gets that room twice: remove it. A spacer placed before the part, as the card's first child, keeps the part from being first: nothing changes until it is removed. A product's screenshots of a header-less card are 24dp taller (16dp compact).

- **A card's title is a heading (GAP-205):** `KozmosCardTitle` was plain text, so TalkBack's headings navigation passed every card by, where a screen reader on the web stops on React's `CardTitle`, an `h3`. It now says it is a heading (`semantics { heading() }`), so TalkBack says "heading" after it and a visitor can move from card to card by its title. Compose's heading has no level, and the signature is unchanged. `KozmosCardTitleHeadingTest` reads it off the semantics tree: on each title, at both paddings, and on nothing else in the card.

### Added

- **`KozmosAccordion` has a boxed form, and an item can be disabled or loading (decision 149):** `KozmosAccordion(variant = KozmosAccordionVariant.Boxed)` draws each section as a box of its own, 8 apart: a hairline while closed, theme 900 with its title in foreground 1000 and its label in theme 300 while open, and the content in the page's flow 8 under its header, at the control radius. A header is 44 tall at least, this platform's target, and grows with the text; React's is the density's control height, 40 compact and 44 touch, and the page this form comes from is compact. `KozmosAccordionTrigger` takes `label`, the small line over the title, and an `icon`, both the boxed form's. Both are new in a way the look is not: a trigger took every press until now. `KozmosAccordionItem(disabled = true)` takes no press on the item's trigger, in either form, and TalkBack reads it disabled; in the boxed form it is greyed with no chevron. An open item stays open and its content is left alone, as React's is. `KozmosAccordionTrigger(loading = true)` draws a spinner where the chevron is and disables the trigger while it is set, in either form, and as Compose has no busy state, TalkBack reads `loadingLabel`, "Loading" unless a product passes its own, as the trigger's state. The handler is guarded as well as the node: in Compose 1.6 a disabled node's semantics click still runs it. Existing calls compile and draw as they did, though `modifier` stays the trigger's fifth parameter and the new ones follow it. The boxed form is still when the system's animations are off. `KozmosAccordionBoxedTest` reads where the sections sit and what TalkBack is told, and `KozmosAccordionBoxedPixelsTest` what is drawn, in light and dark and right to left, with no golden. `BuildingSections` compiles the docs tab.
- **A link that leaves the app says so (GAP-202, decision 122):** `KozmosLink(text, onClick, modifier, external, externalLabel)`. With `external = true` it draws the new-tab icon after its last word: Pointr's `link-external-01`, the outline `@kozmos-ds/icons` exports as `LinkExternal01` and React draws at a link's end, generated into `KozmosPointrIcons.LinkExternal01` for the link alone (decision 121 keeps it out of `KozmosIcon`'s names). The icon is inline content the text's size (1em), in the link's theme/600, after a no-break space that joins it to the last word, so it stays on that word's line wherever the two fit a line together; right to left it is mirrored, to point to the link's end, as Material's AutoMirrored OpenInNew is. The click is labelled "open in your browser", or `externalLabel`, the product's own words, which TalkBack reads as "Double-tap to open in your browser"; on a phone a link that leaves the app opens the browser, not a tab. The icon has no name of its own, and stands in for a word joiner, so TalkBack reads the link's words alone. Where it goes is still `onClick`'s. Without `external` the link is drawn and read as before. `KozmosLinkExternalTest` reads what TalkBack is told and where the icon is laid out, and `KozmosLinkExternalPixelsTest` what it draws; neither compiles against the old signature, which had no `external`.

- **A circular Progress, for a count out of a total (decision 131, GAP-038):** `KozmosProgress` takes `shape = KozmosProgressShape.Circular`, `size` (`KozmosProgressSize`: `Sm` 48 and 4dp, `Md` 96 and 8, `Lg` 128 and 12, the layout spacing tokens), `tone` (a `KozmosEmotion`, `Themed` by default), `labelPlacement` (`KozmosProgressLabelPlacement`, `Center` or `End`) and a `label`: MAP-64's Level Manager's levels added. `shape` is `Linear` by default, the bar as it was, and a call compiles as before. The ring is drawn on a Canvas, inside its dial: the arc is the tone's emotion text colour (`Themed` is theme 600, the bar's fill) on background 100, 4.80:1 or more for every tone in light and 5.18:1 in dark, from 12 o'clock clockwise, the same right to left; a label at the end sits beside the dial in a Row, so on its left right to left. On either path the label is 12 on 16 in foreground 0, as React's is, unless its content says otherwise, with no Material `Surface` needed above it, and "75%" fits on one line in an `Sm` ring. A value over the total is a full ring, as it is on the web and in SwiftUI; one that is not a finite number is none done. With animations off a new value is drawn there at once; otherwise it sweeps over the standard duration. The ring is one node, its label's words merged into it wherever they are drawn, with its progress (`progressSemantics`); a `contentDescription` or `stateDescription` of yours replaces Kozmos's. `KozmosProgressRingTest` walks the drawn ring clockwise from 12 o'clock in both directions, measures its band, each tone's arc and the label beside it in both directions, reads the label's type, its ink in both themes on either path and "75%" in an `Sm` ring, reads its node and counts the frames a sweep takes; `KozmosProgressRingPaparazziTest` draws every size, the six tones and the Level Manager's ring with its label beside it, in both themes, its goldens recorded in the Linux container. A whole `Sm` ring with no label draws a check in its hole, `Icons.Default.Check` at 24 in the ring's tone, because "100%" is 31.8 wide at 12 in the 28.28 square that hole holds; a value over the total counts. It says 100%, as the ring's progress and, with no other name, its `contentDescription`, and a `contentDescription` of yours replaces that. A label of yours always wins, in the hole or beside the ring, and `Md` and `Lg` draw no check: `aSmallRingAtCompleteDrawsACheckInItsTone`, `theCheckDrawsOnlyAtASmallCompleteRingWithNoLabel` and `aSmallRingAtCompleteSays100Percent` read it from the pixels and the semantics.
- **`KozmosNavbar` `logoInset`** (GAP-208, decisions 147 and 150): sets `logo` in a column as wide as `KozmosSidebar`'s rail, from the bar's edge, so a Home tile sits over the rail and what follows starts past it. The column mirrors right to left. It takes no number: the rail's width is one constant, read by both parts. It follows `modifier`, so a call that passes `logo` by position names it now. Held by `KozmosNavbarLogoInsetTest`.

### Added and changed

- **Buildings and sites (GAP-175):** `KozmosBuildingPresentation(id, label, siteId, floors)` and `KozmosSitePresentation(id, label, buildings)`, data classes, are the building and the site the live map reports, as the web's `BuildingPresentation` and `SitePresentation` and SwiftUI's types of the same names. A building's `floors` are its levels top floor first (decision 38), each once: the order `KozmosFloorSelector` draws them, so a product hands `building.floors` to it as they are. `label` is already localized, as the venue titles it, and empty when it has none. `siteId` is the id of the site the building is in, which every building in a site's `buildings` carries. `defaultFloorId: String? = null`, last, is the level to start on, Pointr's default for the building, by its id in `floors`, when the venue's data marks one (decision 141); the docs' `startFloor(building, ground)` starts there, else on the ground level the product names. New types only: nothing existing changes. The FloorSelector page's Compose tab draws a building's floors (`BuildingFloors`, compiled in the test source set), and `KozmosBuildingPresentationTest` draws it and reads its floors top first.

### Added and changed

- **A product's own actions on a result and on the details card (GAP-028, GAP-130):** `KozmosPOIHostActionPresentation(id, label, iconName, disabled)` is an action the product names, as the web's `POIHostActionPresentation` and SwiftUI's type of the same name: its own `id`, handed back when it is pressed and never shown, its words in `label`, already localized, and an optional `iconName`, a Kozmos icon name, and `disabled`. `KozmosPOIResultPresentation.hostActions` and `KozmosPOIDetailsPresentation.hostActions` carry them. `KozmosPOIResultCard` draws a result's after its own actions, on the selected, available result, in the order given and in the same row; `KozmosPOIDetailPanel` draws the details' last in its action strip, after book and call. Each is an outlined button whose label is its accessible name and wraps, with the icon before the words (20dp on a result, 24dp on the card) hidden from TalkBack, and none for a name Kozmos does not draw. A press reaches the new `onHostAction(actionId, poiId)` and never selects; without it they are drawn disabled, and `disabled` keeps one inert. On `KozmosPOIResultCard`, `KozmosPOIResultList` and `KozmosPOIResultGroup` it is a parameter of the full overload, beside `presentationStyle` as `onOpen` is, and before `onAction`, which stays the trailing lambda; a new overload keeps 0.14.0's positional calls compiling and binding as they did. On `KozmosPOIDetailPanel`, `hostActionStates: Map<String, KozmosPOIActionState>`, by `id`, gives each the disabled, loading and message states a supplementary action has, and `onHostAction` is last. On a result a press sends `poi_result_action` with `action: "host"` and `hostActionId`, beside `poiId` and `resultIndex`, as the web and SwiftUI do; a disabled one sends nothing. Nothing changes for a product that passes no host actions. `KozmosPOIHostActionsTest` draws and presses them, and the POIResultCard and POIDetailPanel pages' Compose tabs are compiled in the test source set (`ResultWithReservation`, `DetailsWithHandOff`).

### Fixed

- **A disabled or loading action on the details card no longer runs under TalkBack:** `KozmosPOIDetailPanel`'s action strip drew a disabled or loading action as a disabled button, but its click action still ran when TalkBack or a test invoked it directly, so a place's own action, a supplementary one (book, call) or a host action marked disabled or loading in its state ran its callback anyway. The strip's buttons now ignore a press while disabled or loading, however it arrives; the look, the semantics TalkBack reads and the callbacks of enabled actions are unchanged. `KozmosPOIHostActionsTest.theDetailsCardHonoursItsHandlerStateAndMessage` invokes a disabled one's click: unfixed, it reached the callback (`expected:<[]> but was:<[feedback]>`).

## 0.13.0 — repository snapshot

Native source changes since the 0.6.0 repository snapshot below, at the commit tagged `@kozmos-ds/react@0.13.0`. This entry does not announce a native registry release. The web package has its own [changelog](../react/CHANGELOG.md).

### Fixed

- **Pagination, list rows and MultiSelect's buttons are 44dp targets:** Compose drew them at 36dp (a list row at 35). Pagination's and the list's are now the size React's touch density gives its own, and MultiSelect's clear and chevron the size of React's Combobox's; #392 makes SwiftUI's 44pt.
  - **Pagination:** a `KozmosPaginationLink` is a 44dp square, as React's link is Button's icon size (`h-icon-control w-icon-control`), and `KozmosPaginationPrevious` and `KozmosPaginationNext` are 44dp tall, as tall as the links (decision 82). All of each still takes a press. The digits, words and chevrons keep their sizes and colours; the active page's edge and tint keep theirs and now outline the 44dp square, as React's outline link does; `KozmosPaginationEllipsis`, which takes no press, keeps React's 36. Each link is 8dp wider, so Code Connect's Basic composition is 346.3dp where it was 322.3, and its Ellipsis composition 434.3 where it was 402.3.
  - **Pagination wraps, as React's row does:** `KozmosPagination` was a Row, which cannot wrap, so a composition wider than its line squeezed its last parts: with 44dp links, Basic's Next was 64dp of its 82.3 on a 360dp phone's 328dp line, and Ellipsis's Next 0, 9 and 27dp on 328, 361 and 379dp lines, its word broken over four lines (Ellipsis squeezed on those lines before the links grew, too). It now lays its parts out as React's `flex flex-row flex-wrap justify-center items-center gap-1` and #392's SwiftUI row do: each part at its own width, a part that would pass the end of a line starting the next, each line centred, each part on its line's middle, and 4dp between lines; right to left mirrors it. On a 328dp line, Basic is Previous, 1, 2 and 3 over Next, and Ellipsis Previous, 1, 2, 3 and the ellipsis over 10 and Next; on 361 and 379dp lines Basic takes one line and Ellipsis puts Next on a second. Parts keep their 8dp apart along a line. The content is still a `RowScope`, so a call compiles as it did, but that scope's `weight`, `align` and `alignBy` do nothing in it. A pagination given more width than its widest line, with `fillMaxWidth()`, centres its lines in it, as React's does, where the Row started them at the inline start.
  - **List rows (decision 115):** a `KozmosListbox` row is at least 44dp tall, React's `.kozmos-option`, the density's control height: 8 above and below a 19dp line made it 35. Its words and check are centred on the row, as React's `items-center` centres them; they were aligned to its top, so a chosen row with a description drew its check by its label, and now draws it on the row's middle line. A row with a description is 51.3dp, as before. Combobox's and MultiSelect's lists are this list, so their rows grow too.
  - **MultiSelect's clear and chevron:** each is a 44dp target, as React's Combobox's are (`h-field w-field`); they were 36dp IconButtons. Each reaches 4dp above and below its 36dp row, into the 6dp over it and the field's padding under it, so the field keeps its 48dp (82 with a row of chips); the chevron also takes the field's 8dp end padding and runs to the field's end, and the clear sits beside it, so the chevron's glyph is drawn 4dp nearer the field's end and the clear's 4dp further from it (their centres 22.0 and 66.0dp from the end, where they were 26.0 and 62.0), in their sizes and colours. Right to left mirrors it. The field stays 48dp tall, where React and Figma draw 44: a parity gap of its own, as #392 records it on iOS, left as it is.
  - `KozmosPaginationTargetTest`, `KozmosListboxRowTargetTest` and `KozmosMultiSelectTargetTest` read each target's size and press 1dp inside each edge of its 44dp, off its glyph or words, with a finger and with a pointer Compose does not widen to 48. `KozmosPaginationWrapTest` reads Pagination's lines on 328, 361 and 379dp lines in both directions. The signatures are unchanged.
  - Migration: a layout fitted to these parts is taller (a list 9dp taller per row, a pagination 8dp taller, and 48dp more where it takes a second line) and a pagination line wider. Review screenshot baselines with them.
- **A read-only or disabled MultiSelect shows no list and changes nothing:** `KozmosMultiSelect` showed its list in a read-only or disabled field opened with `defaultExpanded` or `expanded`, and passed the list `enabled` alone, so a tap on a row of a read-only field changed its selection. React's MultiSelect closes its list when `disabled` or `readOnly` turns on and toggles nothing while either is set, and Compose's own `KozmosCombobox` hides its list while either is set. The list now shows only while the field can be used, whatever `expanded` says, and is passed `enabled && !readOnly`; as either turns on, an open list closes and tells `onExpandedChange` `false`, so it does not open again by itself when the field can be used again. `KozmosMultiSelectInertListTest` taps a row in each case. The look and the signature are unchanged.
- **A read-only or disabled colour picker's format box keeps its format, and the box is named:** in an open `KozmosColorPicker` that was disabled or read-only, a tap on the format box still moved it on to the next format, where the hue and opacity sliders and the presets beside it were disabled. React disables its format select with the rest of the panel (`disabled || readOnly`). The box is now disabled with the picker: a tap does nothing, and TalkBack is told it is disabled. TalkBack heard the box only as its format, "HSL"; it is now named "Color format", the format its value, as React's select is (`aria-label="Color format"`) and #392 names SwiftUI's menu. `KozmosColorPickerInertFormatTest` taps it in each case and reads its name and value. The look and the signature are unchanged.
- **Muted text and icons read at 4.5:1:** Compose's muted colour was foreground/500, #747B8B in light: 4.24:1 on background/0 and 3.34:1 on background/100, under the 4.5:1 that the contrast contract (`packages/tokens/src/contrast-contract.json`) holds muted foreground to on both. React draws muted text and icons in foreground/400 (`text-muted-foreground`, `.kozmos-muted-text`), #5D626F: 6.10:1 and 4.80:1, and so does Material's `onSurfaceVariant` inside `KozmosThemeProvider`. The muted colour is now foreground/400 wherever Compose draws it as React does (owner, 24 Oct):
  - **The defaults:** the surface-aware muted colour, so the muted lines of the route, arrival, feedback, save-location, manoeuvre, itinerary, route summary, client banner, gallery and POI detail parts off glass; `KozmosIconColor.Muted`.
  - **The parts that set it themselves,** where React draws the same part muted: the helper, description and optional text of `KozmosFieldWrapper`, `KozmosInput`, `KozmosCombobox`, `KozmosMultiSelect`, `KozmosNumberInput`, `KozmosOTPInput`, `KozmosPasswordInput`, `KozmosDateRangePicker`, `KozmosColorPicker` and `KozmosLabel`; the password toggle; the clear and open buttons and empty text of `KozmosCombobox` and `KozmosMultiSelect`; `KozmosListbox`'s empty text and option descriptions; the search marks of `KozmosSearchBar` and `KozmosSearch`, and the search bar's clear mark; `KozmosFileUpload`'s upload mark and its words; the colour picker's open chevron, slider labels and the opacity's "%"; the descriptions of `KozmosDrawer`, `KozmosDialog`, `KozmosToast` and `KozmosPopover`, and the drawer's close marks; `KozmosBreadcrumb`'s earlier crumbs and separators; a `KozmosNavigationItem`'s trailing content; a `KozmosSegmentedControl`'s idle segments, on background/100; `KozmosTimelineTime` and `KozmosTimelineDescription`; the distance of `KozmosDirectionStep` and `KozmosRouteOptionCard`; `KozmosPOICard`'s category; `KozmosPOIResultCard`'s secondary lines in the default presentation, which the SDK presentation already drew at 400; `KozmosMapInfoPanel`'s introduction and versions; `KozmosItinerary`'s step marks; `KozmosTableHeaderCell`; `KozmosSaveLocationCard`'s edit pencil; the date range's "to"; and the Pagination Code Connect example.
  - **The switch's unchecked track** is foreground/400, as React's `border-muted-foreground bg-muted-foreground` is (owner, 24 Oct); it was foreground/500. A disabled switch keeps foreground/500, the whole switch at half as before. `KozmosSwitchTrackTest` reads the track, enabled and disabled, light and dark.
  - In the dark both steps pass on background/0, 500 #8B8474 at 5.65:1 and 400 #A29D90 at 7.76:1, so muted ink is one step lighter there. On glass muted text is still the foreground colour (decision 48).
  - **Unchanged at foreground/500:** the edges of checkboxes and radios, which are `Semantics.Border.Input` on the web too; the stepper's pending ring, which the web draws in foreground/500 too; disabled parts, whose muted sub-text (a disabled listbox option's description, a disabled label's optional text, a disabled date range's "to") takes the disabled text's foreground/500 beside it rather than the darker muted colour, as React keeps a disabled option's words one colour; the search bar's placeholder; and the parts React draws in another role: the pagination ellipsis (the text colour), the menu's label (foreground) and shortcut (the text colour at 50%), the close marks of `KozmosDialog` and `KozmosToast` (a button's ink), the avatar's fallback (the text colour), the floor selector's step chevrons (a ghost button's ink) and the colour picker's palette chevron (the browser's select arrow). The POI details' logo initial, which React does not draw, stays too.
  - `KozmosMutedForegroundContrastTest` holds every muted default to the contract's muted pairs, light and dark, the ratio computed from the resolved colour and the pairs read from the contract, and `KozmosMutedPartsInkTest` reads the ink of six of the parts; both failed on the unfixed code at #747B8B. `KozmosDisabledMutedTextTest` holds a disabled part's sub-text to no more than its disabled text, light and dark; it failed with the sub-text at foreground/400. The glass suites' solid guards compare with foreground/400. `resolveIconTint` is internal, for the test.
  - Migration: muted ink is darker in light (#747B8B to #5D626F) and lighter in dark (#8B8474 to #A29D90); review screenshot baselines that show it. Signatures are unchanged.
- **A toast laid out in place tells TalkBack it has appeared:** `KozmosToast(title = …)` and `KozmosToast(content = …)` were no live region, so TalkBack said nothing when one appeared. React's toast is Radix's, which announces the toast's words through an assertive live region for the default foreground toast. The toast is now an assertive live region (`LiveRegionMode.Assertive`), and TalkBack says its words as it appears. `KozmosToast(hostState = …)` is unchanged: Material's `SnackbarHost` already makes each toast a polite live region, and the toast adds none of its own there, so TalkBack says it once. The look and the signatures are unchanged.
- **The stepper says which step is current:** TalkBack walked each of `KozmosStepper`'s numbers and names as separate nodes, with nothing of which step was current. React's stepper now marks its current step `aria-current="step"`. Each step is now one node, its number and name together, and the current step is selected, which TalkBack says in the visitor's own language, as `KozmosNavigationItem`'s current destination is. A done step is read by its name, its check being decoration, as React's is. The look and the signature are unchanged.
- **An alert's status reaches its icon, title and description:** `KozmosAlert`'s `status` coloured only its edge. `KozmosAlertIcon` drew the default's info glyph in foreground/0 unless given the status again, `KozmosAlertTitle` drew foreground/100 and `KozmosAlertDescription` foreground/500 in every alert. React's parts inherit the alert's colour (`text-destructive-text` and the rest), and Figma binds all three to the variant's foreground, as Compose's own Code Connect passes it. Inside a `KozmosAlert`, the icon now draws the alert's glyph and colour, and the title and description its colour: theme/600 for `Info`, success/900, alert/900 and danger/600 for the others, and foreground/0 for `Default`. `KozmosAlertStatusTest` reads each part's ink for each status.
  - **Changed:** `KozmosAlertIcon(status:)` is `AlertStatus? = null`, meaning the alert's. `KozmosAlertTitle` and `KozmosAlertDescription` take `color: Color = Color.Unspecified`, meaning the alert's colour. A status or colour passed still wins, so a call that passed them draws as before.
  - Migration: a default alert's title is foreground/0 and its description foreground/0, as Figma and React draw them, where they were foreground/100 and foreground/500; pass `color` to keep them. A call that left the icon's status out now draws its alert's glyph. Review screenshot baselines with an alert: `KozmosDarkModePaparazziTest`'s controls draw one.
- **The backdrop is no control TalkBack or a keyboard stops on:** `KozmosBackdrop` took its tap through `clickable`, so TalkBack focused it as a control with no name or role ("Double tap to activate") that dismissed whatever it dimmed, and a hardware keyboard's Tab stopped on it. React's Backdrop is a plain `div`, with no role, name or tab stop, and SwiftUI's tap gesture on the scrim is no accessibility element. The scrim now takes a finger's tap through a tap gesture: a tap still calls `onTap` once and reaches nothing under the scrim, but the scrim has no role, action or focus, and what it dims is read as before. Dismissing for TalkBack and the keyboard is the enclosing overlay's, as the docs say: its close button and Back. The look and the signature are unchanged.
- **An avatar shows its initials until its image has loaded:** `KozmosAvatar` drew `fallbackText` only when `imageUrl` was null. With a URL, a slow or broken image left an empty grey circle, where React's Radix fallback and SwiftUI's `AsyncImage` placeholder show the initials. The initials on the muted fill now stand in until the image has loaded, and stay if it never does; once it has, nothing is drawn under it, as on the web, where the fallback goes once the image loads. Without a URL the avatar draws as before, and the signature is unchanged.
- **The breadcrumb says which crumb is the current page:** TalkBack heard `KozmosBreadcrumb`'s last crumb only as disabled. React's breadcrumb marks its page `aria-current="page"`. The current crumb is now selected, which TalkBack says in the visitor's own language, as `KozmosNavigationItem` marks its current destination. The earlier crumbs say nothing of a selection and still call `onItemClick`. The look and the signature are unchanged.
- **A popover opens on its side:** `KozmosPopover` kept `KozmosPopoverContent.side` (and the titled overload's `side`) and drew nothing of it: every popover opened over its parent's top-start corner, on top of the button that opened it. As React's Radix popover opens, it now opens on its side of what it shares a parent with: 4dp from it (`sideOffset`, `primitivesLayoutSpacing50`), centred on it, on the other side where its own has no room and the other more, and slid along to stay in the window. Sides are physical, as Radix's are. The overload that takes your own content has no `side` and opens on the default one, the top. The look, the 288dp width of the titled popover and the signatures are unchanged.
  - Migration: a layout that offset its popover to make up for the top-start corner can drop the offset.
- **The date picker's icon says nothing:** `KozmosDatePicker` described its calendar icon to TalkBack as a fixed "Select Date" that no parameter could replace, so TalkBack read English the product never wrote, even beside the product's own label ("Select Date, Visit date, …"). The icon is now decoration, described by nothing, as React's `aria-hidden` calendar is: the label names the field. `label` keeps its default, as every Compose label parameter has one, and the field looks as it did.
- **Accordion triggers say whether their panel is open:** each `KozmosAccordionTrigger` is a button (`Role.Button`) that offers TalkBack expand while its panel is closed and collapse while it is open. TalkBack reads that as the trigger's state, in the visitor's own language, as React's trigger with `aria-expanded` tells a screen reader. It was a clickable row with no role, whose chevron was described "Expand" or "Collapse": fixed English that named an action, not the state. The chevron is now decoration. A tap and TalkBack's double tap still open and close the panel, and the look and the signature are unchanged. `KozmosMapInfoPanel`'s questions, which set their own semantics over the trigger, read as before.
- **The colour picker's format row grows with large text and wraps as React's does:** the open `KozmosColorPicker`'s row of the format menu, the value boxes, the opacity box and its "%" was a Row of boxes a fixed 36dp tall, which could not wrap. From font scale 1.3 every box cut its text top and bottom, at every width (at 1.3, 25.5dp of text in a 23.6dp text box; at 2, 34.9dp). Where the row ran out of room it squeezed its last parts: at font scale 2 the "%" was drawn 0dp wide at 320 and 343dp, and at 320dp the opacity value broke over three lines and HEX's value over two. A box is now at least 36dp and grows with its text. Where the parts do not fit on one line at their text's width, the row wraps as React's format grid does, `repeat(auto-fit, minmax(3.5rem, 1fr))`: equal columns, at least 56dp (96 for HEX) and at least as wide as the widest part, as many to a line as fit, in reading order from the inline start, mirrored right to left; the opacity box and its "%" share a column. At font scale 2 on a 320dp picker that is the menu, hue and saturation on the first line and lightness and opacity on the second, in three 94.5dp columns; HEX gets two. Where the row fitted, as it does at every width from 320 to 430dp at font scale 1, it is laid out exactly as before, in both directions and both themes, and TalkBack is given the same words in the same order.
- **The time picker's icon says nothing, and the field is one control TalkBack names:** `KozmosTimePicker` described its clock icon to TalkBack as a fixed "Select Time" that no parameter could replace, so TalkBack read English the product never wrote, even beside the product's own label. What a tap opens the dialog on was a box over the field with no role and no name: TalkBack stopped first on the field, which a double tap only focused, and then on that unnamed box. The icon is now decoration, described by nothing, as React's `aria-hidden` clock is. The field is one TalkBack stop: a button, named by the `label`, with the time it shows as its state, that opens the dialog. `label` keeps its default, as every Compose label parameter has one; the field looks and opens as it did.
- **The colour picker's square keeps its handle on its colour right to left:** `KozmosColorPicker`'s saturation and lightness square is drawn left to right in either reading direction, white at the left and the hue at the right, as React draws it, but its handle was placed with `TopStart` and `offset`, which mirror right to left. So right to left the handle stood at the wrong end: a fully saturated colour's handle sat over the white. The handle is placed from the left, with `AbsoluteAlignment.TopLeft` and `absoluteOffset`, so it sits over its colour in both directions. Left to right it draws exactly as before, and the swatch, the open button and the sliders still follow the reading direction.
- **The colour picker's palette field grows with large text:** the open `KozmosColorPicker`'s palette field, under the format row, was a Row a fixed 40dp tall, its label free to wrap and laid out before the caret. At font scale 1.5 on a 320dp picker, and at 2 up to 359dp, the label broke over two lines and the fixed height cut the second off: at 2 and 320dp the field showed "Kozmos Design" of "Kozmos Design System 2.0". There the caret was squeezed to 0dp, and at 2 and 390dp to 17dp, against the label. From font scale 1.3 the field did not grow at all. It is now at least 40dp and 8dp taller than its label above and below (50.9dp at font scale 2), as React's 2.25rem `<select>` grows with its text. The label stays on one line, as React's and SwiftUI's do, and ends in an ellipsis where it does not fit beside the caret (at 1.5 up to 343dp, at 2 up to 390dp); TalkBack still reads it whole. The caret keeps its 20dp at the inline end with at least 8dp before it, as SwiftUI's `Spacer(minLength: 8)` keeps. At font scale 1, at every width from 320 to 430dp, in both directions and both themes, the field, its label and its caret are laid out exactly as before.
- **An icon-only toggle button can be named:** `KozmosToggleButton` drew its icon with no description and took no other words than an optional `label`, so a toggle with only an icon reached TalkBack with no name at all, where React's takes an `aria-label` and SwiftUI's requires a label. It takes a trailing `contentDescription: String? = null`, the icon's description in the product's words, as `KozmosIconButton`'s `contentDescription` is. Without it the icon is still decoration, so a toggle with a label is named by its label alone, as before.
- **The pickers write dates and times in the locale's style, on the device's clock (GAP-183):** `KozmosDatePicker` wrote its date as `"MMM dd, yyyy"`, `KozmosDateRangePicker` as `"MMM d, yyyy"` in `Locale.US`, and `KozmosTimePicker` as `"hh:mm a"` with a 12-hour dialog, so a German screen read "May 25, 2026" and "09:30 pm" where React's native inputs write the locale's own. Each now writes in the app's locale (`LocalConfiguration`): the date picker in its medium style ("25.05.2026"), the range's two half-width fields in the short style ("25.05.26"), and the time picker in the locale's short time on the device's clock: `DateFormat.is24HourFormat`, as Android's own `TextClock` writes it ("21:30", "9:30 PM"), with the dialog on the same clock. `KozmosDateRangePicker` also wrote fixed English of its own: an empty field said "Select date", and its preview "Start", "to" and "End". An empty field now shows no words, and each field is one control, a button named by its `startLabel` or `endLabel` (whose label above is no longer read a second time); the preview joins its dates with a dash, a missing one said by its field's label, in one text in the dates' colour: foreground/0, and disabled foreground/500. Its muted "to" is gone, so `KozmosDisabledMutedTextTest` reads that text's ink in both themes, enabled and disabled, where it held the "to" to the disabled dates. Nothing else is drawn differently.
- **A Tag's remove button is named in the product's words:** `KozmosTag` takes a trailing `removeLabel` ("Remove" by default, as React's), and its X is a button (`Role.Button`) that TalkBack reads by that name; it was an image with a fixed "Remove". With an `emotion`, the X is drawn in the emotion's ink, as the words are: it took the variant's, a white X on a destructive Tag's light green success surface. Its 48dp touch target and the Tag's size are unchanged.
- **A CJK category name gets three lines (decision 78, GAP-010):** `KozmosCategoryTile` gives a name in Han, kana or Hangul a third line, so a long word such as カスタマーサービス shows whole rather than cut; other scripts keep two.
- **Pagination's Previous and Next say their word once:** `KozmosPaginationPrevious` and `KozmosPaginationNext` described their arrow by the word drawn beside it, so each reached TalkBack with its word twice, the arrow's description and then the text: "Previous, Previous". The arrow is now decoration, described by nothing, as React's chevron is hidden from assistive tech, and the word names the control. They look as before.
- **The shell's panel keeps 16 below its content, and scrolls to its edge (GAP-085):** `KozmosAdaptiveMapShell`'s panel padded nothing below what it hosts, so a short result list ended against a side panel's bottom edge, and in a sheet against the navigation bar's inset. As on iOS and the web, content that does not scroll now ends 16dp above a side panel's bottom edge, and 16dp above the safe-drawing inset in a sheet (the inset + 16), as it starts 16 below the top. Scrolling content runs to the panel's edge, in a sheet under the navigation bar, and only scrolled to its end does its last row stop 16 above the edge (16 above the bar in a sheet). The new `LocalKozmosPanelInsetBottom` says what the panel keeps below its content, 16 in a shell and 0 outside one, as `LocalKozmosPanelInsetTop` does for the top, and a part with its own end padding and no surface of its own tops it up rather than adding to it: `KozmosRoutePreviewPanel`, whose footer does not scroll, still ends 16 above the edge, not 32. A bordered part keeps its padding inside its border.
  - **A scroller in the panel:** the new `kozmosPanelScrollEndPadding(): Dp` is the end content padding for the scroller that ends the panel: 16dp in a side panel, the safe-drawing bottom inset + 16 in a sheet. Calling it claims the panel's end, so the shell stops padding below the content and the scroller runs to the edge. Put it inside the scroll: `LazyColumn(contentPadding = PaddingValues(bottom = kozmosPanelScrollEndPadding()))`, or `Modifier.verticalScroll(state).padding(bottom = kozmosPanelScrollEndPadding())`, as `docsnippets/PanelScrollingResults.kt` compiles it. Call it once, in ordinary composition (not inside a lazy item or `BoxWithConstraints`), for the scroller that is the panel's last thing; it returns 0, and claims nothing, outside a shell or where `LocalKozmosPanelInsetBottom` is 0. `KozmosBrowseCategoriesPanel`'s grid and `KozmosPOIDetailPanel`'s body in its sheet presentation claim it themselves. `KozmosPOIResultList` does not scroll: give its scroller the padding.
  - **The sheet's content height:** at the largest detent the sheet measured its content as tall as the sheet, not counting the handle's 16dp row, so content that filled it ran 16 past the sheet's edge. It now ends at the edge.
  - Migration: a side panel or a sheet fitted to its content is 16dp taller. A scroller of your own that ends the panel stops 16 above the edge until it reads `kozmosPanelScrollEndPadding()` as its end padding, as above; a part of your own that pads its own end and does not scroll can read `LocalKozmosPanelInsetBottom` and top up to it. Review screenshot baselines with a shell panel.
- **A caller's icon takes the empty state's and the route option's colour:** `KozmosEmptyState` and `KozmosRouteOptionCard` gave the icon a caller passes no colour of their own, so a `KozmosIcon` or a Material `Icon` at its default colour drew whatever content colour was around the part: black in the empty state, on the light page and, unseen, on the dark one, and the card's text colour in the route option. React's icon is `currentColor` in the part's colour, and SwiftUI's now is (#340). Each part now provides its colour as `LocalContentColor` around the icon: the empty state's muted foreground/400, React's `text-muted-foreground` and Figma's icon token, and the route option's theme/600, React's `text-primary` and the colour of the card's own preference icon. An icon given a colour of its own keeps it.
- **Tabs say which tab is selected:** each `KozmosTabsTrigger` is a tab (`Role.Tab`) that TalkBack reads as selected or not selected, as React's `tab` with `aria-selected` (WCAG 4.1.2). `KozmosTabsList` is a selectable group, so TalkBack is given the tabs as one collection, as React's `tablist`. Before, a trigger was a plain clickable with no role or state, and the selected tab was shown only by its segment. TalkBack still presses the other tabs; as for any selected node in Compose, it offers no press on the selected one. The look, the ripple, the signatures and the 44dp target are unchanged.
- **The empty state sets its icon in React's circle, and its words in the muted colour:** `KozmosEmptyState` drew its icon on the page and its description in foreground/300, where React draws `w-16 h-16 rounded-pill bg-muted` behind the icon and `text-muted-foreground` for the description, and Figma's EmptyState the same: a 64-across pill of background/100 (`EmptyState/icon/container/size`) and `Colors/foreground/400`. The icon now sits centred in a circle of background/100, 64dp across, or 40dp in the compact size as React's `h-10 w-10` (the sizing scale's 800 and 500), with the same 16dp (8dp compact) to the title as before, the description and a progress value's words are foreground/400, React's `text-muted-foreground`, where both were foreground/300; and the title and a progress label are foreground/0, React's `text-foreground` and Figma's title, where both were foreground/100. An empty state with no icon is laid out as before; one with an icon is taller by the circle's height less the icon's.
- **The file upload shows the picked file's name:** `KozmosFileUpload` showed the picked content URI's last path segment, which for a document provider's URI is the document's ID ("1742"), not the file's name, where React shows the `File`'s name and SwiftUI the file URL's last component, the name on iOS. It now asks the provider that holds the file for its `OpenableColumns.DISPLAY_NAME`, the platform's name for a content URI, off the main thread, since a provider may answer over the network. The last segment shows until the name arrives, and stays where the provider gives none. A name that arrives for an earlier pick, after the file was removed or another picked, is dropped. A URI with neither shows no words, as React shows a nameless `File` by its empty name: the fixed English "Selected File" it fell back to is gone.
- **Result rows are heard once:** TalkBack read a `KozmosPOIResultCard` row's whole description and then every text drawn inside it again (name, category, level, availability, walk, the language disclosure and the unavailable reason), and with a `selectionLabel` it read the drawn texts after the product's label. The drawn texts are now left out of semantics, so the row says its words, or the product's label, once. The row keeps its click, enabled state and selection, and a logo keeps its alt text.
- **Right to left, a side tooltip's tip points at its trigger:** `KozmosTooltip` places a `Right` tooltip to its trigger's physical right and a `Left` one to its physical left in either reading direction, and draws its tip in physical coordinates, but its bubble put the tip at the start of a `Row`, which right to left is the right. So right to left a side tooltip's tip stood on the far side of the bubble, pointing into it. The side bubble is laid out from the physical left in both directions (`Arrangement.Absolute.Left`), so the tip is on the trigger's side and points at it, as React's Radix arrow does; the text inside still reads right to left. Left to right, and top and bottom tooltips, are placed as before. Which side `Left` and `Right` name is unchanged. The tip is also the bubble's colour now: where it came before the bubble (`Right`, `Bottom`), the bubble's shadow fell over it and greyed it (#DEDEDE to #E9E9E9 on a #FFFFFF bubble); it is drawn above the bubble, as React's arrow is drawn above the content's shadow.
- **Map credits are never clipped (GAP-135, decision 58):** `KozmosAdaptiveMapShell` no longer caps the attribution's height and scrolls it when an opened top-bar card and the sheet leave it too little room. The Pointr logo gives way first: `KozmosMapAttribution` leaves out its brand and the credits keep their full height. The panel's sizing still reserves the whole attribution (at most half the band below the top bar), so the logo giving way never moves the sheet. The room counts the lift above the bottom corners when they leave no 128dp middle slot. Credits still too tall to sit above the corners send the corners away (not placed, with no semantics, as when they do not fit), and the credits return to the bottom row. The logo comes back once it fits again: while it has given way, the shell measures an unplaced copy of the whole attribution.
- **The map view's fill keeps to its rounded corners:** `KozmosMapView` filled its box before clipping it, so the fill (background/100) was drawn with square corners outside its rounded border: at each corner, past the curve, the fill showed where the page should. It is now clipped, then filled, as React's `overflow-hidden` frame and SwiftUI's clipped fill are. Inside the border it is drawn as before.
- **Progress reads against its track:** `KozmosProgress` draws React's colours, `primitivesColorsTheme600` on `primitivesColorsBackground200`. Theme 500 on background 300 read 2.56:1 in light and 1.58:1 in dark, under the 3:1 a bar needs against its track.
- **Focus shows on filled controls:** a focused filled `KozmosButton`, `KozmosIconButton`, `KozmosFloatingActionButton`, `KozmosSplitButton` half or filled `KozmosMapControlButton` draws React's ring: 2dp of theme 600, 2dp outside its shape, with the page colour in the gap (6.24:1 on the light page, 6.17:1 on the dark; the gap 5.62:1 and 3.74:1 on the fill). The focus colour alone was 1.11:1 from the fill.
- **The split button's corners are the control radius:** `KozmosSplitButton` rounded its four outer corners with `semanticsRadiusPanel`, 24, which its 40dp-high halves drew as half circles, 20, where React's halves are `rounded-control` and SwiftUI's are clipped to `semanticsRadiusControl`: 16. They are now `semanticsRadiusControl`. The inner corners at the seam stay square, and nothing else about the button changes.
- **Quick taps show:** a tap in scrolling content, where the press is delayed and released at once, is drawn pressed for at least 150 ms; a cancelled press ends at once.
- **Map control states:** a disabled or loading `KozmosMapControlButton` is drawn at 50%, its shadow included; one turned on from the keyboard keeps its focus colour; and a disabled or loading fill ignores presses a shared interaction source reports.
- **A table's header has one line under it:** `KozmosTable` drew a divider under its header, and the header row, a `KozmosTableRow` as the docs and Code Connect write it, drew its own, so the header had two lines one on the other, 2dp where every body row's is 1dp. React's table draws one line under its header row. A row in the header now draws none of its own: the table's is the one line, so a header of cells in a plain `Row` keeps its line too. Body rows draw theirs as before.
- **Material's colours are Kozmos's:** `KozmosThemeProvider` gave Material its stock `lightColorScheme()` and `darkColorScheme()`, so whatever a part left to Material drew Material's baseline: purple text-selection handles and highlights in every text field, a purple focus border and label on `KozmosDatePicker`'s and `KozmosTimePicker`'s fields, a purple-tinted surface under `KozmosMenu`, `KozmosSplitButton`'s menu, `KozmosSelect`, `KozmosBottomSheet` and `KozmosDrawer`'s sheet (the drawer's was `#F7F2F9` in light and `#25232A` in dark), and `#1C1B1F` / `#E6E1E5` words wherever a part reads `onSurface`: the labels of `KozmosCheckbox`, `KozmosSwitch`, `KozmosRadio`, `KozmosInput`, `KozmosCombobox` and the Listbox's options among them. Every Material colour role is now a Kozmos token in both themes, React's role where React has one: `primary` theme 600 with foreground/1000 on it; `background` and `surface` background/0, with `surfaceTint` the surface itself, so a lifted surface is never tinted; `onBackground` and `onSurface` foreground/100; `surfaceVariant` surface/200 under foreground/400; `outline` the input border and `outlineVariant` the subtle border; `error` danger 600 with foreground/1000 on it, and the danger emotion's surface and ink for its container; `inversePrimary` theme 400 on foreground/100; `secondary` and `tertiary` theme 700 and 800, their containers theme 100 and 200 under 900 and 1000, so no role is purple; `scrim` Kozmos's scrim. Each pair reads at 4.5:1 or more in both themes. Selected text is highlighted in theme 600 at 40% under theme 600 handles: the words on it read 9.01:1 in light and 9.52:1 in dark.
- **The wayfinding card's corners are the container radius:** `KozmosWayfindingCard` gave its Material `Card` no shape, so it took Material's medium shape, 12dp corners, where React's is a Kozmos `Card`, `rounded-container`, and SwiftUI's is clipped to `semanticsRadiusContainer`: 20. It is now `RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)`, as `KozmosCard` is. Its fill, elevation and content are as before.

### Added and changed

- **Pagination's Previous and Next take the product's words (GAP-182):** `KozmosPaginationPrevious` and `KozmosPaginationNext` take `label: String`, "Previous" and "Next" by default, as React's `label` prop. It is the word drawn beside the arrow and what TalkBack says. It comes after `modifier`, so a call by position still compiles and a call that leaves it out draws and says what it did. Code Connect passes the Figma set's Previous Text and Next Text to it.
- **SplitButton's menu half is named in the product's words, and as React's is (GAP-168, GAP-182):** `KozmosSplitButton` takes `menuLabel: String = "More options"`, last, so a call by position still compiles. TalkBack heard a fixed English "More actions"; the default is now React's "More options", the name the web and SwiftUI give it.
  - Migration: a test or script that finds the menu half by "More actions" finds it by "More options", or by the `menuLabel` it passes.
- **POICard's and WayfindingCard's close buttons are named in the product's words (GAP-182):** `KozmosPOICard` and `KozmosWayfindingCard` take `closeLabel`, the close button's spoken name when `onClose` is set, as SwiftUI's and React's take `closeLabel`. TalkBack heard a fixed English "Close" on both. POICard's default is "Close". WayfindingCard's is "Close navigation", React's and SwiftUI's default (the owner, 21 Oct). POICard takes it last; WayfindingCard takes it before `content`, so a trailing lambda still compiles.
  - Migration: TalkBack now calls WayfindingCard's close "Close navigation" where it said "Close". A test or script that finds it by "Close" finds it by "Close navigation", or by the `closeLabel` it passes.
- **The toast's close is named in the product's words (GAP-182):** `KozmosToastContent` and `KozmosToast(title, …)` take `closeLabel: String = "Dismiss notification"`, last, and `KozmosToast(hostState, modifier, closeLabel)` names every snackbar's close with it, as SwiftUI's `closeLabel` and React's `ToastClose` `aria-label`. TalkBack heard a fixed "Dismiss notification".
- **FileUpload tells the product when the visitor removes the file, and takes its words (GAP-185, GAP-182):** `KozmosFileUpload` takes `onFileRemoved: ((Uri) -> Unit)? = null`, told the `Uri` of the file removed, as React's `onFilesChange` is told the files left; a product never heard of a removal. It takes `browseLabel: String = "Tap to upload file"`, the drop area's words, as React's `browseLabel`, and `removeLabel: String = "Remove"`, the remove button's spoken name. All three come after `modifier` and before `onFileSelected`, so a trailing lambda is still `onFileSelected`; a call that passed `onFileSelected` second by position names it now.
- **`KozmosIcon` draws the layers glyph and the walking figure by name (GAP-181):** `layers-three-01`, Pointr's outline, stroked 2 on the 24 grid, and `walking`, the SDK's walking figure, solid on its own squared viewBox, never mirrored. React's map control passes them as `LayersThree01` and `Walking` from `@kozmos-ds/icons`; `pnpm icons:native:generate` now generates both from that artwork into `KozmosPointrIcons`, and they drew nothing. The MapControlButton and MapStatusPill pages' Compose tabs draw them in place of Material's `Layers` and `DirectionsWalk`.
- **Code Connect maps the library icons:** every `Icon / *` component on the Icons page, the 80 React maps, reads in Dev Mode as `KozmosIcon(name = "<name>")` with its import, a Pointr Maps - Express wayfinding glyph by its name too. An icon nested in a set read back as React's `<Icon name=…/>`, because Compose mapped none of them. `com/kozmos/components/Icon/IconLibrary.figma.kt` is generated with React's by `pnpm figma:iconconnect`; nothing a product calls changes.
- **KozmosText takes a style (GAP-180):** `KozmosText(text, modifier, style)` takes a trailing `style: KozmosTextStyle? = null`, a step on the type ramp, as SwiftUI's `KozmosText` takes its `style`. The steps are SwiftUI's, `Title2`, `Title3`, `Headline`, `Body`, `Subheadline`, `Footnote`, `Caption` and `Caption2`, and each is the Material role Compose's own parts already draw that step in: `Title3` is `KozmosCardTitle`'s `titleLarge`, `Headline` the `titleMedium` of WayfindingCard's and Alert's titles, `Subheadline` the `bodyMedium` of Toast's, Card's and Alert's descriptions, `Footnote` MapStatusPill's 13sp on 16sp lines, `Caption` Tag's 12sp `bodySmall`, `Caption2` BottomNavigation's `labelSmall`, `Body` `bodyLarge`, and `Title2` `headlineSmall`, the step above `Title3`. They scale with the reader's font size. With no style the words draw in the text style around them, exactly as before, so every existing call is unchanged. The BottomSheet page's Compose tab sets its title in `Headline`, as SwiftUI's sets it in `.headline`. `KozmosText` still takes no tone, weight or line limit, which SwiftUI's does.
- **LocationPin draws the SDK's map result markers (decision 71, rulings 79–81, GAP-120):** in production every one of these markers comes from the map style's sprite sheet, and a featured tile with its logo comes from a featured sprite that Pointr's back end generates. `KozmosLocationPin` draws the same markers for prototypes and boards. It draws one of three, in `KozmosThemeTokens` colours in both themes:
  - **Result** (the default): a pill 32dp tall, at least 32 wide and 8 wider than its `number` on each side, with a 2dp border, and a 12×7 pointer whose tip, 6 below the pill, is the anchor. At rest it is background/0, with the border, pointer and number in theme 600. `selected` fills it with theme 600 and turns the number foreground/1000, and it does not grow. Without a number, an 8dp dot takes the number's place. The number is 14 semibold with tabular figures, at a fixed size as the sprite draws it.
  - **Featured** (`featured`): a tile 44dp (52 when `selected`), radius 16, background/0 in a 3dp foreground/0 rim, with `markerContent`, the place's logo, fitted inside the rim and clipped to radius 13. Below it is a 6dp foreground/0 dot, its top 4 below the tile; the dot's centre is the anchor. It has no number, no star and no accent colour.
  - **Place** (the new `place: Boolean = false`): a place on its own with its details open. It is a teardrop on a 40dp circle in `primitivesColorsEmotionalSuccess800`, with a 20dp background/0 disc and a 6dp dot of the same green, its top 6 below the circle; the dot's centre is the anchor. It wins over `featured` and `number`, and `selected` changes nothing.
  - The body (pill and pointer, tile, teardrop) casts the md shadow, `KozmosShadows.semanticsElevationFloating`; the dots cast none. Before Android 10 an outline that is not convex casts no shadow, so there the pill casts it without its pointer.
  - **Anchoring:** the new `Modifier.kozmosLocationPinAt { IntOffset }` puts the anchor on a map's screen point, in pixels from the top left of a `Box` that fills the map, in either layout direction. The point is read at placement, so a moving map re-places its pins without composing them again. `KozmosLocationPinAnchorX` and `KozmosLocationPinAnchorY` are the alignment lines a renderer's own `Layout` can read. `docsnippets/ResultMarkersOnAMap.kt` compiles the pattern.
  - **Taps:** the new `onClick: (() -> Unit)? = null` is the marker's tap. The new `onOpen: (() -> Unit)? = null` opens the place's details on a second tap within the double-tap time, gated as `KozmosPOIResultCard`'s `onOpen` is: the first tap clicks at once, the second opens once and does not click again, and a quick third does nothing. With `onOpen`, TalkBack is offered opening as a custom action named by the new `openLabel: String = "Open details"`.
  - **Target and semantics:** the target is at least 48dp each way, centred on the body, and never moves the anchor. The marker draws no ripple. It is a button when it can be pressed and an image otherwise. `label` is its whole name, as the product composes it with the number included ("Result 3, Burger King"); Kozmos adds only `featuredLabel` on a featured tile. It reads as selected when `selected`, and a place always does. `enabled = false` draws the whole marker at 50% and takes no taps: a press or a pan that starts on it reaches the map beneath, and with an action TalkBack still hears a disabled button.
  - **Analytics:** a tap sends `location_pin_clicked` (with `kind`, `number` and `selected`) and an open `location_pin_opened` (with `kind` and `number`) through `LocalKozmosAnalytics`, as React and SwiftUI send them.
  - **`externalLabel: String? = null`** is the words drawn beside the marker at `labelPlacement`, as React's `externalLabel` is. They are not read; TalkBack hears `label`. `Left` and `Right` are the map's, physical in every language, as MapLibre places a symbol's text.
  - This replaces what the entries below say of the pin's look: decision 55's quiet pin, decision 59's theme-500 fill, decision 63's accent pin, and decision 68's amber featured pin with its star.
- **A double tap opens a result (decision 72, GAP-143):** `KozmosPOIResultCard`, `KozmosPOIResultList` and `KozmosPOIResultGroup` take `onOpen: ((String) -> Unit)? = null`, the list and the group giving it to every card. The first tap on a result selects it at once, as before; a second tap on the same result within the double-tap time (`ViewConfiguration`'s, 300 ms) calls `onOpen(poiId)` once and is not passed on as a second `onSelect`, so the first tap's selection stands; a third quick tap does nothing. Selected or not, a group's member included, as React's. Only an available result opens. TalkBack's double tap is one activation, a selection, so with `onOpen` the row offers opening as a custom action named by the new `openLabel: String = "Open details"`; without `onOpen` there is no such action and every tap selects, as before. An opened result reports `poi_result_opened` to analytics. Both parameters sit before `onAction`, which stays last for a trailing lambda, and an overload of each part keeps 0.10.0's positional call.
  - Migration: pass a translated `openLabel` with `onOpen`.
- **A closed select field (GAP-176):** the new `KozmosSelectTrigger(value, placeholder, modifier, enabled, error)`, called in `KozmosSelect`'s `trigger`, is the field a select opens from, as React's `SelectTrigger` and `SelectValue` are: Figma's Select, its Text-Input with a caret. It is 44dp high with the control radius, the input border on background/0, 12dp in at each end, the choice in the field's words, or the placeholder in foreground/400 until there is one, and a 16dp chevron at the end in the placeholder's colour. Focused, it is edged in theme/600; with `error`, in danger/600 with its words in it; disabled, it is background/100 with foreground/500 words and opens nothing. It anchors the menu itself (no `menuAnchor()`), and it is one TalkBack stop, a drop-down list (`Role.DropdownList`) that says its choice or its placeholder, with Material's menu-anchor description and open or closed state. A tap, TalkBack's double tap, and Enter or Space from a keyboard open the menu: `KozmosSelect` now hands its trigger a way to open from the keyboard, which changes nothing for a trigger of the caller's own. The Select page's Compose tab and `Select.figma.kt` use it, in place of a read-only `KozmosInput` with the read-only fill and no caret, and Material's `OutlinedTextField`.
- **ManoeuvreCard's grip is near its edge and quieter, and the card is shorter (decision 74, GAP-140):** under its content (the instruction row closed, the itinerary open) `KozmosManoeuvreCard` keeps 12dp, the 36×5 grip and 4dp to its bottom edge: 21dp in all, where a 48dp row with the grip centred in it, about 25 above the edge, took 64. The grab bar is laid out as tall as the grip, so the closed card is 43dp shorter. Its touch target is still 48dp tall, reaching up from the card's bottom edge and never down onto the map. Closed, it reaches over the grip, the gap and the bottom 27dp of the instruction row, and a touch there finds the bar first (the row does the same). Open, a fixed 27dp sits between the itinerary's scroller and the gap, so the scroller ends 48dp above the card's edge and the target covers none of the itinerary's rows at any scroll position; the open card is 16dp shorter. On the theme appearance the bar is the guidance foreground at 62%, quieter than the instruction and 3.09:1 on the theme fill (white was 5.62:1, and 60% would read 2.99:1); on the background appearance it keeps background/300. What TalkBack hears, its names, its actions and focus are unchanged.
  - Migration: review screenshot baselines and any layout that assumes the card's height.
- **Featured is the accent (decisions 67, 68):**
  - `KozmosPOIResultCard`'s Featured tab and a featured card's edge draw `semanticsAccentFill` / `semanticsAccentOnfill`. That is `#FAB735` under black by default, in both appearances and both presentations. They drew the alert fill pair (`#F9A707` light, `#FBC459` dark).
  - A featured `KozmosLocationPin` is filled with `semanticsAccentFill` (it was `primitivesColorsEmotionalAlert500`) and never shows its number. It shows the new `markerContent`, the place's logo, or without one a filled star as tall as the number's digits, in `semanticsAccentOnfill`. Off the floor, its dashed ring is the accent and its star is the foreground.
  - `markerContent: (@Composable () -> Unit)? = null`, a trailing lambda, shows in place of the number on any pin, as React's does. It takes the number's colour and font, is clipped to the disc inside the ring, is not read by TalkBack, and keeps the pin filled.
  - `featuredLabel: String = "Featured"` replaces the hard-coded "Featured" in what TalkBack says. A pin showing a logo or a star no longer says its number.
  - Both parameters come last, with defaults, so existing calls compile.
  - Migration: review screenshots with featured pins (now a star) and featured cards. MapStatusPill's Turn Back stays on the alert colours.
- **A batching analytics provider (GAP-177):** the new `KozmosAnalyticsProvider(onDispatch, batchDelayMs = 2000) { … }` hands the events of the parts inside to `onDispatch` in batches, as React's `AnalyticsProvider` and SwiftUI's `.kozmosAnalytics(batchDelayMs:onDispatch:)` do. A batch opens with an event and is delivered `batchDelayMs` after it, with every event tracked meanwhile, in order; a later event does not move the delivery. What is left is delivered when the provider leaves the composition, and its pending delivery is called off. It puts its tracker in `LocalKozmosAnalytics`, so the parts inside send to it, a product's own event sent through `LocalKozmosAnalytics.current` joins the same batches, and a nested provider takes its own subtree's events. `onDispatch` is called on the main thread, and an event tracked on another thread is queued there; the newest `onDispatch` gets each batch, and a change of `batchDelayMs` applies from the next batch. `KozmosAnalyticsEvent` gains a `timestamp`, milliseconds since 1970 when the event was made, as React's. It is declared in the class body, not the constructor, so it is no part of `equals`, `hashCode` or `copy`: every existing call compiles and two events of the same part, name and properties are still equal. The event's `properties` are still strings. The AnalyticsProvider page describes the Compose provider, and its Compose tab uses it.
- **Secondary button (decision 61):** no change. `KozmosButton` and `KozmosIconButton` `Secondary` already draw `KozmosFillStates.neutral`, fill and ink, in every state, and React and SwiftUI now match them.
- **Emotion states step away from the page (decision 60):** a filled emotion part's hover and focus are one step, and its pressed two steps, further along the emotion's own ramp: darker in light, lighter in dark. This covers `KozmosButton`, `KozmosIconButton` and every part drawn through `FillStates.kt`.
  - Danger in light is `#B01736`, then `#8C132B`, then `#670E20` (the hover was `#D41C42`, lighter than the fill).
  - In dark, danger, success, alert and informative step lighter, 700 → 800 → 900. Light neutral presses to `#9095A2`, where it went lighter (`#E3E4E8`).
  - Dark neutral keeps darkening, `#464A53` → `#2E3138` → `#17191C`, because white reads 3.72:1 on its lighter step.
  - The colours come from `KozmosThemeTokens`, which `pnpm tokens:native:copy` regenerated.
- **The pickers open Material 3's pickers, in Kozmos fields (decision 106):** `KozmosDatePicker`, `KozmosTimePicker` and `KozmosDateRangePicker` opened the framework's `android.app.DatePickerDialog` and `TimePickerDialog`, which take the Activity's theme, not Kozmos's, and a range opened one dialog per end. They now open Material 3's `DatePicker` in its `DatePickerDialog`, its `DateRangePicker` in the same dialog, and its `TimePicker` in a dialog of the date picker's shape and colour, all coloured by the Kozmos theme around them (its selection is theme/600, Kozmos's primary), with the platform's own OK and Cancel. A range is one choice of both ends, its end never before its start. The date and time pickers were Material's `OutlinedTextField`, their label floating inside; they are now Kozmos fields, as the range's already were and as React's field is drawn: the label above, a 44dp field with the control radius and the input border, a calendar or a clock at its start and Figma's chevron at its end, the value in the locale's style, and the helper text under it, in the muted colour, foreground/400, as `KozmosFieldWrapper`'s helper is (disabled, foreground/500, as the dimmed words beside it). They take trailing `status: KozmosInputStatus = Default`, `helperText: String? = null`, `enabled: Boolean = true` and `readOnly: Boolean = false`, as `KozmosInput` and the range do: status colours the label, the edge and the helper; focused, the edge is theme/600; disabled or read-only, the field is background/100 and opens nothing. Each field is one TalkBack stop, a button named by its label that says its value; a read-only field is not read as disabled. `KozmosPickerFieldsTest` reads the helper's ink in both themes, enabled and disabled. Every existing call compiles. A field drawn with the defaults is shorter than the outlined field was (44dp under its label, where the outline was 64dp with the label inside), so review any layout that assumed the old height.
- **Brand variant 1's 500 is `#4135F1` (decision 63):** `primitivesColorsThemeVariant1500`, the accent `KozmosLocationPin`'s fill, is lightened from `#4134F1` just enough to read 3:1 on the dark page (3.00:1). White on it reads 6.99:1.
- **Tabs draw React's raised segment (decision 65):**
  - `KozmosTabsList` is a background/100 track with the control radius.
  - The selected `KozmosTabsTrigger` is a background/0 segment 4dp inside it, its corner concentric, raised by `KozmosShadows.semanticsElevationRaised`, with foreground/0 words.
  - The other tabs' words are foreground/400. All tabs use `labelLarge` (14sp medium) on one line, ellipsised.
  - Before, the list was background/0 with a 2dp theme-500 bar under the selected tab's foreground/100 words; the other tabs were foreground/500. Nothing on tabs is the theme's colour now.
  - Each tab's target is the track's whole 44dp height, and the press and focus ripple is drawn in the segment's shape. The signatures are unchanged.
  - Migration: review screenshot baselines for screens with tabs. A long label now truncates on one line.
- **A tooltip can sit on its trigger's leading or trailing side (the owner's decision, 21 Oct):** `KozmosTooltipSide` gains `Leading`, the side reading starts on, and `Trailing`, the side it ends on: `Left` and `Right` left to right, `Right` and `Left` right to left. `Top`, `Right`, `Bottom` and `Left` stay physical, the same in both directions, as React's Radix sides and Figma's are. A tooltip on any side is placed on that physical side of its trigger, with its tip pointing at the trigger.
  - Migration: a `when` over `KozmosTooltipSide` that names every case must add `Leading` and `Trailing`, or an `else`. A part that picked `Left` or `Right` by the layout direction can pass `Leading` or `Trailing` instead, as `KozmosFloorSelector`'s level hints now pass `Leading` and open where they always did.
- **Result summaries and their language:** `KozmosPOIResultPresentation.summaryLanguage` names the language of `summary` when it differs from the interface's (GAP-125). `KozmosPOIResultCard` now draws `summary`, muted and two lines at most, after the location, as the web card does, and TalkBack hears it after the location, with a `LocaleSpan` when `summaryLanguage` is set, as `nameLanguage` gives the name one. The name and the summary take their direction from their own words (`TextDirection.Content`), so an Arabic summary in an English card runs right to left; their lines still start at the card's start.
- **A result row's words are its text:** `KozmosPOIResultCard` gives TalkBack the row's words as its semantics text, never as a content description, whether or not a phrase carries a language (GAP-125). The words are the same; a tagged phrase keeps its `LocaleSpan`.
- **POI details model:** `KozmosPOIDetailPanel` takes `details: KozmosPOIDetailsPresentation`, as SwiftUI and React do. It adds the travel estimate on Go and the supplementary actions (book, call) after the POI's own. Under the strip come the summary row (at most three facts), then the attribute groups, the opening hours, the description with Read more, and the tags. The new parameters follow the released ones.
- **Summary tones:** a fact's value and icon use the emotion's text role for success, warning and danger (`semanticsEmotionSuccessText`, `semanticsEmotionAlertText`, `semanticsEmotionDangerText`) and `primitivesColorsTheme600` for brand, as the web's summary names them. Each reads at 4.5:1 or more on the card's white and the sheet's grey in both themes; the fill colours first copied from SwiftUI read as low as 1.57:1.
- **Summary marks:** rating, accessibility, dietary and crowd facts draw Pointr's Star01, the accessibility mark, Feather and ClockPlus, as React does. None mirrors in right to left.
- **Icons:** `KozmosIcon` and the details chips draw every name the web registry knows. The 18 Compose lacked draw Pointr's own outlines, generated from `packages/icons` by `pnpm icons:native:generate` (once `icons:compose:generate`; it writes SwiftUI's too): arrow-down, arrow-up, bookmark, calendar-check-01, clock-plus, eye, feather, flip-backward, globe-02, heart, layout-alt-02, loading-01, mail-01, phone, share-01, shopping-bag-02, stars-01 and switch-vertical-01.
- **Container inset (GAP-134):** a `KozmosContainer(inset: KozmosContainerInset, modifier, content)` overload, as React's `inset`. `Window` pads the sides 16, 24 or 32dp with the width it is given (from 640 and from 1024dp), for a page; `Panel` keeps 16 at any width, for a sheet or side panel. It fills the width, pads the sides only, and answers intrinsic measurements. `KozmosContainer(modifier, content)` is unchanged: it still pads all four sides by 16.
- **Empty state progress (GAP-115):** `KozmosEmptyState` takes `progress: KozmosEmptyStateProgress(value, label, valueText)`, after `modifier`: a long wait it explains, such as a download. It is drawn under the description and above the action, at most 280dp wide: `label` above the bar, and `valueText` ("12 of 30 MB") beside it when given. `value` runs from 0 to 1; outside that it is clamped, and NaN is 0. TalkBack hears one node: the label, then `valueText` or the rounded percentage as its state, with the bar's range.
- **RouteSummary actions and route preview (GAP-110, GAP-111, decision 57):** the navigation layout's `KozmosRouteSummary` gains `locationText` and `actions`, before `progress`, and its `onEndRoute` is now `(() -> Unit)? = null`.
  - `actions` are the journey's: Previous and Next in static wayfinding, Go and Details in the route preview. They are laid out in equal columns in reading order, each as tall as the tallest, and a `KozmosButton` there fills its column, its label wrapping, its 48dp touch target kept. The host owns what they do, when they are disabled, and announcing the new step. A trailing lambda is still `progress`.
  - Without `onEndRoute` there is no End: the route preview, where `locationText` is the place's muted line under the destination.
  - The estimate layout takes `endRouteLabel` (End's content description) and `startNavigationLabel` (Start's label), as React's props of the same names, before `transportModeIcon`. They default to the words drawn before, "End route" and "Start Navigation". Its End icon button now takes Material's own 48dp box; a fixed 40dp size had left the rest to touch-only widening.
- **Itinerary Change actions (GAP-104):** `KozmosItinerary` takes `onEditOrigin` and `onEditDestination`. Each ends its endpoint's row in a ghost Change button, drawn only when passed, at the row's end on the name's first baseline, and offered at most half the row so a long verb wraps; the host opens the endpoint for editing and moves focus there. `changeLabel` is the visible verb ("Change"). `editOriginLabel` and `editDestinationLabel` name the buttons, by default the verb and the row's caption, "Change From" and "Change To". The new parameters follow the released seven, so positional calls still bind.
- **Client app banner (GAP-127):** `KozmosClientAppBanner(appName, actionLabel, onAction, modifier, promotionText, description, appIconUrl, onDismiss, dismissLabel)` draws Express's banner for the map shell's top bar, on its own solid surface. It shows the customer's promotion, the app's icon, name and description, and one action. Without an icon, or until it loads, the app's initial stands in for the 48dp icon. `onDismiss` adds a dismiss button, a 48dp target named by `dismissLabel`. TalkBack reads it as one group, the action and dismiss last, and it is not a pane. The banner never removes itself: the product does.
- **Theme fill (decision 59):** every prominent filled part draws the themed primary button's fill, theme 500 (`#135BEC`), with its foreground, white, on it in both themes: the primary Button and IconButton, FloatingActionButton, SplitButton, a checked Checkbox and its check, a checked Switch (a white thumb), Radio's dot, a selected Chip, the default Tag and Badge, the brand Counter, ToggleButton on, the filled primary LocationPin and its number, SaveLocationCard's saved disc, CategoryField's count pill, a filled MapControlButton, the Stepper's completed step, FloorSelector's selected level and result count, ManoeuvreCard's theme appearance and POIResultCard's selected number tab. Those already on theme 500 (Checkbox, Switch, Tag, FloatingActionButton, SplitButton, ToggleButton, FloorSelector's level, the pin) turn their dark-theme marks from black, which read 3.74:1, to white; those on the button token were `#0D44C2` in light and `#7EA2F6` under black in dark; the Stepper, FloorSelector's count, POIResultCard's tab and the theme ManoeuvreCard were theme 600 under black in dark. A count on the fill inverts, white with its number in the fill: FloorSelector's on its selected list level and the default Badge's counter. The themed button tokens change: the dark foreground from black to white, hover and focus to `#1051E8` and pressed to `#0D44C2` in both themes. Theme-coloured text, icons, edges, cursors and focus borders that drew theme 500 now draw theme 600, as React does (500 reads 3.13:1 on the dark sheet): Link, Icon Primary, the Toast action, Pagination, NavigationItem and its focus ring, Itinerary, DirectionStep, RouteSummary, RouteOptionCard, Timeline, POIResultCard's edge and dot, the AI search icon, the Listbox check, FileUpload, CategoryField's and CategoryTile's accent, the text fields' cursors and the Search, Textarea and OTPInput focus. Slider and RouteProgressRail move to 600 too. BottomNavigation takes Kozmos's colours, 600 when selected on background/100, in place of Material's purple (its indicator is still Material's pill behind the icon, where iOS and React fill the tile), and Radio draws its own mark: a 600 ring round the fill's dot. **Compose has no runtime colour override:** the fill is Pointr's `#135BEC` for every app; a client's Dashboard colour does not reach it yet (the web takes one override of theme 500).
- **States on the fill:** the filled `KozmosButton` (every emotion), `KozmosIconButton`'s filled variants, `KozmosFloatingActionButton`, both halves of `KozmosSplitButton` and `KozmosMapControlButton`'s filled state draw their pressed token while pressed (`#0D44C2` for the theme fill) and their focus or hover token while focused or hovered (`#1051E8`), in both themes, where Material's white ripple lightened the fill. A disabled or loading `KozmosButton` or `KozmosIconButton` (every variant), a disabled `KozmosCheckbox` and a disabled `KozmosSwitch` draw their own colours with the whole control at 50%, as React does, instead of Material's grey. `KozmosButton`, `KozmosIconButton`, `KozmosFloatingActionButton` and `KozmosMapControlButton` take an optional `interactionSource: MutableInteractionSource?`, as Material's controls do: last, except on `KozmosButton`, where it comes before the trailing `content`.
- **Pin numbers read:** the accent `KozmosLocationPin`'s number is white on `#4134F1` in both themes (black read 2.99:1 in the dark), and a featured pin's number is the alert emotion's on-fill, black (white read 1.76:1 on the amber).
- **The filled controls draw themselves:** the filled `KozmosButton`, `KozmosIconButton`'s filled variants, `KozmosFloatingActionButton`, both halves of `KozmosSplitButton` and a filled `KozmosMapControlButton` no longer use Material's `Button`, `FilledIconButton`, `FloatingActionButton` or `Surface`. Kozmos draws them on its own surface, a copy of Material 3's clickable surface with no indication, so no Material 3 version brings the ripple back over the pressed colour (1.3 and later ignore `LocalRippleTheme`). Glass, outline and ghost keep Material's ripple. `KozmosSplitButton` takes `mainInteractionSource` and `menuInteractionSource`.
- **One analytics local:** `com.kozmos.utils` no longer declares a second `LocalKozmosAnalytics` (a no-op), `KozmosAnalyticsEvent` and `KozmosAnalyticsTracker`, or `object KozmosAnalytics` with its `globalTracker` and `track(eventName, properties)`. Every component reads `com.kozmos.providers.LocalKozmosAnalytics`, and nothing read or called the `utils` copies, so a tracker provided through the `utils` local, or set as `KozmosAnalytics.globalTracker`, never received an event. `KozmosAnalyticsDeclarationsTest` fails if a second declaration of these names comes back.

### Migration notes

- **LocationPin's removed API (from 0.11.0):**
  - `KozmosLocationPinVariant` and `variant`, `KozmosLocationPinSize` and `size`, and `tint` are gone, with no replacement: the SDK's markers have a single look.
  - `offFloor` is gone (ruling 80). Don't give results on another level a marker: show the level switcher's counts (`KozmosFloorSelector`'s `showResultCounts`).
  - `label` no longer draws words beside the marker; it only names it. Pass `externalLabel` for visible words.
  - The number is no longer added to the marker's name: include it in `label`.
  - `markerContent` is now only the featured tile's logo; a Result and a place ignore it.
  - Positional calls past `modifier` must name their arguments, since the parameters moved.
  - **Positioning:** the composable's bounds now include its 48dp target, so the anchor is no longer at its bottom centre: a Result's tip sits 43 down its 48dp height, and a featured tile's or a place's dot centre 53 down its 56. Drop any bottom-centre offset you placed the old pin with, and place it with `Modifier.kozmosLocationPinAt { … }`, which puts the anchor on the point.
  - Review screenshot baselines with pins.
- A result that already passes `summary` now draws it: its card is taller. Review screenshot baselines and any layout that assumes a fixed row height, or leave `summary` unset to keep the old card.
- A product UI test that finds a result row with `onNodeWithContentDescription(...)` no longer matches: use `onNodeWithText(...)` with the same words, `substring = true` for one phrase. One that finds the row by a single drawn word in the merged tree, `onNodeWithText("Pharmacy")`, needs `substring = true`, or `useUnmergedTree = true` to find the drawn text itself.
- **Service chips are restyled.** `poi.services` draw as the details card's information chips: control-radius corners in place of pills, under a regular muted heading. A service with a known `iconName` now draws its icon, and TalkBack hears each chip as one stop in a list.
- **Strip actions honour `pressed` and `loading`.** A pressed action is filled and selected. A loading one cannot be pressed and says `loadingLabel` ("Loading" by default), so pass a translated one.
- **Icon names that drew the stand-in now draw their icon.** `KozmosIcon(name = "phone")` and the other 17 names above drew the Info glyph; a details chip with one of them drew nothing.
- **Summary colours and marks change.** Toned summary values are darker in light and lighter in dark, and the Material star, wheelchair, leaf and clock give way to Pointr's artwork. Review screenshot baselines for details cards and for screens that use these icon names.
- **RouteSummary's navigation layout.** Named calls and a trailing `progress` lambda compile and draw as before. `locationText` and `actions` sit before `progress`, so a fully positional call that passed `progress` eleventh must name it, `progress = …`. Leaving `onEndRoute` out now compiles and draws no End: pass it wherever End should show. In the estimate layout, a fully positional call that passed `transportModeIcon` eighth must name it too.
- **RouteSummary's estimate layout.** Pass translated `endRouteLabel` and `startNavigationLabel`: TalkBack said "End route" and Start read "Start Navigation" in every language. The active row's End now takes 48dp, so review screenshot baselines for it.
- **Map shell.** Where the credits had too little room, the shell now draws them whole without the Pointr logo, and it may hide the bottom corners on a phone with a tall top-bar card. Review screenshot baselines for those layouts. The extreme case, credits that do not fit even without the corners, still reaches the top bar's card: decision 58 rules out clipping them.
- **Progress colours change.** `KozmosProgress` draws theme 600 on background 200, so review screenshot baselines for anything that draws a progress bar, `KozmosEmptyState`'s included.
- Supply translated words for the new labels: `changeLabel` (and the endpoint captions it is joined with), `dismissLabel`, and the empty state's progress `label` and `valueText`.
- **Theme colours change (decision 59).** In light, the button-token parts move from `#0D44C2` to `#135BEC`; in dark, filled parts move from `#7EA2F6` or `#5887F3` with black on them to `#135BEC` with white. Pressed, focused, disabled and loading looks change too: a disabled outline or ghost button is its own colour at 50%, border included, not grey text, and a disabled `KozmosSwitch`'s label is its own colour at 50%. Review screenshot baselines. A part of your own that draws `primitivesColorsTheme500` as text or an edge reads 3.13:1 on the dark sheet: use `primitivesColorsTheme600`.
- **Focus rings sit outside the control.** A parent that clips its children clips the ring: leave 4dp around a focusable fill.
- **No hover lift.** A filled `KozmosButton` or `KozmosFloatingActionButton` no longer rises on a mouse hover (Material raised them 1dp and 8dp); its colour changes instead.
- **Material's colours change inside `KozmosThemeProvider`.** A part of your own that reads `MaterialTheme.colorScheme`, or a Material component left to its default colours, now draws Kozmos's: theme 600 where it drew purple, background/0 where Material tinted a lifted surface, foreground/100 words, and Kozmos's greys for outlines and dividers. Review screenshot baselines for those screens.
- **Analytics comes from `com.kozmos.providers` only.** An import of `com.kozmos.utils.LocalKozmosAnalytics`, `KozmosAnalyticsEvent`, `KozmosAnalyticsTracker` or `KozmosAnalytics` no longer compiles. Import the `com.kozmos.providers` names and provide your tracker with `CompositionLocalProvider(LocalKozmosAnalytics provides { event -> … })`; its event carries `component`, `eventName` and `properties` (`Map<String, String>?`). There is no global tracker: provide one where your composition starts.

## 0.6.0 — repository snapshot

Native source changes since the repository snapshot tagged `@kozmos-ds/react@0.5.0`. This entry does not announce a 0.6.0 tag or completed release validation. The web package has its own [changelog](../react/CHANGELOG.md).

### Added and changed

- **Map status pill:** `KozmosMapStatusPill` provides Neutral, Progress, Success, Danger and Warning tones, optional custom marks, and Off/Polite/Assertive live-region policies. Warning uses the named alert fill/on-fill pair. Words wrap instead of being cut; the default minimum height is 48dp. The product supplies the status text and chooses when it changes.
- **Travel-time bands:** `KozmosTravelTimeBand.forDuration(durationSeconds)` classifies a non-negative finite duration as Nearby, 1–2, 2–5, 5–10 or more than 10 minutes. Result cards use a band only when it is supplied on the travel estimate, with Nearby in the success colour. Without a band they retain the exact duration label; details continue to show the exact duration.
- **Result-card numbering:** `numbered` opts a card or list into displaying the supplied `resultIndex` in an inside-card, top-start tab. The tab follows layout direction and leaves font-scaled clearance above the title. Featured takes precedence over a number, and a number over a badge. Numbers are quiet at rest and filled when selected; Featured uses amber with dark words and a star; badges use a quiet grey treatment. An unselected Featured card has an amber edge; the selected card's theme-colour edge takes precedence.
- **Numbered map pins:** a non-Featured numbered pin on the current floor is outlined at rest and filled when selected. Off-floor pins retain a dashed outline, including when selected. Selected pins also grow; their selection semantics remain separate from whether the pin is enabled or actionable.
- **Floor switcher:** `KozmosFloorSelectorVariant.Collapsible` adds the SDK-style tile and expanding level column. `userFloor` and `userFloorLabel` support a visitor-level marker and product-supplied wording. Floor IDs remain selection keys; display labels do not replace them.
- **Location state:** `KozmosUserLocationState.HeadingPaused` represents heading remembered while the map is away from the visitor. `KozmosMapControlsGroup` renders its distinct paused-heading mark and description. Map-state transitions remain the product's responsibility.
- **Map controls and navigation:** map controls use a 48dp base surface, no border in either theme, and the map-control elevation role. Rail labels use `labelSmall` (11sp in the default type scale), 14sp line height and a two-line limit. Bottom-navigation labels also use `labelSmall`; custom product typography still applies.
- **Hosted panels and glass text:** browse and route-preview components reuse the map shell panel's surface instead of painting another fill. Their first rows account for the panel's existing top inset and grip clearance. The public `LocalKozmosSurfaceStyle` signal lets participating muted text use foreground ink on glass. Standalone browse surfaces retain their own fill.
- **POI detail header:** favourite and bookmark actions are controlled icon toggles beside close, using the supplied action labels and states. Other actions remain below the header in caller order. The header omits the logo box when there is no logo, and uses the name's initial while supplied artwork loads or fails. Top spacing aligns with side spacing where possible without colliding with the grip target.
- **Manoeuvre disclosure:** `KozmosManoeuvreCard` now displays the full instruction by default; `instructionLines` opts into truncation. Focus requests follow the disappearing part: to Hide when opening, and back to the instruction when closing. The 0.5.0 positional signature is retained through an overload, and the itinerary can remain a trailing lambda.
- **Icons:** `KozmosIcon(name = "bluetooth-off")` maps to Material's BluetoothDisabled. Status-pill examples use an explicit walking mark for walking guidance; progress still defaults to the spinner.

### Migration notes

- Add `KozmosUserLocationState.HeadingPaused` and `KozmosFloorSelectorVariant.Collapsible` to exhaustive `when` expressions over those enums. The paused-heading wire value is `"heading-paused"`. Handle the location button's existing callback in the product to resume heading; Kozmos does not perform that SDK transition itself.
- Pass floors in the desired display order. The selector **does not sort** them. Supply highest-to-lowest order if the up chevron should mean a higher physical level; `userFloor` marks a level without selecting it.
- Set `numbered = true` only when the list should match numbered map markers. Supply matching, one-based `resultIndex` values yourself; cards do not assign or renumber them. A custom `selectionLabel` replaces the generated accessible description, so include the number in that label if needed.
- Set `travelEstimate.band` explicitly to opt into banded result text. Supply translated `travelTimeBandLabels`; the helper classifies seconds, not already-rounded labels. Exactly 2, 5 and 10 minutes remain in the lower band; negative or non-finite durations produce `null`.
- Pass `instructionLines = 2` to retain the old manoeuvre instruction limit. Without it, allow the surrounding layout to grow. A limit under one also means no limit.
- Review screenshot baselines for tabs, pins, control surfaces, labels, hosted fills and detail headers. Native selected-card edges are not the web's separate selection ring.
- Rebuild consuming apps against the exact source revision and review positional calls to other composables. The compatibility overload above is specific to `KozmosManoeuvreCard`; it is **not** a guarantee that all 0.5.0 native call sites remain source-compatible. The broader compatibility follow-up is not included.

### Limits and validation scope

- This source review does not establish human TalkBack behaviour. Compose focus requests and semantics tests are not proof that TalkBack will follow the intended target; verify disclosure and focus recovery with the product's actual itinerary on a device.
- With empty text and no host size constraint, the status pill's remaining live-region box has no minimum size. The first empty-to-populated announcement remains a validation gap; do not rely on it as the sole way to communicate a critical status.
- Glass currently supplies tint and edge, not backdrop blur. Compose's elevation uses the platform shadow model, not the web/iOS three-layer shadow. These are intentional platform limitations, not exact visual parity claims.
- Dedicated Turn Back U-turn and Wayfinding Unavailable marks are not supplied here. Use an appropriate custom icon, or `icon = null`; do not treat the default warning triangle as those dedicated marks.
- Held follow-ups [#160](https://github.com/vodoco/kozmos-design-system/pull/160), [#164](https://github.com/vodoco/kozmos-design-system/pull/164), [#166](https://github.com/vodoco/kozmos-design-system/pull/166) and [#168](https://github.com/vodoco/kozmos-design-system/pull/168) are outside this candidate. Their proposed fixes are not claimed here.
