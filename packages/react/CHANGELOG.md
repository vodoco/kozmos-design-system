# @kozmos-ds/react

## 0.21.0

### Minor Changes

- 27f48db: A code to scan, and the card that says what it opens:
  - **QRCode** is new: a text, usually a web address, as a code to scan. `value` is the text and `label` says what the code opens, which is all a screen reader finds: one image with that name. It is black on a white tile in the dark theme and in forced colours too, never mirrored, and its squares are whole pixels of the screen. `size` is the tile, 132 unless you say, and `errorCorrection` is how much of the code can be lost: `medium` unless you say. No text draws nothing, and neither does one too long for a code, which development warns about. Kozmos makes the code itself, so your app takes no library for it. `THIRD-PARTY-NOTICES` has the licence of the one project its encoder takes two tables from.
  - **ScanCard** is new: a QRCode with a `title` and a `description` on a pale grey card, for a place inside another card: a route to take along on a phone. The code stands beside its words, or over them with `orientation="vertical"`. In a narrow card or in large text, the words go under the code.

- 3f26dab: **A place's card keeps what it says to its four corners**, in POIResultCard and so in POIResultList and POIResultGroup. The name is at the top, 4 under the number's or Featured's tab, or 12 from the top without one. The logo is in the top corner at the end, 16 from both edges, and no longer moves down for the tab. The floor, the hours and every other line after the name are at the foot, and the time is level with the last of them. Cards with a number are up to 20 shorter: 80 is now the whole card's least height, its tab included. At an enlarged text size a long time wraps, where it left the name no room. A summary now stops at two lines, as its page says and as iPhone and Android do; the web drew all of it. A badge (`result.badge`) is one or two words in every language, such as "Step-free" or "Barrierefrei": a longer one wraps in its corner and makes the card taller. Your code does not change, and `presentationStyle="legacy"` is otherwise as it was.
- 4d0e405: A route can have stops. Give RoutingInputGroup `onEditPoint` and each point is a place in a field of its own, with its name and level in a small line over it. A circle marks the start, a smaller one a stop and a pin the end. Without it the group is as it was.
  - **Change a place** with a press on its field. Set `editingPointId` and the field is typed in, with the places you pass in `options` under the points: what is on the way, say, and what each adds to it. The arrow keys and Enter choose one, and Escape gives up.
  - **Add a stop** with `onAddPoint`, and take one out with `onRemovePoint`.
  - **Move any point** with `onMovePoint`: drag its handle, press the arrow keys on it, or press it for Move up and Move down. A screen reader hears where the point went.
  - `presentation="hosted"` draws the points alone, for a RouteSetupPanel or a sheet that is the card.

  RouteSetupPanel's `onContinue` may be left out: a step that ends by itself, such as choosing a stop, then has no Continue. A wrapper that calls `RouteSetupPanelProps["onContinue"]` itself needs a check for it first.

- 94b5581: **LocationPin** marks a route's points on the map with the marks RoutingInputGroup's list gives them, so the two read as one. `route="start"` is a ring in the theme's colour, `route="stop"` a smaller grey ring, both centred on their point, and `route="end"` a pin whose tip is on its point. No letters or numbers. `label` is required with it and says which point it is, in your words: "Start, Main entrance". Nothing you have changes.
- 0a00b17: Additions product teams asked for. Each is off until you ask for it, but for one fix:
  - **Tree:** with `metaPlacement="below"` a row's meta stands 4 under its name. It stood straight under it, so a Tag there touched the name. Such a row is 4 taller; a row with no meta is as tall as it was.
  - **NavigationItem:** `badgeVariant="count"` or `"dot"` draws a rail item's `badge` on its icon's corner, where it was a line under the label. A count reads "3" or "99+" and never covers the icon; a dot stands for the words you give in `badge`. Both are read after the item's name.
  - **Table:** `density="compact"` pads a cell by 8 above and below its words, not 16, so a row of one line is 36, not 52. **An app that is compact today will see this:** a Table given no `density` follows the density it is in, as a Button does, so in a compact ThemeProvider or DensityScope its rows and header get shorter. Pass `density="default"` to keep one roomy.
  - **Rating:** `size="sm"` draws the marks for a line of small controls, each 44 to press on touch and 28 in compact density, and `thumbsUpFirst` draws thumbs up before down. The values keep their meaning, 1 down and 2 up, and the arrow keys follow the order drawn.
  - **Dialog and Icon:** `tone` on DialogHeader says what the dialog is about: `warning`, for what may be lost, such as changes that are not saved, `critical`, `success` or `info`. The status's mark stands before the title and a tint of its colour fades out behind it, in the title's area alone. A screen reader hears "Warning", "Critical", "Success" or "Information" before the title, in your language with `toneLabel`. Icon takes `color="warning"`, the same ink.
  - **Tree:** `checkDisabled` on an item of a `checkable` tree turns off its check alone. The row still opens and takes focus, so its rows can be reached; `disabled` closes the whole row, as before. A screen reader hears that the check is off, and no parent counts it.
  - **ResizeHandle** is new: the edge of a side panel, dragged to resize it. Put it between the panel and your page, pass `min` and `max`, and give the panel the width it says in `onValueChange`; `onValueCommit` says it once, when the drag is done. It works by mouse, by finger and by the arrow keys, Home and End. With `collapsible` a drag past half the least width, a press or Enter puts the panel away, and a press or Enter brings it back as wide as it was.
  - **ContextMenu:** `header` on ContextMenuContent holds the picker of what the menu acts on, a Combobox or a Select, for when several things lie under the pointer. It takes the focus as the menu opens; the down arrow goes to the first item and the up arrow back. Choosing leaves the menu open and Escape closes it. Name the menu for the one chosen with `aria-label`, and a screen reader hears the new name once. The header is outside the menu's items, where a field may stand. A menu without one is as it was.
  - **Tree:** `actionsVisibility="always"` draws the actions of every row at rest, not only of the row under the pointer, focused or selected. Ask for it on a touch screen, where nothing hovers. Rows composed in the tree take it too, and a row's own `actionsVisibility` still wins.
  - **List:** `marker="number"` or `"bullet"` makes it a list of words, for steps in order or things in none, in place of a framed list of rows. It takes the style of the text around it, a list may stand inside another, and `start` sets the first number. Use it in an AIMessage for an answer in steps: a screen reader hears a list of so many, where typed numbers were heard as words.
  - **AICompanionPanel:** `actions` puts one or two buttons in the header, before the close: New conversation, say. Focus reaches them before the close, and a long title is cut short before them. Where the reader's text is large for the panel, one and a half times on a phone, they stand under the title, which is then whole.
  - **AICompanionPanel:** `headerVariant="panel"` heads the assistant as one of your own side panels: no mark, no line under the header, and its title and close where the other panels' stand.
  - **AICompanionPanel, AIInputBar:** `density` lets a desktop page ask the assistant for its own sizes: `"inherit"` follows the page, `"compact"` asks outright. The field, the microphone and send are then 40 in a bar 12 slimmer. The bar and the thread follow the panel. Left out, the assistant stays at touch size on any page, as before.
  - **Button:** `variant="ai"` is for what calls the assistant. It draws AISearchButton's colours, still, as its edge and on the icon you give it, with your words in the ordinary ink. Any icon drawn in `currentColor` takes them; an image keeps its own. IconButton takes it too, and SplitButton draws one edge round both halves. A `Record` you keep of every Button variant needs a line for it.

- c9c155c: The assistant says what it is doing. AIMessage takes `activity`, a few words such as "Looking through this building": they are drawn while `status` is `"streaming"` and no word of the reply is here yet, with a light in the assistant's colours passing over them, plain and still under reduced motion. From the first word the reply stands alone.

  **What you'll see:** the three pulsing dots are gone, before the first word and beside the words. A streaming turn with no `activity` and no words says "Thinking", in English, so pass your own in the product's language. If you streamed an acknowledgement as the reply's first words, "Looking through this building…", pass it as `activity` instead: as words of the reply it is drawn as an answer is. In a thread, `activity` is read after "Assistant is replying", and again each time it changes.

- 8ebbd78: A phone on its side, a tablet and a wide window: the map's parts fit the screen they are on.
  - **A category's name takes its tile's whole width, and 3 past it at each side,** before it breaks. The tile kept 4 empty at each side, so "Accessibility" broke in two beside a tablet's map and on a phone 320 wide. A name in a CategoryTile can now stand on one line where it took two, and its row is then 14 shorter. In BrowseCategoriesPanel two names stand 2 apart where both are as wide as that, and further in any other row.
  - **AdaptiveMapShell says what screen it is on.** `onLayoutChange` reports `screen`: `"phone"`, `"tablet"` or `"desktop"`, by the shell's own box, and the same value is on its element as `data-map-screen`. A phone is under 600 wide, or under 480 tall and under 1024 wide, which is one on its side. A desktop is from 1024 wide with a mouse, and from 1600 where the screen's main pointer is a finger, so a tablet on its side is a tablet. If you decide by `presentation` what a phone's map leaves out, such as Exit building or a language switcher, decide by `screen !== "phone"` instead: a tablet has a sheet now, and room at both sides of it. `MapScreen` is the type. An object of yours typed `AdaptiveMapLayoutSnapshot`, in a test for example, now needs `screen`.
  - **MapAttribution draws the logo alone on a phone on its side**, as it does on one held upright. Where the credits' only other place is your information panel, show its button there too, or set `showCredits`. A map 600 to 1023 wide and under 480 tall is read as a phone wherever it stands, on a page too.
  - **The panel has one place on each screen, for browse, a place, choosing the way and the route.** With `panelPresentation` unset, AdaptiveMapShell draws a sheet 353 wide, 48 from the map's start edge, on a phone on its side; a sheet 402 wide, in the middle, on a tablet either way up, with the logo resting on it as on an upright phone; and a side panel on a desktop, 416 at most. On a phone on its side the logo is in the middle of the map beside the sheet, where a button in a bottom corner does not cover it. A phone held upright looks as it did. Before, a map from 720 wide had a side panel, a tablet's among them, and a phone on its side under 720 a sheet over its whole width. `panelPresentation="side"` and `"bottom"` still ask for either at any size; if you ask for `"bottom"` while a route is set up, previewed or walked, take it away, so that the route has a desktop's panel too. `panelSizing="content"` still fits the sheet to what it holds; on a phone on its side and on a tablet the sheet has its grip then, and goes down to `collapsed` by it.
  - **The turn stands with the route, and a desktop draws none.** A ManoeuvreCard in `topBar` is above the sheet and as wide on a phone on its side, and in the middle on a tablet. On a phone on its side a sheet pulled up takes the turn's place until it goes down again. On a desktop AdaptiveMapShell does not draw a ManoeuvreCard at all: the directions there are the route's steps, so put RouteSummary in `panelHeader` and the Itinerary in `panel`, and the steps scroll under the summary. Without them a desktop shows no directions. Any other top bar stays across the map; one that holds a ManoeuvreCard and a notice together goes as a whole there. What a panel holds with nothing in it to press, such as those steps, is a stop for a keyboard while it scrolls, so its keys can scroll it.
  - **RouteSummary has a close for a route with no walk to end.** Where the app has no live position, as on a desktop, pass `onClose` in place of `onEndRoute`: a close stands in End's place, in the panel's corner, and `closeLabel` names it ("Close directions").
  - **A route part first in `panelHeader` has its button 8 from the panel's corner,** as it has first in `panel`.
  - **MapInfo opens over the map's end from 600 wide**, on a desktop, on a tablet and on a phone on its side, where it stood beside a smaller map from 1104 and covered the whole page below. The map keeps its size and AdaptiveMapShell its layout while the information is open, and at least 216 of the map stays in reach. The information covers the controls at that end until it closes, and an Escape pressed in one it covers closes it. It is not modal there; below 600 it still covers the page.
  - **A notice in MapStatusPill takes one line where the map has room for it.** It broke at 256 at every width; it now grows to 416 (26rem) before it breaks, or to the gap between AdaptiveMapShell's bottom corners where that is less, as on an upright phone, which looks as it did.
  - **Two ways in a RoutePreviewPanel under 381 wide share its width,** each 136 or more, where the second was cut. A phone on its side has such a panel. In a wider panel each is 224, as before.
  - **RoutePreviewPanel's options keep their place as the panel's width changes.** In Safari they could open at the last way, with the first cut off: the list fitted for a moment before the map's panel was measured, and Safari followed its last option as it narrowed. Right to left, a list already scrolled moved on by one when it narrowed.
  - **Back and Start are in view without a drag on a short screen.** In AdaptiveMapShell's panel, RoutePreviewPanel's buttons and RouteSetupPanel's Continue stay at the panel's edge while the part is taller than the panel, and the rest scrolls under them. RouteSetupPanel's Continue now sits in a `div` of its own.
  - **What RouteSetupPanel says stands right under its title,** 4 below it, as one block beside the close. `description` was under the close's row, 24 below the title, and took the panel's whole width; it now wraps before the close, and a panel with one is 20 shorter.
  - **MapInfo's button can stand in AdaptiveMapShell's own corner.** With `triggerPlacement="shell"` the shell inside MapInfo draws it under what `controlsTopEnd` holds, so Exit building stands above Information and neither covers the other. Left out, the button is over the map's top end, as before.
  - **RoutePreviewPanel and RouteOptionCard are marked "Not in the SDK yet"** (decision 357), in React's, Vue's, SwiftUI's and Compose's docs and in the types. Use them only when they are asked for by name: directions go from From and To (RouteSetupPanel) straight to the route (RouteSummary), and step-free is a button on the map (MapControlsGroup). Their names and behaviour are as they were.

- 37e430a: The swatch in ColorPicker's field is Figma's (decision 294): a 24 square with corners of 6, 10 from the field's start, filled with the colour to its one ring in Chrome, Safari and Firefox. It was 32, with the browser's own padding and edge drawing a second rectangle inside it. The text starts where it did, and the panel and its presets are drawn as before.

  On touch its target is still 44, centred on it, so it now starts at the field's own edge. With a mouse it is the 24 the swatch draws.

- 230345c: `ColorPicker`'s hue and opacity are Kozmos's `Slider`, and its format and palette Kozmos's `Select`. They were the browser's own controls. The hue slider's track now shows the hues and the opacity's runs from clear to the colour: no browser drew either on the old ones. The value boxes fill their row, and the opacity's box holds the number alone.
  - On a touch device each of the four now takes a press anywhere in its 44: a slider moves and a list opens. A press outside the old controls' own 20 and 36 only gave them the focus.
  - The hue, the saturation and the lightness hold what you choose. Eight bits a channel hold fewer colours than those have steps, so on a dark, pale or grey colour the step was read back as the one before: an arrow key left the slider where it was, a hue of 360 went to 0, and black and white lost their saturation.
  - The sliders and lists send the analytics events those parts send, `slider_value_changed` and `select_value_changed`, beside the picker's own `color_changed`.
  - Code that reads the panel's `<select>` or `<input type="range">` finds a button that opens a list and a `role="slider"` in their place.

  `Slider` on a touch device takes a finger's press in all of its 44 in Chrome. With a button 16 under it, Chrome gave the button every press from 2 to 4 below the slider's 20.

  `Select`'s value starts at its start when it is too long for its box. It was centred.

- 44fac66: `ColorPicker` takes `labels`: the picker's own words in your app's language, the two sliders' names and every name a screen reader reads. One you leave out stays English. `ColorPickerLabels` is its type.

  A finger that moves on `ColorPicker`'s square chooses a colour. The page took the move and scrolled.

  The boxes in `ColorPicker`'s panel keep what is typed until they are left, then show the colour that stands. An emptied number box waits for a number, where it was 0 at once and the colour with it; 500 for a red is taken as 255 and stays 500 until you leave; half a hex goes, where it stayed. While half a hex is typed in the field of a picker that keeps its own colour, the panel keeps the colour there was, where it showed #135BEC. A box in focus has the ring of every other field, not the browser's.

  A drag on `ColorPicker`'s square or hue sends analytics one `color_changed`, as it ends, with the colour it ends on. It sent one for every step. A choice that leaves the colour as it was sends none. `onValueChange` is called as before.

- 6f359bc: In compact density, a button's corner and its symbol follow its size. On touch, the default, every corner is 16 as it was and your symbol is drawn as you give it, and SDK parts, which stay touch at any density, do not change.
  - **IconButton** has 10, 12 and 14 on its 28, 32 and 40. **Button**, **ToggleButton** and **SplitButton** have 12 on 32 and 14 on 40, and keep 16 on 48. At 16, a 32 one had round ends.
  - **A symbol is no larger than its button has room for.** In compact it is at most 16 in an **IconButton** of 28 or 32 and in a **Button**, **ToggleButton** or **SplitButton** of 32, and at most 20 in one of 40. An icon from `@kozmos-ds/icons` draws itself at 24, so in a 28 button it stood 2 from the edge. A smaller one stays as it is, and you change nothing: a size you wrote for this can go.
  - **A close** is 32 with a corner of 12, so it is 12 from the top and the side of its card, where it was 14, and the title is level with it. Dialog keeps its height; the header of a Drawer, a BottomSheet or a TourStep is 2 shorter.
  - **SegmentedControl** at `sm` has a track of 14 and segments of 10. Its corners are the control role's now, at any density, where they were written as 16 and 12: they look the same unless your product sets that role, and then they follow it as a button's do.
  - The 24 buttons in a Notice and a Toast have 8.
  - At a reader's larger text, a title is level with the close beside it. At twice the size a TourStep's was 8 higher and the others' 4 lower.
  - The corners are the density's tokens, `--density-control-radius-share-*` and `--density-icon-control-radius-share-*`, each a share of `--semantics-radius-control`, so a product that sets that role still sets every button's corner with it.

- 6dc9e58: A button in a card's corner is as far from the top as from the side, and the card's corner runs parallel to the button's. Every card with a close, or another button, in its top corner now has a corner of 24, its button 8 from both edges, its title level with the button, and its contents 16 in. One prop changes: RouteSummary's `onEndRoute` is optional in both layouts.

  **Dialog and Drawer: your content is 16 in from the edges, not 24.** It is 16 wider, and a dialog or a drawer is shorter by about 24 and 14. A child of yours that reached the edges with `-mx-6` or `-mb-6` needs `-mx-4` or `-mb-4`.
  - **Dialog, Drawer and BottomSheet** had a corner of 20. The close was 24 in on a Dialog and 16 in on a Drawer. A BottomSheet's was at the sheet's very edge, its cross out of the middle of its target; its title now sits beside it, so the sheet is 19 shorter. Without a close, a title starts where it does with one.
  - **POIDetailPanel** on a card of its own (`inline` and `panel`) had a corner of 16, and its close was 16 in with the name above it. In the map shell's sheet it is as it was.
  - **WayfindingCard** had a corner of 20, and **RouteSetupPanel** and **RouteSummary** on a card of their own had their button 16 in or in the middle of the side. Hosted, they are as they were.
  - **RouteSummary's estimate layout** draws End only when you pass `onEndRoute`, which is now optional; an app that passes it keeps it. It is a rounded square of 48 in the middle of the card's height, 8 from the top, the foot and the side, and the card is 16 shorter with it. It was a circle of 44 at the top.
  - **SaveLocationCard**'s contents are 16 in, not 20, with the note's button in the corner.
  - **TourStep** had a corner of 16.

- c1c8875: Everything disabled is drawn in one grey and never faded, every read-only field is grey, and Rating's stars are easier to press. No prop changes. Three to look for in your own screens:
  - **Rating's stars are 44 apart, under a mouse as on touch.** Each star to choose is a target of 44 by 44 with the star, still 24, in its middle, so five are 220 wide and 44 tall; under a mouse they were 136 by 24. Where a longer scale has less room than it needs, ten stars on a phone, they go on to a second row. A read-only rating is as it was, and so are the thumbs.
  - **A read-only field is filled grey**, the disabled field's fill, with its value in full ink: Input, PasswordInput, Textarea, NumberInput, OTPInput, Search, Combobox, MultiSelect, ChipInput, ColorPicker and the date and time fields. It was white, as a field you can type in is. SearchBar stays white.
  - **A disabled part shows no colour of its own.** A chosen Checkbox, Radio, Switch, Chip, ToggleButton or day was a pale blue; it is grey. A chip or a tile with a category's or an emotion's colour is grey too.

  What a disabled part is drawn with: the fill, the words and the icons of a disabled Button, `--semantics-disabled-fill` and `--semantics-disabled-foreground`, with the subtle border. A field keeps its own border. If you theme those two tokens, the controls follow. A few parts take the grey beside them, from the background and foreground scales: a chosen segment, a switch that is on, a radio's dot, a slider's range and ring, a lone disabled tab, and a ToggleButton that is not pressed. By part:
  - **Fields:** Textarea and Select were white at half strength; they are filled grey as the others are. A field's label and the message under it stay as they are, as before. A colour field's swatch shows its colour in full.
  - **Checkbox, Radio, their cards and tiles, and RouteOptionCard:** not chosen, no fill and a pale edge; chosen, filled grey.
  - **Switch:** pale off, a step darker on.
  - **SegmentedControl:** the chosen segment is a step darker than its track.
  - **NumberInput:** its two steppers take the field's fill, so a mixed number's are white and a disabled or read-only one's grey.
  - **Calendar, DatePicker and DateRangePicker:** a month arrow that works is in full ink, with the hover fill under a mouse, and one at its limit is grey; both were grey, the second faded; a disabled calendar's days are grey, the chosen one filled grey.
  - **Listbox, Menu, Tabs, Tree, NavigationItem, Slider, FileUpload, LanguageSwitcher, CategoryTile, LocationPin and a POIResultCard that cannot be chosen:** grey words and icons at full strength, a menu row's shortcut too. A logo or a photo in one is still dimmed.

  In Windows' high contrast mode, which keeps only the system's own colours, everything disabled is the system's grey.

  A stylesheet of yours that undid the old fading, `disabled:opacity-100` on a Kozmos control, does nothing now and can go.

- 647815c: **FileUpload's events no longer carry a file's name.** `files_selected` sends how many files were
  chosen, in `count`, and `file_removed` sends nothing with it. Both sent the names, in `names` and
  `name`, and a file's name can be personal ("Passport, A. Person.pdf"). The events themselves, and
  what `onFileSelect` and `onFilesChange` give your app, are as they were. An app that counted on the
  names takes them from its own callback.
- 5243369: Lists, notices and navigation look as Figma draws them, and on a phone as the phones' own do. No prop changes. Four to look for in your own screens:
  - **A toast is at the bottom on a phone.** Under 640 wide a toast stood along the top; it stands along the bottom, 16 from both sides and from the safe area, and rises from below. The newest is the lowest. Over a bottom bar it covers the bar while it shows: lift it with the Toaster's `style`, `{ bottom: 64 }` over a BottomNavigation.
  - **A dialog's buttons are a row on a phone too.** `DialogFooter` stacked them full width under 640; they stand in a row at the end, and stack only when their labels do not fit. `layout="stacked"` is as it was.
  - **Tabs fill the width on a phone.** Under 640 a TabsList that fits is as wide as its space, its tabs one width. Beside another control in a flex row it is as wide as its tabs, as before. A display class of your own on the list, `grid`, still wins.
  - **A Timeline's dots are plain.** Each event has a blue dot of 10 and no ring round it, a line of 2 between the dots, its time at 14, its title at 16 and its description at 14, on lines of 20, 24 and 20. An event is shorter by about 14. Right to left the dots and the line are at the right: they stood at the left, away from the words.

  The rest are smaller:
  - Pagination's words, numbers and chevrons are the default ink, not the theme's. The current page is as it was, white with a blue edge and number, and turns grey under the pointer as the others do.
  - An Alert's title is 14 medium on a line of 20, not 16. Its icon is 16, whatever size it is given, 8 before the words, and on the middle of the title's line.
  - An Accordion's title is 14, not the size of the page's text, over an answer in the muted ink. Its chevron is muted too. A disabled or loading title is grey; a disabled one looked like the others.
  - A compact Tree's rows are 44 on touch, as the default's are. Under a mouse they are 32, as they were. PageUp and PageDown, and a virtualised tree's room, go by the rows' real height; on touch they counted rows of 44 as 40.
  - A Stepper's lines are 2 thick with round ends.
  - A Breadcrumb's names stand 8 from the chevrons at every width; it was 6 under 640 and 10 from there.
  - The chevron of a menu row that opens another menu stands 8 clear of the words. In the widest row it touched them.
  - Toasts shown together stand 8 apart; they touched. What shows round a toast takes a press.

  In Windows' high contrast mode a Timeline's dots and line and a Stepper's lines are drawn; they were lost with their fill.

- 27d385f: **A long name in a list takes up to three lines** in Listbox, Combobox, MultiSelect and RoutingInputGroup's places (decision 352), then ends in "…". It was cut at one. What stands at the row's end, a time or a distance, stays there. A word wider than its line ends in "…" on that line, and the words after it follow. Rows whose names fit on one line are as they were. A list with long names is taller, up to its own `max-height`, where it scrolls as before.
- f040c94: AdaptiveMapShell's logo and credits never move (decision 296). They stand centred at the bottom of the map, or just above the sheet and move with it, in the same box with and without controls and messages. Every control keeps its own place too, as if there were no logo. A status, a toast or a route notice in the `status` slot is drawn over the logo and credits instead of raising them, and on a narrow map, where the two bottom corners leave them no room, the corners are drawn over them, where the credits stood above the corners. What is on top takes the press, on touch too. A keyboard still reaches a covered credit's link: while its focus is in the credits, a status moves off them, and they are drawn in front of a control. Beside a side panel the credits have the map's whole width, so controls no longer cut their line or make it scroll. A press beside what they draw is the map's: their empty row took it before. On a phone the credits belong in the Information panel, as they have since decision 246; `showCredits` is unchanged. `onLayoutChange`'s `occlusions` lists the same rectangles, and `attribution` now spans the map's width, under the `status` and `controls` that reach it; the camera's padding is what it was without a status.
- fe8cba1: More additions product teams asked for. Each is off until you ask for it:
  - **EmptyState:** `titleLevel` makes the title a heading of that level, from 2 to 6, for an empty state that is a page's main message ("Page not found"). A person who reads by headings finds it. It looks the same; with no `titleLevel` the title is text, as it was.
  - **PageHeader:** `leading` is a place before the title for a client's logo or an Avatar. Its middle stays on the middle of the title's first line, whatever its height, and so do the actions. It is outside the `h1`, so the heading is the title alone and an Avatar's initials keep their own type.
  - **DescriptionList:** `maxLines` on a DescriptionListItem holds a long value to its first lines, with a "Read more" link under it that shows the rest and "Read less" that folds it again. The link is there only where the value runs past those lines, and starts where the value does. `readMoreLabel` and `readLessLabel` are its words in your language.
  - **MapEditToolbar** (`@kozmos-ds/react/dashboard`): `openTooltip` takes an item's id and shows its tooltip, or the reason it is unavailable, with no pointer or focus on it. `mapEditToolbarItem(toolbar, id)` is one item as a ref for a TourStep's or a Backdrop's `target`, so a tour points at it without looking in the page; while the item is in the More menu it is the More button.
  - **Hotspot** is new: a dot on the corner of the control to press. It ripples three times as it arrives, keeps a still circle, and ripples once more when the control is hovered or focused; with motion reduced it is still. `target` takes what TourStep's `anchor` takes: an element, a ref, a virtual element or a rect. It follows the control, is drawn over a Backdrop, and never takes a press meant for the control. `visible={false}` fades it out.
  - **TreeSelect** is new: a field that picks one item of a tree. It is Select's field, showing the path to the choice ("Healthcare › Clinic"), cut at its start when it is longer than the field. Its list is a Tree, which opens at the choice with its branch open, and the chosen row ends in Select's check, after its `meta`. `data` is Tree's, and `value`, `onValueChange`, `placeholder`, `label`, `error`, `required`, `disabled`, `readOnly` and `name` are the other fields'. Any row can be chosen, or with `leavesOnly` only a row with nothing under it.
  - **Tokens:** `--semantics-motion-easing-in-out`, `cubic-bezier(0.42, 0, 0.58, 1)`, a curve that is the same at both ends, for what grows or fades in place. It is `SemanticsMotionEasingInOut` in TypeScript and `semanticsMotionEasingInOut` in Swift and Kotlin. Nothing that moves today changes its curve.
  - **CategoryTile** reports a press to analytics as `category_selected`, with `categoryId`, as SwiftUI's and Compose's do. BrowseCategoriesPanel's tiles do too. An app with no `AnalyticsProvider` sends nothing.

  One look changes without being asked for:
  - **Tree:** in a `divided` tree with `rowFill="band"`, the selected row now has a mark at its start, 2 wide in the theme's colour. Its fill alone was hard to tell from an open row's (1.13:1 in the light theme). No row moves, and every other tree looks as it did.

- 67e94d3: A kiosk, a screen on a stand that many people use: a size of its own, a map shell for it, and the parts it needs. None of this changes a screen of yours until you ask for it.
  - **The `kiosk` density** is new, on ThemeProvider and DensityScope: everything Kozmos draws inside it is 1.8 times as large, its text, spaces and corners with it, for a screen read and pressed at arm's length. A map in AdaptiveMapShell or MapView keeps the page's own pixels, and the pins and overlays on it take the kiosk's size. A `100vh` of yours inside it is 1.8 windows tall: divide it by `var(--kozmos-zoom, 1)`.
  - **A kiosk's browser** is Chrome or Edge 128, Firefox 126, or Safari 26.4, or later. Safari's zoom leaves a `rem` in `gap`, a grid's tracks and `translate` as it was, so Kozmos writes those as so many times `--kozmos-rem`, a length of `1rem` every provider sets. Yours to use as well; ThemeProvider's page says where.
  - **AdaptiveMapShell has a kiosk's layout** in that density. Its panel is one card in the middle of the map's foot: low and 760 wide on a wide screen, 402 wide on an upright one. It is as tall as what it holds and three fifths of the map at the most, with no grip, and no turn is drawn. `screen` is `"kiosk"` there, a fourth value of `MapScreen`, so a `switch` of yours over it that names every screen needs one more case.
  - **`columns`** on BrowseCategoriesPanel, POIResultList and POIDetailPanel lays a wide panel's tiles, places and details side by side. Left out, each is as it was.
  - **`extra`** on MapInfo and MapInfoPanel is content of yours at the information's foot, such as a code that opens the map on a phone. On a kiosk the map beside the information is dimmed, and a press on it closes the information.
  - **OnScreenKeyboard** is new: a keyboard drawn on the screen, for a screen that has none of its own. It types into the field you give it as a real one does: at the caret, as `input` events, and Enter is the field's own. The field keeps the focus. It has English, German, French, Spanish, Turkish, Russian and Arabic, and takes an alphabet of yours. A phone or a tablet brings its own keyboard, so this is on the web only.
  - **SearchMatchList** is new: the few best matches under a search while someone types, each with its typed letters marked, where it is and how far. It takes the items a POIResultList takes, and keeps its room, so the keyboard under it stays where it is. On the web only, as the keyboard is.
  - **InactivityPrompt** is new: it asks "Still there?" when nobody has touched the screen for a minute, counts twenty seconds down, and tells your screen to start over for the next person. A finger, a key or its button says someone is there. On the web only.

  Dialog's and Drawer's descriptions keep their place in a page that spaces its own paragraphs out.

  MapInfoPanel's close is black in a pale edge, as a place's and the assistant's are. It was a blue cross with no edge, at 24, and is at 20. Its `button_clicked` event says `outline` and `neutral`, where it said `ghost` and no emotion.

- 0a60a4e: Parts for an app a person installs and checks equipment with. Each is new or off until you ask for it:
  - **LocationPin:** `status` marks a thing with a state, not a search result: a disc in the tone of `neutral`, `success`, `alert` or `danger`, each with a glyph of its own, its centre on the point. `icon` is drawn in place of the glyph. `label` is required with it and says the state in words. With `selected` it is the numbered pin, with its `number` where it has one. The type of a pin with a `status` is `LocationPinStatusProps`; `LocationPinProps` is what it was.
  - **LocationPinMove** is new: where a thing stood before it was moved. It draws a dashed ring on the old point and a dashed line to the new one, where its pin stands. `from` and `to` are the two points in pixels, as your map projects them, and `label` names the ring.
  - **SignalMeter** is new: how strongly a thing is heard now, on a bar that fills from 0 to 100. `tone` colours it, `reading` stands over it in a Tag, running its own way on a right-to-left page, and `description` under it in muted words. A screen reader finds one meter that says one sentence, `valueText`, and isn't told each time the reading changes. With motion reduced, by the system or by DesignConfigProvider, the bar is still.
  - **MapHeaderScrim** is new: a blur of the map behind the words at its top, 180 tall and fading out below, with no tint and no edge. Put it over the map and under the words. With transparency reduced, by the system or by DesignConfigProvider, it is a plain fade of surface 0. Write on it in the text ink: muted and theme-coloured words don't reach 4.5:1 on a blur.
  - **CompletionBurst** is new: the moment a long piece of work is done. A tick, or the `icon` you give, stands on a disc in the success colours, and sparks fly out from it once, in 0.46 seconds, and stay where they land. A new `key` plays it again. With motion reduced it is still from the start. It is decoration, so your own words say what is done.
  - **ScannerViewfinder** is new: what is drawn over a camera while a person scans a code. Your picture is dimmed but for a clear square 250 wide, under a close button and a title, with a card for your hint and one way on without the camera. Pass `detected` when your scanner has read a code, and the square turns green with a tick. It never opens the camera and never reads a code: your app does both.
  - **CameraViewfinder** is new: the same frame for taking a photo, with a clear square 326 wide, a card for your hint and a shutter 72 across with your words under it. Pass `busy` while your app takes the picture: an arc turns on the shutter, it keeps focus and hears no second press. It never opens the camera and never takes the picture.

- d36c397: **Breaking for icons drawn by name:** POIDetailPanel takes the icons its places use, `icons`, as POIResultCard takes `hostActionIcons` (decision 290). It draws a host action's, a service's, a group item's and a tag's `iconName` only from the components you give it; a name with no component draws no icon, and its label stands alone. It looked every name up by itself, which put all of Kozmos's icons in any app that showed a place: with its dependencies the panel is 19.6 KB gzip now, and was 41.6. Pass the icons your places use:
  - before: `<POIDetailPanel details={details} />`
  - after: `<POIDetailPanel details={details} icons={{ wifi: Wifi, "map-01": Map01 }} />`, the components from `@kozmos-ds/icons`.

  An app whose places name no icon, or whose items carry an `iconUrl` that loads, changes nothing. A summary fact's icon still comes from its `kind`, and `Icon`'s `name` is unchanged. SwiftUI and Compose still draw `iconName` by themselves.

- 70f48c5: Places and the map look as Figma draws them, and as the phones' own do. SaveLocationCard gains four props for its words, and FloorSelector's stepper is deprecated. Five to look for in your own screens:
  - **At the top of the map shell's panel, a close is in the panel's corner.** POIDetailPanel in its `sheet` presentation, and a hosted RouteSetupPanel and RouteSummary, start at the panel's very top: the button is 8 from the top and the side and the words 16 down. On a sheet the button is beside the grip, not under it. It holds for a part that is first in the panel, under no `panelHeader`; anywhere else the parts are as they were. RouteSetupPanel and RouteSummary measure from the 16 you give their sides. On a card under 352 wide, three buttons stand under the grip and the name comes down level with them.
  - **The map shell's panel has a corner of 24.** It was 20.
  - **A place's other buttons are black on a subtle edge, not grey.** Go is the one coloured button. This holds for POIDetailPanel's header and actions, a result's actions, the gallery's arrows, RouteSetupPanel's close and SaveLocationCard's Remove Location, which were blue, and a Button with `variant="outline" emotion="neutral"` in POICard's `actions`. Your neutral Buttons elsewhere are as they were.
  - **A pin's name is outlined words.** `externalLabel` was drawn on a white pill with an edge and a shadow. It is 12 medium on one line, outlined in the background colour, as the map's own names are.
  - **POICard is as tall as Figma's.** Its picture is 140, not 192, its words and actions are 16 from the edges, not 24, and its subtitle is regular. The name's letters are no longer drawn closer.

  FloorSelector's `compact-stepper` is deprecated, with `previousFloorLabel` and `nextFloorLabel`: use `variant="collapsible"`. It draws as it did.

  SaveLocationCard takes `saveLabel`, `removeLabel`, `routeLabel` and `editNoteLabel`, which keep the English words when they are left out.

  The rest are smaller:
  - FloorSelector's lists draw their levels in black, not the theme's colour, 4 apart; under the pointer a level is on the hover grey, where its words turned a darker blue. The level tile no longer stands 2 lower than its box where it is a page's own child.
  - MapAttribution's credits are 11 on a line of 14, not 10 on 12.
  - A place's card leaves 16 under whatever is last. It left 8 under a message, 24 under pictures, and 20 more under a restriction, services or pictures when `details` held no section. Pictures are 20 from the section after them, as sections are from each other, not 28.
  - MapInfoPanel's credits are 8 apart. They touched, and each may be a link.
  - RouteSetupPanel's close has an X of 20, as POIDetailPanel's, not 24.
  - MapControlsGroup keeps its controls at the end, whatever their widths.
  - Opening hours have a chevron of 16 at the end of their row, which turns as they open, not the browser's triangle at the start. In Safari the row is 44 tall, as elsewhere; it was 68.
  - CategoryField's default count says "1 place", not "1 places".
  - SaveLocationCard's title is drawn with the letters' own spacing.
  - Right to left, CategoryField's room at its sides, CategoryTile's count and POICard's words mirror.
  - In Windows' high contrast mode a pin's name stands on the system's background, and a disabled one is the system's grey.

- 69adc27: An open POIResultGroup scrolls inside itself: Show more turns into Hide, in its place, and the members scroll between the group's top and it, so a search that finds 250 places of one name is folded from anywhere in them (decision 293). There is no new prop and nothing to turn on. A closed group, and a group with nothing to fold, are drawn as before.
  - **As tall as there is room for:** an open group is at most as tall as what its list scrolls in shows, or the window where the page scrolls the list, and follows it when that changes. One that needs less takes less. Where one whole member and Hide do not fit together, it is as tall as it needs, as before.
  - **It opens and closes in one movement, on the standard motion:** its height, and the list bringing its top into view. Pressed again on the way, it turns back. Its members stay drawn until it has closed. Only the list's own scroller moves, a scroll of the product's or the visitor's on the way has the list, and with reduced motion, or a duration scale of 0, it jumps. When the product holds `expanded`, it moves once the prop has changed.
  - **At its last member the scroll goes on to the list,** so the next group is reached without Hide.
  - **In AdaptiveMapShell's sheet Hide stays in view at every detent,** the peek included where it shows that much of the content, and the same member stays at the group's top as the sheet moves. Below the tallest detent the list cannot scroll, so there the members give way to Hide, down to less than one. A drag on the group is the sheet's below the tallest detent; at it, a drag down scrolls the group back, then the list, and only then pulls the sheet.
  - **By keyboard, Escape goes from a member to Hide,** which says so (`aria-keyshortcuts`). A dialog around the list keeps its own Escape.
  - **A selected result comes into view in its group,** and the group in the list. A group and a selected result both stay clear of what the list's scroller says a bar covers, with `scroll-padding`.

- 6bc2e40: The routes and the assistant draw what the design system's own rules say. No prop changes.
  - **RouteSummary's Start** is a Button like every other: 44 tall, a corner of 16, words of 14 medium, no shadow. It was a pill of 48 with words of 16 semibold, so a card with a Start is 4 shorter. A label of two lines no longer meets the button's edge.
  - **WayfindingInputRow's swap** is a rounded square, as every icon button is. It was a circle.
  - **AICompanionPanel's close, RoutePreviewPanel's Back and WayfindingCard's close** are black in the pale edge, as a place's buttons are, so the one button in colour is the one that goes on. The first was grey, the second blue, and WayfindingCard's a blue X of 16 with no edge; it is 20 now.
  - **RoutingInputGroup's marks** each stand in the middle of their own field, and the lines between them fill what is left. The pin stood 13 below its field's middle, and further with every stop, so a card with stops is shorter.
  - **RouteLocationField's field** stays where it is when Clear search or Cancel appears. It moved down by 24. The two are drawn on the label's line, and each still takes a press 44 tall.
  - **The line over a Combobox's `popupActions`** is straight to its ends. It bent down with the row's corners.
  - **DirectionStep** and **DynamicIsland** cast no shadow.
  - **A disabled AISearchButton** is grey all over, and its ring stands still. The ring kept its colours and kept turning.
  - **A disabled AIInputBar** takes the disabled roles, `--semantics-disabled-fill` and `--semantics-disabled-foreground`, in its field, its hint and its microphone, so a theme that sets them reaches these too. Their greys are the same.
  - **RouteOptionCard's warning** starts at the start right to left. It stood at the far side of the card.
  - **In forced colours** a plain RouteProgressRail, a ManoeuvreCard on the theme's fill, WayfindingInputRow's fields, a DynamicIsland, a UserMessage, a streaming answer's dots and an AISearchButton have a line. They were drawn by a fill alone, which forced colours take away. AIInputBar's field and AICompanionPanel no longer have a second box round them there while nothing in them is focused.

- f8be37d: SaveLocationCard's disc is the page's background in a thin Border / Subtle ring (decision 295), so it follows a product's theme. It was white, or black at half strength in the dark theme, in a ring of black or white at an alpha. A saved place's disc keeps its theme fill, in the same ring.
- 5c2da21: A left or right Drawer never covers the whole page. At least 48 of the page stays beside it, at every width, density and text size, and a press there closes it, unless your `onInteractOutside` keeps it open. On a phone 360 wide the drawer is 312; it was 360, with nothing to press beside it.

  It is a `max-width`, so it also holds a `w-*` class or an inline `width` of your own on a narrow window, and takes nothing from a wider drawer on a wide one. A `max-w-*` class of your own replaces it. Top and bottom drawers, BottomSheet and an inline drawer are as they were.

- 890bab8: **Breaking default:** AdaptiveMapShell's side panel opens at the start, no longer at the end (decision 297): the left in English, the right in a right-to-left page, as Pointr's web SDK opens its search, results and place details. To keep the panel where it was, pass `panelPlacement="end"`. An app that already passes `panelPlacement` sees no change, and neither does a bottom sheet, which spans the map. What the shell places against the panel changes sides with it: the `controls` column stands at the end beside a side panel, as it does over a sheet, and the camera's padding for the panel moves to the start's edge. With two regions around a vertical hinge, the panel takes the start one. The top start is now the panel's, so the Exit building recipe goes to `controlsTopEnd`, above the map's information, and the search goes inside the panel.
- 87c0ba3: The small parts look as they do in Figma, and as SwiftUI's and Compose's do. No prop changes. Three to look for in your own screens:
  - **ToggleButton is as tall as a Button of its size:** 44 at every size on touch and 32, 40 and 48 in compact density, where it was 32, 36 and 40 in both. A toolbar of them is taller by the difference. A height of your own smaller than that no longer shrinks one, as it does not a Button; a larger one still holds. Its words stand 12, 16 and 24 from its sides by size; they stood 8, 12 and 12.
  - **ToggleButton has a grey fill at rest.** With none it read as plain words on a phone, where nothing hovers it. An `outline` one keeps the page's fill, with the subtle border and no shadow.
  - **Link is underlined at rest**, not only under a mouse: its colour alone did not tell it from the words round it. Under the pointer the line is heavier. The line stops at the last word of an `external` link, before the icon, whatever the font. Where a list of links should have none, `className="no-underline"` takes it off.

  And by part:
  - **SplitButton:** its menu half is 44 wide on touch, a full target, where it was 32; compact is 32 as it was. One line parts the halves in every variant, in the words' colour at 32%. The shadow under the whole is gone.
  - **Chip:** the pale border of every other container, not a field's darker one. A `brand` chip at rest takes the theme's own steps, 0 for its fill, 200 for its border and 700 for its words, so in dark it is a deep blue where it was near black.
  - **Badge:** the counter on a `secondary` badge has a pill that shows, the page's colour on the badge's grey. In light it was the same grey as the badge.
  - **Avatar:** initials are 14 medium on a darker grey, `background/200`; they were 16 regular on `background/100`. A small one keeps 12.
  - **Skeleton:** a band of light passes across it, as on the phones, where the whole of it faded in and out. It stands still under reduced motion, as before.

  In Windows' high contrast mode, which draws no fill of the page's own, a ToggleButton and a Skeleton are outlined, a Progress bar shows how much is done, and a pressed ToggleButton, a chosen Chip and a chosen segment are the system's highlight. None of them showed there.

- 1190977: **ChipInput's events no longer carry what was typed.** `entry_added` and `entry_removed` are still
  sent, one for each entry, without the entry in `value`: a list someone types is often e-mail
  addresses. What `onValueChange` gives your app is as it was. SearchBar's `search_initiated` still
  carries the words searched for, in `query`, and its page now says so.
- a06430f: What stands inside a field stands evenly in it.
  - **Chips in a MultiSelect and a ChipInput** have the same room on every side: 8 in a field of 44, 6 in a compact one. They stood 9 from its side and 6 from its top.
  - **A Chip's remove** is 12 from its words, as in Figma. It was 22, so a chip to remove is 10 narrower and more of them fit a row.
  - **ColorPicker's presets** are rounded squares of 32 with a corner of 8, as the swatch in its field is one. They drew as circles, or as ovals where the panel was wide. The first stands on the panel's start edge and the last column on its end.
  - **ColorPicker's numbers** are in the middle of their boxes. The browser's own up and down buttons no longer take room beside them; the arrow keys still step a number.
  - **A Slider's label** is as far from its thumb as any field's label is from its field. A Slider is as tall as its thumb, 20: it took 8 under a mouse, where the thumb touched the label, and 44 on touch, where it stood 18 away. On touch its target is still 44, drawn by nothing and reaching past it. A layout that counted on those heights moves by the difference.

### Patch Changes

- 450c63a: The stylesheet is half a kilobyte smaller, compressed. Eight copies of a BottomSheet's title rule, which no browser could read, are gone. A sheet's hidden title no longer takes the padding of a shown one.
- 6b671be: A Button with an outline or on glass is as wide as a filled one: its line stands inside the padding, as on the iPhone, on Android and in Figma. It was 2 wider. A SplitButton with an outline is as wide as a filled one too.
- d472fbc: AIInputBar is as narrow as the row or the grid column it is in. Its field asks for twenty characters' width, and the bar could not be narrower than that: in a narrow grid column it stood out at the side, by 65 px in Firefox with a wide font. Where the bar has room it draws the same picture.
- 727dbd8: A tap above or below the words in the assistant's bar reaches its field (GAP-575). AIInputBar's field was as tall as its line, 20, inside a pill 44 tall, so a finger on the pill over or under the words focused nothing in Safari and Firefox, and a mouse nothing in any browser. The field is the pill's full height now, over its padding and its edges, as SearchBar's is; its words stand where they did, a taller line grows the pill as before, and the bar draws the same picture.
- 973795c: AIMessageList keeps the reader's place as older turns are added above it, at
  the very top of the thread too, where no browser did, and in Safari anywhere
  in it. A product that loads history as the reader scrolls up adds the turns
  and does nothing about the scroll position; one that restored the position
  itself should stop doing so. An earlier turn growing, or a "loading" row going,
  moves nothing the reader reads either. A visitor's old message in history
  taller than the thread was is no longer taken for one just sent. With
  `followLatest={false}` the thread still scrolls nothing.
- f7abd4f: A pointer over the button of a read-only field shows again in light: its grey was the field's own, so Input's copy, toggle and edit and PasswordInput's reveal showed nothing. It is the next grey there now. Dark is as it was. CodeBlock's copy mark is grey, and dark under a pointer, as Figma and both phones draw it. It was blue.
- 936ec55: Calendar, DatePicker and DateRangePicker keep focus on the month button that was pressed. It was lost with every press, so a second press from the keyboard did nothing. At the last month, where the button turns off, focus goes to the day. The month's new name is now said to a screen reader too.
- b96641a: In compact density, SegmentedControl is 36, 40 or 48 tall by its size, OTPInput's boxes are 40, Rating's options and BottomSheet's close are 32, and so is a row of Checkbox, RadioGroup or Switch. They kept their touch sizes there. On touch, the default, nothing changes.
- c8b3a13: The eight Dashboard modules' framework-free rules move into modules beside them, `src/dashboard/recipes`, which `@kozmos-ds/vue/dashboard` builds its own from, so the two run one implementation: how the page is covered and given back, a rating checked and written out, a value carried into another type, a week's hours read and stepped, which of the toolbar's items fit and where its arrow keys go, which properties a search finds and under what, and an image's file, web address, frame and object URL. Nothing changes for a product: every export of `@kozmos-ds/react/dashboard` is as before, `dist/dashboard/index.d.ts` and the main entry's `dist/index.d.ts`, `kozmos-react.mjs` and `style.css` are byte-identical to the build before the move (cmp), and the modules' tests pass unchanged. The published files gain eight modules under `dist/esm/dashboard/recipes/`.
- fa652e8: A direction's symbol has no circle behind it. In RouteSummary's estimate layout the transport icon, and in DirectionStep the arrow, are drawn straight on the card, 24 in the theme's primary colour. The words beside them start 8 nearer. No card changes height, and no prop changes.

  **RouteSummary draws an `svg` in `transportModeIcon` at 24, whatever size class it has.** An icon you pass at `h-5 w-5` grows from 20 to 24, so pass it with no size of its own. A background you gave the icon to show on the grey circle now shows on the card.

- 1ef80c0: DynamicIsland says its new state to a screen reader: it is a polite live region, and the content that comes in is said as the island grows. Words that change in place, a distance counting down, are not. An app that says its turns with NavigationAnnouncer passes `aria-live="off"`.
- 63ee6b3: FileUpload gives focus to the next file in its list as one is removed, and to the drop area after the last. It was lost with the row.
- 8a112ce: AdaptiveMapShell's bottom sheet, fitted to its content, mounts at the height it rests at. It was drawn too tall for a frame, then settled: by 28 with AICompanionPanel under the grip, by 16 with a list there or with AICompanionPanel and no grip. The shell read the content in the padding of its first layout and read it again only a task later, once the grip had taken that padding's place; now it reads it again before the browser paints. So it does when the detent, the detents on offer, the panel's side or a device's safe areas change.

  A sheet that offers only `collapsed` and `content`, over content a few pixels taller than the collapsed sheet, now comes to rest with its grip. It went back and forth between the two heights, its grip coming and going, for as long as it was open.

- bf1a87b: Three faults of the guidance parts, none of which moves a card drawn with the whole stylesheet:
  - **ManoeuvreCard** keeps its width in a page whose browser or build drops `@scope`. Its instruction row was 16 wide there, a letter to a line, and took the small card's sizes (GAP-582).
  - **RouteSummary**, **RouteSetupPanel** and **SaveLocationCard**, straight after another of them, keep the 16 over their first row in such a page (GAP-583).
  - **RouteSummary** with `destination` no longer writes the estimate's props (`etaText`, `state`, its labels and its icon) on its element when it is given them too (GAP-584).

- 8de4436: A part keeps its own spacing in a page that spaces its elements out. Where your page said `p { margin: 20px }`, `h3 { margin: 1em 0 }` or `ul { padding-left: 2rem; list-style: disc }`, the titles, lines and lists these parts draw themselves moved, or took your bullets:
  - **Core:** Accordion, Alert, Breadcrumb, Card, Checkbox, Dialog, Drawer, EmptyState, FileUpload, List, Pagination, Switch, Timeline and Toast.
  - **Product / SDK:** ActionCard, AIMessage, DirectionStep, FeedbackCard, LanguageSwitcher, MapInfoPanel, POIResultCard and RoutePreviewPanel, and the parts made with these.

  What you put in a part still takes your page's spacing, a class of your own on a part still wins over the part's, and on a page with no such rules nothing moves.

- 3a75195: LanguageSwitcher hands focus to the map when a product takes it away with its list open, as a map that shows the switcher on a wide layout only does when its window narrows into the phone's. The list closed, but focus was lost to the page.
- 0b35bfe: MapAttribution's credits line scrolls sideways only. Firefox lays the line out a pixel taller than its box, so it could be scrolled up and down by that pixel, in React and in Vue, and an accessibility check read credits with no link in them as a scroller no keyboard could reach. It draws as it did, and credits longer than their space still scroll sideways and are still a Tab stop.
- 329c107: AdaptiveMapShell's sheet and a finger, put right in four places. There is no new prop.
  - **On an iPhone, and in Firefox, the sheet's list scrolls once the sheet has grown.** The shell asked for a `touch-action` only Chromium knows, and the others kept the one before it, which held the list still: only a sheet that started at its tallest detent could be scrolled by a finger.
  - **A drag down is read off what is under the finger.** At the tallest detent anything in the content that scrolls, a box of the product's own included, is scrolled back first, then the content, and only then is the sheet pulled. Below it a drag is the sheet's, in such a box too, where Chromium scrolled the box instead. A box that scrolls sideways still does, at every detent.
  - **The grip pulls the sheet however far its content has scrolled,** as the header does.
  - **A menu or a dialog the content draws outside the sheet** no longer moves the sheet when it is dragged.

- c4796cb: The map shell's sheet holds a 44 tap target on its grip under a finger (a coarse pointer), its look unchanged, by the ruling of 29 Nov that every control does: the grip took a press only in its own row, 16 tall. The target is 44 square around the grip. It ends 4 under the row, where the panel's first control may start, and so begins 24 above the sheet, over the map: a press or a drag that starts there is the grip's, not the map's. A credit's link that stands there, over a sheet with nothing beside the credits, keeps its own press. A mouse finds the grip where it did.
- ca0563b: PaginationPrevious and PaginationNext no longer take `size`: a step is as tall as the page links beside it. An app that passed one can take it out; TypeScript names the line.
- b2f552d: **POICard:** its badges stand 12 under the subtitle, as on iPhone and Android; they stood 6 under it. A Tag beside a Badge keeps its own height, on the row's middle line, where it was stretched to the Badge's. A card with badges is 6 taller.
- 9f24416: POIDetailPanel leaves 16 under its last line when a place has no actions, facts or body (GAP-546). The level line or the description was the card's last row and stood on its edge, and on the side panel's in AdaptiveMapShell.
- 4f19e14: PropertyField's remove button keeps its size in a narrow panel (`dashboard.css`). Beside a wide editor it gave its width to it: 42 of its 44 in a panel of 480, and 24 in one of 280, too narrow to touch and with its icon off its middle. The editor takes the room that is left.

  `dashboard.css` also loses `.kozmos-key-value-mixed`, which nothing drew.

- 5600610: Under a mouse, three controls that drew no hover now draw the quiet buttons':
  the hover fill, by its role, in both themes. AISearchButton draws it on the
  disc inside its ring, and SaveLocationCard's note button as any quiet button
  does. CategoryTile draws it on its icon's square, wherever on the tile the
  pointer is, and a selected tile keeps its edge, its ring and its tint. A finger
  draws none, and at rest each looks as it did.
- a7ddb7f: The routing parts are easier to reach, by finger and by keyboard. None of these four moves a part or changes its look; what the same parts look like now is in `routes-and-the-assistant-look.md`.
  - **RoutingInputGroup's fields take a press in 44,** where they took one in the 40 they are drawn: each stands in a `<label class="kozmos-routing-field">` that reaches 2 above and below it, as WayfindingInputRow's does. A product that styles the group by its markup finds the label between a field's row and its field, after the row's mark.
  - **Their wash is `--kozmos-field-wash` and, in focus, `--kozmos-field-wash-focus`,** so a theme that sets them moves these fields too. The same black and white at an alpha were also written on the fields, over them.
  - **RoutePreviewPanel brings an option the keyboard reaches whole into view.** One that showed in part stayed cut off. A press leaves the list where it is.
  - **A page whose direction changes while it is open keeps the right item in Safari:** RoutePreviewPanel's options start again from the first, and POIMediaGallery keeps its photo. Safari went to the far end of both, and the gallery reported the change.

- b99799f: The map controls' and overlays' framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own MapControlButton, MapControlsGroup, MapOverlay, MapStatusPill, FloorSelector, LanguageSwitcher and POICard from, so the two run one implementation (Vue SDK S2): the control's classes and variant, the group's location state, labels and icons, the overlay's positions, widths and insets and its stack's scroll mark (`recipes/scrolls-mark.ts`, which `useScrollsMark` now runs), the status pill's tone, mark and live region, FloorSelector's level order, marks and classes, LanguageSwitcher's state and when a choice is a request, and POICard's classes. Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts`, `style.css` and `dashboard.css` are byte-identical to the base's (cmp), and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/` modules for each.
- 366d8fd: SearchBar's, AISearchButton's, CategoryTile's, CategoryField's, BrowseCategoriesPanel's and SaveLocationCard's framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own six parts from, so the two run one implementation (Vue SDK S3): the bar's classes, when its clear is inert and the row a trailing control shares with it (`recipes/search-row.ts`, which CategoryField's row draws too); the assistant button's ring, disc and mark; the tile's square, counter and label rule for CJK names; the field's classes, name and count words; the panel's header, tiles' box, grid and empty state (`recipes/panel-status-box.ts`, which RoutePreviewPanel draws too); and the saved card's classes and words. One public default changes its form, not its words: `CategoryField`'s `countLabel` defaults to the named function `defaultCategoryFieldCountLabel` from the recipe (`` (count) => `${count} places` ``) where it was the same arrow written inline. Nothing else changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts`, `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp), and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/` modules for each.

  `@kozmos-ds/tokens` is named with no release: its check data (`src/contrast-contract.json`, which its tarball does not carry) points at AISearchButton's recipe.

- 40a8d83: POIResultCard's, POIResultGroup's, POIResultList's and POIMediaGallery's framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own four parts from, so the two run one implementation (Vue SDK S4): the card's ids, tabs, band words, described-by list, location words, attributes and classes; the group's shown count and classes; the list's group test, what it holds and the reveal of its selected result (`revealPOIResult`); the gallery's bounded index, alignment, nearest photo, keys, strip watch and failure name; and the live status line's rules (`recipes/live-status.ts`, which `utils/live-status.tsx` now draws from). One public default changes its form, not its words: `POIResultGroup`'s `showMoreLabel` defaults to the named function `defaultPOIResultGroupShowMoreLabel` from the recipe (`` (hidden) => `Show ${hidden} more` ``) where it was the same arrow written inline, so the button still reads "Show N more" with no `showMoreLabel` or an undefined one. Nothing else changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts`, `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp), and the parts' tests pass unchanged, with one more that holds the group's default words given no `showMoreLabel` or an undefined one. The published files gain `dist/esm/recipes/` modules for the five (`live-status`, `poi-result-card`, `poi-result-group`, `poi-result-list` and `poi-media-gallery`).
- 2615f2f: POIDetailPanel's, MapInfoPanel's, MapInfo's and ClientAppBanner's framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own four parts from, so the two run one implementation (Vue SDK S5): the place card's classes, the Button each action wears and what it says as it waits or cannot go, what its body holds, which pictures it draws and how its strip shows a focused action; the information panel's classes and links, the width from which it sits beside the map, and who keeps the focus and the Escape; the banner's classes, its app's initial and its icon's name. Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts`, `style.css` and `dashboard.css` are byte-identical to the build before the move (cmp), and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/` modules for the three (`poi-detail-panel`, `map-info-panel` and `client-app-banner`).
- 333383e: WayfindingCard's and its input row's, RoutingInputGroup's, RouteLocationField's, RouteSetupPanel's, RouteOptionCard's and RoutePreviewPanel's framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own seven parts from, so the two run one implementation (Vue SDK S6): each part's classes and the look of its close and back buttons; how a route's points are named and which of them can be removed; which places a search offers and what it says while it waits, fails or finds none; and which route Continue goes on with. The move changes nothing for a product: every export is as before, and the parts' tests passed unchanged. What these parts do better since is in `route-fields-and-options-in-reach.md`, and how they look now in `routes-and-the-assistant-look.md`. The published files gain `dist/esm/recipes/` modules for the six (`wayfinding-card`, `routing-input-group`, `route-location-field`, `route-setup-panel`, `route-option-card` and `route-preview-panel`).
- c00a6a5: DirectionStep's, Itinerary's, ManoeuvreCard's, RouteProgressRail's, RouteSummary's and ArrivalPanel's framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own parts from, so the two run one implementation (Vue SDK S7): the directions there are and a step's distance and time on one line; which step of an itinerary is the current one; what a manoeuvre card is filled with, how many lines its instruction takes, what it says and where focus goes as it opens and closes; where the visitor is on the rail, which waypoints it draws, what it says and when its figure walks; and every class and place the six draw. The move changes nothing for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts`, `style.css` and `dashboard.css` were byte-identical to the build before it (cmp), and the parts' tests passed unchanged. What is fixed in these parts besides is `guidance-cards-hold-without-scope.md`'s. The published files gain `dist/esm/recipes/` modules for the six (`direction-step`, `itinerary`, `manoeuvre-card`, `route-progress-rail`, `route-summary` and `arrival-panel`).
- d2ef73c: AIMessage's, AIMessageList's, AIInputBar's and AICompanionPanel's framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own four parts from, so the two run one implementation (Vue SDK S8): the bubble's and its dots' classes; the thread's classes and how it keeps the reader's place, its sends, its question held in view and its jump to latest (decisions 259, 261 and 262); the input bar's classes and what a spoken conversation draws, is named and says in each state (decision 22); the panel's classes and its close's look, where focus goes as it opens and closes, and what it covers made inert. Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts`, `style.css` and `dashboard.css` are byte-identical to the build before the move (cmp), and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/` modules for the four (`ai-message`, `ai-message-list`, `ai-input-bar` and `ai-companion-panel`).
- 5a0ee07: AdaptiveMapShell's framework-free rules move into the package's shared `recipes` module (`recipes/adaptive-map-shell.ts`), which `@kozmos-ds/vue` builds its own map shell from, so the two run one implementation (Vue SDK S9): the detents and their heights, what the shell measures and when, where everything it places goes and what gives way, the insets and occlusions it reports, the sheet's drag, flick and keys, how it follows the on-screen keyboard, and each part's classes, attributes and styles. Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts` are byte-identical to the base's (cmp), and the shell's tests pass unchanged. The published files gain `dist/esm/recipes/adaptive-map-shell.mjs`.
- 754a432: **Select:** a value longer than its field is cut 8 before the arrow, which keeps its size. It was squeezed from 16 to about 10, with the words against it. A value that fits looks as it did.
- 2c1210c: `Slider` in error outlines its track in the danger colour, beside the red range and the thumb's red ring. A ring as tall as the thumb stood round the whole slider, and the track's own line stayed grey. A disabled slider in error is the disabled greys.

  `ColorPicker`'s colour square stands 12 over the hue, as every other part of the panel does. 5 more of an empty line stood under it. A grey from a preset, a typed hex or your own value keeps the hue of the colour before it, so raising the saturation brings that colour back. It went to red until the hue had been moved once.

- 7b9b04d: Small faults are fixed. No prop is added or taken away, and two things look different at rest: an empty date or time, and a SplitButton without a fill.
  - **DatePicker, DateRangePicker and TimePicker** write an empty field's "dd/mm/yyyy" in the hint's grey, as every other field does. It was the value's black. A date typed in part is in full ink, and the grey follows a value your code sets and a form's reset.
  - **Combobox** opens on every option when it holds a choice, with the choice marked and in view. It opened on that choice alone, until its text was cleared. The click that brings the focus selects the choice's name, as Tab does, so the first letter typed replaces it; it was added to the name. A second click puts the caret, and words the visitor typed are never selected.
  - **Listbox and MultiSelect** keep the list's room, 12, over the first row and under the last one when the arrow keys, Home or End reach it. The row stood on the list's edge.
  - **MapEditToolbar** fits its items again when its field appears, goes or changes size. They ran past the end of the bar.
  - **RadioGroup** is named by its `label`, so a screen reader says which question it asks. Your own `aria-label` or `aria-labelledby` still wins.
  - **Dialog, Drawer, BottomSheet, Popover, Tooltip, Select, Menu and its submenus, and ContextMenu** no longer fade, zoom or slide, opening or closing, when the visitor asks for less motion, by the system's setting or `DesignConfigProvider`'s.
  - **FeedbackCard**'s thanks no longer fade and grow in for that visitor either.
  - **IconButton and FloatingActionButton** show their spinner in the icon's place while `isLoading`, 16 in the middle of a button that keeps its size, in a browser without `@scope` too. It stood beside the icon, both off the middle. A **Button** keeps its spinner before its words.
  - **Breadcrumb** draws the `separator` you give it between the names, where a `BreadcrumbSeparator` has no children of its own. It was never drawn, and was written on the `nav` as an attribute.
  - **SplitButton**, `ghost` or `link`, has a thin pale edge round the pair. It had no fill and no edge, so the line between its halves stood alone. It is no larger, and the other variants are as they were.
  - **SplitButton**'s inner line, on a disabled `outline`, is as light as on every other variant. It was as dark as the button's edge, so the halves read as two buttons.
  - **SplitButton**'s menu half, on a compact `outline`, is 32 wide as on every other variant. It was 33.
  - **NumberInput**'s focus ring is whole. It ran under the two steppers and was cut at both sides.
  - **FileUpload**'s hint, its size limit or your `emptyDescription`, is read with the drop area.
  - **ImageField** keeps a picked image's URL until the image leaves `value`. It gave it back as Remove was pressed, so an image you kept, to ask first or to undo, showed broken. Focus moves on only once the image has left, never after a removal you refused or from what the visitor has gone on to.
  - **POIDetailPanel** draws no empty band for a child that is `false`, as in `{open && <Hours />}`.
  - **A small Button** (`size="sm"`) takes a press 44 wide on touch, however short its words. It is drawn as it was, and in a compact `DensityScope` the target is still the button's own box.
  - **In forced colours** (Windows' high contrast), a filled Button has an edge, where its words stood alone, and SearchBar is one box, ringed when focused.

- 8c86723: A selectable `Table`'s checkbox stands 16 before its row's first words at any width. The column of checkboxes took a share of the table's spare width, so the words started 35 after the box in a narrow table and 171 in a wide one. A width you give the cell, by a `w-` class or a style, still wins. Right to left, the box is 16 in from the table's edge, where it was at the edge, and a column's header starts where its words start.

  A side `NavigationItem`'s words start beside its icon right to left. They stood at the row's far end.

  A `Button` of `size="icon"` shows its spinner in its icon's place while `isLoading`, as `IconButton` does. The two stood side by side, both off the middle.

  A disabled row that would open another menu, `MenuSubTrigger` or `ContextMenuSubTrigger`, is drawn in the disabled grey, as every other disabled row is, and takes no pointer. It was drawn as a row that works.

  A `Toast` has 24 on every side of what it holds, its line of 1 in it, as in Figma and on the phones: it is 2 less tall, and its action and its cross stand 1 nearer its end. The cross of `ToastClose` is the muted grey of every other close, `foreground/400`; it was half of the ink. `disabled`, it takes no press.

  A `Tree` row with actions is as tall as the rows beside it. With small `IconButton`s, 44 each, in `renderActions`, it was 56 where the others were 40, or 44 on touch; it is 44 now. On touch such buttons stand 44 apart, as on the phones, where they were 60; the first one's target begins where what stands before it ends, and the last one's ends where the row does. An action of 28 stands where it did.

  A row that opens another menu, `MenuSubTrigger` or `ContextMenuSubTrigger`, has white words while it is chosen and while its menu is open, as every other chosen row has. They stayed black on the blue, 3.7 to 1.

- d118e70: Toast sends `toast_shown` to your analytics once as each toast appears, with no properties and none of its words. It was in the list of events and was never sent.
- 628ddfb: **RoutePreviewPanel** shows two ways side by side in a narrow panel. Under 381 wide, each takes half the row and is no narrower than 136, where the second was cut at the panel's edge with nothing after it. One way, three or more, and a wider panel are as they were.
- 5d720f5: **Combobox, Listbox and MultiSelect: Arrow Up with no row marked goes to the last one.** It went to
  the one before it, in a Combobox that lists only commands.
- b0010ef: Parts whose web drawing differed from iPhone's and Android's by mistake now look the same. No prop changes. Three to look for in your own screens:
  - **Button's label wraps.** A label with no room for one line wraps inside the button, its lines centred, and the button grows. It ran past both ends. In a row the button still keeps its one line while there is room. Its 44 is now a least height, so a class of yours that made a Button shorter with `h-*` needs `min-h-0` too. IconButton keeps its square.
  - **WayfindingCard pads 16, not 24.**
  - **A rail's first item is 24 below the top of the Sidebar, not 40.** `inset="flush"` and the expanded sidebar are as they were.

  The rest are small:
  - SegmentedControl is 52 tall, or 56 at `lg`, with a line round it, and its chosen segment has no shadow. It was 54.
  - Two lines of a Checkbox's, Radio's or Switch's label, or a Label's, are 20 apart. They were 14 apart and nearly touched.
  - Combobox and MultiSelect open 6 below their field, as DatePicker does. It was 4.
  - Select's chevron has the colour of every other field's.
  - DateRangePicker's dates are regular, not medium. One drawn open, or opened by your code, shows one month on a phone; it showed two.
  - ColorPicker's value is in the field's own face, not monospaced, and Hue and Opacity are named as fields are.
  - ImageCropper draws the line round its frame.
  - A neutral Counter shows in the dark theme, where it was the page's colour.
  - An Avatar crops a photo that is not square. It squashed it.
  - A Progress bar's fill ends round.
  - A Toast's close is in its row, centred at the end. It was in the corner. A toast with no close ends as far in as it starts.
  - An EmptyState has the same room below its last piece as above its first.
  - An Accordion's title of two lines starts at the start. It was centred.
  - A ListItem's mark is level with its title when the row has more lines.
  - A Navbar has no shadow under its line, and a Sidebar's footer no line over it.
  - A Stepper's lines run through the middle of its circles.
  - A linked map credit is underlined.
  - A DialogTitle is 18, as DrawerTitle is, not 20, and SearchBar's words are 14, as every field's are, not 15.
  - A MetaStrip with labels is 64 tall, not 68.
  - A POIDetailPanel that ends with its facts leaves 16 below them.
  - A link under text starts where the text does: POIDetailPanel's Read more, TourStep's dismiss link and OpeningHoursEditor's reset. Their words were 12 or 16 in. A short word still has a target 44 wide.
  - A selected POIResultCard in the legacy look, and a chosen RouteOptionCard, have an edge 2 wide in the theme's colour, with no pale ring round it.
  - MapControlsGroup's location control draws the spinner alone while it finds the visitor. The arrow stood beside it. Its label's letters are whole: a g lost its tail.
  - A DirectionStep's distance line is 12, not 14.
  - WayfindingInputRow's swap button is RoutingInputGroup's grey in the dark theme, and RoutingInputGroup's dots are one ring each.
  - AISearchButton's ring starts red at the right, not at the top.

- Updated dependencies [3f26dab]
- Updated dependencies [4d0e405]
- Updated dependencies [450c63a]
- Updated dependencies [0a00b17]
- Updated dependencies [6b671be]
- Updated dependencies [727dbd8]
- Updated dependencies [c9c155c]
- Updated dependencies [8ebbd78]
- Updated dependencies [f7abd4f]
- Updated dependencies [37e430a]
- Updated dependencies [230345c]
- Updated dependencies [44fac66]
- Updated dependencies [6f359bc]
- Updated dependencies [b96641a]
- Updated dependencies [fc77a5e]
- Updated dependencies [72225b8]
- Updated dependencies [6dc9e58]
- Updated dependencies [fa652e8]
- Updated dependencies [c1c8875]
- Updated dependencies [51c6755]
- Updated dependencies [bf1a87b]
- Updated dependencies [6cd597f]
- Updated dependencies [8de4436]
- Updated dependencies [5243369]
- Updated dependencies [27d385f]
- Updated dependencies [0b35bfe]
- Updated dependencies [f040c94]
- Updated dependencies [c4796cb]
- Updated dependencies [fe8cba1]
- Updated dependencies [67e94d3]
- Updated dependencies [0a60a4e]
- Updated dependencies [b2f552d]
- Updated dependencies [9f24416]
- Updated dependencies [70f48c5]
- Updated dependencies [4f19e14]
- Updated dependencies [5600610]
- Updated dependencies [69adc27]
- Updated dependencies [a7ddb7f]
- Updated dependencies [6bc2e40]
- Updated dependencies [f8be37d]
- Updated dependencies [366d8fd]
- Updated dependencies [5c2da21]
- Updated dependencies [2c1210c]
- Updated dependencies [7b9b04d]
- Updated dependencies [87c0ba3]
- Updated dependencies [8c86723]
- Updated dependencies [7d676f3]
- Updated dependencies [b0010ef]
- Updated dependencies [a06430f]
  - @kozmos-ds/styles@0.21.0
  - @kozmos-ds/product-contracts@0.14.0
  - @kozmos-ds/tokens@0.12.0
  - @kozmos-ds/icons@0.13.1

## 0.20.0

### Minor Changes

- 3f0c125: The assistant's thread keeps the reader's place, reads a sent question from the top, offers a jump to the latest turn, and rests its dots (decisions 259 to 262).

  AIMessageList keeps the reader's place (decision 259, GAP-387). With `followLatest` on, the thread follows its growth only while the reader is within 16px of its end, however a turn grows: its words, an image in it loading, a font swapping, or a class or style changing its size (each turn's box is watched, with a ResizeObserver where the browser has one, from when it is added until it is removed). The reader leaves the end the moment they scroll up, by any amount and however slowly: a move up is measured from the furthest down they have been at the end, not from the last scroll, so a drag that moves the thread less than a pixel a scroll (a page zoomed to 200% reads half pixels) leaves it too, and a reader who scrolled up to read an earlier answer is no longer pulled back down by the next word; following resumes when a scroll down brings them back within 16px. When the thread's own box shrinks (a product resizing its panel), a reader at the end stays there, as far as decision 262 allows (a ResizeObserver, where the browser has one). Screen-reader announcements are unchanged.

  A message the visitor sends brings the thread to its end, wherever the reader was (answered by the owner, 17 Dec), or to the message 16px below the top, whichever is higher up, so a question and its whole answer arriving together are read from the question; the thread opens the same way. Only a `UserMessage` added below the turns that were there is a send: older history inserted above, or a message mounted again where it was (its key changed), is not. UserMessage now passes its own element to its thread, before the page is drawn.

  A sent question is read from the top (decision 262, closes GAP-064): while the visitor's lowest message is in view, following stops with it 16px below the top of the thread, so a long reply scrolls up as it grows until its question reaches the top, then grows below the fold. A short reply is followed as before.

  A "Jump to latest" control floats over the thread's bottom while the reader is more than 16px from its end (decision 261, GAP-390), whatever `followLatest` is, including where decision 262 has stopped following at the question. It is the small FloatingActionButton in Button's neutral `secondary` fill with an arrow down, centred 16px above the thread's bottom. Once the last turn has grown, or a turn has been added below it, it carries FloorSelector's dot and is described as "New messages below"; the last turn's box growing with nothing changing in the DOM is news only at the width the thread had, as on SwiftUI and Compose. Older history inserted above, an earlier turn growing, and turns rewrapping as the box resizes are not news. Growth a scroll meets before the thread's observers report it is news all the same: a scroll in the frame a turn grows no longer hides it, and Linux WebKit, which observes a turn below the fold growing by its style only at its next rendering update, often makes that update the scroll's. Activated, it scrolls to the end, at once under either reduced-motion signal, otherwise animated and aimed again at the new end as the thread grows on its way, with nothing writing the position until it arrives. Following resumes, and activating it releases decision 262's hold on the question until the visitor sends again: the reader chose the end. If it had keyboard focus, focus goes to the log. It sits beside the log, never in it, so it is never announced as a turn. New props: `jumpToLatest` (true), `jumpToLatestLabel` ("Jump to latest") and `newActivityLabel` ("New messages below").

  The log is a Tab stop of its own, `tabIndex={0}`, so a keyboard can scroll a thread that holds no control (axe's `scrollable-region-focusable`; the website's GAP-83). A product's own `tabIndex` wins.

  The log now sits in a box that takes the thread's place in its container, so the control can float in it. `className` and `style` go on that box, as they went on the list before: a height, a width, `absolute inset-0`, a grid cell or `hidden` places the thread as it did, and the log fills the box with its own fixed classes. A padding class now pads the box, not the thread's turns, which it padded before: the log keeps its own 16px, which following measures from. The box is the thread's root and its touch DensityScope, so the log and the control keep the SDK's touch geometry under any density (decision 89). In a flex column it takes the room its neighbours leave it, as the list did (`flex-1`). AdaptiveMapShell reads a part that fills its panel with each of its column's children that has a percentage basis at its content's height, whatever height the product gave it: WebKit in quirks mode took the height such a child was last laid out at, so a sheet fitted to the assistant did not grow with its conversation. That reading no longer lays the thread out whole, which took its scroll to the top, and putting it back stopped any scroll on its way: the thread's log, which AIMessageList marks as taking its part's room (`data-kozmos-fill-scroller`), is held at its height and what it hides is read as a margin below it, as far as its own max-height allows. So a reader who scrolled up in a fitted sheet or a side panel keeps their place, a send lands its question in view, and the jump control, a reader's Page Up or a fling are never stopped by the shell's reading, which the jump control appearing or going sets off. A scroller of the product's own in the part is read as before, at the height it has, and it and every scrolled element in it have their scroll put back: a row scrolled sideways inside a list of the product's own lost its place. The reading starts no transition, and none as it puts its styles back: a product's `transition` on the thread's box or its log (with `interpolate-size: allow-keywords`, in Chromium) left a fitted sheet stuck small; a transition already running there, a fade of the product's own, goes on, where it was cut short. The sheet is fitted in layout's pixels: under a `zoom` or a `transform: scale()` on an ancestor it was fitted at the drawn size, and under a scale kept measuring again, every frame. The log keeps its scrollbar's room (`scrollbar-gutter: stable`): where scrollbars take room (Windows, Linux), its turns no longer rewrap when it starts to scroll, and a sheet fitted to it grows straight to its height, where it showed one frame 40–60px too tall; a short conversation there has that room at its end. The log takes the box's corners, so its focus ring follows a radius given to the box. `ref` and every other prop (`aria-*`, `tabIndex`, handlers) still reach the log, which is now `relative`, so what a turn positions (its hidden "You said") stays within the log's scroll.

  AIMessage's streaming dots rest under reduced motion (decision 260, GAP-388): drawn and still at full strength under the system's setting or DesignConfigProvider's `motion: "reduced"`, where they kept pulsing. The pulse and its stagger move to an owned class, `.kozmos-ai-message-dot`, in `@kozmos-ds/styles`.

  The thread's following, its jump control and the observers it now keeps, and the shell's held reading, add about 1.5 KB gzipped to the whole library: CI measured every export at once at 128.54 KB, from 127.03 KB.

### Patch Changes

- a7d5c6f: A controlled ColorPicker's hex field, and its panel's Hex value field, keep what is typed while it is not yet a colour (GAP-318), as an uncontrolled one does, and call `onValueChange` once the text is a whole hex colour. A controlled field showed `value` alone, so every partial text was refused and put back: deleting one character of `#135BEC`, or typing `#0`, left `#135BEC`, and a controlled colour could only be pasted whole or chosen in the panel. The colour the swatch, the panel and `onValueChange` use is still the owner's: a whole colour the owner does not take is put back, and a colour the owner sets, or one chosen in the panel, replaces what was typed, which does not come back if the owner's first colour does. The recipes gain `colorPickerFieldText` and its `ColorPickerDraft`, which `@kozmos-ds/vue` draws the same field from.
- a7d5c6f: ColorPicker holds the hue chosen while its colour has no saturation (GAP-319). The hue was read back from the hex on every draw, and a grey's hex keeps no hue, so on `#808080` a move of the hue slider, or of the HSL Hue value, to 200 snapped back to 0 and changed nothing: a hue could not be chosen before saturation. The hue last chosen in the panel now holds on a grey, black or white, in the hue slider, the Hue value, the colour area's tint and its keys and pointer, so raising the saturation then gives a colour of that hue. A colour with saturation still shows its own hue. The recipes gain `colorPickerHeldHue`, which `@kozmos-ds/vue` holds the same hue with.
- a7d5c6f: ColorPicker's colour-area thumb is ringed in the page's own surface and outlined in the input border role, `border-background ring-1 ring-input` (GAP-317), in both themes, so the ring stands clear of a dark colour and the outline of a light one. It was a raw white ring with a raw black outline at 45% (`border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)]`), the same in both themes and outside every token. In the light theme the ring is still white, and the outline is the input border's grey; in the dark theme the ring is the dark page's surface. The stylesheet drops `.border-white` and the thumb's arbitrary shadow, which nothing else drew, and gains `.ring-input`. The presets are still painted as the colours they offer.
- a7d5c6f: ColorPicker holds a 44 tap target for every control on a touch device (GAP-523), its look unchanged, as Calendar's days do (GAP-313). Under a coarse pointer at the touch density the swatch (32 × 32), the open button (36 × 36), the panel's format, value and palette controls (36 tall), the hue and opacity sliders (with their words, 44 tall in Chromium and 40 in WebKit) and the presets (32 tall) each take a 44 hit area centred on them, and the presets stand 12 apart instead of 8, so their targets meet and do not cross; a narrow panel can lose a column of presets. An `<input>` or a `<select>` draws no `::after`, so the swatch and each of the panel's fields now sit in a `<label>` that draws the target, and a press there reaches the control as a press on its label does (`.kozmos-color-picker-swatch-label` and `.kozmos-color-picker-target`; the recipes gain `COLOR_PICKER_SWATCH_LABEL_CLASS` and `COLOR_PICKER_TARGET_CLASS`, the presets' grid is the owned `.kozmos-color-picker-presets`, and the open button's place, 4 from the inline end, the owned `.kozmos-color-picker-toggle`).

  A press on a label only focuses a `<select>` or a range: its list does not open and its value does not move. So each `<select>` and slider stands over its label's target, and a press or a finger's drag on its own box opens its list or moves it, while the rest of the 44 focuses it (WebKit focuses no range from its label, and a slider's 44 is its words and track, with none under it). The `<select>`s open from their own 36 and the sliders move from their own 20: neither can take more and draw as it does, and decision 288 keeps them so (GAP-525 rebuilds them on Kozmos's Select and Slider).

  Under a fine pointer and under the compact mark nothing moves. Under a coarse pointer at the touch density only the presets move, 12 apart instead of 8, so an open panel grows by 4 for each row of them after the first; nothing else ColorPicker draws changes in Chromium, Firefox or WebKit, though Chromium may draw the colour area a few levels apart.

- a7d5c6f: An uncontrolled ImageCropper re-frames when its `aspectRatio` changes (GAP-320): the frame is held to the new ratio at the same zoom about the same middle, and the image is drawn unstretched. The frame was read once, when the image loaded, so a new ratio gave the box its new shape while the image kept the old ratio's frame and was drawn stretched: a 1600 × 1200 image at 1:1, then 16:9, stayed 133.3333% × 100% in a box of 1.7778. A controlled `value` in another ratio's shape is re-framed the same way, so a controlled cropper and an uncontrolled one frame alike: a 1:1 `value` of `{ x: 0.125, y: 0, width: 0.75, height: 1 }` at 16:9 is the middle `{ x: 0, y: 0.125, width: 1, height: 0.75 }` at zoom 1, not 0.75 × 0.5625 at its old corner, zoom 1.33; a `value` already in the ratio's shape (within 1%) is held as given. After a re-frame on a new `aspectRatio`, `onCrop` is called once with the new frame (decision 287), controlled or not: a controlled cropper is told the frame its `value` is held to under the new ratio. It is never called on image load, where `onImageLoad` stays the only report, nor when an image and a ratio change together, which `onImageLoad` reports alone; the re-frame is not announced. The recipes gain `imageCropperReframe` and `imageCropperControlled`, which `@kozmos-ds/vue` re-frames with.
- a7d5c6f: ImageCropper's Zoom out and Zoom in keep the icon button's size beside the zoom Slider at any width (GAP-316): the Slider, a field at inline-size 100%, grew from its own width and the buttons shrank to make room, to 33.2 px touch and 26 px compact in a 320 px column, under a 44 px tap target. The Slider now grows from a 0 basis and takes what the buttons leave (`.kozmos-image-cropper-slider`), and the buttons never shrink (`.kozmos-image-cropper-zoom > .kozmos-button`), so they are 44 touch and 32 compact as every icon button is. Only the zoom row's widths change.
- 4303c90: LanguageSwitcher's doc comment says SwiftUI and Compose have it, as `KozmosLanguageSwitcher`, for large-screen apps (decision 70), where it said React only. Nothing else changes.
- c443e01: MapControlsGroup's `locationRevealOnChange` doc comment says what the prop does (decision 135, GAP-117): the location control widens when its pressed state or its words change, from off to following and from heading to off, and not from following to heading, where the words stay "On" and the control stays pressed. It promised a reveal on every change of mode. Nothing else changes.
- 9f64e76: AdaptiveMapShell no longer cuts the shadows of what floats in its top bar and controls column (GAP-334). Each was a scroll box exactly the size of what it held, so a map control's shadow was cut to a hard square at the control's edge (the information button in the map's corner showed grey square corners behind its rounded ones), as were the floor selector's and a search bar's. Each box is still exactly where the shell places it, but is a scroll box only while what it holds overflows it (`.kozmos-map-shell-room`, marked `data-scrolls` by the scroll mark MapOverlay's stack uses, now a shared hook): until then nothing clips, every shadow is whole, and a press on the box itself, not on what it holds, reaches the map. While one scrolls, what scrolls is cut at the box's edges, its shadows with it, as in any scroll box, and the box takes presses so a wheel scrolls it. Focus and `scrollIntoView` never scroll the shell itself, and what the shell measures and publishes is unchanged. FloorSelector's horizontal list no longer cuts the chosen level's raised shadow 2px short below: it scrolls in a box of its own inside its surface (`.kozmos-floor-list-scroller`), padded by the shadow's reach, so the surface and the levels keep their size and place; the box takes no press past the surface, and while the levels scroll it gives up the room, so it and a classic scrollbar stay inside the surface. No API changes.
- a7d5c6f: ColorPicker's and ImageCropper's classes and rules move into the package's internal `recipes` module, which `@kozmos-ds/vue` builds its own ColorPicker and ImageCropper from, so the two draw the same element and keep the same rules (wave V5, media). It holds ColorPicker's swatch, field, toggle, panel, colour area and thumb, range, value, palette and preset classes, its paints and words, and its colour arithmetic between hex, RGB and HSL with the colour area's keys and pointer; and ImageCropper's box, frame, image, zoom row and slider classes, its default announcement, and its frame geometry (the largest frame of a ratio, a frame held inside the image, a zoom about the middle, an arrow key's move, a drag and a pinch). The move itself changes no export and nothing either part draws or does: what ColorPicker and ImageCropper do differently in this release is in their own entries (GAP-316 to GAP-320 and GAP-523). The published files gain `dist/esm/recipes/color-picker.mjs` and `dist/esm/recipes/image-cropper.mjs`.
- 39b0e5a: Input, Search, Textarea, PasswordInput, NumberInput and RadioGroup draw FieldWrapper's required mark beside their label when `required` is set, as ChipInput, ColorPicker, Combobox, DatePicker, DateRangePicker, MultiSelect and TimePicker already did (decision 265, GAP-469). They passed `required` to their field alone, so a required field drew no mark. Checkbox and Switch draw the same mark after their own label's words, with a description or without. The mark is FieldWrapper's, `data-slot="required-mark"`, hidden from assistive technology: each control is still `required` itself, and its name is its label's words alone. Without `required`, or without a label, nothing changes.
- 9159a5a: A disabled SearchBar's field keeps its full strength in iOS Safari, which dims a disabled field to 0.4 of its own accord (measured in Safari 26.5): `kozmos-searchbar-input` takes `disabled:opacity-100`, as Search's `kozmos-input` already does, so the bar dims its query by colour alone, the muted foreground (decision 267). Desktop browsers drew it so already.
- 9159a5a: SearchBar's disabled and read-only states take the natives' look (decision 267, the owner's ruling of 20 Dec 2026, GAP-494). A disabled bar draws its query in the muted foreground, as Search does; read only, the query is as it was. The clear, inert while the bar is disabled or read only, is its 24 grey mark at half opacity, and no longer draws decision 197's disabled fill over the whole 44 button, a disc as tall as the bar. The classes come from a new shared recipe, `recipes/search-bar.ts`, so Vue's SearchBar, React's through the bridge today, draws the same. `@kozmos-ds/styles` carries the two owned rules (`kozmos-searchbar-input`'s disabled colour, `kozmos-search-clear`'s inert look) and the new `kozmos-search-clear-mark` class.
- Updated dependencies [3f0c125]
- Updated dependencies [a7d5c6f]
- Updated dependencies [a7d5c6f]
- Updated dependencies [a7d5c6f]
- Updated dependencies [9f64e76]
- Updated dependencies [9159a5a]
- Updated dependencies [9159a5a]
- Updated dependencies [9159a5a]
  - @kozmos-ds/styles@0.20.0
  - @kozmos-ds/tokens@0.11.1

## 0.19.0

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

- fa3349b: **A visible change in the dark theme: success and warning text read green and amber (the owner's ruling of 13 Dec,
  decision 250, GAP-373).** In dark, `Semantics.Emotion.success.text` moves from success 900 (#CBF5E0, near-white) to
  success 600 (#4BDC93, 11.96:1 on black), and `Semantics.Emotion.alert.text` from alert 900 (#FEEED0) to alert 500
  (#FAB735, 11.89:1). Danger's stays 700, and the light theme is unchanged. Near-white, "Available" and "Status unknown"
  looked alike beside Busy's pink. The change is system-wide: everything drawn in the two roles follows it, in CSS
  (`--semantics-emotion-success-text`, `--semantics-emotion-alert-text`), the Tailwind utilities (`text-success-text`,
  `text-warning-text`), TypeScript, Swift, Kotlin and the Android resources: a field's success and warning label and
  message (decision 255), a result's Nearby walk, opening hours, a place's live status (decision 241), Notice, Alert, Toast's icon,
  the map status pill's success, Tag, Chip and EmptyState in those emotions, and Figma's `Emotion/success/text` and
  `Emotion/alert/text` variables. Each reads 4.5:1 or more on black, on the dark greys a panel, card or sheet paints
  (10.03:1 and 9.97:1 on background/100), and on its own subtle fill (5.72:1 on success 0, 7.10:1 on alert 0), held by
  `tokens:contrast:check`, which pins the step in each theme.

  **On glass**, where RouteSummary draws a place's live status on the glass itself, Available in dark takes the success
  text role, success 600, a green (5.57:1 over a saturated map, measured as decision 48 measures), where success 1000
  read near-white. Light glass keeps success 1000 (6.16:1). The stylesheet sets the step on each Kozmos root for its own
  theme, `--kozmos-glass-success-text`, as it sets the field wash, so a nested root of the other theme takes its own.
  Status unknown keeps its text role on glass, alert 500 in dark (5.54:1); Busy keeps danger 800 in both.

  **RouteOptionCard's warning is the alert text role, `text-warning-text`.** It was `text-warning-foreground`,
  foreground 1000, the ink for a warning fill: white on the white card in light and black on the black card in dark, so
  the warning could not be seen in either theme. Vue's RouteOptionCard, bridged to React's, follows.

  SwiftUI and Compose draw a field's warning and success edge as React's field recipe does, `border-warning` and
  `border-success`, the ramp's 800, where they drew the ramp's 600, and a status's label and message in the emotion's
  text role, where they drew each ramp's 600 (decision 255 says which words take the role, on every platform). That is a
  parity and contrast fix, not a change of the light tokens: the light values of every role and step above are
  unchanged. The native changelogs say what moved. Figma binds the field's edge and focus ring at the ramp's 800, as the
  code draws them, and RouteOptionCard's warning in the alert text role.

- be0d040: `DialogContent` takes `showClose`, true by default, as `DrawerContent` does (decision 245, GAP-360). A dialog its own
  buttons close, such as a confirmation's Keep it and Delete, passes `showClose={false}`: no close is drawn, and Escape
  and a `DialogClose` in the footer still close it, giving focus back to the trigger.

  Every Dialog's close changes look: it is now Drawer's and BottomSheet's, borderless and clear, its glyph 16 in muted
  grey and filled on hover, with the same 44 target in the same place, 24 in on the title's first line. It was an
  outline `IconButton`. It is a plain button named by visually hidden words (`closeLabel`, "Close dialog" by default,
  as Drawer's is "Close drawer"), and no longer carries the IconButton's `kozmos-button` classes; over a header's media,
  bled or inside the padding, it sits on the dialog's surface. With `showClose={false}` the title takes the full width. The recipe exports `MODAL_CLOSE_CLASS`, the one close both draw from.

- 70baea8: **A field in a status: its label and its message take the status, and its typed value stays plain (the owner's ruling
  of 13 Dec, decision 255, Material's convention).** A visible change in both themes. With `error` or a `status`,
  FieldWrapper's label is the status's text role, `text-destructive-text`, `text-warning-text` or `text-success-text`
  (`.kozmos-field-label.kozmos-field-error`, `-warning` and `-success`; `fieldLabelClass(hideLabel, status)` takes the
  status), where it was foreground; the message already was. The typed value is the field's foreground in every status:
  `.kozmos-input-error`, `-warning` and `-success` and `.kozmos-textarea-error` keep their edge and focus ring and no
  longer colour the words, so Input, PasswordInput, NumberInput, OTPInput, Search, Textarea, Combobox, MultiSelect,
  ChipInput, ColorPicker's hex field, DatePicker, DateRangePicker and TimePicker draw their value as at rest. NumberInput's steppers in a status
  keep the field's edge and ring, and their glyphs are as at rest. Select's trigger in error is
  `border-destructive focus:ring-destructive`: its choice, placeholder and chevron are as at rest. Checkbox's label in
  error is `text-destructive-text`, as Radio's and Switch's already were. The edges are unchanged: danger 600, alert 800
  and success 800. `@kozmos-ds/vue` draws the same from the shared recipes and stylesheet in its next prerelease.
  SwiftUI, Compose and Figma follow the same rule; their changelogs and the Figma importer say what moved.
- 679f3ed: A place's live status, apart from its opening hours (decision 241, GAP-348, GAP-349). The contracts add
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

- 9797600: On a phone, MapAttribution draws the Pointr logo alone (decision 246): this changes what a phone shows by default. Its
  credits are a new option, `showCredits`, which a product turns on. A phone is AdaptiveMapShell's bottom-sheet layout:
  there an unset `showCredits` leaves the credits off while the logo shows. Everywhere else it leaves them on, as in
  0.18.0: beside a side panel (a tablet's, a desktop's, and a phone's in landscape, which the shell lays out beside a side
  panel from 720 wide), outside a shell, and with no brand drawn (`showBrand={false}`, or `brand={null}`), so a
  white-label attribution keeps its credits on a phone too. `showCredits={false}` turns them off anywhere; with the brand
  hidden as well, nothing is drawn. A product whose map data's licence asks for a visible credit (OpenStreetMap's, for
  one) passes `<MapAttribution showCredits credits={…} />` to keep them on a phone. There the logo no longer gives way to
  the credits (decision 58's logo-first order now holds beside a side panel only): the logo, with the credits under it
  when they are on, is one box the shell measures, and with no room for it the whole attribution gives way, as a logo
  alone always did, and comes back once it fits. Credits drawn alone, with `showBrand={false}`, still never give way.
  `showBrand` and AdaptiveMapShell's `attribution` are unchanged. `@kozmos-ds/vue`'s `KozmosMapAttribution` takes the same
  `showCredits`, and draws the same, in its next prerelease; inside Vue's AdaptiveMapShell, still React's through the
  bridge, it reads neither the shell's layout nor when to give way (GAP-369). SwiftUI's and Compose's
  `KozmosMapAttribution` take `showCredits`, unset by default, and read their own shell's layout the same way.
- e07d552: Notice can be dismissed (decision 243, GAP-356). Given `onDismiss`, a close (×) ends the notice's first row, after
  More, so it sits at its top end in either direction, in the tone's text colour, with a 44 target from the owned
  stylesheet's `kozmos-notice-dismiss` rule; `dismissLabel` names it, "Dismiss notice" by default. Pressed, it calls
  `onDismiss` and the product takes the notice away: the notice does not hide itself. Its × centres on the first line as
  the mark does, or on the row with `iconAlign="center"`, and a one-line notice keeps its height. With no `onDismiss`
  nothing changes. There is no swipe to dismiss. Vue's `KozmosNotice` takes the same as `@dismiss` and `dismiss-label`.
- 1205236: POIDetailPanel's Go says what it waits for after a tap (decision 248, GAP-370). Pointr's SDK waits for a position,
  then calculates the route; set `loadingLabel` on Go's action state, `actionStates.navigate`, with `loading`: "Finding
  your location…", then "Finding your route…", in the product's own words.
  - **`POIActionState.loadingLabel`**, new and optional. While Go loads with it, Go draws the words under its label in
    its travel estimate's place and type, and follows the estimate's rule when they are long. Without it, or with blank
    words (empty or white space), a loading Go draws its estimate as before.
  - **Go is 56px tall always** (decision 249), with its estimate, with the words or with neither; with nothing under its
    label, the label sits centred. It was 44 without an estimate, so it no longer grows when the words appear. The
    stylesheet sets `min-block-size: 3.5rem` on `.kozmos-poi-action-primary`, and Go no longer carries
    `data-has-estimate`.
  - **A loading action's spinner takes its icon's place**: Go's arrow and a host action's icon are no longer drawn
    beside it.
  - **A screen reader hears the words** in the action's name, after its label ("Go Finding your location…"), and each
    phase politely from the status region the action keeps mounted, without moving focus. Any action takes
    `loadingLabel` and says it; only Go draws it. The header's favourite and bookmark toggles say it in their names too,
    and draw their spinner in their icon's place (it was drawn beside it).
  - The stylesheet carries `.kozmos-poi-action-wait`, the visually hidden words in that status region.

- 61622d2: Radix moves, every primitive together, to its 30 June 2026 releases (the owner's rulings of 9 and 10 Dec), from the
  pins of 0.18.0: Dialog, Popover and Toast 1.1.18, 1.1.18 and 1.2.18, DropdownMenu 2.1.19, ContextMenu 2.3.2, Select
  2.3.2, RadioGroup 1.4.2, Slot 1.3.0 and the rest of the set, each at one version. Its 15 June releases, which made
  these changes, broke an app's type-checking (`react-primitive` 2.1.6 declared `--radix-*` style keys twice for a
  node16 or nodenext app, TS2374); their 30 June patches take that out. What an app sees:
  - **A press outside a Popover, a Dialog or a Drawer closes it on the click that ends it**, not as the press starts
    (Radix's DismissableLayer 1.1.13). `onPointerDownOutside` and `onInteractOutside` are called then, with the press's
    `pointerdown` as `originalEvent`. A press whose events something outside stopped on their way (a toast, a map that
    takes its own drags) closes nothing, and focus moving outside while the press is held does not close it either. A
    touch press was already heard on its click. Tests that close one with `fireEvent.pointerDown` alone need the whole
    press: `pointerDown`, `pointerUp`, then `click`.
  - **SegmentedControl is a `radiogroup` of `radio` segments**, as Radix's single-choice ToggleGroup (1.1.13) now draws
    itself; it was a `group`. Queries by role change from `group` to `radiogroup`.
  - **A trigger names what it opens in `aria-controls` only while it is open**: Dialog, Drawer, Popover, Menu,
    ContextMenu, a submenu's row and Accordion's triggers. Select's trigger still names its listbox open or closed
    (GAP-337).
  - **A popper's anchor says where its content was placed**, in `data-radix-popper-side` and `data-radix-popper-align`,
    while the content is drawn: a Popover's, a Menu's or a Select's trigger, a Tooltip's, a submenu's row, and the field
    of a Combobox or a MultiSelect.
  - **ContextMenu takes `open` and `onOpenChange`**, so an app can hold its state.
  - **SelectContent takes `forceMount`**, to stay drawn while closed for an exit an app animates.
  - **A part drawn `asChild`, or a portal, throws for children that are not one element** (Radix's Slot 1.3), where it
    drew nothing before: give it one element.
  - **RadioGroupItem's own `checked` is deprecated and ignored**: the group's value alone chooses an item, as Radix's
    RadioGroup 1.4.1 decides it (it was an override in 1.3). Kozmos no longer hands it to Radix, which would write it on
    the button as an attribute.
  - **Types.** DialogContent, PopoverContent and DrawerContent do not take Radix's new `deferPointerDownOutside`, which
    their content always sets. MenuSubContent and ContextMenuSubContent do not take Radix's new `align`: a submenu stays
    aligned at its row's start, as Vue's Reka UI holds it.
  - **A popover, a menu or a TourStep closing inside a Dialog gives focus back as it says it does** (to what had focus
    as it opened, or its anchor), where the Dialog's content used to take it first: Radix's focus scopes no longer
    re-stack on each render (their 30 June refs), so the Dialog's stays paused under the closing one until it is gone.
  - The form's hidden input of a Switch or a radio keeps the state it was drawn with as its default (`checked`
    attribute), what a form's reset returns to; Select's hidden native select draws its empty option as chosen while no
    value is.

- 1ef3bd9: **A Select's placeholder is foreground 400, and a DateRangePicker's Start and End words take its status (decision
  255).** A visible change in both themes. A Select showing its placeholder, which Radix marks on the trigger with
  `data-placeholder`, draws it in foreground 400 (`--primitives-colors-foreground-400`, `text-muted-foreground`), as every
  other field's placeholder is, at rest and in error, where it read foreground 0, as a chosen value: `placeholder:`
  reaches an input's placeholder only. A mixed Select's label takes the placeholder's colour, as SwiftUI's does. The
  chevron is unchanged. The trigger carries `kozmos-select-trigger` (`SELECT_TRIGGER_CLASS`), the owned rule
  `.kozmos-select-trigger[data-placeholder] > span` draws the placeholder, and the trigger's inert
  `placeholder:text-muted-foreground` is gone. In a status, DateRangePicker's Start and End words are the status's text
  role, as its label and message are, and as SwiftUI's, Compose's and Figma's range ends are, where they were plain
  (`dateRangeEndLabelClass(hidden, status)`). `@kozmos-ds/vue` draws the same from the shared recipes and stylesheet in
  its next prerelease.
- 1c8c34b: `ListItemStatus` is the one step status for Pointr Cloud's publish steps and MapScale's processing (GAP-357, decision
  244). `status` takes three new values: `running`, work the system is doing, drawn as Spinner's own arc in the theme,
  which turns and rests under reduced motion as every Kozmos spinner does, and its row's title is semibold; `failed`,
  the danger alert circle; and `skipped`, the not started ring with a dash. Each is read in its own words, "Running",
  "Failed" or "Skipped", or the product's `label`. `todo` (an empty ring), `inProgress` (a step someone has started) and
  `done` are unchanged. Only the mark is coloured: a step's name stays in ink. A status word may trail the row in
  `trailing`, drawn only (`aria-hidden`), since the mark says it first. Vue's `KozmosListItemStatus` takes the same
  values. `ListItemStatusValue` widens to the six values.

### Patch Changes

- 2a67f27: RadioGroupItem's own `checked` says it is ignored, in development (decision 254, the owner's ruling of 13 Dec). It
  stays deprecated and ignored, as the Radix move left it: the group's `value` alone chooses an item, as Radix's
  RadioGroup 1.4.1 decides it, and `checked` is removed in 1.0. An item given `checked`, true or false, now warns once
  while it is drawn, as it mounts or when it is first given it, so no product loses it silently:

  > RadioGroupItem: checked is deprecated and ignored, as the group's value alone chooses an item; it is removed in 1.0.
  > Pass the item's value to the group as its value or defaultValue instead (v-model or default-value in Vue).

  Pass the chosen item's value to the group as `value` (or `defaultValue`) instead. The warning runs only while
  `process.env.NODE_ENV` is not `"production"`, which an app's production build replaces, so it drops the warning and
  its words. Vue's native `KozmosRadioGroupItem` says the same, once an item, when it is given `checked`.

- bea1e7d: Review fixes to the unreleased Dialog close, Notice dismiss and step status (decisions 243 to 245):
  - Over a header's media inside the padding, as over bled media, Dialog's close sits on the dialog's surface, so its
    grey × no longer lies on the picture.
  - With `showClose={false}` the dialog's title keeps no room for a close and takes the full width, as on iOS, Android
    and in Figma.
  - Dialog's close is named "Close dialog" by default (`closeLabel`), as Drawer's is "Close drawer"; it was "Close".
  - Notice's close sits 16 from what is drawn before it and flush with the row's end, as on iOS, Android and in Figma;
    its 44 target still stops at More's edge, and the row keeps its height.
  - A running step sets only its own title semibold: a List of sub-steps inside a running row keeps its titles medium.

  Vue's `KozmosDialog`, `KozmosNotice` and `KozmosListItem` take the same.

- 61622d2: Toast's announcement is drawn in the ThemeProvider's portal, in its theme, as Vue's is (GAP-302). Radix's Toast announces
  each toast through a hidden status it portalled into the body, outside every Kozmos root; `ToastProvider`, and so the
  Toaster, now gives Radix the theme's portal, unless a product passes its own `announcerContainer`. With no
  ThemeProvider it stays in the body. Its words, its timing (two frames after the toast, gone a second later) and its
  politeness are unchanged, and it is still announced once. `announcerContainer` is new in `@radix-ui/react-toast`
  1.2.16; Toast moves to 1.2.18 with the rest of Radix (the Radix 30 June 2026 changeset). Vue's `KozmosToastProvider`
  takes the same `announcerContainer`.
- Updated dependencies [3619d65]
- Updated dependencies [fa3349b]
- Updated dependencies [be0d040]
- Updated dependencies [70baea8]
- Updated dependencies [679f3ed]
- Updated dependencies [e07d552]
- Updated dependencies [1205236]
- Updated dependencies [61622d2]
- Updated dependencies [bea1e7d]
- Updated dependencies [1ef3bd9]
- Updated dependencies [1c8c34b]
- Updated dependencies [61622d2]
  - @kozmos-ds/icons@0.13.0
  - @kozmos-ds/tokens@0.11.0
  - @kozmos-ds/styles@0.19.0
  - @kozmos-ds/product-contracts@0.13.0

## 0.18.0

### Minor Changes

- 36b6a4e: DynamicIsland matches Apple's Live Activity specification (decision 240; GAP-343, GAP-344, GAP-346). Compact is
  36.67 tall where it was 44, still 240 wide, and a glyph that starts its leading slot sits (36.67 − 16) / 2 ≈ 10.33
  from the round end, concentric with it. Minimal is 36.67 tall and as wide as its content, from 36.67, a circle, to
  45, an oval, where it was a 56 circle. Expanded is the window less 11 at each side, at most 408 (371 on a 393
  phone), and as tall as its content from 84 to 160, clipped beyond, where it was at most 360 wide and always 160
  tall. Four new optional props, `expandedLeading`, `expandedTrailing`, `expandedCenter` and `expandedBottom`, are
  ActivityKit's expanded regions: leading and trailing at the ends of a top row, center under them, bottom across the
  width; any one given draws them in place of `expandedContent`, which stays the free-form alternative. The island's
  size moves only once it has changed state, as its content layers do, so the first state, measured, is drawn still.
- ccce16d: **Breaking for callers that pass framer-motion props to DynamicIsland.** `DynamicIslandProps` now extends React's `HTMLAttributes<HTMLDivElement>` instead of framer-motion's `HTMLMotionProps<"div">`, so DynamicIsland no longer accepts framer-motion's props: `animate`, `initial`, `exit`, `transition`, `variants`, `whileHover`, `whileTap`, `drag` and its options, `layout`, `onTap`, `onPan`, `onHoverStart`, `onAnimationComplete` and the rest of `motion.div`'s. Remove them; DOM attributes, `className` and `style` work as before. `@kozmos-ds/react` no longer depends on `framer-motion` or `@emotion/is-prop-valid`.

  **Reduced motion is now respected.** Under `prefers-reduced-motion: reduce`, or the design config's `motion: "reduced"`, the island changes size and content at once. framer-motion's default ignored both, so it always animated.

  DynamicIsland moves with Kozmos's own motion instead of framer-motion (GAP-293). Its states, sizes and look are as before: compact 240 × 44, minimal 56 × 56, expanded the window less 32 up to 360 × 160, the first state drawn still. The island's width, height and corner move by the stylesheet's `.kozmos-dynamic-island` transition in the standard duration (280 ms) on the emphasised easing, the nearest tokens to framer's spring (stiffness 400, damping 30); each state's content enters and leaves by owned keyframes, kept drawn while it leaves by Radix's Presence (compact and minimal grow from 80 % and 50 % in the quick duration, 150 ms for framer's 200; expanded rises 8 px for framer's 10, in the standard duration after a quick pause, 150 ms for framer's 100). `DynamicIsland` alone costs an app about 10.7 KB gzipped with its dependencies, down from 46.3. `@kozmos-ds/styles`' stylesheet gains the island's transition and keyframes.

- 59217a2: ManoeuvreCard sizes itself by its own width (decision 235). Wherever the card is 343 wide or more — a 375pt phone's
  card and every wider screen — it is the large card: the instruction 24 on 30, medium; the time and distance 17 on
  22; a 40 glyph. Below that it keeps today's sizes (20/25 semibold, 14/20, a 24 glyph). The card is a CSS container,
  so a split screen or a narrow column gets the size its card has room for. The component contracts gain
  `manoeuvreCard`, which holds both sizes. The navigation examples gain a phone with a route notice between step-free
  and the floors.
- 53aee54: MapStatusPill takes route notices (GAP-338, decision 233). A new `info` tone draws a notice on the informative
  surface under its own ink, with an info circle, for AdaptiveMapShell's `status` slot. Every pill's words are now
  12 on 15 beside a 20px mark (were 13/16 and 24), and run to three lines at most, ending in "…" while the whole
  text is still announced. A status should say at most 60 characters (`MAP_STATUS_PILL_MAX_CHARACTERS`); past that
  it warns once in development. The `warning` tone, Turn Back, now draws the `turn-back` glyph. AdaptiveMapShell
  keeps the status between the bottom corners and never draws it over them: where the corners leave no middle slot
  it is not drawn and is still announced (it used to rise above them).
  The component contracts gain `mapStatusPill` (12/15 words, a 20 mark, three lines, 60 characters), which the
  contract check holds every platform to.
- 86b553c: RouteProgressRail's route mode follows decision 237: only the next waypoint draws its symbol, on the bar; the rest
  ahead are points and a passed one is gone; the bar is 4 tall and ends in plain dots; and the visitor is a marker in the
  theme's primary fill drawn over them all. The marker is a walking figure whose walk cycle turns only while the position
  moves and `motion` is `"directional"` (still with `motion="none"`, the default, and under reduced motion), or, with the new `traveller="wheelchair"`, the Accessible Icon's wheelchair, which
  never animates. Icons adds `WalkCycle1` to `WalkCycle8` and `WheelchairAccessible`.

### Patch Changes

- 27b65ef: Calendar holds a 44 tap target for every day and both month buttons on touch (GAP-313), its look unchanged: each keeps
  its drawn size, with a 44 hit area centred on it, and on a coarse pointer the space between them grows until neighbouring
  targets meet and do not cross. The days' 4 becomes 8 in a single-date month (a range's 40 days keep their 4), and the
  month buttons' 4 becomes 12, so a single month is 300 wide on touch (276 under a fine pointer). DatePicker's and
  DateRangePicker's panels take the same. React's touch-target spec now covers the month.

  DatePicker's and DateRangePicker's panel is no wider or taller than the room its popper gives it, and scrolls: on a
  phone a range's two months (620 wide) wrap one under the other instead of running off the screen, where their month
  buttons could not be pressed.

  The panel also keeps 8 from the screen's edges, as the field popups do (`DATE_PICKER_COLLISION_PADDING`, exported from
  the recipes): on a phone a range's panel no longer touches both edges.

- 2465b4a: Chip, Badge and Tag draw an icon, counter or remove at a pill's end concentric with the pill's round end (decision
  238, GAP-340): each is as far from the end as from the top and bottom, where it sat 8 to 10 further out. A Chip's
  leading icon is (height − 16) / 2 from its start and its remove's 24 disc (height − 24) / 2 from its end; a Badge's
  leading icon and its counter sit the same way at every size and density, inside the outline's edge too; a Tag's remove
  is its vertical padding from its end. Words at an end with none of these keep the size's padding. Right to left, a
  Chip's remove no longer sits 2 further out: its margin and padding are logical.
- 27b65ef: Calendar's, DatePicker's, DateRangePicker's and TimePicker's classes and rules move into the package's shared `recipes` module (the calendar's date arithmetic, its locale's names, its keyboard's moves and its classes; the temporal field's classes, which engines can give the browser's picker button way, the mixed value, typing a chosen date in, the keys that open the picker, the fields' descriptions and a range's own bounds; TimePicker's classes, its list of times and the arrows' step), which `@kozmos-ds/vue` builds its own Calendar and pickers from, so the two draw the same element and keep the same rules (wave V5, dates). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts`, `style.css` and `dashboard.css` are byte-identical to the base's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/calendar.mjs`, `date-picker.mjs` and `time-picker.mjs`.
- ccce16d: DynamicIsland's shared recipe (`src/recipes/dynamic-island.ts`) writes each state's size as CSS lengths (`"240px"` for `240`), so `@kozmos-ds/vue`'s native `KozmosDynamicIsland`, which draws from it, writes what React writes. Nothing changes for a product: React renders the same `style`, and `dist/index.d.ts`, `index.d.mts`, `index.d.cts`, `style.css` and `dashboard.css` are byte-identical to the GAP-293 fix's (cmp).
- 484088d: FloorSelector's stepper and lists draw on the opaque page surface, as SwiftUI and Compose do, and AdaptiveMapShell's veil over a map that is not ready keeps its 80% surface without a blur: both wrote their own translucent fill and blur outside the glass role (GAP-301).
- 476f604: A POI detail chip that starts with its icon sits it concentric with the chip's round end, 8 from it where it sat 12,
  and a glyph that starts DynamicIsland's compact leading slot sits 14 from its end where it sat 16 (GAP-341, decision
  238). Words keep their padding: a chip with no icon, and words in either of the island's compact slots.
- ef92c95: RouteProgressRail's route form, after an audit of decision 237. In forced colours its end dots and points now draw in
  `CanvasText`: the route's own rules had outweighed the forced-colours rule, leaving them in the token's grey. With no
  position, the waypoints up to the active leg's start now count as passed, so the stairs a visitor took to reach the leg
  no longer draw as the next waypoint. The route form no longer measures its width, which only the step form uses. The
  docs say what was already true: the walk cycle turns only while the position moves and `motion` is `"directional"`. The
  icons' generated header and README name the walk cycle and wheelchair as Kozmos's own glyphs, beside Pointr Maps -
  Express's.
- aaad365: RouteSummary's End, in the navigation layout, is a rounded rectangle at the Button's own corner instead of a pill
  (decision 234), as SwiftUI and Compose already drew it. The docs say how the navigating header reads: the place's
  logo and name with no subtitle, and "Arrive" with the time.
- 760f0d0: The SDK parts' framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own SDK parts from, so the two run one implementation (Vue SDK S0): the bottom sheet's panel detents and the adaptive map layout's geometry (`panel-detents`, `adaptive-map-layout`), the travel estimate's breakdown line, the safe link rule (`safeHref`), the category tint's type and inline styles, the double-tap timing rule (`createDoubleTapGate`, which React's `useDoubleTapGate` holds one of per part), an instruction's text and its secondary part's class, and the destination picture's classes. Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts` change only by the three re-exported contract types (`sdk-shared-types-in-product-contracts.md`), `style.css`, `dashboard.css` and `reset.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/` modules for each.
- 93c1b3b: The first map parts' framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own MapView, LocationPin, UserLocationMarker, NavigationAnnouncer and MapAttribution from, so the two run one implementation (Vue SDK S1): MapView's classes and role, the announcer's next announcement, the location marker's classes and heading cone, the pin's state, open hint and second-tap rule (`keepSecondTap`, MapLibre's 500 ms), and the attribution's classes, measured-only styles, overflow test and bundled Pointr logo (moved from the part's folder to `recipes/pointr-logo.ts`, which `scripts/build-pointr-brand.mjs` now writes). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts`, `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp), and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/` modules for each.
- 760f0d0: Three types the SDK parts take move into `@kozmos-ds/product-contracts`, so `@kozmos-ds/vue`'s SDK parts name the same types as React's (Vue SDK S0): `PanelDetent` (where AdaptiveMapShell's bottom sheet can rest), `AIMessageStatus` (AIMessage's `status`) and `AIVoiceState` (AIInputBar's `voiceState`). Each is declared as React declared it, doc comments included, and the contracts gain no runtime export. They are the web's own for now (`contracts:parity:check` names them in its web-only list): SwiftUI and Compose declare their detent beside the shell, and have no AIMessage or AIInputBar yet.

  `@kozmos-ds/react` re-exports all three by the same names, so a product's imports do not change: its `dist/index.d.ts`, `index.d.mts` and `index.d.cts` now import the three from `@kozmos-ds/product-contracts` (already a dependency) where they declared them, and nothing else in them changes.

- fef34af: Select's open list scrolls in the listbox its trigger controls (GAP-337). Radix scrolled the options in a `role="presentation"` viewport inside the listbox, so axe's `scrollable-region-focusable` flagged a long list, and any list on a small screen: its exemption for a combobox's popup covers only a scroller that is itself the listbox the trigger's `aria-controls` names. The viewport is now that listbox, with the list's id, and the panel around it, which holds the scroll buttons and draws the fill, is `role="presentation"` with no id. The keyboard, typeahead and what a screen reader hears of the options are unchanged; a product that found Select's list by `role="listbox"` and read the panel's box or classes from it now reads the listbox's parent. `@kozmos-ds/vue`'s `KozmosSelectContent` draws the same, in its next prerelease.
- 8f72926: Tag is 24 tall, as on SwiftUI, Compose and in Figma (decision 239, GAP-342), where the web drew it 22: 3 of padding
  above and below its 16 line, inside its 1px border. Its remove's 16 disc stays concentric with the round end, 4 from
  the outer edge, and its touch target is the Tag's own 24 tall.
- Updated dependencies [27b65ef]
- Updated dependencies [2465b4a]
- Updated dependencies [36b6a4e]
- Updated dependencies [ccce16d]
- Updated dependencies [484088d]
- Updated dependencies [59217a2]
- Updated dependencies [53aee54]
- Updated dependencies [476f604]
- Updated dependencies [ef92c95]
- Updated dependencies [86b553c]
- Updated dependencies [aaad365]
- Updated dependencies [760f0d0]
- Updated dependencies [8f72926]
  - @kozmos-ds/styles@0.18.0
  - @kozmos-ds/tokens@0.10.1
  - @kozmos-ds/icons@0.12.0
  - @kozmos-ds/product-contracts@0.12.0

## 0.17.4

### Patch Changes

- 13427f4: Backdrop draws from a shared recipe (`src/recipes/backdrop.ts`): its classes and its cut-out, which `@kozmos-ds/vue`'s native `KozmosBackdrop` draws from too. React's output is byte-identical: the built declarations and `style.css` are unchanged.
- 42f7907: Checkbox draws its dash whenever it is mixed, held or not: a box made mixed with `defaultChecked="indeterminate"` drew a tick, as its mark followed the `checked` prop alone (GAP-295). A press still checks it, and the tick follows.
- 77d87da: ActionCard's, UserMessage's, FloatingActionButton's, FeedbackCard's, SettingsRow's and FileUpload's classes move into the package's shared `recipes` module (ActionCard's box and heading; UserMessage's row, bubble and speaker; the FloatingActionButton's round box at each size and its fixed place; FeedbackCard's card, question, thanks and comment wash; SettingsRow's row, state tag, reason, reset and control box, and how it names and disables its control; FileUpload's drop area, button trigger, preview, list and rows, how it writes a size and how it refuses a pick), which `@kozmos-ds/vue` builds its own six parts from, so the two draw the same element and refuse the same files (wave V4, content). Nothing changes for a product: every export and default is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts`, `style.css` and `dashboard.css` are byte-identical to the base's (cmp), and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/action-card.mjs`, `feedback-card.mjs`, `file-upload.mjs`, `floating-action-button.mjs`, `settings-row.mjs` and `user-message.mjs`.
- 301cf59: Table's and Tree's classes and rules move into the package's shared `recipes` module (Table's scroller, table, header, body, footer, row, highlight, head, numeric, sort button and arrow, cell, caption and checkbox classes, its default announcement and its selection rules; Tree's tree, scroller, row, row box, disclosure, check, icon, name, meta, actions, section and count classes, and its rows' rules: the rows drawn and their sets, checks and mixed parents, ranges, a collapse's hidden rows, type-ahead, paging and a virtualised tree's offsets), which `@kozmos-ds/vue` builds its own Table and Tree from, so the two draw the same element and keep the same rules (wave V4, data). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts`, `style.css` and `dashboard.css` are byte-identical to the base's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/table.mjs` and `tree.mjs`.
- f978b86: Accordion's, Tabs', Stepper's and Pagination's classes, Tabs' scrolling track and the dots' position move into the package's shared `recipes` module (Accordion's root, item, header, trigger, label, chevron, spinner, content and body classes in both forms; Tabs' list, tab, icon and panel classes, `revealTab` and the list's watch, `watchTabsList`; Stepper's steps, connectors and dots, and `stepperDots`; Pagination's landmark, list, item, link, Previous, Next and ellipsis classes), which `@kozmos-ds/vue` builds its own Accordion, Tabs, Stepper and Pagination from, so the two draw the same element and scroll the same track (wave V3, disclosure). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/accordion.mjs`, `pagination.mjs`, `stepper.mjs` and `tabs.mjs`.
- 42f7907: A FloatingActionButton with `placement="fixed"` sits at the inline end (`end-6`), so it moves to the left in a right-to-left layout (GAP-308): it was drawn at `right-6`, a physical side.
- 42f7907: FeedbackCard's comment box takes the field wash, `--kozmos-field-wash` (and `--kozmos-field-wash-focus` focused), as every washed field's owned rule draws it (GAP-311): it wrote black at 5 % and white at 10 % as utilities of its own, which a re-themed product could not reach. `FEEDBACK_CARD_COMMENT_CLASS` drops those four classes.
- 42f7907: FeedbackCard moves focus to its thanks after a submit (GAP-309): the Submit button left the page with the form, focus dropped to the body, and a screen reader was told nothing. Focus on Submit, or nowhere, now moves to the thanks' heading, which is read as it is focused and draws no ring; focus elsewhere on the page stays where it is.
- 42f7907: FileUpload and FeedbackCard no longer accept `children` in their types (GAP-310): both drew their own content over whatever was passed, so an app's children vanished with no warning. Passing children now fails to type-check, as it does for every other part that draws its own content (CodeBlock, CategoryField, TourStep). Nothing drawn changes.
- 42f7907: FileUpload takes its last two fixed English words as props (GAP-307): `listLabel` names the list of chosen files ("Selected files" by default) and `maxSizeLabel` words the drop area's size hint, given the limit as written ("Max 2.0 MB" by default). The `recipes` module gains `defaultMaxSizeLabel`, and `fileUploadHint` takes the label as an optional fourth argument.
- 42f7907: FileUpload draws its drop area's hint only when it has words (GAP-306): with `maxSize={0}` and no `accept` or `emptyDescription`, it drew a bare "0" under "or drag and drop".
- 95bddff: Menu, ContextMenu, SplitButton and Search draw from shared recipes (`src/recipes/menu.ts`, `src/recipes/search.ts`), which `@kozmos-ds/vue`'s native parts draw from too: Menu's classes, an external item's icon and words and where its link opens, ContextMenu's keyboard opening, SplitButton's halves and seam, and Search's icon, field and clear. React's output is byte-identical: the built declarations and `style.css` are unchanged; the build adds `dist/esm/recipes/menu.mjs` and `search.mjs`.
- 42f7907: A NavigationItem with `disabled` draws the disabled look, as `state="disabled"` does (GAP-303): the prop made it unusable but never dimmed it, and a rail item both `disabled` and `selected` drew the selected fill and its bar. `navigationItemVisualState` in the `recipes` module takes an optional `disabled`.
- 6cea139: NavigationItem's, Sidebar's, Navbar's and BottomNavigation's classes move into the package's shared `recipes` module (NavigationItem's `navigationItemVariants`, which its entry still exports, its icon, label, badge, trailing and rail-bar classes, the state it draws and the content it infers; Sidebar's aside, header, navigation, tools and footer classes and the variant `collapsed` gives; Navbar's slot classes; BottomNavigation's bar, item, icon, label and badge classes), which `@kozmos-ds/vue` builds its own NavigationItem, Sidebar, Navbar and BottomNavigation from, so the two draw the same element (wave V3, navigation). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/navigation-item.mjs`, `sidebar.mjs`, `navbar.mjs` and `bottom-navigation.mjs`.
- 42f7907: PaginationEllipsis is read as "More pages" (GAP-305): the whole ellipsis was `aria-hidden`, which hid the words meant for a screen reader with the mark. Now only the mark is hidden.
- 42f7907: RadioGroupItem calls an app's `onKeyDown` (GAP-296): Radix's item set its own handler over it, so it was never called. The app's handler now runs first; then Enter is prevented and the arrows move focus and choose, as before, unless the app prevented the key. The radio's element and attributes are as before.
- 13427f4: ScrollArea draws from a shared recipe (`src/recipes/scroll-area.ts`): its outer box's and its viewport's classes, which `@kozmos-ds/vue`'s native `KozmosScrollArea` draws from too. React's output is byte-identical: the built declarations and `style.css` are unchanged.
- 42f7907: A Slider whose single thumb has no name — no `label`, `aria-label`, `aria-labelledby` or `thumbLabels` — now says so in development, once a page, as an untitled radio card does (GAP-297): nothing named it to a screen reader, and nothing said so. A range's thumbs are named as before. The `recipes` module gains `sliderThumbsNamed` and `UNNAMED_SLIDER_WARNING`.
- 13427f4: Toast and Toaster draw from a shared recipe (`src/recipes/toast.ts`): their classes, each tone's icon and ink, the announcement type, and `toast()`'s queue, which `@kozmos-ds/vue`'s native `KozmosToast` parts, `KozmosToaster` and `toast()` draw from too (each framework keeps a queue of its own). React's output is byte-identical: the built declarations and `style.css` are unchanged.
- 13427f4: ToggleButton draws from a shared recipe (`src/recipes/toggle-button.ts`): its classes, its mixed dash's and its reset's, which `@kozmos-ds/vue`'s native `KozmosToggleButton` draws from too. React's output is byte-identical: the built declarations and `style.css` are unchanged.
- 13427f4: TourStep draws from a shared recipe (`src/recipes/tour-step.ts`): its classes, its card's placement and arrow, how its target is read and measured, and its position's words, which `@kozmos-ds/vue`'s native `KozmosTourStep` draws from too. React's output is byte-identical: the built declarations and `style.css` are unchanged.
- 42f7907: A virtualised Tree's scroller is out of the Tab order (`tabindex="-1"`), so Tab reaches the tree's first row in every browser (GAP-312): Firefox made the scroller a Tab stop of its own before the rows, where End scrolled the box instead of reaching the last row.

  The scroller is `role="group"` too, the group the rows sit in, so the tree owns no bare focusable box; each row's level, set size and position are as before.

- 8947b8f: A tap on empty space outside an open Popover, Menu, ContextMenu, Select list, Dialog or Drawer closes it in mobile WebKit, outside React's root as inside it (GAP-315). Radix closes a layer on the click that follows a touch press outside, and iOS Safari fires that click only on an element with a click listener on it or an ancestor below the document: while a layer is open, the page's root element now holds one listener that does nothing, so every tap fires its click and the layer closes as Radix intends (still preventable through `onPointerDownOutside` and `onInteractOutside`). The listener goes when the last layer closes.
- 8947b8f: Select's open list (`position="popper"`, the default) is no taller than the room the popper gives it on the side it opens to, `--radix-select-content-available-height`, and 384 at most as before, so on a phone's short screen it stays on the screen and scrolls inside (GAP-314). It was a fixed `max-h-96`, which ran 73 to 80px off an iPhone 15's screen.
- 8947b8f: Every control holds a 44 × 44 tap target on touch (GAP-313, the ruling of 29 Nov). Touch is the touch density (decision 82: the default, and under `data-kozmos-density="touch"`); under the compact mark each target is the control's own box, as before. Most parts get an invisible hit area, an owned `::after` that is a press on the control and draws nothing (`kozmos-tap-target`): Checkbox, Radio, Switch, Slider's thumbs, Tabs' triggers, ToggleButton, Link, Breadcrumb's links (and PageHeader's), Chip's press area, Toast's action, Table's sort button, and the app's own button in a Navbar's context slot (and in a Tree row's actions, under a coarse pointer). A link in running text (in a paragraph, Text, a quote, a figure's caption or a description's value) and a map's credit keep their own box, WCAG's exception for a target in a line of text: a 44 target there would lie over the lines and the links beside it, and a credit's would make the credit line scroll. Some take a target shaped to their room: Chip's remove is 44 wide as well as tall, Tag's remove 44 wide and the Tag's own 22 tall (a 44 square would reach past the Tag, and a flush row of removable Tags in a scroller would scroll by it: the owner's ruling of 1 Dec), a field's and SettingsRow's reset run from the field's edge (or up from the row's foot), SplitButton's menu half grows away from the main half, Toast's close takes the toast's top corner, SearchBar's field fills its bar's height, and WayfindingInputRow's fields each sit in a `<label>` 2 taller above and below, in the 8 between them. Where controls stand closer than 44 apart, a real touch device (a coarse pointer, under the touch density, by the owner's ruling of 30 Nov) spaces them: Menu's, ContextMenu's and SplitButton's rows and a Tree's rows are 44 tall, Rating's stars 44 square, a Slider 44 tall, a ChipGroup's wrapped rows 16 apart and a Tree row's actions 16 apart. Drawn controls keep their sizes, rings and places; those spacings are the look that changes, and only under a coarse pointer: a fine pointer at the touch density draws every part as before.
  - @kozmos-ds/styles@0.17.4

## 0.17.3

### Patch Changes

- c5c6b49: Chip's and ChipGroup's classes, MultiSelect's and ChipInput's field, input and popup classes, and ChipInput's reading of typed and pasted entries move into the package's shared `recipes` module (`recipes/chip.ts`, `recipes/multi-select.ts`), which `@kozmos-ds/vue` builds its own `KozmosChip`, `KozmosChipGroup`, `KozmosMultiSelect` and `KozmosChipInput` from, so the two draw the same element (wave V2, chips). Nothing changes for a product: every export is as before (`chipVariants` is still exported from Chip), `dist/index.d.ts`, `.d.mts`, `.d.cts` and `style.css` are byte-identical to the branch's before the move, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/chip.mjs` and `multi-select.mjs`.
- d636477: The design configuration's pure parts move into the package's shared `recipes` module (`recipes/design-config.ts`: the config's shape and defaults, `normalizeDesignConfig`, the custom properties a config sets, reduced motion, and the spotlight's position), which `@kozmos-ds/vue` builds its own `KozmosDesignConfigProvider` from, so a config sets the same properties in both (GAP-291). Nothing changes for a product: `DesignConfigProvider`, `KozmosTheme` and `useDesignConfig` are exported as before, `dist/index.d.ts` and `style.css` are byte-identical to main's, and the design config's tests pass unchanged. The published files gain `dist/esm/recipes/design-config.mjs` in place of `dist/esm/context/design-config.mjs`. `@kozmos-ds/styles`, built from React's and Vue's sources, ships a byte-identical `style.css`: Vue's KozmosDesignConfigProvider draws no class.
- c6e8e7e: FieldWrapper's, Input's, Textarea's, PasswordInput's, NumberInput's and OTPInput's classes and framework-free helpers move into the package's shared `recipes` module (`fieldMessageClass` and the field's classes, `resolveCharacterCount`, `inputVariants` and the field-end action's classes, `textareaVariants`, the password reveal's classes, NumberInput's steppers, unit and stepping, OTPInput's cells and its digit reading), which `@kozmos-ds/vue` builds its own FieldWrapper, Input, Textarea, PasswordInput, NumberInput and OTPInput from, so the two draw the same element (wave V2). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/character-count.mjs`, `field.mjs`, `input.mjs`, `number-input.mjs`, `otp-input.mjs`, `password-input.mjs` and `textarea.mjs`.
- c5c6b49: Dialog, Drawer, BottomSheet, Popover and Tooltip draw from shared recipes (`src/recipes`), which `@kozmos-ds/vue`'s native overlays draw from too. React's output is byte-identical: the built declarations and `style.css` are unchanged.
- f2bca3e: A chosen RadioGroup card or tile draws its heavier theme 600 edge in Safari 26.0–26.3 too (GAP-292). WebKit draws no box-shadow on a `<button>` it still draws natively, and the box's only rules that made it a styled button were the scoped preflight's and utilities', which those Safari versions do not apply to a form field, so the chosen edge vanished there, in React and in Vue alike. The box now carries the preflight's button reset (`-webkit-appearance: button; background-image: none`) in owned CSS. With `@scope`, and in Chromium and Firefox, nothing drawn changes.
- c5c6b49: Listbox's, Select's and Combobox's classes and framework-free helpers move into the package's shared `recipes` module (the option row's and its groups' classes, `orderByGroup` and the keys' arithmetic, Listbox's classes, Select's trigger, list, row, label and separator classes and how a counted row is named, Combobox's field-end buttons, popup classes, default filter and active entry), with the input modality's store, `inertOutside`, the app's locale and the map shell's `scrollbarFor`, which `@kozmos-ds/vue` builds its own Listbox, Select and Combobox from, so the two draw the same element (wave V2). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/combobox.mjs`, `input-modality.mjs`, `listbox.mjs`, `locale.mjs`, `modal-inert.mjs`, `option.mjs`, `scrollbar.mjs` and `select.mjs`. The bundle's "Everything" measure goes from 120.22 to 120.60 KB on a Mac; its budget is sized from CI's measurement (decision 229).
- c5c6b49: Switch's, RadioGroup's (with RadioGroupItem's cards and tiles), SegmentedControl's and Slider's classes move into the package's shared `recipes` module (`recipes/switch.ts`, `recipes/radio.ts`, `recipes/segmented-control.ts`, `recipes/slider.ts`), with Slider's thumb count, starting values and thumb names, and the mixed group's line and its reset's focus target (`recipes/mixed-group.ts`), which `@kozmos-ds/vue` builds its own `KozmosSwitch`, `KozmosRadioGroup`, `KozmosRadioGroupItem`, `KozmosSegmentedControl` and `KozmosSlider` from, so the two draw the same element (wave V2, choices). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `.d.mts`, `.d.cts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/switch.mjs`, `radio.mjs`, `segmented-control.mjs`, `slider.mjs` and `mixed-group.mjs`. The bundle budget for everything at once moves from 120.30 to 121.11 KB gzip under decision 229: Everything measured 120.61 KB after the move, plus half a kilobyte.
- c6e8e7e: Checkbox's, Rating's and ControlText's classes, and Rating's rounding and default words, move into the package's shared `recipes` module (`recipes/checkbox.ts`, `recipes/rating.ts`, `recipes/control-text.ts`), with IconButton's count class (`ICON_BUTTON_COUNTER_CLASS`) and Counter's tone and size types beside the recipes they already had, which `@kozmos-ds/vue` builds its own `KozmosCounter`, `KozmosIconButton`, `KozmosCheckbox` and `KozmosRating` from, so the two draw the same element (wave V2). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `.d.mts`, `.d.cts` and `style.css` are byte-identical to main's, and the four parts' tests pass unchanged. The published files gain `dist/esm/recipes/checkbox.mjs`, `control-text.mjs` and `rating.mjs`.
- Updated dependencies [d636477]
- Updated dependencies [f2bca3e]
  - @kozmos-ds/styles@0.17.3

## 0.17.2

### Patch Changes

- c1278f4: Alert's destructive, success, warning and info borders are the emotion at 50% in dark as in light, as Notice's are, where dark drew them at full strength (decision 230, GAP-289). Light is unchanged; in dark the four status borders are softer.
- 1610fce: A focus ring drawn with an offset gives its gap the canvas's colour token (`ring-offset-background`), where 17 class lists left it at Tailwind's written-in white, so in dark the ring drew a 2px white gap inside it (GAP-290). Affected: AISearchButton, BottomSheet's and Drawer's close buttons, CategoryTile, Chip and its actions, RouteOptionCard, SearchBar, Link, Notice's "more", Tag and owned CSS rules in the components, overlays and temporal fields sheets. Light is unchanged; in dark these focus rings' gaps are the canvas colour.
- c1278f4: Timeline's marker gives its ring's offset shadow the canvas's colour token (`ring-offset-background`), where Tailwind started it at a written-in white (GAP-287). The shadow is 0 wide, so nothing drawn changes; every colour of the marker now comes from a token, in light and dark.
- Updated dependencies [1610fce]
- Updated dependencies [c1278f4]
  - @kozmos-ds/styles@0.17.2

## 0.17.1

### Patch Changes

- 4b0fae9: Card's, Breadcrumb's, PageHeader's, Link's and EmptyState's classes move into the package's shared `recipes` module (`recipes/card`, `breadcrumb`, `page-header`, `link` and `empty-state`), which `@kozmos-ds/vue` builds its own Card, Breadcrumb, PageHeader, Link and EmptyState from, so the two draw the same element (wave V1). Nothing changes for a product: every export is as before, `dist/index.d.ts` and `style.css` are byte-identical, and the tests of each part pass unchanged. The published files gain `dist/esm/recipes/breadcrumb.mjs`, `card.mjs`, `empty-state.mjs`, `link.mjs` and `page-header.mjs`.
- 732c2c0: Stack's, Grid's, Container's and Surface's classes move into the package's shared `recipes` module (`stackVariants`, `gridVariants` and the window a virtualized Grid draws, `containerClasses`, and `SURFACE_CLASSES` and `surfaceClass`, which leave `components/Surface/surface-class`), which `@kozmos-ds/vue` builds its own Stack, Grid, Container and Surface from, so the two draw the same element (wave V1). Nothing changes for a product: `Box`, `Stack`, `Grid`, `GridVirtualRange`, `Container`, `ContainerBlock`, `ContainerBlockInset`, `Surface`, `SurfaceVariant`, `SURFACE_CLASSES` and `surfaceClass` are exported as before, `dist/index.d.ts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/container.mjs`, `grid.mjs`, `stack.mjs` and `surface.mjs`, and lose `dist/esm/components/Surface/surface-class.mjs`. `@kozmos-ds/styles`, built from React's and Vue's sources, ships a byte-identical `style.css`: the classes moved, and Vue's Box, Stack, Grid, Container and Surface draw only the recipes' classes.
- 618e46e: List's, DescriptionList's, MetaStrip's, Timeline's, Alert's and Notice's classes move into the package's shared `recipes` module (`listDensityClasses`, `alertVariants`, the list row's and status mark's classes, the description list's, meta strip's, timeline's and notice's), with the live-region roles and the horizontal-scroll keys those parts use, which `@kozmos-ds/vue` builds its own List, DescriptionList, MetaStrip, Timeline, Alert and Notice from, so the two draw the same element (wave V1). Nothing changes for a product: every export is as before, `dist/index.d.ts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/alert.mjs`, `description-list.mjs`, `keyboard-scroll.mjs`, `list.mjs`, `live-region.mjs`, `meta-strip.mjs`, `notice.mjs` and `timeline.mjs`.
- 199c75b: Text's, Heading's, Label's, Icon's, Kbd's, CodeBlock's and SpriteIcon's recipes move into the package's shared `recipes` module (`textVariants`, the heading levels' sizes and tags, `labelVariants`, `iconVariants`, Kbd's cap classes and `kbdKeyName`, CodeBlock's classes and copy rules, SpriteIcon's atlas reading and cell layout), with IconButton's square box, which `@kozmos-ds/vue` builds its own Text, Heading, Label, Icon, Kbd, CodeBlock and SpriteIcon from, so the two draw the same element (wave V1). Nothing changes for a product: every export is as before, `kbdKeyName` included, `dist/index.d.ts` and `style.css` are byte-identical to main's, and the parts' and the recipes' tests pass unchanged. The published files gain `dist/esm/recipes/text.mjs`, `heading.mjs`, `label.mjs`, `icon.mjs`, `icon-button.mjs`, `kbd.mjs`, `code-block.mjs` and `sprite-icon.mjs`.
- 2dae3e2: The docs' Vue tab (PlatformSnippets) says `@kozmos-ds/vue` is a prerelease on npm's `next` tag, labelled "Vue 3 · next", where it said "Vue 3 · Internal" and that the package was private and not yet published, and names the six parts its main entry ports. `@kozmos-ds/styles` is built from React's sources and takes the change with no new rule.
- a9a8a2c: Tag's, Avatar's, Spinner's, Skeleton's, Progress's and PersonaMark's classes, drawings and rules move into the package's shared `recipes` module (`tagVariants`, the emotion axis, Avatar's and Skeleton's classes, Spinner's sizes, Progress's value, ring, bar, wait and track rules, and PersonaMark's diamond), which `@kozmos-ds/vue` builds its own `KozmosTag`, `KozmosAvatar`, `KozmosSpinner`, `KozmosSkeleton`, `KozmosProgress` and `KozmosPersonaMark` from, so the two draw the same element (wave V1). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `.d.mts`, `.d.cts` and `style.css` are byte-identical to main's, and the six parts' tests pass unchanged. The published files gain `dist/esm/recipes/avatar.mjs`, `emotion.mjs`, `persona-mark.mjs`, `progress.mjs`, `skeleton.mjs`, `spinner.mjs` and `tag.mjs`.
- Updated dependencies [732c2c0]
- Updated dependencies [2dae3e2]
  - @kozmos-ds/styles@0.17.1

## 0.17.0

### Minor Changes

- e48c11d: DialogHeader takes `media`, an illustration or a photo above the title, 16 over it (decision 195, GAP-214). With `mediaBleed` it reaches the dialog's edges and top corners, past the dialog's 24 of padding, and the dialog's corner rounds it; the close keeps its corner, over the media. The media is decorative, hidden from assistive technology, unless `mediaLabel` names it, when it is read as one image.

  DialogContent takes `size="full"`: the window less 16 on each side, its first child keeping its height and the second taking the rest (decision 202, GAP-259). `size="default"`, at most 512 wide, is unchanged, and DialogContent now writes `data-size`. ImageField's full-screen preview opens in it and no longer carries `.kozmos-image-field-preview` or its own sizing rule; it draws and behaves as before.

  Text and Heading take one display size, `size="display"`: 48 on 54 lines, bold unless Text is given a weight, for a marketing-style headline (decision 203, GAP-272). Heading keeps its `level` as its rank. The tokens package adds the display type tokens, `Semantics.Typography.Display` (`--semantics-typography-display-size` 3rem, `-line-height` 3.375rem, `-weight` 700 and `-letter-spacing` 0rem), with their Swift and Kotlin members and Android resources.

  TourStep takes `anchor`, where the card is placed apart from what it lights (decision 198, GAP-220): an element, a ref, a virtual element or a rect. Backdrop still lights `target`, and where the card overlaps the lit area it stays above the cut-out. Without an anchor, or with one not on the page, the card is placed by the target, as before.

- e48c11d: A disabled pair, `Semantics.Disabled` (decision 197, GAP-218): `Semantics.Disabled.fill`, background/100 (#E3E4E8 in light, #17191C in dark), and `Semantics.Disabled.foreground`, foreground/400 (#5D626F, #A29D90). In CSS `--semantics-disabled-fill` and `--semantics-disabled-foreground`; in TypeScript `SemanticsDisabledFill` and `SemanticsDisabledForeground`; in Swift and Kotlin `semanticsDisabledFill` and `semanticsDisabledForeground`; in the Android resources `semantics_disabled_fill` and `semantics_disabled_foreground`. The foreground reads 4.80:1 on the fill in light and 6.51:1 in dark, and `tokens:contrast:check` holds the pair to 3:1 or more.

  **A disabled Button is no longer drawn at half opacity.** `.kozmos-button` loses `disabled:opacity-50`, and a disabled Button is drawn from the pair in every variant and emotion, at full strength. Its label and its icon take the foreground. A filled variant (`default`, `destructive`, `secondary`, `subtle`, or any emotion's fill) takes the fill under them, and so does a `ghost`, icon-only too, because an enabled ghost can already be grey. An `outline` Button keeps the page under it, where the foreground reads 6.10:1 and 7.76:1, and its edge takes the foreground too. A `link` gains no fill: grey with no underline is what differs from its theme-coloured self. `glass` keeps its glass. IconButton, FloatingActionButton, SplitButton (both halves) and MapControlButton take Button's props and are drawn the same; a disabled map control's surface takes the fill, on or off, as its surface is its fill, and a disabled IconButton's count turns over to the pair. MapEditToolbar's disabled actions and tools, ImageField's parts and AISearchButton (its disc and glyph; the ring stays) take the pair too, no longer at half. The cursor stays the default and the Button still takes no press. **This changes every disabled Button's pixels.**

  An unavailable Button, `aria-disabled="true"`, as RouteSummary's step controls and ImageCropper's zoom are, is drawn the same, under the pointer too, and keeps its focus and its ring. It was drawn at half.

  A loading Button is busy, not unavailable: it keeps its variant's colours at full strength, with its spinner in its label's colour, and takes no press while it waits. It was drawn at half. A Button that is disabled and loading is drawn as disabled.

  An inverse surface, `Semantics.Inverse` (decision 192, GAP-210): `Semantics.Inverse.surface`, foreground/200 (#2E3138 in light, #D1CEC7 in dark), and `Semantics.Inverse.onSurface`, background/0 (white, black), 13.0:1 and 13.4:1. In CSS `--semantics-inverse-surface` and `--semantics-inverse-on-surface`; in TypeScript `SemanticsInverseSurface` and `SemanticsInverseOnSurface`; in Swift and Kotlin `semanticsInverseSurface` and `semanticsInverseOnsurface`; in the Android resources `semantics_inverse_surface` and `semantics_inverse_on_surface`. The stylesheet adds the `inverse` colour role (`bg-inverse`, `text-inverse-foreground`, `border-inverse`, `fill-inverse`).

  `TooltipContent` takes `tone="inverse"`: the inverse surface under its words, its border and its arrow in the surface's colour, the same size as the default. In light it is exactly Pointr Cloud's tooltip, #2E3138 under white. The default tone, the popover surface with its border, is unchanged.

- a98deec: A mixed state on Switch and ToggleButton (decisions 188 to 190), as Input, NumberInput, Select and Combobox have (GAP-153).
  - **Switch takes `mixed`, `mixedLabel`, `onResetMixed` and `resetMixedLabel` (decision 189).** A switch that stands for several features whose settings differ is drawn neither on nor off: the track filled with the theme fill as when on, no thumb, and a short white dash in its middle, Checkbox's minus at 16 in the theme foreground (white on the theme fill, 5.6:1); in error the destructive fill, as a checked switch's. `role="switch"` has no mixed state, so it is off to a screen reader with "Multiple values" (`mixedLabel`) as its description, and `showStateLabel` draws those words beside the track. A click turns it on: `onCheckedChange` gets `true`, and the product clears `mixed`. `onResetMixed` draws "Reset to multiple values" (`resetMixedLabel`) under the switch once it is no longer mixed, never while it is disabled; pressed, focus returns to the switch and the product sets `mixed` again.
  - **ToggleButton takes `mixed`, `onResetMixed` and `resetMixedLabel` (decision 190).** A mixed toggle is `aria-pressed="mixed"`, which ARIA gives a toggle button, drawn as a dashed edge in the theme fill on the muted fill under the page's ink, in either variant, with Checkbox's minus before its children. A press turns it pressed: `onPressedChange` gets `true`, and the product clears `mixed`. `onResetMixed` draws the reset after the toggle, in the same parent, once it is no longer mixed, never while it is disabled; pressed, focus returns to the toggle.
  - **Both always give Radix their state.** An uncontrolled Switch or ToggleButton keeps its state itself, as Switch already did for its state words, so a click on a mixed one turns it on whatever it started from, and it stays on once it is no longer mixed. The looks of every other state are unchanged.
  - **Styles:** `.kozmos-toggle-button[aria-pressed="mixed"]` draws the mixed toggle's dashed theme edge and muted fill, holding over the outline variant and its hover.

- a98deec: A mixed value on MultiSelect, TimePicker, DatePicker and DateRangePicker (GAP-255, decision 188).
  - **The pickers take GAP-153's mixed state**, as Input, NumberInput, Select and Combobox do: `mixed`, `mixedLabel` ("Multiple values"), `onResetMixed` and `resetMixedLabel` ("Reset to multiple values"). It is controlled, as the selection is the product's: the visitor's first edit comes through the field's own change callback, and the product clears `mixed`, so the field keeps its mixed state until it is edited. `onResetMixed` draws "Reset to multiple values" under the field once it is no longer mixed, never while it is disabled or read-only; pressed, focus returns to the field and the product drops the edit and sets `mixed` again.
    - A mixed MultiSelect shows no chips, "Multiple values" in their place as the empty field's placeholder, which a screen reader says once with it, and opening it shows no option chosen. There is nothing to clear, and Backspace removes nothing. A choice is the edit: `onValueChange` reports that one option, chosen from none, so it replaces every feature's choices, as a typed name replaces every feature's name in Input. The reset also empties the typed query and closes the list. An uncontrolled MultiSelect drops the choice it held as it turns mixed, and never shows it again.
    - A mixed TimePicker or DatePicker holds no value of its own. A date or time input draws no placeholder, so the mixed label is drawn over its empty segments, in the placeholder's colour, and hidden from screen readers, which hear it once, as the field's description; in focus, the segments come back to be typed in. The list of times opens on no time and the calendar on no day. A typed or chosen value is the edit. An uncontrolled field is emptied as it turns mixed, and on reset.
    - DateRangePicker takes one mixed state for the range: neither end shows a date, both are drawn and described with the mixed label, the calendar opens on no range, and one reset under the range hands focus to the start. A typed or chosen end is the edit, reported with the other end empty. An uncontrolled range drops the dates it held as it turns mixed.

  `@kozmos-ds/styles` gains `.kozmos-temporal-mixed`, the mixed label drawn over a date or time field, and hides a mixed field's empty segments until it takes focus. SwiftUI and Compose take the same four props on `KozmosMultiSelect`, `KozmosTimePicker`, `KozmosDatePicker` and `KozmosDateRangePicker`: the system's and Material 3's pickers stay (decision 104), under the mixed label. The Figma importer paints State=Mixed, a Reset Mixed boolean (a Mixed variant has no reset layer) and Mixed Text and Reset Mixed Text on the MultiSelect, DatePicker, DateRangePicker and TimePicker sets; Mixed with Open chooses nothing. Code Connect maps State=Mixed to `mixed` on all three platforms; Reset Mixed, Mixed Text and Reset Mixed Text are mapped once the owner's plugin Update has put them in the library, as Code Connect validates against the live file. Vue's bridge takes `mixed` as a boolean and `@reset-mixed` on the four.

- a98deec: A mixed state on RadioGroup and SegmentedControl, and SegmentedControl's options shrink to their words in a narrow space (decisions 188, 191 and 201; GAP-267).
  - **A RadioGroup or SegmentedControl can stand for several values at once (decision 191)**, as a property of a multi-selection whose features chose different options. `mixed` chooses no option and draws "Multiple values" (`mixedLabel`) under the options, a field's helper line. A radio has no mixed state to announce, so the line is the group's description (`aria-describedby`), said once as the group is entered. Choosing an option ends it: `onValueChange` reports the choice and the product clears `mixed`. `onResetMixed`, given for a group whose values differ, draws "Reset to multiple values" (`resetMixedLabel`) under the options once it is no longer mixed, as the fields draw it, never while it is disabled; pressed, focus goes to the group's chosen option and the product sets `mixed` again. Input, NumberInput, Select and Combobox take the same names (GAP-153). Given `mixed` at all, true or false, an uncontrolled group holds its choice itself, as Select does: `defaultValue` while it is not mixed, none while it is, the visitor's after, and never a choice it held before it turned mixed again. Without `mixed` both parts are what they were. A caller's `aria-describedby` on RadioGroup is now kept beside the error's, where it replaced it.
  - **SegmentedControl's options shrink to their words when the space is short (GAP-267, decision 201).** An option keeps its width, 97, 117 or 137 by `size`, when there is room, or its words' if they are wider; short of room each gives up its spare width, down to its words and never past them, so no word is clipped or runs into the next option's, and the track scrolls only when the words alone are wider. Three small options, "Hours", "Closed" and "Always open", now fit a 296 column at about 95, 95 and 97 in Chromium, WebKit and Firefox; they took 301 and scrolled. German's "Öffnungszeiten", "Geschlossen" and "Immer geöffnet" are 113, 98 and 113 at their words and still need 334. A full-width control's options are never narrower than their words either; their text ran into the next option's. Each option is now a one-column grid holding its label in a span, and a control with room draws exactly as before.

  `@kozmos-ds/styles` gains the classes these draw with. SwiftUI and Compose take the same: `mixed`, `mixedLabel`, `onResetMixed` and `resetMixedLabel` on `KozmosRadioGroup` (with `disabled` or `enabled`, for the reset) and `KozmosSegmentedControl`, and the segmented control's options lay out by the same rule; Compose's options are radios in a selectable group, and its track scrolls when the words alone are wider. The Figma importer paints State=Mixed on SegmentedControl and Checked=Mixed on Radio, nothing chosen with the "Multiple values" line and a Mixed Text property. Code Connect maps Checked=Mixed and State=Mixed to `mixed` on all three platforms; Mixed Text is mapped once the owner's plugin Update has put it in the library, as Code Connect validates against the live file. Vue's bridge takes `mixed` as a boolean and `@reset-mixed` on both; a bridged RadioGroup still cannot draw its options (GAP-230).

- e48c11d: A divided Tree and a Table draw no divider under a selected row (decision 207, GAP-250). Since decision 173 a selected row draws the hover fill, which in dark is the divider's own colour (background/200), so the divider under it could not be seen. Tree's divided rows and TableRow's `data-state="selected"` keep their 1px, drawn in no colour, so no row moves when the selection does; every other row keeps its divider. SwiftUI's and Compose's divided `KozmosTree` and Figma's tree rows draw it the same way.
- c8330f5: A travel time says what it includes (GAP-047, decision 209): "Includes security (about 8 min)" on an after-security board comes from the estimate, where it was hand-written.
  - **The contract.** `TravelEstimatePresentation.breakdown` is new and optional: a list of `TravelEstimatePartPresentation`, each a `kind` (`TravelEstimatePartKind`: `"walking"`, `"securityQueue"`, `"liftWait"`, or `"other"` for a part Kozmos has no name for), its `durationSeconds`, and its `label`, already localized with the time in it. The cards draw one line from it: the parts' labels in order, joined by " · ", leaving out empty ones; nothing when no part has words. The contracts gain no runtime export. SwiftUI and Compose have the same shapes (`KozmosTravelEstimatePartPresentation`, `KozmosTravelEstimatePartKind`, and the estimate's `breakdownLabel`, which gives that line), compared by `contracts:parity:check`.
  - **POIResultCard** draws the line under the travel time, small, in the secondary text colour, at the row's end and wrapping within 128px, and it is part of the row's words after the time.
  - **POIDetailPanel** draws it under its action strip when Navigate carries the estimate, in the card's muted colour (the new owned rule `.kozmos-poi-estimate-breakdown`). Navigate's accessible name says it after its time and distance, and the line is hidden from assistive technology so it is heard once.

  Without a breakdown, or with one whose parts have no words, both cards draw and say exactly what they did before.

- e48c11d: Lists and records for 0.17.0 (wave B1):
  - **DescriptionList** and **DescriptionListItem** (GAP-221, decision 199): a value under each label with no field chrome, a `<dl>` of `<dt>` and `<dd>`. A value is words, tags, `true`/`false` (written "Yes"/"No", or `yesLabel`/`noLabel`), or carries an `action` such as Copy; `layout="stack"` (default) or `"row"`.
  - **Tree `rowFill="band"`** (GAP-217, decision 196): the selected and hover fills as full-width bands with no corners, reaching `bleed`, with or without `divided`. `"inset"`, the pill, stays the default. `TreeItemRow` takes `rowFill` too.
  - **Tree mixed parents** (GAP-279, decision 211): under `checkRule="independent"` a parent some but not all of whose enabled rows are checked is `aria-checked="mixed"` with Checkbox's dash; checking it checks all its enabled rows, clearing a checked parent clears them. Render slots get `mixed`; `TreeItemRow`'s `checked` takes `"mixed"`. The `"exclusive"` default is unchanged.
  - **TableRow `highlight="new"`** (GAP-276): a row just added tints in the informative surface, holds three deliberate durations and fades over a fourth; under reduced motion it clears with no fade.
  - **Listbox `embedded`** (GAP-271): no panel of its own (no border, surface, shadow or padding) inside a Dialog, Popover or Card.

- e48c11d: EmptyState takes a tone, Chip takes Tag's six emotions, PageHeader takes a title addon, FileUpload takes a button form, and SelectTrigger takes a ghost variant (0.17.0, wave B2).
  - **`EmptyState` `tone`** (GAP-213, decision 194): one of Tag's six emotions (`themed`, `neutral`, `success`, `danger`, `informative`, `alert`). Set, the empty state is a card of its own: the emotion's surface, edged 1px in the emotion's text colour at the container's radius, its words in the ink that pairs with the surface and its icon in the emotion's text on a disc of the page's colour. Unset, it draws as before.
  - **`Chip` `emotion`** (GAP-170, decision 200): Tag's six emotions, selectable and removable. At rest the emotion's surface and ink, edged in its text colour, the tint a tenth deeper under the pointer; selected, filled with the emotion's text, inked in the page's colour; 4.5:1 in both themes. It decides the colour whatever the `variant`; the variants keep their drawing and read as emotions: `neutral` is neutral, `brand` is `themed`, `destructive` is `danger`.
  - **Chip's remove hover** (GAP-251, decision 173): the remove button hovers on the hover fill, where it took ink at a tenth, and while it is hovered the chip goes back to its fill at rest, so the button's hover shows on a hovered chip in both themes.
  - **`PageHeader` `titleAddon`** (decision 210): a node beside the title, before `info`, such as a status Tag, as ListItem's `titleAddon`. It is outside the `h1`, centred on the title's line, and wraps under the title where the line has no room.
  - **`FileUpload` `variant="button"`** (GAP-274): an outline Button with the upload icon and `browseLabel` ("Choose file" by default; "Add logo" for a client's logo) in place of the drop area, picking and validating as the drop area does.
  - **`SelectTrigger` `variant="ghost"`** (decision 151, CLOUD-UI-009): no edge and no fill at rest, as wide as its value, the hover fill under the pointer and while open; the map's level control.

- e4846e8: Fields, options and uploads (0.17.0 wave C1: GAP-239, GAP-256, GAP-257, GAP-258, GAP-260, GAP-282; decisions 215 and 221).
  - **Avatar `size="sm"` (decision 221):** 24, its initials at 12/16, beside `default`, 40; `data-size="sm"` marks it. New type `AvatarProps`.
  - **An option's media (decision 215, GAP-282):** `ComboboxOption.media`, `{ src?, initials? }`, draws the `sm` Avatar, 24, before the label in Combobox, Listbox and MultiSelect: the image, or the initials while it loads or when there is none (by default the label's first letters). It is hidden from assistive technology: the label stays the option's name, and a row with media keeps the list's row height. New type `ComboboxOptionMedia`.
  - **An option's trailing slot (GAP-260):** `ComboboxOption.trailing` is drawn muted at the option's end, before the check, and is the option's description (`aria-describedby`), so the option's name stays its label.
  - **Listbox's controlled active option (GAP-260):** `activeValue` (`string | null`) with `onActiveValueChange`, so a search field can drive the list as a combobox with `aria-activedescendant`, focus staying in the field; the new `listboxOptionId(listboxId, options, value)` gives the option's id. Unset, the list keeps its own active option as before.
  - **FileUpload's messages, one-file picking and its input (GAP-258):** `tooManyFilesLabel`, `tooLargeLabel` and `notImageLabel` put the refusals in the product's words, React's English by default. `multiple`, when given, is the picker's own: `multiple={false}` keeps the picker to one file whatever `maxFiles` says (before, `maxFiles` over 1 made it several). `inputRef` reaches the hidden file input; `ref` stays the box. ImageField opens a one-file picker with one slot left, its own count check still speaking.
  - **OTPInput (GAP-239):** a digit typed into a filled cell replaces it and moves on, whether the cell was clicked, reached by Tab or given the focus as the digit before was typed, so a full code can be typed over; a focused cell's digit is selected.
  - **TimePicker (GAP-256):** with a `step` of whole minutes, Up and Down Arrow step the time by it, carrying into the hour, within `min` and `max` or round midnight. With no `step`, or one in seconds, the arrows stay the browser's.
  - **NumberInput (GAP-257):** with `step="any"`, the steppers step by 1 within `min` and `max`, keeping the value's decimals, where the input's own `stepUp()` threw.

- e4846e8: **Badge on Chip's scale** (GAP-147, decision 93): a status badge, not a control. `size="sm"` is 28, the default 32 and `lg` 36 tall at touch, and 20, 24 and 28 under `ThemeProvider density="compact"`; an icon Badge is the default height, square. Every size was 44. No variant has a hover state any more. The tokens add `Density.Badge.Height` (`sm`, `md`, `lg`; `--density-badge-height-*`), and the stylesheet the `h-badge-sm`, `h-badge`, `h-badge-lg` and `w-badge` sizes that read them. A layout that counted on a 44 Badge changes.
- e4846e8: **ChipInput** (GAP-222, decision 216): a field that takes free text and holds each entry as a removable Chip inside it, beside MultiSelect, which picks only from its options. Enter or a comma adds the trimmed text; pasted text with commas or line breaks adds each part; Backspace in the empty field removes the last entry; an entry typed again is not added and its text stays. `value`/`defaultValue`/`onValueChange` for the entries, `inputValue`/`defaultInputValue`/`onInputValueChange` for the text. Each chip's remove is named by `removeLabel(entry)` ("Remove {entry}"), and each change is said in a polite status in the product's words (`addedLabel`, `removedLabel`, `duplicateLabel`). The field is MultiSelect's, with no clear and no open.

  `@kozmos-ds/styles` is built from the Vue sources too, whose bridge gains `KozmosChipInput`; its CSS is unchanged (ChipInput reuses MultiSelect's input class).

- e4846e8: **SpriteIcon** (GAP-150, decisions 86 and 219): one cell of a published MapLibre sprite atlas drawn as published, a taxonomy type's full-colour bubble, glyph and marker dot, never tinted. `sprite` is the atlas's version-pinned base URL (`.json`/`.png`, or `@2x` on a 2x screen, are added), `name` the cell, `size` 16, 20 or 24 (default), the cell scaled into it with its aspect ratio kept. Each atlas is read once per URL and scale; while loading, or for a missing cell, an empty box of the same size. Decorative unless `label` names it. `@kozmos-ds/styles` is built from the Vue sources too, whose bridge gains `KozmosSpriteIcon`; its CSS is unchanged.
- e4846e8: Wave C3's fixes (0.17.0).

  AccordionTrigger's heading takes a level (GAP-248): `headingLevel`, 2 to 6, on the Accordion for every trigger or on one trigger, an `h3` by default as before, with Radix's attributes kept. The new `AccordionHeadingLevel` type names the levels.

  BottomNavigation takes `inset` (GAP-245): 8 between the bar's top line and its items, so a selected item's fill clears the line. Off by default.

  POIDetailPanel takes `children`, the product's own content, drawn last in the body inside its padding and the card's scroll (GAP-131); it was dropped.

  AdaptiveMapShell follows the on-screen keyboard on the web (GAP-084): it reads `window.visualViewport` and keeps its sheet and controls above what the keyboard covers of it, the larger of that and `safeAreaInsets.bottom`; `followsKeyboard={false}` turns it off. Before its first measure it lays its panel out at its own width, transparent but focusable, not at width 0, where WebKit could keep a grid row's height from that layout (GAP-265).

  Live regions are mounted before their words (GAP-226): RoutePreviewPanel's status, error and notice, AdaptiveMapShell's map status and POIDetailPanel's action messages go into `status` and `alert` regions that are there, empty, before them; Spinner mounts its status empty and puts its label into it a moment later.

  Timeline's rail ends at the last item's marker (GAP-247): each item draws it down to the next, where the list's border ran on under the last marker.

  A Tree that scrolls itself, not virtualized, gives its rows no bleed, so it no longer scrolls sideways by the bleed (GAP-201).

  ListItemStatus's "not started" ring draws inside the provider (GAP-283): its rule now outweighs the scoped preflight's border reset.

- e4846e8: MapEditToolbar's disabled tools and actions can say why with `disabledReason` (decision 217, GAP-284): with a reason, the item stays in the arrow-key order and under the pointer, says it is unavailable with `aria-disabled="true"`, does nothing when pressed, and shows the reason as its tooltip and accessible description, drawn from the disabled pair. Without one, a disabled item is unchanged.

  Every component colour that is a primitive's value now refers to that primitive (GAP-281): 198 light and 208 dark Button colours were hex copies. The token stylesheets and Android resources write them as references (`var(--primitives-colors-foreground-1000)`, `@color/…`), so a change to a ramp, or a product's override of one, reaches every Button state drawn from it. Every value resolves to what it did on every platform.

  A new primitive, `Primitives.Colors.white` (`--primitives-colors-white`), is `#FFFFFF` in both themes (decision 223). The themed Button's words and marks refer to it rather than to foreground 1000 in light and foreground 0 in dark, so an override of either ramp step no longer reaches a white that is meant never to change.

  MapEditToolbar draws its items as Pointr Cloud's live toolbar does (decision 226). No item has a fill at rest. An enabled item's label is foreground 0 over a foreground 400 icon. A chosen tool is the theme's ink (the themed emotion's text) with no fill. A disabled item, with a reason or without, is foreground 500 with no fill, lighter than enabled and still 3:1: the toolbar is an exception to decision 197's disabled fill. Hovered, an enabled or chosen item takes the hover fill.

- e4846e8: Table's row selection, sortable headers and numeric alignment, SplitButton's menu items and a virtualised Grid (decision 209).
  - **Table selects rows (GAP-171):** `selectable` with `selectedIds`, `defaultSelectedIds` and `onSelectedIdsChange`; a `TableRow`'s `rowId`; `TableRowSelect`, a row's checkbox, and `TableSelectAll`, the header's, mixed while some rows are selected. A selected row draws `data-state="selected"`, and a polite status says how many are selected, in `selectionAnnouncement`'s words.
  - **Table's headers sort and its numbers line up (GAP-037):** `TableHead`'s `onSort` and `sortDirection` make its words a button with an arrow and say the order as `aria-sort`; `numeric` on `TableHead` and `TableCell` aligns to the end in tabular figures. `TableSortDirection`, `TableHeadProps` and `TableCellProps` are exported.
  - **SplitButton's menu takes Menu's items (GAP-168):** each of `menuItems` may have an `icon` or be `disabled`, `{ type: "separator" }` draws a line, and `menuContent` draws Menu's own parts after them. A disabled item no longer runs its `onClick`. `SplitButtonProps`, `SplitButtonMenuItem`, `SplitButtonMenuAction` and `SplitButtonMenuSeparator` are exported.
  - **Grid virtualises (GAP-172):** `virtualized` with `itemCount`, `rowHeight`, `renderItem`, `cols` or `minColumnWidth`, `overscan` and `onRangeChange` draws only the rows in view, in reading order, each item said as its place in the whole list, and hands focus to the Grid when a focused item scrolls away.

- e4846e8: Input's `action` takes `{ kind: "edit" }`, a pencil at the field's end that calls `onEdit` (decision 224, GAP-212): for a read-only value whose editor is elsewhere, as Pointr Cloud's Map Personas shows a persona's ID and Map Style. What editing means is the product's, a dialog or making the field editable. The button is named "Edit" by default (`label`, in the product's words), is drawn as the copy is, is never pressed and announces nothing, and only a disabled field disables it. The copy and toggle actions are unchanged.

  CodeBlock, new (decision 225, GAP-216): a read-only block of code, such as MAP-619's merged unit's JSON. `code` in the mono family (`--semantics-typography-family-mono`), 14/20 in the foreground on the muted surface, on the control radius, 12 inside; `wrap` (the default) breaks long lines, and `wrap={false}` keeps each line whole and scrolls the block sideways, the scroller then a stop on the keyboard's way. `maxHeight` (a number of pixels or a CSS length, unset by default) caps the block so a long value never pushes the page: past it the code scrolls inside, the scroller again a stop on the keyboard's way. `copyable` adds a copy at the top end that copies the code and says so in a polite live region, in `copyLabel` ("Copy") and `copiedLabel` ("Copied"); `onCopy` receives the code. A region named by `label`; no syntax colouring. The stylesheet adds `.kozmos-code-block` and its parts.

### Patch Changes

- e4846e8: AISearchButton's rainbow ring is round by its mask alone. The mask now cuts the ring's outer edge as well as its inner one, half a pixel soft, and the ring has no corner radius. Rounded as well as masked, the ring lost the top of its band in Firefox wherever the button sat on a half pixel: 1.99 to 2.50 round the ring, where Chromium and WebKit read 2.26 to 2.50. It now reads the same in all three, at any position. The ring's edge pixels change slightly; its size, colours and turn do not.
- c8330f5: Badge's, Counter's and Separator's classes move into the package's shared `recipes` module (`badgeVariants`, `counterVariants`, `separatorClasses` and Badge's icon and counter helpers), which `@kozmos-ds/vue` builds its own Badge and Separator from, so the two draw the same element (wave V0b). Nothing changes for a product: `Badge`, `Counter`, `counterVariants`, `formatCounterValue` and `Separator` are exported as before, `dist/index.d.ts` and `style.css` are byte-identical to main's, and Badge's, Counter's and Separator's tests pass unchanged. The published files gain `dist/esm/recipes/badge.mjs`, `counter.mjs` and `separator.mjs`.
- e48c11d: DialogTitle sits closer to its description (GAP-275). The title is 8 over its words and none under them, and 36 tall at least (`min-h-9 pt-2`, was `min-h-11 py-2`), so a one-line title's description sits 8 under the title's line, where it sat 16.5, and starts exactly where the close's 44 target ends. The close keeps its 44 target and its place, and a wrapped title still keeps clear of it.
- e48c11d: The glass edge has a colour token, and the Android resources write every length as a `<dimen>` (decisions 208 and 206, GAP-229 and GAP-237).

  **Upgrade note (breaking, Android XML resources only):** `@kozmos-ds/tokens`' Android resources (`android/src/main/res/values/colors.xml` and `values-night/colors.xml`) now write the layout spacing, sizing and radius primitives (`primitives_layout_spacing_*`, `primitives_layout_sizing_*`, `primitives_layout_radius_*`), `semantics_motion_slide_sm`, `semantics_motion_slide_md` and `semantics_effect_glass_blur` as `<dimen>` in dp, where they were `<integer>`; and the type scale, with the `components_html_elements_headings_*` tokens, as `<dimen>`, where it was unitless `<string>` (and `<integer>` for `primitives_typography_paragraph_spacing_0` and `components_html_elements_headings_paragraphs_font_size`): font sizes, line heights and letter spacing in sp, so they follow the reader's font scale, and paragraph spacing in dp. An app that reads any of them as `@integer/` or `@string/` (`R.integer`, `R.string`, `getInteger`, `getString`) no longer builds or finds them: read them as `@dimen/` (`R.dimen`, `getDimension`) instead, which an XML layout can now use. The numbers are unchanged. Compose (`KozmosDimensions`) and SwiftUI read no XML and are unaffected, and nothing on the web changes. `pnpm tokens:android:refs:check` now fails on any length written as an `<integer>` or a unitless `<string>`.
  - **`Semantics.Effect.glass.border.color`**, new: the glass edge's colour, white (#FFFFFF) in both themes, beside `Semantics.Effect.glass.border.opacity`. It is `--semantics-effect-glass-border-color` in CSS, `SemanticsEffectGlassBorderColor` in the JavaScript module, `semanticsEffectGlassBorderColor` in the Swift and Kotlin palettes, and `semantics_effect_glass_border_color` in the Android resources; Figma's Effect/glass gains it at the foundations importer's next Update.
  - **Every glass edge reads it** at the edge's opacity: `.kozmos-surface-glass` and Button's glass variant on the web (`color-mix()` of the token with transparent at the opacity), where white was written in. Nothing is drawn differently: the edge is the same white at 0.2, pixel for pixel in Chromium and WebKit, though its computed value now reads `color(srgb 1 1 1 / 0.2)` where it read `rgba(255, 255, 255, 0.2)`.

- Updated dependencies [e4846e8]
- Updated dependencies [e48c11d]
- Updated dependencies [e48c11d]
- Updated dependencies [e48c11d]
- Updated dependencies [0ca53ff]
- Updated dependencies [a98deec]
- Updated dependencies [a98deec]
- Updated dependencies [a98deec]
- Updated dependencies [e48c11d]
- Updated dependencies [e48c11d]
- Updated dependencies [c8330f5]
- Updated dependencies [e48c11d]
- Updated dependencies [e48c11d]
- Updated dependencies [e4846e8]
- Updated dependencies [e4846e8]
- Updated dependencies [e4846e8]
- Updated dependencies [e4846e8]
- Updated dependencies [e4846e8]
- Updated dependencies [e4846e8]
- Updated dependencies [e4846e8]
- Updated dependencies [e4846e8]
  - @kozmos-ds/styles@0.17.0
  - @kozmos-ds/tokens@0.10.0
  - @kozmos-ds/icons@0.11.0
  - @kozmos-ds/product-contracts@0.11.0

## 0.16.0

### Minor Changes

- 6deb7b4: A title-less Alert's description, straight after the icon, is now centred on it with a margin of -2 above and below rather than lifted 3 with a transform. The transform moved the words but left their box behind, so they had 13px above them and 19px below; they now have 14px above and 14px below, on one line or several, in every variant. A titled Alert and one with no icon are drawn as before (GAP-269). The icon and the room for it now sit at the inline start (`start-4`, `ps-7`, they were `left-4` and `pl-7`), so in a right-to-left Alert the icon is at the right, beside the words. SwiftUI's and Compose's alerts centre one line of words on the icon the same way.

  ToastClose takes `visible`: `"hover"`, the default and what it did before, shows the close only while the toast is hovered or the button has focus, where the primary input can hover (on a touch screen, where nothing hovers, it now shows the whole time); `"always"` shows it the whole time the toast shows, so a visitor who never hovers it still sees how to close it. The Toaster takes `closeVisible` for every toast it draws, and `toast()` takes `closeVisible` for one, which wins over the Toaster's (GAP-268). SwiftUI's and Compose's toasts have no hover: their close already shows the whole time, as `"always"` does.

- 2e768c2: Button takes `variant="subtle"`, CardHeader takes `tone="subtle"` and CardTitle takes `size` (GAP-200, CLOUD-UI-001, GAP-035; decisions 132, 135 and 139).
  - **`variant="subtle"` on Button**: a pale fill of its own token tier, `Components.Subtle Buttons`, new in `@kozmos-ds/tokens` in both themes. Unset, it is theme 0 under theme 600, the theme as text (decision 59): 5.72:1 in light and 4.80:1 in dark. Hovered and focused it is theme 100 under theme 700, and pressed theme 200 under theme 800: its words step with its fill, because theme 600 on theme 100 reads only 4.41:1. Every state is a step of the theme ramp, so a client's ramp carries it. With `emotion` it is that emotion's pale fill under its words; `emotion="danger"` is the destructive tone of Pointr Cloud's Delete Feature, danger 0 under the danger text (decision 139). In dark a pressed `alert` keeps its hover's fill, as no step of the dark alert ramp reads 4.5:1 on its 200. The tier has no disabled tokens: a disabled Button is drawn at half, as every Button is. Its class sets the themed emotion's custom properties itself, so `buttonVariants({ variant: "subtle" })` draws it on a link too, and an emotion's inline properties replace them. A subtle SplitButton's seam is the fill's pressed step, as the filled variants' white at a fifth does not show on it. Full width is `className="w-full"`, as for every Button. IconButton, FloatingActionButton, MapControlButton and SplitButton take Button's props, so their `variant` types list `subtle` too.
  - **An emotion's filled Button now takes its words from each state's token** (`--kz-button-fg-focus` and `--kz-button-fg-pressed` join the custom properties an emotion sets). The Primary tier's words are one colour in every state, so nothing it draws changes; the subtle tier's step.
  - **`tone="subtle"` on CardHeader**: Pointr Cloud's form side panel header, a pale theme strip, theme 0, full-bleed to the card's edges and inside its top corners, at least 52 tall and taller as its content needs (its top corners the card's only when it is the card's first child), 12 above and below its words and the card's padding at its sides, with the card's padding below the tint before the content. With `actions`, its title and actions are centred in it. Its title, description and a ghost action's ink read 4.5:1 on it in both themes.
  - **`size` on CardTitle** (the owner's ruling of 9 Nov): `lg` 24, the default, as it was; `md` 18 for a compact card on a phone or a dashboard's section card; `sm` 14, as `sm` is 14 on Text. Unset, a title in a subtle header is `sm`, the strip's. With `actions`, they are centred on the smaller title's line. The heading level stays `as`'s.

- 16865be: Container takes `block`, its top and bottom space, and `PageHeader` is new (GAP-116, GAP-036; decisions 132 and 135).
  - **`block` on Container** (GAP-116): the clear space above and below the content, `"sm"` 16, `"md"` 24 or `"lg"` 32 (the layout spacing steps 200, 300 and 400), or `{ start, end }` for the top and the bottom apart, so a page column under a top bar takes its own space rather than a Box around it. Unset or `"none"`, a Container pads its sides only, as it always has; `inset` is unchanged. The space holds whatever the window does, and a caller's own `pt-*` or `pb-*` still wins. `ContainerBlock` and `ContainerBlockInset` are exported.
  - **`PageHeader` is new** (GAP-036, decision 135): the top of a page, one part for every page. `title` is the page's one `h1`; `breadcrumb` sits above it, `info` (an info button) on its first line after it, `description` under it in the muted small text, and `actions` at the end of the title's line, centred on it, wrapping under the text where the page is too narrow for both (at the left in right to left). `tone="subtle"`, the default, paints a band across the page in theme 0, CardHeader's subtle strip's tint; `tone="default"` paints none. `size="md"`, the default, draws the title at Heading 3's 24/32, and `size="lg"` at Heading 2's 30/36, for a landing page. Its content sits in a Container with `block={{ start: "lg", end: "md" }}`, 32 above and 24 below, and takes Container's `inset` and `centered`. A slot not given draws nothing.

  SwiftUI's `KozmosContainer(inset:block:)` takes `KozmosContainerBlock` (`.sm`, `.md`, `.lg`, or `.init(start:end:)`) and Compose's `KozmosContainer(inset, block = KozmosContainerBlock.Sm)` the same; both have `KozmosPageHeader`, with the title a heading, the band, the two sizes and the breadcrumb, info, description and actions slots (their actions wrap under the text where they don't fit beside it, as React's do, and an actions slot that draws nothing takes no room). The Figma importer paints Container's Block axis and a PageHeader set. Vue's bridge exports `KozmosPageHeader`, and `KozmosContainer` takes `block`.

- 5a919ba: A hover fill role, `Semantics.Hover.fill` (GAP-228, decision 173): `--semantics-hover-fill` in CSS, `SemanticsHoverFill` in TypeScript, `semanticsHoverFill` in Swift and Kotlin, and `semantics_hover_fill` in the Android resources. It is background/100 in light, the muted fill hovers always drew, and background/200 in dark, #2E3138, 1.61:1 on the black page where background/100, #17191C, is 1.19:1 and a hover was barely seen. The stylesheet adds the `bg-hover-fill` utility, with its variants and opacity steps.

  Every fill under the pointer moves to it, so in light these hovers draw exactly what they drew and in dark they draw one step lighter: AIInputBar's voice button, BottomNavigation's and NavigationItem's items (hovered and pressed, and NavigationItem's `state="hover"`), BottomSheet's and Drawer's close buttons, Chip's neutral variant, FileUpload's drop zone, POIResultGroup's show-more row, RouteOptionCard, Table's rows, ToggleButton, Tree's rows, Accordion's trigger, NumberInput's steps, the buttons at a field's end (Combobox, MultiSelect, Input's action, PasswordInput's reveal, DatePicker's and TimePicker's triggers), Calendar's days and the ghost map controls.

  The highlighted option, under the pointer or the keyboard, in Listbox, Combobox, MultiSelect, Select, TimePicker and LanguageSwitcher, takes the hover fill too. **This is a deliberate change in light**: the highlight moves from background/50 (#F1F2F4) to background/100 (#E3E4E8), a slightly stronger row, and in dark from background/50 (#0C0D0E) to background/200. In light the highlighted row and the chosen row are now one grey; the chosen row keeps its check.

  A selected Tree row and a selected Table row draw the hover fill at full strength, so selection stays stronger than the hover at its opacity step (`/50`): unchanged in light, background/200 in dark. A selected Tree row now keeps its full fill under the pointer, where the hover's half step used to replace it; the half step is for the rows not selected.

  Fills that are not a hover stay on `muted`: Calendar's today, disabled fields, placeholders and tracks. Two named exceptions keep the muted step, checked by `tokens:contrast:check`: Button's outline and text treatments with an emotion keep the muted hover, because on the dark hover fill the themed and danger hover inks read 3.83:1 and 3.84:1, under AA. A selected NavigationItem (top and side) and BottomNavigation item keep the muted fill, because their theme 600 label reads 3.83:1 on the dark hover fill.

- 2a814fe: A new entry, `@kozmos-ds/react/dashboard`, with its stylesheet, `@kozmos-ds/react/dashboard.css`, for Pointr Cloud's Dashboard modules (decision 183): an SDK or Core product never loads either, and the main entry and `style.css` are byte for byte what they were. Import the sheet after `style.css`, whose tokens it reads. The modules take their Core parts from `@kozmos-ds/react` itself, so a part and its context are the same whichever entry drew them. `@kozmos-ds/styles` builds the sheet and ships it as `@kozmos-ds/styles/dashboard.css` too.

  Its first module is `BrandLoader` (CLOUD-UI-008), Pointr Cloud's brand loader: the pin with two rings rippling out from it in the theme's prominent colour (theme 500). It is a status region whose `label` (default "Loading") is announced once; under reduced motion, the reader's or the design config's, it stands still. With `overlay`, it covers the window with the theme's scrim, takes every pointer event, makes the rest of the page inert and busy while it shows, and gives focus back where it was when it goes.

- 2a814fe: ImageField, a Dashboard module from `@kozmos-ds/react/dashboard` (CLOUD-UI-004's image part): up to `max` images, added by upload (the picker limited to `accept`, every pick and drop checked again, with `maxSize`) or by URL, each a thumbnail with editable alt text, Preview in a full-screen Dialog, Remove, and with `aspectRatio` a keyboard- and pointer-operable cropper that hands back the frame as fractions of the image. It never uploads: `onChange` gives the product the File, the URL and the crop. Its rules are in `dashboard.css`.
- 2a814fe: MapEditToolbar, a Dashboard module from `@kozmos-ds/react/dashboard` (CLOUD-UI-005, decisions 139 and 151): Pointr Cloud's map edit toolbar, one part for its seven geometry toolbars. A card 60 tall, padding 6 and 8, corner 16, of 56 × 48 items, each a 24 icon over an 11/14 label: tools, ToggleButtons with one at most pressed (`value`, `defaultValue`, `onValueChange`), actions (`onAction`) and dividers, passed as `items`, with a `field` for JSON mode's GeoJSON input. It is one tab stop (`role="toolbar"`): the arrow keys move between the items in the writing direction, Home and End go to the ends, and disabled items are skipped. On a narrow map, the items that do not fit go, from the end, into a More menu instead of off the screen. Its rules are in `dashboard.css`.
- 2a814fe: Pointr Cloud's property editors (CLOUD-UI-004, decisions 177–181), in `@kozmos-ds/react/dashboard` with their rules in `dashboard.css`: `PropertyField`, the frame every property sits in (its name as caption, a named info button, a named red trash); `OpeningHoursEditor`, the seven days, each Hours, Closed or Always open, keyboard operable, overnight hours marked "+1 day", a day's choice beside its name or, in a column too narrow for both, under it; `RatingEditor`, the rating, its max and its count checked against each other, with `validateRating` and a five-star preview to the nearest half; and `KeyValueList`, rows of a name, a type and a typed value that add, edit and delete by keyboard. Each keeps a multi-selection's mixed values (GAP-153).
- 2a814fe: `PropertyPicker` (CLOUD-UI-003) joins `@kozmos-ds/react/dashboard`: Pointr Cloud's "+ Add additional field". A full-width subtle Button opens a popup with a labelled search, focused as it opens; Suggested and Others tabs while any property is `suggested`, Others never repeating a suggested one; and a Listbox of the properties, each its name over its type and description. The search is case-insensitive, on the name only, across both tabs at once, its results grouped under Suggested and Others, and says so when nothing matches. ArrowDown moves from the search into the list and ArrowUp from its first row back; Escape empties the search, then closes the popup, giving the focus back to the button. Choosing a property calls `onSelect` and closes; `onCustomField` draws a Custom field action after the list. Properties are data, `{ id, name, type, description?, suggested? }`, in the page's language, and every word is a prop. Its rules are in `dashboard.css`.
- 6deb7b4: FileUpload takes `preview="image"`, `previewAlt` and `changeLabel` (GAP-270): one image, for a client's logo or a profile picture. Until one is chosen it is the drop area; once one is, the drop area gives way to the image as an avatar-sized thumbnail (40, round, as Avatar) beside its name and size, with an outline Change button that opens the picker again and the remove button, which brings the drop area back. It holds one file whatever `multiple` and `maxFiles` say, takes `image/*` unless `accept` says otherwise, and turns away a file that is not an image ("acme.pdf is not an image.") as it turns away one over `maxSize`, keeping the image it shows; a drop skips the picker's `accept`, so this is checked on every pick. The thumbnail's alt text is `previewAlt`, the file's name when left out. Change is named `changeLabel` and the file's name ("Change: acme.png"), as Remove is named `removeLabel` and the file's name; the field's label names Change once it holds the field. Focus moves to Change once an image is chosen and back to the drop area once it is removed, since the control it was on is gone. The thumbnail is an object URL, made after render (none on a server) and revoked when the image changes or the part goes. Without `preview` FileUpload is unchanged. The stylesheet gains the utilities the thumbnail draws with, so `@kozmos-ds/styles` is named too.
- 6deb7b4: `ImageCropper` is new (GAP-273, MAP-32's logo crop step): an image framed to an aspect ratio, the frame the box and the image moving and scaling under it.
  - `aspectRatio` is the frame's shape, 1 by default (a square logo) or any ratio (`16 / 9`). A pointer drags the image and two pointers pinch it; the zoom row under it has Zoom out, a zoom `Slider` in percent and Zoom in, from 100% to `maxZoom` (4), and `showZoomControls={false}` leaves it out.
  - The frame is one tab stop, named by `label` and described by `instructions`: the arrow keys move it by a tenth of itself (physically, in right to left too: an image does not mirror) and plus and minus zoom about its middle. Each move or zoom is said in a polite live region, as `statusLabel` words it; a drag is said when it lets go. A zoom button at its limit is `aria-disabled`, not disabled, so it keeps focus.
  - `onCrop` hands back `{ x, y, width, height }`, each a fraction of the image (never pixels), after every move or zoom; `onImageLoad` hands back the frame the image is first drawn in. `value` (null for the middle) and `defaultValue` are held to the ratio and inside the image. `ImageCropperCrop` and `ImageCropperStatus` are exported.

  SwiftUI's `KozmosImageCropper(image:imageSize:crop:)` and Compose's `KozmosImageCropper(painter, contentDescription, crop, onCropChange)` frame the same way, with the same arithmetic: a drag and a pinch, the zoom row, a hardware keyboard's arrows and plus and minus, and the frame as one VoiceOver element (adjustable to zoom, with Move actions) or one TalkBack node (Move and Zoom actions, its zoom the adjustable value), each change said. The Figma importer paints an ImageCropper set (Ratio: Square, Landscape; Zoom Controls). Vue's bridge exports `KozmosImageCropper`, its `v-model` the frame.

- f88f347: `Kbd`, `ContextMenu`, and `external` on menu items (GAP-156, GAP-155, GAP-202; decisions 132 and 152).
  - **`Kbd` is new.** A key drawn as a key cap, as a `<kbd>`: `<Kbd>Esc</Kbd>`, or a combination, `<Kbd keys={["Ctrl", "C"]} />`, drawn as a `<kbd>` of `<kbd>`s joined by "+". Each key is drawn as written and read by its name, so "Press <Kbd>Esc</Kbd> to clear" is read "Press Escape to clear": Esc, Ctrl, Cmd, Opt, Del, Bksp, PgUp, PgDn, Ins and Win, and the symbols ⌘ ⌥ ⇧ ⌃ ↵ ⏎ ⌫ ⌦ ⇥ ↑ ↓ ← → ␣ ⇪, have English names; any other key is read as written. `label` replaces what is read with the product's own words. `kbdKeyName(key)` gives a key's name. The name is never drawn or copied: copying a hint copies what it shows, "Press Esc to clear", on one line. One size; it draws the glyph it is given and swaps no ⌘ for Ctrl by platform.
  - **`ContextMenu` is new**, on `@radix-ui/react-context-menu` (a new dependency): `ContextMenu`, `ContextMenuTrigger`, `ContextMenuContent`, `ContextMenuItem`, `ContextMenuCheckboxItem`, `ContextMenuRadioItem`, `ContextMenuLabel`, `ContextMenuSeparator`, `ContextMenuShortcut`, `ContextMenuGroup`, `ContextMenuPortal`, `ContextMenuSub`, `ContextMenuSubContent`, `ContextMenuSubTrigger` and `ContextMenuRadioGroup`. It is Menu's panel and rows, with Menu's classes, opened at the pointer by a right click, by a long press on touch, and at the focused item's inline start and block end by the keyboard's context-menu key or Shift+F10, in every browser; a `contextmenu` event inside the open menu (Chromium on Windows fires one on the menu key's keyup) is cancelled, so the browser's own menu never opens over it. A modal one makes the page inert while it is open, as Menu does (GAP-193).
  - **Menu's and ContextMenu's items take `external`** (decision 152), as Link does: the new-tab icon at the item's inline end, mirrored right to left, and `externalLabel` ("opens in a new tab") read after its name. Around a caller's `<a>` (`asChild`) it adds `target="_blank"` and `rel="noopener noreferrer"`, the caller's own winning, and a `target` that keeps the page in this tab draws and says nothing of a new one.

  SwiftUI has `KozmosKbd`, `.kozmosContextMenu(_:onItemSelect:)` (the system's context menu with KozmosMenu's rows) and `external` on `KozmosMenuItem`; Compose has `KozmosKbd`, `KozmosContextMenuArea` (its content keeps its own focus stops; `Modifier.kozmosContextMenuTarget()` gives an element in it TalkBack's "Show menu" action and opens the menu at it; with nothing marked, the area is one stop named by `label`, "More options" by default) and `external` on `KozmosMenuItem`. The Figma importer paints a Kbd set, a ContextMenu set and an External property on Menu's items. Vue's bridge exports `KozmosKbd`, the whole part, and `KozmosContextMenu`, which is only ContextMenu's root, as `KozmosMenu` is only Menu's: the trigger, content and items are not bridged, so a Vue app cannot yet compose a context menu through the bridge.

- 2768474: `ListItem` takes slots, `ListItemStatus` and `SettingsRow` are new (GAP-195, GAP-040; decision 135).
  - **`ListItem` takes slots.** `leading` at the start, centred on the title's line; `title`, with `titleAddon` beside it; `description` and `meta` under it; `trailing`, the row's one control, at the end. Give any of them and the row draws them; give none and the row is its children, as before. `selected` tints the row theme 0, for a row whose box is ticked; it is drawn only. The Get started checklist row and Pointr Cloud's Map Persona Visibility row are this row.
  - **`ListItemStatus` is new.** A checklist row's status mark for `leading`: `status` is `"todo"`, `"inProgress"` or `"done"`, drawn as Stepper's step marks at 20 and read in words, "Not started", "In progress" or "Done" (`label` gives the product's own), first in the row, so a screen reader hears the status with the name.
  - **`SettingsRow` is new.** One setting, a ListItem with a setting in it: `label`, `description`, the `control` at the end, `state` (`"inherited"` or `"overridden"`, drawn as a tag), Reset to default while overridden (`onReset`, `resetLabel`; pressed, focus goes to the control), and `disabled` with `disabledReason`. The control is named by the label, and the description, the state and the reason are read with it; while the row is disabled, the control is disabled.

  On SwiftUI, `KozmosListItem` takes `description`, `meta` and `selected` and `.leading`, `.titleAddon`, `.metaContent` and `.trailing`; `KozmosListItemStatus` and `KozmosSettingsRow` are new. On Compose, `KozmosListItem` takes the same as parameters, and `KozmosListItemStatus` and `KozmosSettingsRow` are new. The Vue bridge has `KozmosListItem`, `KozmosListItemStatus` and `KozmosSettingsRow`. The Figma importer paints two new sets, `ListItem` and `SettingsRow`.

- c1dfcda: A mixed value on Input, NumberInput, Select and Combobox, and a list in EmptyState (GAP-153, GAP-165; decision 132).
  - **A field can stand for several values at once (GAP-153)**, as a property of a multi-selection whose features differ. `mixed` shows none of the field's own value and "Multiple values" (`mixedLabel`) in its place, as the placeholder, which a screen reader says once with the empty field (Select's trigger, a button, is described with it instead, its drawn words kept from screen readers). It is controlled, as the selection is the product's: the visitor's first edit comes through the field's own change callback (`onChange`, `onValueChange`), and the product clears `mixed`, so the field keeps its mixed state until it is edited. `onResetMixed`, given for a field whose values differ, draws "Reset to multiple values" (`resetMixedLabel`) under the field once it is no longer mixed, never while it is disabled or read-only; pressed, focus returns to the field and the product drops the edit and sets `mixed` again. An uncontrolled Input or NumberInput drops its default value while mixed, is emptied as it turns mixed, and is emptied on reset.
    - Input, NumberInput and Combobox take the four props. A mixed Combobox checks no option and shows no choice, though the visitor may still type a query; a choice is the edit, the clear button empties only the query (it reports no empty choice), and the reset empties the text with the choice. A mixed NumberInput's steppers are disabled: a step would write one number over every feature's own. It is a numeric text field while mixed, so no key, wheel or screen-reader increment steps it either; typing edits it, and it reports a value only once the text is a number ("-", "." and "-." report nothing), keeping the typed text, a "-5" or "-0.5", until it loses focus. With a `unit` (GAP-098) the unit stays drawn while mixed and is read after "Multiple values". With an `action` (GAP-154), Input's copy is disabled while mixed: there is no value of its own to copy, and "Copied" is never said over nothing.
    - Select takes them on its root, which holds the value: mixed, it gives Radix no value, so `SelectValue` shows the mixed label and no option is checked, and `SelectTrigger` is described with it and draws the reset, never while the Select is disabled at its root or its trigger. A Select given `mixed` always gives Radix a value, so it never switches between controlled and uncontrolled: without your `value` it holds the choice, from `defaultValue` only while it is not mixed, and never shows a value it held before it turned mixed. `SelectProps` is exported, and `SelectTrigger` now always carries an `id` (yours, or one of its own) so focus can return to it.
    - `FieldWrapper` takes `mixed`, `mixedLabel`, `mixedId`, `onResetMixed` and `resetMixedLabel`, which the fields use; `MixedValueProps` is the four a field takes.
  - **EmptyState takes `list` (GAP-165):** items drawn as a bulleted list under the description, from its leading edge in the 280 column, above any progress and the action, and read in order as a list of so many items; `listLabel` names it. Each item is a line of text or the product's own inline content, such as a Link. An empty list draws nothing.

  `@kozmos-ds/styles` gains `.kozmos-field-reset`, the reset's text button, and `.kozmos-empty-state-list`. SwiftUI and Compose take the same: `mixed`, `mixedLabel`, `onResetMixed` and `resetMixedLabel` on their Input, NumberInput and Combobox, on Compose's `KozmosSelectTrigger`, and on SwiftUI's `KozmosSelect`, which gains `KozmosSelectField`, the closed field it draws from `KozmosSelect(value:placeholder:label:…)`; `list` and `listLabel` on EmptyState. The Figma importer paints State=Mixed (NumberInput's steppers disabled there), a Reset Mixed boolean (a Mixed variant has no reset layer) and Mixed Text and Reset Mixed Text on the Input, NumberInput, Combobox and Select sets, and a List boolean with List Item 1–3 Text on EmptyState; Code Connect maps them on all three platforms. Vue's bridge takes `mixed` as a boolean and `@reset-mixed`; a mixed Select cannot be drawn from Vue yet, as its trigger is not bridged (GAP-230).

- e42686c: `MultiSelect` tells a screen reader when the selection reaches `maxSelected` (GAP-225). Choosing the last option allowed disables the others, as before, and a polite status now says so once: "Limit of 3 reached" by default. The new `maxSelectedLabel` prop, `(max: number) => string`, returns the words in the product's language. The status is in the field from its first render, only when `maxSelected` is set, and is empty until the limit is reached. A value the host sets that reaches the limit, or goes past it, is said too. It is not said again while the selection stays at the limit, unless the limit or its words change (a new `maxSelected` or `maxSelectedLabel`), nor for a field that mounts already there or is given a limit it already meets. Removing a choice clears it, and reaching the limit again says it again.
- fd7be49: OTPInput takes `defaultValue`: the code an uncontrolled field starts with, such as one the host read from a message. It is read on mount only, and its digits are kept as `value`'s are: a decimal digit from any script as its ASCII value, at most `length` of them, and everything else dropped, so `defaultValue="١2a-٣4"` fills the first four cells with `1`, `2`, `3`, `4`. `value` wins when both are given. The code it gives is the host's, not the user's: it calls no `onChange` and reports no `otp_code_completed`, and a full one the user then edits stays a full code, so the event is sent only once the user empties a cell and fills the code again. A partial one reports the event when the user fills its last cell. A new `key` starts the field with it again. Until now `defaultValue` was typed as the `<div>`'s own attribute and passed to it, where it did nothing. It is now a `string` only: a number or an array, which the `<div>` attribute's type accepted, no longer type-checks. With `autoFocus`, the field now focuses the first empty cell, or the last cell when the code is full, where it always focused the first: a cell takes one digit, so typing into the filled first cell of a code the host gave, by `defaultValue` or `value`, did nothing.
- 2c2dc81: `PersonaMark` and `PersonaMarkGroup` are new (GAP-106; decisions 132 and 166): a persona's colour drawn as a small diamond beside its name, as Pointr Cloud marks each persona in a feature's persona visibility list and in its persona menu.
  - **`PersonaMark`** takes `color`, the persona's colour as the product holds it (any CSS colour, such as `"#FF9800"`), drawn as given in both themes on `--kozmos-persona-color` and mapped to no token. The diamond is 12 by 12, a square turned an eighth with its points on the box's edges, on the text's middle. Beside the persona's name, as in a checkbox's label, it is decoration, `aria-hidden`, so the name is read once; with `name` it stands alone, `role="img"` named by the persona.
  - **`PersonaMarkGroup`** takes `personas`, each `{ name, color }`, and draws their marks 2 apart in the order given: the personas a tree row is visible to. It is one image, named by `label` and every persona's name, "Assigned personas: Customer, Visitor, Staff"; `label` is English by default. With no persona it draws nothing.
  - In forced colours the diamond is drawn in `CanvasText`: the system's colours replace the product's, the shape stays, and the persona is told by its name, never by colour alone. The rules are `.kozmos-persona-mark`, `.kozmos-persona-mark-shape` and `.kozmos-persona-marks` in `@kozmos-ds/styles`.

  SwiftUI has `KozmosPersonaMark(color:name:)` and `KozmosPersonaMarkGroup(_:label:)` with `KozmosPersonaMarkPersona`; Compose has `KozmosPersonaMark(color, name)` and `KozmosPersonaMarkGroup(personas, label)` with `KozmosPersonaMarkPersona`: hidden from VoiceOver and TalkBack beside a name, an image standing alone, and a group one image read by its label and names. The Figma importer paints a PersonaMark set, its Form Single or Group. Vue's bridge exports `KozmosPersonaMark` and `KozmosPersonaMarkGroup`.

- ed7cb89: Progress's indeterminate top bar, and Notice's success tone, progress and done states, on every platform (GAP-159, GAP-160, GAP-033; decision 132).
  - **Progress with no value moves** (GAP-159). The bar's indeterminate form was an empty, still track; it is now a segment a quarter of the track wide, theme 600, sweeping from the inline start to the inline end every 2 s, linear, for as long as the wait lasts (right to left it runs from the right). Under reduced motion, the system's or `DesignConfigProvider`'s, it stands still in the middle of the track. Only `undefined` or `null` is a wait; a value that is not a number, or below 0, is an empty bar as before. It is said once: its words (the new `label` on a bar, else its `aria-label` or the text its `aria-labelledby` names, else "Loading") are put into a polite status beside it after the status is in the page, read when the wait starts and kept, and bars that start waiting together (within 500 ms) share one announcement while a later wait is said; nothing more is said while it sweeps, and a value ends the wait.
  - **Progress takes `placement`**: `"inline"`, the default, is the bar as it was; `"top"` is the page's loading bar, fixed to the top of the window below its safe area, edge to edge, 4 tall (spacing 50), square, on layer 50. A ring ignores it.
  - **Notice takes `tone="success"`** (GAP-160), in the success colours with Toast's check as its mark, and **`status`**: `"progress"` turns the system's loading arc where the mark is (still under reduced motion), and its words are still said; `"done"` ends the summary in a check at its inline end, as "Geometry is set" does, with no mark at its start unless `icon` gives one. Its `action` (GAP-033, MAP-587's "Alert action") is unchanged and sits under the text in every state. Notice's summary and detail are boxes now, not paragraphs, so they may hold a control or a framework's wrapper.

  SwiftUI and Compose have the same: `KozmosProgress(placement:label:)` and `KozmosProgressPlacement` (`.inline`, `.top`; the value initialisers take `placement` too), and a new `KozmosNotice` with `KozmosNoticeTone` (warning, info, critical, success), `KozmosNoticeStatus` (progress, done), its icon, icon alignment, collapsible detail behind "More", liveness and `action`. The Figma importer paints Progress's Value Indeterminate and a Placement axis (Inline, Top), and a new Notice set (Tone × Status, with Summary, Show Icon, Show Detail, Detail and Show Action); Code Connect maps both on React, SwiftUI and Compose. Vue's bridge exports `KozmosNotice`, with `v-model:expanded`, and its default slot is the detail. Notice's Code Connect files stay out of the linked configs until its Figma set is built.

- 70845bd: Radio cards and tiles, and a description on Checkbox, Switch and Radio, with Switch's state in words (GAP-158, GAP-162; decision 132).
  - **`RadioGroupItem` takes `variant`**: `"default"` (the ring and its label, as before), `"card"` or `"tile"`. A card is a bordered box: `media` (an image or icon, its corners concentric with the card's: the container radius less the 12 inset, 8) over the ring, the title (`label`) and a `description`. A tile is a smaller box of an icon over the title, for a grid of short choices; lay either out with a `Grid` inside the `RadioGroup`. Each box is one radio named by its title alone, its description read as its description (`aria-describedby`), its media hidden from assistive technology; the group keeps one Tab stop and the arrow keys. Chosen, a box's edge turns theme 600 and a pixel heavier, and the card's ring shows its dot or the tile its check, so the choice is never told by colour alone.
  - **`description` on `Checkbox`, `Switch` and `RadioGroupItem`**: a line under the label, read as the control's description and never as part of its name, joined after a caller's `aria-describedby` and before an error's.
  - **`Switch` takes `showStateLabel`**, with `onLabel` ("On") and `offLabel` ("Off"): the state in words beside the track, following the switch whether it is controlled or not. The words are not read, as the switch's role already says on or off.
  - **Arrows follow the order, not the grid** (the WAI-ARIA radio pattern): every arrow key moves to the next or previous option as written, wrapping. **A box needs a title**: its description is never its name, so a card or tile with no `label` and no `aria-label` has none, and React warns once in development; give an icon-only tile `aria-label`.

  SwiftUI: `KozmosCheckbox`, `KozmosSwitch` and `KozmosRadioGroupItem` take `description`, read after the name as high-importance custom content (spoken whatever the Speak Hints setting; its key "Description" is looked up in the app's Localizable strings); `KozmosSwitch` takes `showStateLabel`, `onLabel` and `offLabel`. **Release note: SwiftUI's `KozmosSwitch` and `KozmosCheckbox` now speak their state, with English defaults ("On"/"Off", "Checked"/"Unchecked") unless given words** — pass `onLabel`/`offLabel` and `checkedLabel`/`uncheckedLabel` in your app's language. They say their state to VoiceOver, which heard only their name: their value is the state in words (`onLabel`/`offLabel`; the checkbox's new `checkedLabel`/`uncheckedLabel`, "Checked"/"Unchecked"), and from iOS 17 they carry the toggle trait. `KozmosRadioGroupItem` takes `variant: .card`/`.tile` and a media view, so it is now generic, `KozmosRadioGroupItem<Media>`: every initialiser compiles unchanged, but code that names the type needs a parameter, `KozmosRadioGroupItem<EmptyView>` for an option without media. An untitled card or tile is logged once in a debug build.

  Compose: an untitled card is still read by its description (Compose has no separate name), so give it a `label`. The same `description`, state label, and `variant = KozmosRadioGroupItemVariant.Card`/`Tile` with `media`; a tile fills its width as a card does; a card's or a tile's icon takes the theme's ink (foreground/0, theme 600 on a chosen tile), not Material's content colour, which was black on the dark surface. `KozmosCheckbox` is now a toggleable with the Checkbox role, so TalkBack says checked or not (its row was a bare clickable). Every control's label is foreground/0, React's text-foreground, on all three platforms: Compose's Checkbox and Switch labels were foreground/100 (Kozmos's onSurface), SwiftUI's Checkbox, Switch and radio labels foreground/100, and Compose's radio label Material's onSurface. A checked SwiftUI checkbox no longer reads its checkmark ("Checkmark") as part of its name.

  The Figma importer paints Radio's new Variant axis (Default, Card, Tile), Description Text and Show Description on Checkbox, Radio and Switch, Show State Label on Switch and Show Media on Radio; the audit's style guess knows the descriptions and state words are regular. Vue's bridge passes the new props; a bridged `KozmosRadioGroupItem` still cannot reach a bridged group (GAP-230), so a working group of cards cannot be drawn through it yet.

- 9865932: A read-only star `Rating` shows a score to the nearest half (decision 181).
  - **`Rating` `readOnly`** with `variant="stars"` rounds `value` to the nearest half, the doubled value rounded half up, `Math.round(value * 2) / 2`: 4.3 draws as 4.5, 4.2 as 4 and 4.25 as 4.5. The half is the filled star clipped to its inline start half over the empty star, the same 24px glyph and the same `data-yellow` and `muted-foreground` colours: the left half in a left-to-right page, the right half in a right-to-left one. The image is named for the rounded value, "Rated 4.5 out of 5 stars", and a `valueLabel` you give is called with it (4.5, not 4.3). A whole value draws and reads as before, so no read-only rating that showed whole stars changes.
  - Editing stays whole stars: an editable `Rating` and a `thumbs` rating, read-only or not, are unchanged. No prop is added, removed or renamed.

  The stylesheet gains `w-1/2`, the half star's clip. SwiftUI's `KozmosRating(rating:max:label:valueLabel:)` and Compose's `KozmosRating(rating = …)` take the score as a `Double` and a `Float`. In Figma, Rating's `Value` axis gains `0.5`, `1.5`, `2.5`, `3.5` and `4.5`, drawn at `Scale=Stars, State=Readonly` only.

- ae418b6: Search clears, NumberInput takes a unit, and Slider's readout stays (GAP-161, GAP-098, GAP-163; decision 132).

  `Search` takes `clearable`, `clearLabel` and `onClear`. With `clearable`, a clear button sits at the field's end while the field holds text and is neither disabled nor read-only, drawn as Input's action is: as tall as the field, with no fill at rest and, hovered, a fill 4 in from its edges (decision 164). Pressing it, or Escape in a field that holds text, empties the field through its own `onChange` (so a controlled field's state follows), calls `onClear`, sends the `search_cleared` analytics event with no properties, and puts the focus back in the field. Escape in an empty field is left to what holds it. Inside a Dialog or a Popover, while the field has the focus and holds text, the first Escape clears it and the next closes the dialog; Escape elsewhere in the dialog closes it as before. `clearLabel` names the button in the page's language; it is "Clear search" by default. `clearable` is off by default, so no Search changes until a product asks for it.

  `NumberInput` takes `unit` and `unitLabel`. The unit is drawn inside the field after the value, 12 in from its end, which is the left in a right-to-left page; the text keeps 4 clear of it at any length. It is never part of the value: `onValueChange` still sends a number. A screen reader hears it once, after the value, as `unitLabel` ("metres") when one is given and as written when not.

  `Slider` takes `showValue`: the value as a readout at the slider's end, beside the track, at rest as well as while it moves, in tabular figures; a range shows its two ends, "20 – 80". `formatValue` words it. The readout is hidden from screen readers, and the thumb now says `formatValue`'s words in place of the bare number (`aria-valuetext`) whenever it returns a string or a number, for the readout and for `showValueTooltip`'s bubble alike. With `showValue`, a `className` sizes the row that holds the slider and its readout.

  `@kozmos-ds/styles` carries the owned rules for the unit and the readout.

- 122bcfa: Table takes `framed`: a 1px border round the table and the control radius, 16, at its corners, as Figma, SwiftUI and Compose draw it (decision 159). The header and the rows are clipped inside the frame, and a caption sits inside it, at its foot. It is off by default, so existing tables do not change. `@kozmos-ds/vue`'s `KozmosTable` takes it as a boolean, bare or bound.
- e1b1b2c: `TabsTrigger` takes an `icon`, and `SelectItem` a `count` (decision 132).
  - **`TabsTrigger` `icon`** (GAP-152): the icon is drawn 20px, 4px over the tab's words, both centred and in the words' colour, so a tab of 6 + 20 + 4 + 20 + 6 is 56 tall. The list grows to hold it, 64 where it was 40, and once one tab in a list has an icon every tab in it takes that height, so the raised segment (decision 65) fills the track whichever tab is active and a tab of words alone centres them. A list of words alone keeps its 40. The list's own height and alignment are written so a height class you give `TabsList` still wins. The icon is `aria-hidden`: the tab is named by its words. An `asChild` tab stays your element, with the icon inside it. The stack is symmetric, so it reads the same right to left. Without an icon a tab renders exactly as before.
  - **`SelectItem` `count`** (GAP-164): a neutral `Counter` at the option's end. **Every Select row, with a count or without, now keeps the check's 16px place at its end** (16 and the 8 gap before it), chosen or not, so counts form one column that a new choice never moves. A list sized by its content is up to 24px wider than before, the chosen row no longer changes the list's width, and long option words wrap or truncate 24px sooner near the screen's edge (LanguageSwitcher's language names among them). The count sits outside the item text, which the closed select repeats, so the closed select shows the option's words alone. A number is written in the app's grouping, from the document's `lang` as Calendar reads it ("1,234"; "1.234" in German; a server writes en-US until the client renders), and the option is named by its words, then its count: "POI, 96", the same form when the words are not plain text. An `aria-label` you give the item now names it, with a count or without; before, Radix's `aria-labelledby` outranked it. Without a count an option is named as before.

  The stylesheet gains the list's two zero-specificity rules, `[:where(&:not(:has([data-slot=tabs-trigger-icon])))]:h-10` and `…:items-center`, in place of `h-10 items-center`. SwiftUI's `KozmosTabsTrigger(value:title:selection:icon:)` and `KozmosSelectItem(value:label:count:selection:)`, and Compose's `KozmosTabsTrigger(..., icon = { })` and `KozmosSelectItem(..., count = …)`, are the same parts on the other platforms. In Figma, Tabs gains a `Content` axis (`Label`, `Icon Over Label`) and `Tab 1 Icon` to `Tab 4 Icon`, and Select a `Content` axis (`Closed`, `Open`, the open list at State=Default only) whose open list shows `Option N Text` with `Option N Count` under `Show Counts`.

- 6deb7b4: Tree's rows can carry a checkbox, and its disclosure can sit at the row's end (GAP-277, MAP-32), for Pointr Cloud's Add New Access, which picks several clients or some of a client's sites at once.
  - **`checkable`:** Checkbox's box before each row's icon. The checks are the tree's set of rows, as `selectionMode="multiple"` holds them: `selectedIds`, `defaultSelectedIds` and `onSelectedIdsChange`. The tree is `aria-multiselectable` and each row `aria-checked`, with no `aria-selected`. A click on a row, Space or Enter checks or clears it; the disclosure, Right and Left open and close it. Shift ranges and Ctrl or Cmd+A do not apply, and closing a parent keeps its rows' checks.
  - **`checkRule`:** `"exclusive"`, the default, never checks a row together with a row above or below it: checking a client clears its sites, and checking a site clears its client, open or closed. `"independent"` leaves every other row as it is.
  - **`disclosurePosition="end"`** on Tree, or on a composed row: the chevron after the row's meta and actions. `"start"`, the default, is as before.
  - `TreeItemRow`, `TreeParentItemRow` and `TreeChildItemRow` take `checked` (the box and `aria-checked`) and `disclosurePosition`; a row's slots are given `checked`.

- 4001dfe: Tree selects ranges, has sections, draws only the rows in view and puts a row's meta under its name (GAP-151 and GAP-107, decision 132).
  - **A set of selected rows:** `selectionMode="multiple"` with `selectedIds`, `defaultSelectedIds` and `onSelectedIdsChange`. A click selects one row; Ctrl or Cmd with a click adds or takes away a row; Shift with a click selects the range from the last row chosen, and Ctrl or Cmd with Shift adds it. By keyboard, Shift with the arrows, Home and End selects as focus moves, Space adds or takes away the focused row, Shift+Space selects to it and Ctrl or Cmd+A selects every row. Ranges pass over disabled rows and section headings. The tree is `aria-multiselectable`. `"single"`, the default, is `selectedId` as before.
  - **Sections:** a `TreeItem` with `section: true` is a heading, 11px in the theme's colour with its `count`, over its `children`, which are drawn at the section's own depth, in a `role="group"` named by it; the heading is hidden from a screen reader, and is never focused or selected. `textValue` gives an item's words where `name` is not text. `TreeSectionRow` is the heading for composed trees.
  - **Only the rows in view:** `virtualized` (with `overscan`, 8) draws the rows in view and the focused row; the tree scrolls itself. Every row now carries `aria-setsize` and `aria-posinset` from the data, so the keyboard, type-ahead and a screen reader are right for rows out of view.
  - **Type-ahead:** typing moves focus to the next row whose words start with what was typed; the same letter again moves on to the next. It runs after the product's own `onKeyDown` and not when that called `preventDefault()`, takes no key with Ctrl, Cmd or Alt and never `+`, `-` or `*`, and leaves a key that finds no row alone. `*` opens every row beside the focused one; PageUp and PageDown move by a page of rows.
  - **Closing a parent** in a multiple tree, once the collapse takes effect, lets go of the rows it hides, in one `onSelectedIdsChange`; a single tree keeps its one selected row. Ctrl or Cmd+A selects the enabled rows in view. PageUp and PageDown move by the rows that fit the view less one.
  - **`locale`** writes a section's count for a screen reader ("POI, 3,257"). Without it, the page's `lang` is read after mount; a server render and the first client render write en-US, so hydration agrees.
  - **Counts are drawn grouped:** a number `count` on a row, a section or a composed row shows as the tree's locale writes it (13,031 in en-US); text is shown as given.
  - **`scrollerRef`** is the box a virtualized tree scrolls in; `ref` stays the tree.
  - **A Space within 500 ms of a typed letter** is part of the type-ahead word, as WAI-ARIA has it: it does not select. Pause, or press Space on its own, to select.
  - **A section's count is heard:** its group is named "POI, 3,257".
  - **A virtualized tree that is divided with a `bleed`** scrolls in a box inside the tree that reaches the bleed, so its strokes meet the panel's edges with no sideways scroll while the product's width and margin stay the tree's, and a virtualized tree draws its focus ring inside the row. One with no height of its own warns once in development.
  - **A menu on a row:** `onItemContextMenu(item, event)`: a right click or the menu key on a row focuses it and selects it if it is not selected, for Kozmos's `ContextMenu` wrapped round the Tree.
  - **Meta below the name:** `metaPlacement="below"` on Tree or a row draws `meta` on a line under the name, so the name keeps the row's width.

  **Native migration (SwiftUI):** `KozmosTree` no longer draws a `List`, divided or not: every tree is Kozmos's own lazy rows, with no list separators, inset grouping or grouped background, as React draws it, so an undivided SwiftUI tree looks different. `Node.id` is a `String` (a UUID string when none is given), not a `UUID`: code that read `node.id` as a `UUID` must take a string. Both ship from the repository's source, not a registry, so they change at the commit an app pins. Compose's `TreeNode` gains `disabled`, last, and its open rows survive a rotation.

  SwiftUI and Compose take the same (sections, a selection mode with a set of ids, `metaPlacement`, a menu per row, lazy rows). The Figma importer paints `Meta Below` and `Meta Text` on the three tree row sets and a new `TreeSection` set. Vue's `KozmosTree` takes `v-model:selectedIds`.

### Patch Changes

- 6d2ae9b: Combobox and MultiSelect now move their active option in the render that brings new options or new typed text, and Listbox in the render that brings new options, not in an effect after it, so no commit's `aria-activedescendant` names the previous option, a disabled one or one that is not drawn. Tree moves its tab stop the same way when its visible items change, so every commit has exactly one, on a drawn, enabled item. A tab stop on an item that becomes disabled, or on a disabled row that was clicked, now moves to an enabled item, where before the tree was left with none (GAP-231).
- ffd04b0: The Android resources (`dist/android/src/main/res/values/colors.xml` and `values-night/colors.xml`) write every `<dimen>` in dp. The nine px-valued tokens, `primitives_radius_full`, `primitives_border_width_none`, `_sm`, `_md` and `_lg`, `primitives_grid_gutter` and `_margin`, and `primitives_touch_min` and `_comfortable`, were written in `px`, which Android reads as device pixels, so on a 3x phone the 44px touch target was about 15dp and a 1px border a third of a dp. A Kozmos px is a CSS pixel, which is a dp, as `KozmosDimensions` writes its lengths and as Compose's parts draw these ones (`border(1.dp)`, `44.dp`): each is now its number in dp (`44dp`, `1dp`). No name or number changes, only the unit, so an app that reads these through `R.dimen` gets three times the size it got on a 3x screen, the size it was meant to have. The lengths written as `<integer>` (layout spacing, sizing and radius) and the type scale written as unitless `<string>`s are unchanged. The fix is in the token build, which `@kozmos-ds/styles` and React take their stylesheet's tokens from, so they are named here, but their CSS is byte for byte what it was.
- 7aa497a: The Android resources (`dist/android/src/main/res/values/colors.xml` and `values-night/colors.xml`) link in an app. The six semantic radii, `semantics_radius_none`, `_marker`, `_control`, `_container`, `_panel` and `_pill`, were written as references to `@dimen/primitives_layout_radius_*`, but those primitives are unitless numbers, written as `<integer>`s, so no such dimen existed and every app that built against these resources failed to link (`resource dimen/primitives_layout_radius_200 … not found`). Each radius is now its value in dp: 0dp, 4dp, 16dp, 20dp, 24dp and 9999dp, the same lengths as Compose's `KozmosDimensions` (which emits no pill; a pill is a shape there). No other resource changes. The fix is in the token build, which `@kozmos-ds/styles` and React take their stylesheet's tokens from, so they are named here, but their CSS is byte for byte what it was: only the Android resources change.
- f214b76: A Chip is never wider than what holds it. Its automatic minimum was its words, which never wrap, so a long label ran out of its room: in MultiSelect a chosen "Booking required" ran 156.7px wide in a 136px chip area, under the field's "Clear selected options", which covered the chip's remove down to 17.3 × 24 (WCAG 2.5.8). The chip now shrinks to its room (`min-w-0 max-w-full`) and its label ends in an ellipsis (`truncate`), while the remove keeps its 24 × 24 and every word stays the chip's text, so the chip and its remove ("Remove Booking required") are still named by the whole label. A chip that fits is drawn as before. On Compose, `KozmosChip`'s words now take what its icon and remove leave and end in an ellipsis there; they took the whole row before, which left a long chip's remove no width.
- 3637ca2: Combobox keeps the visitor's typed text when the chosen option's label changes. An uncontrolled
  field used to replace what the visitor had typed with the chosen option's label whenever that
  label changed, so it emptied as they typed when an async search dropped the chosen option from
  `options`, or when the product cleared `value` in `onInputValueChange`. Now the field remembers
  whether its text was typed or written by the field itself:
  - A new choice, made by the visitor or set by the product, still shows its label, even over
    typed text.
  - While the visitor has not typed, a renamed choice shows its new label, options that arrive
    after `value` show the chosen label, and clearing `value` empties the field.
  - Once the visitor has typed, a label change or a `value` reset to `""` leaves their text. If
    you reset a form by setting `value` to `""` after the visitor typed, their draft stays: hold
    the text in `inputValue`, or give the field a new `key`, to clear it too.
  - A `defaultInputValue` draft is no longer replaced when the chosen option's label first
    arrives in `options`. A blank `defaultInputValue` (`""`) is no draft, so the label still
    shows.
  - When the chosen option leaves `options` while the visitor has not typed, the field keeps
    showing its label instead of emptying.

  Controlled `inputValue` is unchanged.

- 4f26329: FileUpload empties its file input once it has read a pick, so choosing the same file again (after the host removed it, for one) calls `onFilesChange` and `onFileSelect` again; a browser fires no `change` for an unchanged selection.
- 2cc92ff: FloorSelector's collapsible column chooses nothing once it starts to close
  (GAP-233). Through its exit animation it takes no pointer and is inert, so
  assistive technology neither reads nor acts on it, and a level that a tap or
  Enter or Space still reaches does nothing. Focus inside it goes back to the
  tile as it starts to close, rather than once it is gone. Opened again before
  it is gone, it takes the pointer again, and focus goes to the current level.

  Every painted frame of an opening now draws the column's own scroll
  affordance (`data-scrollable` and the scrollbar). The list is measured in the
  layout effect of the commit that places the column, before it is painted, and
  the value is held with that opening's list. Until now an opening whose levels
  overflowed painted a frame or two with them spilling out of the column before
  it turned scrollable, and a reopened column's first commit carried the last
  opening's value.

- c6a3641: MultiSelect keeps its active option where the visitor put it when a choice is made. It used to go back to the first enabled option after every choice, so ArrowDown, Enter, ArrowDown, Enter un-chose the first option instead of choosing a second. A choice made while text is typed clears the text and keeps the option just chosen active in the full list, so the visitor keeps their place; if the product has disabled that option, the next enabled one becomes active. New options or new typed text still make the first enabled option active. When the active option can no longer be chosen (reaching `maxSelected`, or the product disabling it), the next enabled option on from it becomes active.

  Listbox likewise keeps its active option when the product holds the choice and passes its options as a new, equal array each render, or disables options to draw a limit. When the product disables the active option, the next enabled option on from it becomes active, or none when none is enabled.

  MultiSelect and Combobox name no active option in the commit that opens their popup, whose list is drawn a commit later: `aria-activedescendant` now appears once the list is in the page, so no commit names an option that is not drawn (GAP-231).

- d3abf14: OTPInput accepts digits from any script and keeps their ASCII values. A decimal digit (Unicode general category Nd) typed, pasted or passed as `value` is kept as the ASCII digit of the same value: the Arabic-Indic `١٢٣٤`, the Extended Arabic-Indic `۱۲۳۴`, the Devanagari `१२३४` and the full-width `１２３４` all fill the cells with `1`, `2`, `3`, `4`, and `onChange` passes `"1234"`. A paste may mix scripts: `"١2३-4"` is `"1234"`. Until now a cell kept only the ASCII `0`–`9`, so a keyboard set to one of those scripts could not enter a code at all: what it typed was dropped, and so was a pasted code in those digits.

  The code the host receives is still only `0`–`9`, and everything that is not a decimal digit is still dropped, a letter, `²` or `½` among them. `length` counts digits, so a digit two UTF-16 units long, such as the double-struck `𝟙` or the Adlam `𞥑`, counts as one when it is pasted or passed as `value`; typed, Chromium, Firefox and WebKit keep it out of a cell, whose `maxLength` is 1. A code typed or pasted in another script reports `otp_code_completed` once, as an ASCII code does. No prop changes.

  A digit an IME composes, as a Japanese or Chinese IME composes a full-width `１`, is entered once, when the composition ends, and only then does the focus move to the next cell: until now each input event during the composition was entered and moved the focus on, so the IME's commit landed in the next cell too (in Chromium, one composed `１` drew `1 1` and `onChange` passed `"1"` then `"11"`, and a composed ASCII `1` did the same). While the IME composes, the cell draws its text as it is and Backspace edits it, and a composition that is cancelled, or ends in no digit, enters nothing. A cell stops composing when it is disabled or made read-only, when a shorter `length` removes it, or when the focus leaves it, so what is typed into it afterwards is entered.

- 044d568: A Dialog's, a Drawer's and a BottomSheet's overlay and panel are owned CSS (`kozmos-modal-overlay`, `kozmos-dialog-content`, `kozmos-drawer-content` and its sides, `kozmos-bottom-sheet`), so they hold in a host where no `@scope` rule applies. There each overlay was drawn with scoped utilities alone: it had no place, no layer and no scrim, so it covered nothing, and its panel fell into the page's flow with no surface, its close a bare button with its name drawn beside it. Now the overlay covers the window (inline, its box) on layer 50 in the theme's scrim, and the panel sits above it where it is drawn, on the page's surface with the subtle edge, its close in its top end corner. Under `@scope` nothing changes: each owned rule weighs one class and restates the part's utilities, which win the tie on proximity, as a caller's own utilities still do.
- b800ee7: RouteSummary's actions row is as tall as its buttons in Safari once its panel widens. A map shell lays its panel out at width 0 before it measures, where a label breaks a letter to a line, and WebKit kept the row's auto height from that layout after the panel widened: a sheet fitted to its content could settle 134px too tall, with Previous and Next stretched to fill it. The row is now `grid-auto-rows: max-content`, which every engine sizes from the buttons at their real width; Chromium and Firefox draw it as before.
- bf1013f: A `TabsList` wider than the space it is given scrolls sideways inside its own track instead of widening the page (GAP-254, decision 182). The track keeps the width of its space and becomes the scroll container; each tab keeps its natural width, never cut short or wrapped; no scroll bar is drawn; touch, a trackpad and a wheel scroll it. The selected tab is in view when the list is first shown, and is brought into view by the least distance whenever the selection moves or a tab out of view takes focus, animated unless motion is reduced (`data-kozmos-motion="reduced"` or `prefers-reduced-motion`), without scrolling the page. Right to left it starts at the right. A list that fits is drawn exactly as before: the list is marked `data-scrollable`, and the stylesheet's owned `.kozmos-tabs-list` rules make it a scroll container, only when it overflows. `.kozmos-tabs-list` also caps the list at its space (`max-inline-size: 100%`) and centres its tabs, where the `justify-center` class did. No API changes.

  SwiftUI's `KozmosTabsList` and Compose's `KozmosTabsList` do the same: today's row while the tabs fit, and otherwise a horizontal scroll view with no indicator inside the track, at the tabs' natural widths, scrolled to the selected tab. They are used from a checkout and are not released by this changeset.

- 06a66bd: A pressed ToggleButton keeps its pressed fill as a tooltip's trigger (`TooltipTrigger asChild`). The trigger writes the tooltip's `data-state` (`closed`, `delayed-open`) over Toggle's `on`, and the pressed look was read from it; it is now read from `aria-pressed`, which no trigger touches (GAP-261). Switch, Checkbox (checked and indeterminate), RadioGroupItem (every variant), TabsTrigger and AccordionTrigger had the same defect and now read their state looks from `aria-checked`, `aria-selected` and `aria-expanded`. A caller that restyled a ToggleButton's pressed look with `data-[state=on]:` should key it on `aria-pressed` for it to hold in a tooltip.

  ToggleButton's look and Backdrop's place and scrim are owned CSS (`kozmos-toggle-button`, `kozmos-backdrop-layer`), so they hold in a host where no `@scope` rule applies: there a pressed ToggleButton drew no fill, ring or disabled look, and a Backdrop, with or without a target, collapsed and drew no scrim (GAP-262). An unpressed ToggleButton is now clear under a host's unlayered `button` background rule too.

- Updated dependencies [6deb7b4]
- Updated dependencies [ffd04b0]
- Updated dependencies [7aa497a]
- Updated dependencies [2e768c2]
- Updated dependencies [f214b76]
- Updated dependencies [16865be]
- Updated dependencies [5a919ba]
- Updated dependencies [2a814fe]
- Updated dependencies [2a814fe]
- Updated dependencies [2a814fe]
- Updated dependencies [2a814fe]
- Updated dependencies [2a814fe]
- Updated dependencies [6deb7b4]
- Updated dependencies [2a814fe]
- Updated dependencies [6deb7b4]
- Updated dependencies [f88f347]
- Updated dependencies [2768474]
- Updated dependencies [c1dfcda]
- Updated dependencies [044d568]
- Updated dependencies [2c2dc81]
- Updated dependencies [ed7cb89]
- Updated dependencies [70845bd]
- Updated dependencies [9865932]
- Updated dependencies [b800ee7]
- Updated dependencies [ae418b6]
- Updated dependencies [122bcfa]
- Updated dependencies [e1b1b2c]
- Updated dependencies [bf1013f]
- Updated dependencies [06a66bd]
- Updated dependencies [4001dfe]
  - @kozmos-ds/styles@0.16.0
  - @kozmos-ds/tokens@0.9.0
  - @kozmos-ds/icons@0.10.0

## 0.15.2

### Patch Changes

- cdd1137: Combobox's and MultiSelect's `emptyText` ("No results found") is now said aloud whenever the popup shows it: when typing empties the list, or when the list opens with nothing in it. RouteLocationField, built on Combobox, says its own ("No locations found") the same way whenever its list shows it (idle or ready with no suggestion to show). Until now the words arrived inside a live region mounted with them: a `role="status"` box that already held the text, or the listbox turned into one. Screen readers read only a change inside a live region that is already in the page, so VoiceOver on Safari said nothing.

  Each field now holds a visually hidden status from its first render, outside the popup and its portal. The status says the empty text while the popup shows it, and is empty otherwise. The popup's copy is plain text, so the message is said once. Nothing changes on screen and no prop changes. Combobox's status stays silent when the field's supporting text already says the same words.

- ee2bcaa: The buttons at a field's end draw their hover inside themselves (decision 164): Combobox's and MultiSelect's clear and open, Input's `action`, PasswordInput's reveal, and DatePicker's, DateRangePicker's and TimePicker's button. Hovered, each now draws a `background-100` fill 4 px in from its edges (the field's 1 px edge and a 3 px gap): 36 × 36 in touch and 32 × 32 in compact, its corners the control radius less 4 (12 at the default 16), so they follow a product's `--semantics-radius-control`. Until now each filled its whole box: Combobox's, Input's, PasswordInput's and the pickers' covered the field's outline at its top, bottom and end, and MultiSelect's, which sat 1 px inside the field's end, covered its top and bottom. The button itself fills nothing, so the outline stays drawn round it, 3 px clear of the fill on every side the button lies on; there is no fill at rest, on a disabled button, or in forced colours. The fill fades in and out over 150 ms, as Input's, PasswordInput's and the pickers' hover did, and now Combobox's and MultiSelect's do too; the design config's reduced motion makes it a cut. Each button keeps its hit target, as tall as the field, its focus ring and its icon.

  MultiSelect's clear and open now lie on the field's edge at its end, as Combobox's do: they sat 1 px inside it, so the open button's fill stood 4 px from the outline there instead of 3. The chips and the typed text keep 9 px clear of the clear button, as Combobox's text does (8 before).

  Input's pressed toggle `action` takes the same shape (decision 165): the theme fill 4 px in from the button's edges with the same corners, where it was a 32 px disc. Hovered, it is the themed Button's hover, as before; a disabled pressed toggle no longer changes on hover. In forced colours it stays a Highlight fill when hovered, where hovering used to drop it.

  The fill is each button's `::before`, from owned CSS on `.kozmos-input-action`, `.kozmos-password-toggle`, `.kozmos-date-picker-trigger` and `.kozmos-combobox-action`; it takes no pointer events. Combobox's and MultiSelect's buttons no longer carry `hover:bg-muted`. NumberInput's steps are unchanged: segments with an edge of their own, they still fill their whole box on hover. No prop changes.

- 6625dd6: A controlled OTPInput shows its value from its first render, on the server too, and shows each new `value` in the render it arrives with. Until now its cells started empty and took `value` only after the first commit, in an effect: `renderToString(<OTPInput value="12" />)` drew six empty cells, the browser's first frame did too, and a digit typed before the effect ran replaced the code (typing "3" into the third cell of `value="12"` called `onChange("3")`, not `onChange("123")`), while a code pasted then could be drawn over by the value's old digits. Every later change of `value` or `length` also drew the old cells for one commit.

  An uncontrolled OTPInput, with no `value`, keeps its own digits as before. A new `length` still keeps the digits typed so far as it did: moved up into the first cells, with empty cells between them closed, and only as many as the new length holds (`["1", "2", "", "7"]` becomes `["1", "2", "7", "", "", ""]` at `length={6}`, and `["1"]` at `length={1}`). Digits are still sanitized as before, a digit typed into a later cell keeps its place when the code it makes comes back as `value`, and a `value` that does not change after a keystroke still leaves the typed digit drawn. No prop changes.

  OTPInput now also reports a completed code to analytics, which it never did: an `AnalyticsProvider` receives `otp_code_completed` (component `OTPInput`, properties `{ length }`) once each time typing or a paste fills the last empty cell, and not again while the full code is edited, nor for a `value` set by the parent.

- 1ef6038: Three parts now show a prop change in the render that brings it, where for one commit they showed what was there before:
  - **Combobox**: when the product changes `value`, or renames the chosen option, the field shows the new label at once. It showed the old label for one commit first. Text the product holds through `inputValue` is still the product's to change.
  - **Combobox and MultiSelect**: made `disabled` or `readOnly` with the popup open, the field closes the popup at once. For one commit the popup stayed drawn and was announced as open: the field kept `aria-expanded="true"` and an active option, and hovering still moved the active row. It never took a choice: a click or Enter in that commit chose nothing. Once the field can be used again, the popup stays closed until the visitor opens it, as before.
  - **FloorSelector** (`collapsible`): when its floors are gone, or the map shell has no room for its column, the column closes at once. It stayed open for one commit. When it can open again, it waits for the visitor, as before.

  Nothing else changes, and no prop changes.

- Updated dependencies [ee2bcaa]
  - @kozmos-ds/styles@0.15.2

## 0.15.1

### Patch Changes

- 13a3908: Button's recipe (`buttonVariants`, its emotions' tiers and custom properties) and the loading arc's drawing move into a module of their own inside the package, `recipes`, which `@kozmos-ds/vue` builds its Button from, so the two draw the same element (Vue 3 Phase 0). Nothing changes for a product: `Button`, `buttonVariants`, `BUTTON_EMOTIONS` and `ButtonEmotion` are exported as before, the package exports the same 276 names, and Button, its stories, every variant and emotion, and Pagination render the same HTML. The published files gain `dist/esm/recipes/`, and Button's, SpinnerArc's and Pagination's modules import from it.
- 141c343: **`@kozmos-ds/styles` is new: the Kozmos stylesheet, built once for every Kozmos web package** (Vue 3 Phase 0; Olcay's answer of 16 Oct). It holds `style.css` (the tokens for both themes and both densities, the owned `.kozmos-*` rules, the scoped preflight and the utilities the parts draw with) and `reset.css` (the opt-in host reset), exported as `@kozmos-ds/styles/style.css` and `@kozmos-ds/styles/reset.css`. Its Tailwind build reads React's and Vue's sources, so a class either draws is in it. It ships no JavaScript, and installs nothing else: the tokens are built into `style.css`, so `@kozmos-ds/tokens` is only what its build reads.

  `@kozmos-ds/react` now takes its stylesheets from it and still ships both, byte for byte as before: `@kozmos-ds/react/style.css`, `@kozmos-ds/react/reset.css` and `@kozmos-ds/react/dist/style.css` resolve as they did, so nothing changes for a product. React pins `@kozmos-ds/styles` exactly, and the two are released together, at one version.

  `@kozmos-ds/tokens` is named with no release: its check data (`src/contrast-contract.json`, which its tarball does not carry) points at the stylesheet sources' new folder.

- Updated dependencies [c1a9dec]
- Updated dependencies [141c343]
  - @kozmos-ds/icons@0.9.0
  - @kozmos-ds/styles@0.15.1

## 0.15.0

### Minor Changes

- f651f02: Accordion has a boxed form (decision 149), for a form in steps, as Pointr Cloud's building editor is: `variant="boxed"` on `Accordion` draws each section as a box of its own, 8 apart, with a hairline while closed, `theme-900` while open, and the content in the panel's flow under its header. A header is the density's control height, 40 compact and 44 touch. `AccordionTrigger` takes `label`, the small line over the title, and `icon`, the boxed form's, and `loading`, in either form: a spinner where the chevron is, `aria-busy`, and the trigger disabled while it is set. `AccordionTriggerProps` is exported. The strings are the product's: there is no built-in step count. Every existing Accordion renders as it did, down to its attributes. The default form's keyframes now carry `overflow: hidden`, which changes nothing there: its content is `overflow-hidden` already. The published stylesheet grows by about 0.22 KB.
- 3c63da1: `CardTitle` takes `as`, `h2` to `h6`, as `Heading` does, and is an `h3` without it (GAP-205, decision 129). It was always an `h3`, so a card under a page titled with an `h1` skipped a level, and axe reported heading-order. The level follows the page's outline: under an `h1`, a card's title is `as="h2"`. There is no `h1`, the page's own title.
  - **It changes what a screen reader hears, not the title's look:** every level is drawn as the `h3` was.
  - **Its ref is typed `HTMLHeadingElement`;** it was `HTMLParagraphElement`. A ref of either type still fits, and it lands on the heading element as before.
  - **Nothing to migrate.** A title without `as` is the `h3` it was. A card that set `aria-level` on its title to work round this can drop it and pass `as`.

  SwiftUI's `KozmosCardTitle` and Compose's are now headings as well, with no level and no new API: see `packages/ios/CHANGELOG.md` and `packages/android/CHANGELOG.md`.

- ed6c330: **Production builds no longer carry component names.** Each part's `displayName` is now set only when `process.env.NODE_ENV` is not `"production"`, so a development build shows `Button`, `AdaptiveMapShell` and every other name in React DevTools and React's warnings as before, and a production build shows `ForwardRef` or `Anonymous` there. Kozmos reads no `displayName` itself.

  In exchange, an app's bundler now leaves out every part the app does not use, even one in the same module as something it does. The calls that make a part (`forwardRef`, `memo`, `createContext`, `cva` and the theme's portals) are marked pure, and the name that used to keep each part alive is gone from a production build. Importing `DEFAULT_PANEL_DETENTS` cost the whole map shell, about 8 KB gzipped; it is now about 140 bytes. `DialogTrigger` alone no longer brings in Dialog, nor `SelectValue` all of Select. Everything at once is about 2 KB smaller gzipped, and no part costs more than before on its own.

  Your bundler, or the ESM CDN that serves the package, must replace `process.env.NODE_ENV`, as React itself needs: Vite, webpack, esbuild and Rollup with `@rollup/plugin-replace` do, and so do esm.sh and jsDelivr's `+esm`. A page that loads the files in `dist` unbundled, with nothing to replace it, now throws `process is not defined` when it imports them. In 0.14.0 the same page threw later, when a `Backdrop` first rendered or a part reported an event with no `AnalyticsProvider` around it, since both already read the variable.

- 3305adc: Three control props, approved for 0.15.0 (decision 119):
  - **`IconButton` `counter`**, **`counterLabel`** and **`counterSeparator`** (GAP-197): a count over the icon's top-end corner (the top-left in right to left), drawn as Kozmos's `Counter` in the theme fill, its bottom on the button's centre line and its start 2px past it (on a 28 help button, where the MAP-64 design places it). It is read with the button's name, whether that is `aria-label`, `aria-labelledby` or the content: "Help, 3" by default, or in `counterLabel`'s words (`(count) => string`, in the product's language) after `counterSeparator` (", " by default). The drawn number is hidden from readers so it is not read twice. In forced colours it is outlined. `IconButtonProps` is now an interface of its own, extending `ButtonProps`.
  - **`CardHeader` `actions`** (GAP-169): what acts on the card at the header's inline end, after the title and description in reading and Tab order, centred on the title's line, whatever their size, without making the header taller for an icon button. `CardHeaderProps` is exported.
  - **`Input` `action`** (GAP-154): a button inside the field's end, drawn as PasswordInput's reveal is. `{ kind: "copy" }` copies the value and says "Copied" (`copiedLabel`) in a polite live region, again on a second copy, with a check in place of the copy icon for two seconds; `{ kind: "toggle" }` is a pressed button with its own name (the Featured star); pressed, it is a 32 disc of the theme fill under the icon in the fill's foreground, as a pressed ToggleButton is, so the state is not a colour alone, and a Highlight disc in forced colours. Giving a field an action, or taking it away, keeps the same input, its focus and its typed value. `InputAction` is exported.
  - **`inputVariants` and `InputStatus`** move to a module of their own and are exported as before, so the fields that share Input's recipe (PasswordInput, DatePicker, Search and the rest) no longer bundle Input's action.

  Nothing changes for a product that sets none of them.

- 4f33591: A product offers its own actions, with its own words and icons, on a search result and on the details card (GAP-028, GAP-130; decision 119): "Reserve a table" on a restaurant's result, "Get live directions in Pointr Express" on the details card, beside the actions Kozmos names.
  - **The contract.** `POIHostActionPresentation` is new in `@kozmos-ds/product-contracts`: `id` (the product's own name for the action, handed back when it is pressed, never shown), `label` (already localized), and optional `iconName` (a name in the Kozmos icon registry) and `disabled`. `POIResultPresentation.hostActions` and `POIDetailsPresentation.hostActions` carry them. SwiftUI's and Compose's contracts have the same shape (`KozmosPOIHostActionPresentation`), compared by `contracts:parity:check`.
  - **POIResultCard** draws `result.hostActions` after `result.actions`, in the order given, in the same row and revealed with it on the selected, available result, as outlined buttons: the icon before the words, hidden from screen readers. On the web the card draws the icon from the new `hostActionIcons`, the `@kozmos-ds/icons` components for the names the actions use (`{ calendar: Calendar }`), and none for a name it is not given. It is web only (decision 140): on the web a UI icon is a named import (decision 121), and a lookup by name would bundle every icon a name reaches, about 20 KB gzip, into an app that imports only `POIResultList` (measured 18.8 against 38.9 KB). SwiftUI and Compose draw `iconName` by name and take no such map. A press reaches the new `onHostAction(actionId, poiId)` and never selects; without it they are drawn disabled, as the card's own actions are without `onAction`. A result whose only actions are the product's says so through the select row's `aria-expanded` and `aria-controls`. `POIResultList` and `POIResultGroup` hand `onHostAction` and `hostActionIcons` to every card.
  - **Analytics:** a press sends `poi_result_action`, as the card's own actions do, with `action: "host"` and `hostActionId`, beside `poiId` and `resultIndex`. A disabled action sends nothing.
  - **POIDetailPanel** draws `details.hostActions` last in its action strip, after book and call, as outlined buttons with a 24px icon, drawn by its registry name, as the card's tags already are. A press reaches the new `onHostAction(actionId, poiId)`; without it they are drawn disabled. `hostActionStates`, by `id`, gives each the disabled, loading and message states a supplementary action has, and their messages follow the supplementary ones.
  - **SwiftUI and Compose** draw both the same way and send the same event: `onHostAction` on `KozmosPOIResultCard`, `KozmosPOIResultList` and `KozmosPOIResultGroup`, and `hostActionStates` and `onHostAction` on `KozmosPOIDetailPanel`, each after the released parameters. On Compose the card's, list's and group's `onHostAction` sits before `onAction`, which stays the trailing lambda, with an overload that keeps 0.14.0's positional calls. Compose's details strip no longer runs a disabled or loading action that TalkBack, or a test, invokes directly.
  - **Figma:** POIResultCard's action row and POIDetailPanel's action strip gain a hidden Host Action, shown by a Host Action boolean, its words a Host Action Text property. Code Connect's examples on all three platforms pass `onHostAction`.

  Nothing changes for a product that passes no host actions.

- a3e1e7e: Layout props for 0.15.0 (decisions 119, 147 and 150):
  - **`Navbar` `navigationAlign`** (GAP-196): `"start"`, `"center"` (the default, as before) or `"end"`, where the navigation sits in the room between the leading slots (logo, context, primary action) and the trailing ones (actions, utilities, account). Logical: `"end"` is the left in right to left. Pointr Cloud draws its main sections at the end.
  - **`Sidebar` `inset`** (GAP-199): `"flush"` drops the 24 above the first slot, and on a rail with no header the navigation's 16 too, so the first item sits flush under a fixed header. An expanded sidebar keeps the navigation's 16, the room its items' focus rings take outside them. `"default"` is the sidebar as before.
  - **`Drawer` `placement`** (GAP-198), as Backdrop's: `"inline"` draws the drawer in place, `absolute` against the nearest positioned box, so a panel sits in the region under a fixed header instead of covering it. `"fixed"`, the default, is the drawer as before. BottomSheet, which is Drawer, takes it too. `DrawerPlacement` is exported.
    - **It floats** (decisions 139 and 148): a right or left inline drawer sits 16 from every edge of the region it reaches, 420 wide (or the region less 16 each side), as tall as its content up to the region less 16 at the top and bottom, then scrolls, with its border and the container's corners all round. A top or bottom one stays at its edge.
    - **Not modal, the default inline, it is a panel, not a dialog:** a `complementary` landmark, with no focus guards round the page. It takes focus only when its `DrawerTrigger` opens it. Tab and Shift+Tab leave it, and a product's `onKeyDown` sees them. A press or focus outside leaves it open; to close it then, close it in `onInteractOutside`, which a press on its trigger doesn't reach. Escape closes it only from inside, and Escape in the page reaches the page unprevented, so a Search clears and an AICompanionPanel closes. Closing gives focus back only if it was inside. With `modal`, it is a dialog with its scrim over the region alone. Inline, a top or bottom drawer, and a BottomSheet, stop at the region.
  - **`Navbar` `logoInset`** (GAP-208, decisions 147 and 150): sets `logo` in a column as wide as Sidebar's rail, from the bar's edge, so a Home tile sits over the rail and what follows starts past it. Logical, so it mirrors right to left. A boolean: the only right width is the rail's. SwiftUI's and Compose's `KozmosNavbar` take it too.
  - **`DrawerContent` `closeLabel`:** the close's accessible name, "Close drawer" by default, as Dialog's. The close and the room `DrawerHeader` leaves for it are now on logical sides, and the header's words start at the inline start, so all three mirror right to left. Left to right nothing moves.
  - **`Tree` `divided`** (GAP-201): a 1px stroke in the border role under every row, outside the row's height, and an open parent row on background 50. The hover and selected fills keep their corners over the surface, and the focus ring is drawn inside the row. `bleed` (a length, or pixels) takes the stroke and the surface past the tree to the panel's edges while the rows stay put. Rows composed in a divided Tree are divided too; `TreeItemRow`, `TreeParentItemRow` and `TreeChildItemRow` take `divided` of their own.

  Nothing changes for a product that sets none of them, except right to left, where Drawer's close and header now mirror.

- 8f2e6df: `Link` takes `external`: a link that opens in a new tab, and says so (GAP-202, decision 122), for the links that leave a product, such as Pointr Cloud's Privacy Policy, Terms of Service and Documentation.
  - **A new tab.** `target="_blank"` with `rel="noopener noreferrer"`, so the new page cannot reach the one that opened it. A caller's own `target` or `rel` still wins, whole.
  - **An icon.** The new-tab icon, `LinkExternal01` from `@kozmos-ds/icons`, at the link's inline end, after a no-break space: the text's size (1em) and colour, hovered too, and hidden from assistive technology. The no-break space and the icon are one unbreakable run with the link's last word, so the icon never starts a line alone. Right to left, it is mirrored to point to the link's end, as Compose's AutoMirrored new-tab icon and SwiftUI's forward arrow are.
  - **An announcement.** "opens in a new tab", read after the link's name ("Privacy Policy opens in a new tab"), and never drawn. `externalLabel` gives it the product's words; an empty one says nothing more. An `aria-label` on the link replaces its content, this announcement with it.
  - **A caller's `target`.** It wins, and one that keeps the link in this tab (`_self`, `_parent`, `_top`) opens no new tab, so the link adds no `rel` and draws neither the icon nor the announcement.
  - **New props:** `LinkProps` gains `external` and `externalLabel`. A link without `external` is unchanged.

  SwiftUI's and Compose's `KozmosLink` take `external` too, with the same icon: SwiftUI says "Opens in your browser" as an accessibility hint, and Compose "open in your browser" as the click's label. Figma's Link has an External property that shows the icon.

- 6fd18c2: `Progress` takes `shape="circular"`: a ring for a count out of a total, as MAP-64's Level Manager shows its levels added (decision 131, GAP-038). `shape` is `"linear"` by default, the bar as it was.
  - **The ring.** `size` is its diameter and stroke: `sm` 48 and 4, `md` 96 and 8 (the default), `lg` 128 and 12, the layout spacing tokens 600, 900 and 1000 and 50, 100 and 150. It is one SVG, a circle's two strokes, so nothing is inset and nothing sits off centre: the band measures its stroke all the way round in Chromium, Firefox and WebKit, at 1x and 2x. The track is background 100.
  - **Its tone.** `tone` says what its completion means, in Tag's and Button's emotions (`Emotion`): `themed` (the default), `neutral`, `success`, `informative`, `alert` or `danger`. The arc is the emotion's text colour, so `themed` is theme 600, the bar's own fill. Every tone reads 4.80:1 or more on the track in light and 5.18:1 or more in dark.
  - **Its direction.** The arc starts at 12 o'clock and runs clockwise for `value` of `max`, and a progress ring does not mirror: right to left draws the same ring, while the label follows the reading direction.
  - **The label.** `label` is drawn in the hole, inside the square it holds, or with `labelPlacement="end"` beside the ring, 12 from it at the inline end (on its left right to left) and centred on it; 12 on 16 unless its content says otherwise. It stays a `progressbar` with its value, and the label is said once wherever it is drawn: it names the bar, or describes it when `aria-label` or `aria-labelledby` already names it (after any `aria-describedby` of the caller's), and the drawn copy is `aria-hidden`. For a count, `getValueLabel` (Radix's) says "11 of 15" in place of "73%". A bar draws no ring: `size`, `tone`, `label` and `labelPlacement` draw nothing on it, and none reaches the DOM.
  - **Motion and forced colours.** A new value sweeps round over the standard duration; under reduced motion, the media query's or `DesignConfigProvider`'s, it is drawn there at once. In forced colours the arc is the system's Highlight on a GrayText track, whatever its tone.
  - **No value** draws the track alone; an indeterminate ring is GAP-159's.
  - **Over the total.** A value past `max` is all of it, a full ring, and `aria-valuenow` says `max`, as SwiftUI and Compose clamp it. The bar does the same: until now, on the web, it drew empty and Radix logged an error.
  - **Complete at `sm`.** "100%" is 31.8 wide at 12, in the 28.28 square an `sm` hole holds, so a whole `sm` ring with no `label` draws a check in its hole: `Check`, as Stepper's, at 24, in the ring's tone, and in forced colours Highlight, as the arc is. A value over `max` counts. It is decoration: `aria-valuetext` still says 100%, and a ring with no other name is named "100%". A `label` of the product's always wins, in the hole or beside the ring, and "100%" passed as a `label` is one; `md` and `lg` hold the number and draw no check.
  - **New type:** `ProgressProps`, `Progress`'s props with `shape`, `size`, `tone`, `label` and `labelPlacement`.

  SwiftUI's and Compose's `KozmosProgress` take `shape`, `size`, `tone` (a `KozmosEmotion`), `labelPlacement` and a `label`, drawing the same ring from the same tokens. Figma's Progress set gains Shape (Linear, Circular), Size (Small, Medium, Large) and Tone (the six emotions) axes, a Label with Show Label and Label Beside, drawn by the importer; its five variants keep their node ids. Both natives draw the check at `sm`, and Figma's Small ring at 100 draws it in place of the label, so Show Label has nothing to draw on those six variants; `Emotion/themed/text` and `Emotion/neutral/text` gain the stroke scope, as the other four tones have it.

- b6c660b: `AdaptiveMapShell` gets a `status` slot and two top corner slots, `controlsTopStart` and `controlsTopEnd`, which the shell places clear of its top bar, `controls` column, panel or sheet, credits, bottom corners and floor lists (GAP-123, SDK-UI-002, decision 119).
  - **`status`** is the map's status, a `MapStatusPill` saying "Route updated" or "Calculating step-free route". It sits between the bottom corners, level with them. It is centred on the whole map, as the credits are, and the credits give way to it, directly above it. With no middle slot between the corners it rises above them, and the credits above it. A pill kept rendered with no words takes no room. With no room above the sheet the status is not drawn, and it still announces. It never pads the camera, so a status coming and going does not move the map, and it moves only what it reaches: a tall side panel or `controls` column clear of it and the credits keeps its height.
  - **`controlsTopStart` and `controlsTopEnd`** are the logical top corners, 16 under the top bar and mirrored in right to left, beside a side panel. Exit building goes at the start, as a recipe with a labelled `MapControlButton` (SDK-UI-006), and the map's information at the end. They share a row, or the start sits above the end when both do not fit. A `controls` column starts 16 below them. They share one landmark, `topControlsLabel` (default "Map top corner controls"). They pad the camera's top only with `controlsPadCamera`. With no room above the sheet they stay mounted and leave the region, as the bottom corners do.
  - **What the shell reports.** `onLayoutChange().occlusions` reports the top corners' row as one `controls` rectangle, as it reports the bottom corners, and the status's slot as a new `status` kind, which `MapOcclusion` in `@kozmos-ds/product-contracts` now includes. A floor list opened in a bottom corner stays below the top corners.
  - SwiftUI and Compose do not have these slots yet.

- ac7487f: The stylesheet is 0.66 KB smaller gzip, and 7,255 bytes smaller raw, before what this release adds. Every Kozmos part draws as it did, and no element Kozmos renders carries what went. What a product could notice:
  - **55 utilities nothing in Kozmos uses are gone.** A class a product passes through `className` applies only if Kozmos's stylesheet has it, and these it no longer has. Tailwind made them because it read Kozmos's own CSS files, from each class an `@apply` names and from property names such as `flex-shrink`, and it no longer reads those files. A product that uses one needs its own Tailwind or its own CSS: `h-control`, `h-control-sm` and `h-control-lg` read `--density-control-height-md`, `--density-control-height-sm` and `--density-control-height-lg`.
    - the plain ones: `animate-spin`, `backdrop-filter`, `border-collapse`, `border-none`, `border-y`, `drop-shadow`, `flex-shrink`, `h-control`, `h-control-lg`, `h-control-sm`, `left-2`, `outline-2`, `outline-offset-2`, `outline-ring`, `pe-16`, `ps-9`, `rounded-e-control`, `rounded-s-control`, `transition-[max-width,opacity,margin]`, `transition-[max-width,padding,background-color,color]`;
    - the colours of Button's recipes, and one surface (eight more, three here and five among the states below, read Button's own `--kz-button-*` properties, which only Button sets): `bg-[var(--components-primary-buttons-danger-button-background-idle)]`, `bg-[var(--components-primary-buttons-neutral-button-background-idle)]`, `bg-[var(--components-primary-buttons-themed-button-background-idle)]`, `bg-[var(--primitives-colors-background-200)]`, `border-[var(--components-secondary-buttons-themed-button-foreground-content-idle)]`, `text-[var(--components-primary-buttons-danger-button-foreground-content-idle)]`, `text-[var(--components-primary-buttons-neutral-button-foreground-content-idle)]`, `text-[var(--components-primary-buttons-themed-button-foreground-content-idle)]`, `text-[var(--components-secondary-buttons-themed-button-foreground-content-idle)]`
    - hover, focus and pressed: `active:bg-[var(--components-primary-buttons-danger-button-background-pressed)]`, `active:bg-[var(--components-primary-buttons-neutral-button-background-pressed)]`, `active:bg-[var(--components-primary-buttons-themed-button-background-pressed)]`, `active:scale-[0.98]`, `focus-visible:bg-[var(--components-primary-buttons-danger-button-background-focus)]`, `focus-visible:bg-[var(--components-primary-buttons-neutral-button-background-focus)]`, `focus-visible:bg-[var(--components-primary-buttons-themed-button-background-focus)]`, `hover:bg-[var(--components-primary-buttons-danger-button-background-hover)]`, `hover:bg-[var(--components-primary-buttons-neutral-button-background-hover)]`, `hover:border-[var(--components-secondary-buttons-themed-button-foreground-content-hover)]`, `hover:text-[var(--components-secondary-buttons-themed-button-foreground-content-hover)]`
    - file and placeholder: `file:bg-transparent`, `file:border-0`, `file:font-medium`, `file:text-sm`, `disabled:placeholder:text-muted-foreground`, `placeholder:text-[color:var(--primitives-colors-foreground-400)]`, `placeholder:text-destructive/60`.
  - **`--tw-drop-shadow`.** The stylesheet registers 16 of Tailwind's compiler variables, down from 17: `drop-shadow` was the only rule that set or read this one.
  - **Value text.** `var( --semantics-radius-control )` and `calc(a * b)` are written `var(--semantics-radius-control)` and `calc(a*b)` in ordinary declarations. `+` and `-` keep their spaces, and strings and `url()` are left as they are. Every value computes as it did; only a tool that reads `style.css` as text sees the difference.

- 588e61b: `toast()` and `<Toaster>` (GAP-167, decision 119), on the Radix Toast the parts already use, with no new dependency. Mount one `Toaster` inside the ThemeProvider and call `toast(title, options)` from anywhere: an event handler, a request's callback, a module outside React. It returns the toast's id.
  - **Tones.** `tone` is `neutral` (the default, no icon), `success`, `info`, `warning` or `critical`: Notice's tones, with the success GAP-160 asks of Notice. A tone is an icon at the inline start (the Alert set's icon for it in Figma), in the tone's text colour, which holds 3:1 on the toast's background; the surface stays the background (GAP-58). `Toast` takes the same optional `tone`; without it a toast is drawn exactly as before.
  - **Announced.** Each toast once, by Radix's live region, which says its `aria-live` out loud (GAP-193), so a modal Select, Menu or Dialog that hides the page does not silence it, while the toasts behind such a popup are hidden and inert together: a `critical` toast assertively, every other tone politely, unless `live` says otherwise. Radix joined a toast's words with nothing between them ("Could not saveTry again."); the Toaster's are spaced. The toasts themselves are not live regions, so nothing is said twice.
  - **Focus.** A toast never takes it. F8 (`hotkey`) moves focus to the toasts. Escape closes the focused toast, or, with focus anywhere else, the newest one (Radix's layers), and leaves focus where it is.
  - **Time and the queue.** `duration` (5 seconds, or the call's own; `Infinity` keeps it) runs from when a toast is drawn and pauses while the toasts are hovered or focused. `limit` (3) show at once, oldest first; the rest wait their turn. A call with an existing `id` replaces that toast where it is and announces it again. `toast.dismiss(id)` closes one and `toast.dismiss()` all; `onDismiss` runs once, however a toast closes (its close button, a swipe, Escape, its action or the call). Being replaced is not closing: a replaced toast's `onDismiss` runs when its replacement closes, before the replacement's own. A closing toast slides out before it goes.
  - **Words.** `label` names the region ("Notifications ({hotkey})"), `toastLabel` comes before each announcement ("Notification"), `closeLabel` names each close button ("Dismiss notification"), and an action's `altText` is what a screen reader hears in place of its button.
  - **Reduced motion.** Under `prefers-reduced-motion: reduce` or the design config's `motion: "reduced"`, which reaches the theme's portal, a Toaster's toast arrives, leaves and springs back without moving; a swipe still follows the finger.
  - **Where it draws.** In its ThemeProvider's portal, in that provider's theme, direction, density and tokens, so a box it is rendered in (a map that isolates its stacking, a panel that clips) cannot trap it. A Toaster with an `id` draws the toasts whose `toaster` option names it; of two Toasters with one id, the first mounted draws and the other stays empty.
  - **Beside a panel, and right to left.** The toasts sit at the window's bottom inline end, on layer 100, above every Kozmos overlay (50), an open Drawer's included. The Toaster's `style` reaches its list, so a product moves it clear of a panel that stays open there (`style={{ insetInlineEnd: 468 }}` beside a 420 panel floating 16 from the edge). Right to left the list sits at the inline end, the left, and a toast is swiped and leaves that way: `ToastViewport` is now at `sm:end-0`, where it was `sm:right-0` (the same left to right), and a `Toast` whose provider's `swipeDirection` is `left` leaves to the left. `ToastProvider` now takes that side from the ThemeProvider's `dir` when it isn't told, so a toast built from the parts swipes and leaves the same way, and a caller's `swipeDirection` still wins.
  - **On the server.** `toast()` does nothing and a Toaster renders no toast, with no warning under React 18 or 19.

  The existing parts work as they did left to right: `Toast` gains only the optional `tone`. SwiftUI and Compose have no `toast()` and no tones yet.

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

### Patch Changes

- ca31a09: **Notice draws each tone's own mark.** Every tone drew the warning triangle by default, so an `info` notice read as a warning. `info` now draws an info circle and `critical` an alert circle, the marks Toast gives the same tones, and `warning` keeps the triangle. A caller's `icon` still wins, and `icon={null}` still draws none.
- 99a6d00: TourStep's Close no longer takes a row, so the card fits itself. Close keeps its size (32 at
  compact density, 44 at touch) and sits out of the flow in the card's top corner, its icon on the
  eyebrow's line, or on the title's first line with no eyebrow. The eyebrow's row hugs its line and
  sits 8 above the title, where it was 12 below a 32 or 44 row, and with no eyebrow the title starts
  at the top of the card. The eyebrow and the title wrap before Close, and only when there is one.
  Close's focus ring is drawn inside its target. DOM order, focus order and the card's width do not
  change.

  A product that measured the card: with the same number of lines, a step is 32 shorter at touch
  density and 20 at compact; a card with Close and no eyebrow (a coachmark) 56 and 44; a card with an
  eyebrow and no Close (the welcome card) 4. With a Close, the eyebrow is 38 narrower at touch and 32 at compact, and
  so is the title at touch or with no eyebrow, so a title that only just fitted there may take
  another line, 28 tall. At compact, a title under the eyebrow keeps the card's width.
  `.kozmos-tour-step-header` now holds the title too, and renders on every card.

- Updated dependencies [5ac75f1]
- Updated dependencies [4f33591]
- Updated dependencies [b6c660b]
- Updated dependencies [1dcdaf8]
  - @kozmos-ds/product-contracts@0.10.0
  - @kozmos-ds/icons@0.8.0

## 0.14.0

### Minor Changes

- 1c4110a: `Backdrop` is drawn in the theme's portal, as Popover and Dialog are. Rendered inside a box that isolates its stacking (MapView, site GAP-40), clips or transforms what it holds, a fixed `Backdrop` was trapped in it: drawn under a sticky Navbar or the shell's top bar and panel, so the page was not dimmed. It now covers the window from wherever it is rendered, and its cut-out still lets presses through to its target.
  - **The DOM moves.** The backdrop's element, and its children (a step card), are in the provider's portal root, not in the markup it is rendered in; a product that queried it there finds it in the portal. Like every part drawn there, the element carries the provider's density (`data-kozmos-density`). Its own class, id, attributes and ref are unchanged, it adds no wrapper, and React still carries its children's events up the tree it is rendered in.
  - **Inside a modal** (Dialog, Drawer, BottomSheet), which makes everything outside its content inert, it is drawn in the modal's content instead, as it was drawn in place before: it blocks presses on what it dims, its children take focus inside the modal's focus trap, and neither is hidden from readers.
  - **`placement`** is new: `"fixed"` (the default) as above, or `"inline"`, drawn in place, `absolute` over the nearest positioned box, to dim one region (site GAP-34). **Migration:** a product that dimmed a region with `className="absolute"` passes `placement="inline"` now; a fixed backdrop given a positioning class (absolute, relative, static or sticky) warns once in development and says so.
  - **Its ref** is set with the element, in the commit the element arrives in, as before. The cut-out is drawn once the portal exists.
  - **Server rendering:** a fixed backdrop is no longer in the server's HTML; it is drawn a render or two after hydration, once the provider's portal exists. An inline one renders on the server as before.
  - **Stacking:** a fixed backdrop and the popovers share the portal and the layer, so whichever opened last is on top: a Backdrop opened while a Popover, Menu or Tooltip is open dims it, and one opened after is above the backdrop. Drawn in the page before, the backdrop was under every popover.

- a1e8b1b: `Backdrop` takes `target`, and lights it: a tour dims the page and lifts the one control its step points at (GAP-189, MAP-64). `target` is an element, a React ref to one, a virtual element (anything with `getBoundingClientRect()`), a rect in the viewport's coordinates, or a list of them lit as the one box round them all.
  - **The cut-out.** The dim covers everything else. The cut-out is the target padded by `targetPadding` and rounded by `targetRadius`, in pixels, which default to the tokens layout.spacing.100 (8) and radius.control (16), read where the backdrop is drawn. It is ringed 2px outside in the focus colour (`ring`, theme 600), with a border that forced colours keep and draw in the system's Highlight.
  - **Pointer events pass through the cut-out**, so the control can be pressed; the dim catches them everywhere else. The dim is an inner scrim whose clip-path leaves the cut-out out of both what it draws and what it hits, so the backdrop's own children (a step card) are never clipped and take the pointer as before, over the cut-out too. A 0 by 0 virtual element or rect (a map point) is lit as a point: the cut-out is the padding round it, its radius half its size.
  - **The target is never moved or re-stacked.** Nothing re-parents it or changes its z-index or style. The cut-out follows it: as it resizes (a ResizeObserver), as anything that scrolls it scrolls, as the window resizes, and, while it is lit, every frame, as Floating UI's autoUpdate can, so a target moved by layout above it or by a transform (a sheet still sliding in) is followed too, and a virtual element is read again each frame. It writes only when the cut-out moves. A ref is read every frame while the backdrop is open, so one whose element comes later in the tree, or is filled later, is lit when it is there. An element that draws no box of its own (`display: contents`) is lit by its children's box.
  - **Motion.** When the tour moves on, to other elements, the cut-out glides from where it was over the standard duration and easing; under reduced motion (the media query, or the config's) it moves at once. A cut-out that has not yet been painted is never glided from, and a rect or virtual element that moves (a map point as the map moves) is followed, never glided to.
  - **With no target**, or one that is not there (a ref to nothing, an element with no box, an empty list), the whole page is dimmed, as Backdrop did. Without `target` the backdrop is exactly the element it was, its children inside.

  Nothing in the dim is focusable and the ring is hidden from assistive technology: saying what is lit is the step's job. With a target, the backdrop's element carries `kozmos-backdrop`, and `data-lit` while it cuts one out; its dim is an inner `kozmos-backdrop-scrim`. The new types are `BackdropProps`, `BackdropTarget`, `BackdropTargetItem`, `BackdropRect` and `BackdropVirtualElement`. In Figma, Backdrop has a Target axis: `Cut-out` lights an example control; Code Connect maps it to `target`.

- 60a9ecd: `ComboboxOption` takes `group` (GAP-192), so Combobox, Listbox and MultiSelect list their options under their groups, as MAP-64's content type picker lists types under their families.
  - **Order.** Options with no `group` come first, unlabelled, before every group, so none reads as part of the group above it. Then come the groups, in the order they first appear in `options`, each group's options together in their own order. A group's name is trimmed, and a blank one is no group. A list with no groups draws as before.
  - **The label** is drawn as `SelectLabel` draws its own: 14/20 semibold, 6 above and below, 12 at the sides. It is an owned rule, `.kozmos-option-group-label`, so it holds where no `@scope` rule reaches.
  - **Spacing.** Combobox's and MultiSelect's lists keep their 2 between rows at every join: a label and its first row, a group's last row and the next label, and the rows with no group and the first label. Listbox's grid keeps its 4 throughout.
  - **Filtering** keeps a group's label while any of its options matches and drops it when none does. A group keeps its element and its label's id as filtering moves it.
  - **Accessibility.** Each group is a `role="group"` named by its label through `aria-labelledby`. The label is not an option: the arrow keys move through the options in the order they are drawn and never stop on a label, as Home and End do in Combobox and Listbox (MultiSelect has neither). With a group's first option active, the group's label is scrolled into view with it. Filtering, the first match made active and `aria-activedescendant` are unchanged.
  - **Presses.** A press on a group's label, or on the list's padding or the gap between rows, leaves Combobox's and MultiSelect's list open and focus in the field, where it closed the list and dropped focus to the page. A press on a row in a Listbox group keeps focus on the list.
  - **Figma.** Combobox, MultiSelect and Listbox take Show Group Labels, Group 1 Text and Group 2 Text. Their Code Connect maps them to `group` as two connections, so a snippet with the labels off names no group at all.

  SwiftUI and Compose do not group yet.

- a771f04: `PopoverAnchor` is exported (GAP-190), Radix's anchor, so a `PopoverContent` can sit beside any element or rect while the product opens it itself, with no `PopoverTrigger`, as a tour opens its step beside the control it points at. `PopoverAnchor asChild` anchors to its child and adds nothing to it, no `aria-haspopup`, no `aria-expanded` and no click that toggles, so a button, link or field keeps its own role. The product opens and closes it through `Popover`'s `open` and `onOpenChange`; `PopoverContent`'s `side`, `align`, `sideOffset` and collision handling place it as beside a trigger, and it follows an element anchor as the page scrolls and the window resizes.
  - **A rect.** `virtualRef`, a ref to anything with a `getBoundingClientRect()`, anchors to a rect, such as a point on a map, and draws no element. The popover follows a rect through scrolling only when the rect names the element it is drawn in as its `contextElement` (the map's canvas); with one, `hideWhenDetached` hides it once the point is scrolled out of the box the canvas sits in, where without one it hides only at the window's edge. A rect that moves on its own, as a panning map's point does, needs `updatePositionStrategy="always"`.
  - **Focus.** `PopoverContent` now gives focus back when it closes with focus lost (Escape, or a button in it that closes it): to what had focus as it opened, or, when that is gone or nothing had focus, to the anchor's element; a rect has none. It acts only when focus was lost, so a tour's next step that has taken focus keeps it, and `PopoverTrigger`'s own return of focus is unchanged; a press outside leaves focus where it landed, as before. `onCloseAutoFocus` with `event.preventDefault()` takes it over.
  - `Popover` is now a component of Kozmos's around Radix's root, taking the same props; `PopoverTrigger` and `PopoverArrow` are unchanged.

- 6fe162c: `Stepper` takes `variant="dots"`: a tour's progress, one dot per step and no label shown (GAP-191, MAP-64). `variant` is `"numbered"` by default, the stepper as it was.
  - **The dots.** Done and pending dots are 8 by 8 and the current one 20 by 8, 6 apart. Done and current are the theme fill (decision 59), so the current one is told by its shape as well as its colour. Pending ones are foreground 500. Every dot is 3:1 or more (WCAG 1.4.11) on the page, a popover and the muted fill, the surfaces measured in each engine: 4.24:1 on the light page and popover and 3.34:1 on the muted fill; 5.65:1 on the dark page and popover and 4.74:1 on the muted fill. The theme fill reads 5.62, 4.42, 3.74 and 3.13:1 on the same four. The wireframe's `#D5DAE3` read 1.4:1 on white. On background-200 (`bg-secondary`) the dots fall under 3:1, the light theme's pending ones 2.59:1 and the dark theme's done and current 2.32:1, so a tour's dots belong on the page, a popover or the muted fill. In forced colours done and current are the system's Highlight and pending ones an outline in CanvasText. Under reduced motion, the media query's or the config's, the current dot's width does not animate.
  - **What a screen reader hears.** The dots are a group named by the position, "Step 2 of 5" by default. `positionLabel` gives it the product's words: a function of the step (from 1) and the count, or a template with `{step}` and `{count}`. Each dot is a list item named by its step, in text that is never drawn, and the current one is `aria-current="step"`, as in the numbered stepper. Once every step is done, none is current and the position is the last step. As the numbered stepper reads them, no steps draws the root alone, with no group or list, and a step before the first, or one that is not a number, has nothing done or current and names the first.
  - **New types:** `StepperVariant`. `StepperProps` gains `variant` and `positionLabel`.

  In Figma, Stepper has a Variant axis, Numbered and Dots, and Count reaches 8 on both, with Step 5 Text to Step 8 Text; React's Code Connect maps both; SwiftUI's and Compose's map Numbered at Count 2 to 8 and show no snippet for Dots, which they do not draw yet. The variant is the indicator's style alone, so the later vertical orientation and status per step (GAP-173) sit beside it.

- 7f858f7: `TourStep` is new (GAP-188, decisions 116 and 136): one step of a product tour, drawn as the MAP-64 design draws it, beside the control the step points at, which Backdrop's cut-out lights while the rest of the page is dimmed. It is controlled and it is one step: the sequence, pausing and resuming stay the product's.
  - **What it carries.** The eyebrow, `tourLabel` and the position ("Add users and assign permissions · 1 of 4", from `step` and `stepCount`), in sentence case; Close, a ghost icon button, drawn only with `onClose`; a `title` (a level 2 heading at Heading 4's size); a `body` in the muted ink; an `instruction`, what to do now, as a Notice in `instructionTone` `"info"` (with a pointer) or `"warning"` (with the warning's mark), in a polite live region mounted with each step; `children`, any content after the instruction; the progress as a Progress bar with the position beside it; and the footer: a dismiss link at the start (`onDismiss`), then Back (`onBack`), a secondary outline action (`onSecondary`) and Next (`onNext`), every one size sm and drawn only with its handler. `nextDisabled` draws Next disabled rather than hiding it, for a step its own action completes. `backLabel` "Back", `nextLabel` "Next", `secondaryLabel` "Not now", `dismissLabel` "Don't show again", `closeLabel` "Close", `progressLabel` "Tour progress" and `positionLabel` "{step} of {count}" (a template or a function) are English defaults (decision 100).
  - **Where it sits.** `target` is an element, a ref, a virtual element or a rect, as Backdrop's is. The card sits on its `side` ("bottom") at `align` ("center"), its 24 by 12 arrow pointing at the target, its tip 3 past the cut-out's ring and its base over the card's edge, so the card is 14 past the ring; it flips where there is no room, keeps 16 from the window's edges, and is placed again every frame, so it moves with the cut-out. With no target, or one not on the page, the whole page is dimmed and the card, with no arrow, places itself in the middle of the window, 420 wide (decision 139).
  - **Pressing outside.** Escape and Close call `onClose`; with no `onClose`, there is no Close and Escape leaves the step open. A press on the dim or on the lit target does not close it, and the target takes the press through the cut-out. `onInteractOutside` is called on each, for a product that wants to close there.
  - **Accessibility.** A non-modal dialog named by its title and described by its tour, position, body and instruction, it takes focus when it opens, on Next (else, or when Next is disabled, on itself), whether a press or the page opened it, and each `step` is drawn as a dialog of its own, so moving on is heard. Closed with focus lost, PopoverContent gives focus back (GAP-190): to what had it as the step opened, else to the step's target, and a step's Next keeps focus as the next step opens. The progress bar is named by `progressLabel` and read as the position.
  - **The look.** Popover's surface with its edge all round and the Control corner (decision 118), 16 inside, sections 12 apart, 372 wide (23.25rem), and 432 (27rem) with the dismiss link, so its three actions sit on one line; in owned CSS with logical sides, so right to left mirrors it. Above its own Backdrop whatever their order in the portal, and below a popover opened while it is open; inside a modal, its dim is drawn in the modal's content and the card opens above the modal, taking focus from its trap. The card arrives without its zoom under reduced motion, the system's or the config's; forced colours draw its arrow in the system's text colour.
  - **A single hint (coachmark), a welcome, an ending.** With no `stepCount` there is no position and no progress: with no `onBack` or `onNext`, it is a coachmark (GAP-157), closed by its button and by Escape, focus on itself. There is no separate Coachmark part.

  New types: `TourStepProps`, `TourStepTarget`, `TourStepSide`, `TourStepAlign`, `TourStepInstructionTone` and `TourStepOutsideEvent`. In Figma, the importer draws a `TourStep` set with the design's states; SwiftUI and Compose come later (decision 116).

### Patch Changes

- 17760a9: `Accordion` opens and closes over its content's height, as it was written to. Its content carried `animate-accordion-down` and `animate-accordion-up` from the start, but no config defined their keyframes, so both compiled to nothing and it opened and closed at once.
  - **The keyframes** now run from and to Radix's `--radix-accordion-content-height`.
  - **Timing:** they run on the standard motion tokens, `--semantics-motion-duration-standard` (280ms) and `--semantics-motion-easing-standard`, as Kozmos's owned sheet and reveal motion do.
  - **The chevron** turns on the same two tokens, so it and the content move together. It turned in 200ms before.
  - **Reduced motion:** both snap, whether the browser asks (`prefers-reduced-motion`) or the design config does (`motion: "reduced"` or `accessibility.reduceMotion`). Like the rest of Kozmos's owned motion, they read the tokens directly rather than through the duration scale.

  `scripts/check-accordion-motion.mjs` reads the timing and the animation the content runs, and the chevron's turn, in Chromium, Firefox and WebKit. `components:classes:check` no longer lists the two classes as known to compile to nothing.

  The props are unchanged.

- 4109c72: Smaller, with nothing changed in what any part does or what the package exports. Everything at once, minified and gzipped as an app's build does, saves 1.38 KB, and AdaptiveMapShell alone 0.26 KB.
  - **The JavaScript is built for the browsers package.json declares,** as the stylesheet already was. Built for Vite's default target (Chrome 87, Edge 88, Safari 14, Firefox 78), esbuild wrote every optional chain, `a?.b`, out as `a == null ? void 0 : a.b`, because it trusts `?.` only from Chrome and Edge 91. It now writes `?.` as the source does. The syntax is no newer than before: the build already wrote `??`, which is ES2020 like `?.`, and it still writes out `x ??= y`, which is ES2021. An app whose own build targets a browser older than Chrome 91 rewrites the chains itself and gets the same size as before. The CommonJS bundle saves 1.87 KB gzipped.
  - **`surfaceClass` and `SURFACE_CLASSES` live in a module of their own,** which `Surface` re-exports, so the parts that only take a surface's class no longer bring the Surface component into an app's bundle: AdaptiveMapShell, RouteSummary, RouteSetupPanel, ArrivalPanel, FeedbackCard, ClientAppBanner, SaveLocationCard, ManoeuvreCard and RoutingInputGroup. The exports are the same.
  - **AdaptiveMapShell drops what it never used:** a first set of attribution bounds that every field of was overwritten before anything read it, and two null checks the optional chains before them already made.

- b42824b: Calendar renders on the server without a warning under React 18. 0.13.0's Calendar called `React.useLayoutEffect`, so each server render of it under React 18 printed "useLayoutEffect does nothing on the server"; it now takes the layout effect only in a browser, as every other Kozmos part does. What it draws and how it moves focus are unchanged.
- 422cfd9: `CardContent` and `CardFooter` pay the top when they are the card's first child (GAP-194). They pad their sides and bottom only, because a header above has already paid the top; with no `CardHeader`, the content (or a footer alone) touched the card's top edge. Now the part that is the card's own first child pads the top as well, by the card's padding: 24, or 16 with `padding="compact"`.
  - **A header-led card is drawn as before**, and so is a part that is not the card's first child: under a header, below other content, or inside a wrapper such as a `form` around the card's parts.
  - **A caller's own class still wins.** The top is the part's own `pt-*`, so `p-0`, `py-*` or `pt-*` on `CardContent` or `CardFooter` replaces it, through tailwind-merge, as it replaces the sides and bottom.
  - **How:** the card sets the custom property `--kozmos-card-lead` on its first child, and the parts read it as their top padding, `0px` unless they are that child. A card nested inside another's content takes nothing from the outer card.

  **Migration.** A header-less card that made its own room above the content, with a spacer or a top margin inside `CardContent` or `CardFooter`, now gets that room twice: remove the spacer. A top padding passed to the part (`className="pt-6"`, or `"p-6"`) replaces the new one rather than adding to it, and is now the default, so it can go too. A spacer element placed before the part, as the card's first child, keeps the part from being first: nothing changes until it is removed.

  SwiftUI's `KozmosCardContent`/`KozmosCardFooter` and Compose's `KozmosCardContent`/`KozmosCardFooter` have the same gap and are not changed here.

- 3742203: Kozmos's live parts keep speaking, and nothing behind an open Select or Menu is hidden yet focusable (GAP-193). A Select, a LanguageSwitcher's list, a Dialog, a Drawer and a modal Menu are Radix primitives that, as they open, hide the rest of the page from assistive technology with aria-hidden's `hideOthers`, and that keeps visible only boxes marked `aria-live`. Kozmos's live parts were named live by their role alone (`role="status"`, `role="alert"`), so with one of those open they were hidden and silenced, and a button inside one (an Alert's Retry, a Notice's More or its action) stayed focusable inside a hidden box: axe's `aria-hidden-focus`, serious.
  - **Every Kozmos part with a live role says the liveness it implies as well:** `aria-live="polite"` with `role="status"`, `aria-live="assertive"` with `role="alert"`. Alert and Notice (`live="polite"` and `"assertive"`, and a caller's own `role`), MapStatusPill, Spinner, LanguageSwitcher's pending line and error, FieldWrapper's error, POIDetailPanel's action message, AdaptiveMapShell's map status, RoutePreviewPanel's status and alert, and Combobox's and MultiSelect's empty status. A screen reader already read them so with nothing open; now it reads them with a popup open too. A caller's own `aria-live` still wins, and `live="off"` sets none.
  - **Select keeps the page in reach exactly where Radix keeps it visible.** Select already makes the page inert while its list is open, keeping live regions in reach; it kept regions named by their role alone too, which Radix hid. It now keeps only what `hideOthers` leaves visible: boxes marked `aria-live` that were there as it opened. A product's own region with a live role and no `aria-live` is hidden and out of reach together, and so is a live part mounted while the list is open inside a box Radix hid. AICompanionPanel, which hides nothing from assistive technology, still keeps regions named by their role.
  - **A modal Menu makes the page inert, as Select does.** Radix's modal DropdownMenu hides the page with the same `hideOthers` and traps focus, but left every control behind it focusable: with a Kozmos Menu open, axe reported each of them as `aria-hidden-focus`. `MenuContent` now makes the page inert while a modal menu is open, kept in reach where Radix keeps it visible, with a submenu in a portal of its own. A menu with `modal={false}`, or one force-mounted, makes nothing inert. `Menu` is now Kozmos's own root, which passes `modal` to Radix's as before.

  Dialog and Drawer trap focus behind an overlay, which axe reads as a modal, so a focusable box behind them is "needs review" rather than a violation; they are unchanged, and Kozmos's live parts now stay visible under them. Radix's Select is always modal, so the page behind an open list stays hidden from assistive technology; that is Radix's, and replacing it is a separate decision.

- 8a27706: The design config's reduced motion reaches the theme's portal. `DesignConfigProvider` marks its scope `data-kozmos-motion="reduced"` when its config reduces motion (`motion: "reduced"` or `accessibility.reduceMotion`), and every looping animation stops on that mark (GAP-50); but Popover, Dialog, Drawer and BottomSheet, Tooltip, Select, Menu and Combobox's list draw in the provider's portal, outside that scope, so a Spinner or Skeleton in one kept running. The portal of every `ThemeProvider` inside the config's provider now carries the same mark, kept in step as the config changes. Reduced motion carries downward: a provider nested inside a reduced one is reduced too, its mark and its motion scale and effects, in its portal as in place, where the rules that read the mark by ancestor already saw it so (`useDesignConfig()` still returns its own config). The theme, density, direction and tokens already reached the portal, and entry and exit animations were already cut by the config's motion scale; nothing else changes.
- b16aa3a: Seven defects the website found and recorded in its own register (`apps/site/GAPS.md`, the site's GAP-nn), each read in Chromium, Firefox and WebKit by `scripts/check-site-gaps.mjs`:
  - **`MapView` is its own stacking context** (site GAP-40), framed or filling. A `MapOverlay` is z-index 50, as a sticky `Navbar` is, so a map the page scrolled under its header drew its overlays over it; inside `AdaptiveMapShell`, anything the map drew with a z-index of its own, as a map engine's layers have, drew over the shell's top bar, controls and panel. What the map draws now stacks inside the map. The shell's controls, sheet, attribution and floor popups are its own layers or portals, outside the map, and draw as they did. A fixed element rendered inside the map that does not portal, a fixed `FloatingActionButton`, a `DynamicIsland` or a product's own, now stacks inside the map too, under a sticky header and the shell's chrome: render it outside the map, or portal it out. A `Backdrop` at its default placement portals itself since #419, so it still covers the page from inside the map; `placement="inline"`, absolute, stays in the map by design.
  - **A Button drawn on a link has no underline** (site GAP-09). `buttonVariants` on an anchor, the README's pattern for navigation, and `Pagination`'s page, Previous and Next links drew the browser's underline: `kozmos-reset` opts them out of the scoped preflight, which is what takes it off a plain link. The link variant still underlines on hover. A class that underlines the link wins only with more weight than Kozmos's rule: Kozmos's own `underline` utility does, but a host's own utility in a cascade layer, as Tailwind 4 writes them, never does, and an unlayered one only when it loads after Kozmos's stylesheet. Owned CSS, so it holds without `@scope`.
  - **`Listbox`'s one column is the list's width** (site GAP-55). A long label or description widened every option past the list, which scrolled sideways (658px in a 280px list) with the words cut at its edge; now they end in their ellipsis. An option row is `min-width: 0` too, so its words truncate whatever holds it, a group that is a grid of its own included (646px sideways in a 280px list before). Owned CSS. A cut option shows no `title`; its whole text stays its accessible name.
  - **`BottomNavigation`'s bar is as tall as its items** (site GAP-68), as Figma's is: 64 at the compact density and 72 at the default, with its 1px top line drawn inside, over the items, as Figma's inside stroke is. A fixed 64 with a border on top held the default density's 72px items spilling 3.5px over its top and 4.5px under its bottom, and the compact density's 64px items half a pixel under it. The line is a border on the bar's `::before`, in the subtle border colour it had, so forced colours draw it: Chromium and Firefox repaint it in the system's colours, where an inset shadow drew nothing. The bar also pads its bottom by `env(safe-area-inset-bottom)`, so its items sit above the iPhone's home indicator: the `pb-safe` it carried compiled to nothing.
  - **`SplitButton`'s outline variant keeps its outline** (site GAP-73). The seam's tint was a colour on all four sides of the main part, over the outline's own, so its edge was white at a fifth over the fill: 1.00:1 in light and 1.66:1 in dark. It tints the inline-end side alone now, on the right left to right and on the left right to left, and the outline reads 8.01:1 and 8.39:1.
  - **`Tooltip`'s tip, and `PopoverArrow`'s, overlap the body by 1px** (site GAP-74), as Figma's tip does. Flush against the bordered body, the border ran across the tail. The tip's box, which places the tooltip, is the same 8 by 4, so the tooltip sits where it did; its tip reaches 3px past the body, where it reached 4.
  - **A muted `Text` follows a glass surface** (site GAP-94), as Kozmos's own muted text does (decision 48): the foreground on glass, and the muted grey elsewhere, as before. On the glass, a solid surface, an opaque `Card` and a nested `ThemeProvider` of the other theme (DynamicIsland's dark one) are surfaces of their own, so muted text in them keeps its theme's muted colour: they now reset `--kozmos-surface-muted-foreground`, which the glass resolves to its own theme's foreground and which reached through them. Kozmos's own muted text (`.kozmos-muted-text`) follows the same rule. A nested provider of the same theme still reads the glass. Over the eight category fills, a muted `Text` on glass read 3.61:1 at worst in light (over red) and 4.38:1 in dark (over yellow) in Chromium, 3.76 and 4.39:1 in Firefox and WebKit; it reads 12.44 and 11.85:1, and 12.96 and 11.88:1. Owned CSS. SwiftUI's `KozmosText` with `tone: .muted` does not follow glass yet.

  The props are unchanged.

- ef6dfd2: `TreeItemRow`, `TreeParentItemRow` and `TreeChildItemRow` are treeitems (GAP-204). A tree composed from them drew plain divs, so in `Tree`'s `role="tree"` container it had no items: axe failed it (aria-required-children, critical) and a screen reader heard an empty tree. Each row now carries `role="treeitem"` and its state from the props it already takes, with no new API:
  - **`depth`** gives `aria-level`, one more (0 is level 1).
  - **`expanded`** gives `aria-expanded`, on a row with children only.
  - **`selected`** gives `aria-selected`, `"false"` when it is not.
  - **`disabled`** gives `aria-disabled="true"`.

  `Tree`'s own renderer draws the same row, so a tree from `data` keeps its one treeitem per row and gains `aria-level`, the level browsers already computed from its groups.

  **A caller's own `role` or `aria-*` still wins**, so trees that pass them keep working. With a role other than `treeitem`, such as `role="none"` on a row inside a treeitem of the caller's own, the row adds no tree state.

  **Composing a tree:** a `Tree` with children is the container, and an expanded parent's children go in a `<div role="group">` right after its row, at `depth` one more. Tree's docs show it. A composed tree has no keyboard of its own: Tree moves focus with the arrow keys only through `data`.

  SwiftUI's and Compose's `KozmosTree` draw only from data and have no composed rows.

## 0.13.0

### Minor Changes

- f66ffd3: `Calendar`, a month grid to choose a day or a range in, one month or two side by side (decision 104). It is the panel Figma draws open under DatePicker and DateRangePicker, and both open it in a Popover. Days are `YYYY-MM-DD` strings, as DatePicker's value is.
  - **A day or a range.** `mode="single"` (the default) calls `onValueChange` with the day each time one is chosen, the chosen one included. `mode="range"` calls it with `{ start }`, then `{ start, end }` in order; while a range has no end, the day under the pointer or the focus shows where it would end. `value` controls it and `defaultValue` leaves it to the calendar.
  - **Months.** `months={2}` shows two side by side, 12 apart, wrapping where they do not fit. The first month shown is the value's, else today's; `month` with `onMonthChange` controls it, `defaultMonth` sets it. `today` names the day drawn as today, by default the reader's.
  - **Days that cannot be chosen.** `min` and `max` bound them, and `isDateUnavailable` closes any day a product decides; those are muted, cannot be chosen, and closed days are still reached and read.
  - **Drawn as Figma draws it.** 36px days in one month and 40px in a range, 4 apart, with the Control corner; a 32 header with 32 previous- and next-month buttons; the chosen day in the theme fill under the theme foreground (decision 59), today on background/100, a range's days on theme/100, another month's days and the weekdays in ink 400, in both themes. It draws no surface: a Popover's or a Card's is its own. The layout is owned CSS in logical sides only, so it holds in a host without `@scope`.
  - **The keyboard** follows the WAI-ARIA date picker dialog's grid, one tab stop after the two buttons: the arrows a day or a week, Home and End the week's ends, Page Up and Page Down a month, with Shift a year, Enter and Space choose. Right to left, the arrows follow the page.
  - **The locale.** `locale` names the months and the days and picks the first day of the week, by default the document's language, then the browser's: the locale's short weekdays and its digits, and `Intl.Locale`'s first day, or CLDR's where an engine has none (Firefox).
  - **Accessibility.** Each month is a grid named by its title, a polite live region. Each day is named by its full date and says whether it is chosen, today or unavailable; another month's days are drawn for the eye only. `previousMonthLabel` and `nextMonthLabel` name the buttons, `"Previous month"` and `"Next month"` by default. `disabled` and `readOnly` do as a field's do.

- 8b520aa: `DatePicker` opens Kozmos's `Calendar` (decisions 104 and 105), drawn as Figma's Open variant. The field keeps the browser's segmented typing and its value API: `value`, `defaultValue` and `onChange` on a `YYYY-MM-DD` string, unchanged.
  - **The button.** A button at the field's end, as tall as the field, opens the calendar in a modal Popover 6 under the field, 12 inside, on the field's day, else today; so do Alt+Down Arrow and F4 in the field, where Chromium would open its own picker. A day chosen there is typed into the field, so `onChange` and a form's change listeners hear it as typing; that or Escape closes it and returns focus to the button, as the WAI-ARIA date picker dialog does.
  - **Where it applies.** Only where the browser's own picker button can give way, read from the engine's CSS, never its name: Chromium and Edge hide theirs (`::-webkit-calendar-picker-indicator`), and Safari's segmented editor (`::-webkit-datetime-edit`) draws none. Firefox 146 draws one no page can hide, so there the field stays the browser's, untouched, and the new props do nothing; when Firefox supports the pseudo-element, it takes Kozmos's calendar with no change to a product's code.
  - **New props**, all optional: `open`, `defaultOpen` and `onOpenChange`; `chooseDateLabel` names the button and, with no `label`, the calendar (`"Choose date"`); `previousMonthLabel` and `nextMonthLabel`; `locale` for the calendar's names (the browser's still format the typed field); `isDateUnavailable` and `today`. `min` and `max` bound the calendar's days too.
  - **Disabled or read only**, the button cannot open it.

- e6cd61b: `DateRangePicker` opens Kozmos's range `Calendar` (decisions 104 and 105), drawn as Figma's Open variant. Each field keeps the browser's segmented typing, and the value API is unchanged: `value`, `defaultValue`, `onValueChange` and `onRangeChange` on `{ start, end }` strings.
  - **One panel for the range.** A button at each field's end, as tall as the field, opens one modal Popover under both fields: two months 12 apart where the window has room, one where it has not (`months` picks), on that field's day. Alt+Down Arrow and F4 in either field open it too, where Chromium would open its own picker. The first day chosen starts a range and clears the end; the days under the pointer or the focus show where it would end; the second closes it with both fields filled, in order. Escape closes it with nothing changed; focus returns to the button it opened from.
  - **Where it applies**, as DatePicker's: only where the browser's own picker button can give way, read from the engine's CSS (Chromium, Edge, Safari). In Firefox 146 both fields stay the browser's, untouched, as before.
  - **One label for the range (GAP-051).** `hideFieldLabels` reads the start and end labels to a screen reader and shows none, so the range's `label` names it once, for a one-line filter bar.
  - **New props**, all optional: `open`, `defaultOpen`, `onOpenChange`, `months`, `chooseDatesLabel` (`"Choose dates"`, each button described by its field's label), `hideFieldLabels`, and for the calendar `previousMonthLabel`, `nextMonthLabel`, `locale`, `isDateUnavailable` and `today`. `min` and `max` bound its days.
  - **Kozmos's fields are labelled beside their input**, not around it (a button cannot sit inside a `<label>`); the labels, their names and the layout are as before.

- 273a44f: `Icon` and `KozmosIconKey` take the 29 names SwiftUI's and Compose's `KozmosIcon` draw beyond the curated library (GAP-179): the 23 wayfinding glyphs of Pointr Maps - Express by the kebab case of their export names (`elevator-up`, `stairs-no-direction`, `route-entrance-exit`, `security-control`, `shuttle` and the rest), the Pointr outlines `log-in-01`, `log-out-01`, `arrow-up-right` and `arrow-down-right`, and the map controls' layers glyph and walking figure, `layers-three-01` (`LayersThree01`) and `walking` (`Walking`, GAP-181). `<Icon name="elevator-up" />` drew nothing; it now draws the `ElevatorUp` artwork. `@kozmos-ds/icons` exports them as `kozmosIconNamesBeyondTheLibrary`, `getIconComponent` and `isKozmosIconKey` accept them, `resolveIconName` returns them as themselves, and `getIconDefinition` returns `undefined` for them, as they have no definition. `kozmosIconNames` and `kozmosIconDefinitions`, the curated set the Figma Icons page pairs with the Pointr Icon Library, are unchanged. POIDetailPanel's tags draw their icons through `Icon` and the registry, where they kept a map of their own: they draw what they drew. An app that looks an icon up by name now ships the 29 too: `getIconComponent`, `isKozmosIconKey` and `Icon` bring in 19.9 KB gzip of icons where they brought in 11.8 KB. A named export still brings in its icon alone. Code that switches exhaustively over `KozmosIconKey`, or over what `resolveIconName` returns, now sees these 29 names too.
- e6097ef: `PaginationPrevious` and `PaginationNext` take `label`, the word drawn beside the chevron: "Previous" and "Next" by default, the words they drew before (GAP-182). A product that translates passes its own, with an `aria-label` in the same language: the links are still named "Go to previous page" and "Go to next page" by default, and `Pagination`'s landmark "pagination". Those three names already gave way to a caller's `aria-label`; the props now say so, with their defaults, and a test holds them. SwiftUI's and Compose's Previous and Next take `label` too. The Code Connect example draws the two parts with Figma's Previous Text and Next Text as their labels, where it rebuilt them from `PaginationLink`.
- e99d7c1: SplitButton takes `menuLabel`, the accessible name of its menu half, which shows only a chevron: "More options" by default, the name it had (GAP-168, GAP-182). A product that translates passes its own. SwiftUI's and Compose's `KozmosSplitButton` take `menuLabel` too, with the same default: VoiceOver read SwiftUI's menu half as the chevron's own "Go Down", and Compose named it "More actions".
- e8d4d69: The stylesheet is smaller: 30.14 KB gzip, down from 31.77 (30,864 bytes gzip, down from 32,537; 223,510 raw, down from 245,927). Every Kozmos part draws as it did; the rules are the same, written shorter, and rules nothing in Kozmos draws with are gone. What a product could notice:
  - **Utilities nothing in Kozmos uses are gone.** A class a product passes through `className` applies only if Kozmos's stylesheet has it, and these it no longer has:
    - the 21 that only Kozmos's own tests named, among them `ml-2`, `-ml-1`, `pl-8`, `rounded-lg`, `rounded-l-md`, `rounded-tr-lg`, `rounded-t-panel`, `rounded-tl-control`, `rounded-tl-marker`, `border-r-2`, `border-sm`, `border-lg`, `bg-success`, `ring-primary`, `w-[72px]` and `right-[2px]`. 0.12.2's `SelectLabel` drew with `pl-8`; it no longer does, in this same release;
    - `container`, with its seven breakpoints, and `hidden`, `visible`, `static`, `resize`, `transform`, `blur` and `filter`, which Tailwind made from words in the source;
    - the 14 bare side and corner radii, `rounded-t` to `rounded-bl` (0.25rem), made from the class-group names `cn()` teaches tailwind-merge. With a role, `rounded-t-container` and the rest, they are generated where a component uses them, as before.
  - **`ScrollArea`'s `hideScrollbar`** no longer carries `[-ms-overflow-style:none]`, which only Internet Explorer and the old Edge read, and neither runs `@scope`.
  - **Tailwind's compiler variables.** The stylesheet registers 17 of them. A variable Tailwind 4 registers without an initial value that no Kozmos utility sets, the two skews, eight filter and eight backdrop-filter terms and three numeric terms (with `blur` gone, nothing sets `--tw-blur`), never has a value, so each read of it is written as the value it always gave, and it is not registered. A product's own Tailwind utility that sets one of them (`skew-x-3`, `brightness-110`) on an element that also carries a Kozmos transform or filter utility no longer adds to Kozmos's value there. `var(--tw-shadow, 0 0 #0000)` and the like drop a fallback equal to the registered initial value, and tailwindcss-animate's rotation, which Kozmos only ever resets, is gone from the enter and exit animations.
  - **Token strings.** Read from script, some token values come back shorter: `#ffffff` is `#fff`, and `rgba(23, 25, 28, .05)` is `rgba(23,25,28,.05)`. The colours are the same.
  - **Licences.** The package now ships `THIRD-PARTY-NOTICES`, with the licences of Tailwind CSS, of its preflight (modern-normalize) and of tailwindcss-animate, whose output `style.css` and `reset.css` contain. Tailwind's one-line banner comment, which carried no copyright notice, is gone from `style.css`.
  - The stylesheet is minified for the browsers `package.json` declares (Chrome and Edge 118, Safari 17.4, Firefox 146), so `inset` is no longer written as four longhands, and `-webkit-appearance`, `-moz-appearance` and `-moz-tab-size` copies are gone.

- bc9ba5a: `TimePicker` opens a Kozmos list of times (decision 104), Combobox's list as Figma's Open variant draws it, in every engine. The field keeps the browser's segmented typing and its value API: `value`, `defaultValue` and `onChange` on an `HH:MM` string, unchanged.
  - **The list** draws Combobox's rows (decision 115) with Figma's 2 between the times (`TimePicker/listbox/gap`), where the standalone `Listbox` keeps its 4.
  - **The button.** A button at the field's end, as tall as the field, opens the list under the field, as wide as it, on the field's time; so do Alt+Down Arrow and F4 in the field, where Chromium would open its own picker. The list takes focus; the arrows, Home and End move in it; a time chosen by Enter, Space or the pointer is typed into the field, so `onChange` and a form's change listeners hear it as typing; that or Escape closes it and returns focus to the button.
  - **Every engine.** Chromium's own clock button gives way to Kozmos's (hidden with `::-webkit-calendar-picker-indicator`), and Safari and Firefox draw none, so they offer a list for the first time.
  - **The times** run from `min` to `max` (the input's own, `00:00` to `23:59` by default) every `step` seconds, or every 30 minutes when `step` asks for less than a minute or nothing, in the locale's own short time.
  - **New props**, all optional: `open`, `defaultOpen`, `onOpenChange`; `chooseTimeLabel` names the button and, with no `label`, the list (`"Choose time"`); `hourCycle` (`"h12"` or `"h23"`, by default the locale's) and `locale` for the list (the browser's still format the typed field). Disabled or read only, the button cannot open it.
  - **`Listbox` starts on its chosen option**, as the WAI-ARIA listbox does, where it started on the first; with nothing chosen it still starts on the first.

### Patch Changes

- fd1ef28: A bottom sheet fitted to its content (`"content"` in `panelDetents`, or `panelSizing="content"`) now comes to rest in every engine when it holds `AICompanionPanel` (owner, 25 Oct). It measured the assistant at the height the sheet had given it, since the assistant fills its panel, so the sheet was fitted to itself.
  - **The sheet fits the assistant as it lays out unstretched:** its header, its whole conversation and its input, between collapsed and large. One question and its answer under a grip came to 306px in a 390 by 800 shell, where the sheet stayed at the 192 it was first measured at.
  - **The assistant then fills the sheet.** At the collapsed floor its input sits on the sheet's bottom edge, and at large only its thread scrolls.
  - **It grows with the conversation,** and fits the same height whichever detent it comes from. Before, it kept its first height, unless it came down from a taller detent.
  - **WebKit on a page with no doctype:** the sheet no longer grows to large and drops its grip. There the assistant's `height: 100%` resolves against the panel rather than the content box, so each measurement read the grip's row more, and the sheet grew 16px at a time, without waiting for a frame, until it reached large.
  - **Other content is measured as before:** in Chromium, Firefox and WebKit a fitted list rests where it did.

  The props are unchanged.

- fd07968: The list rows of `Combobox`, `MultiSelect`, `Select` and `Listbox` follow Figma (owner, 21 Oct): 44 tall, the density's control height, so 40 at compact density (decision 82), where they were 36 at both; 12 at the sides, the Marker corner, 2 between rows (the standalone `Listbox` keeps its 4); the words 14/20 regular in full ink, where they were medium.
  - **The active row**, under the pointer or the keyboard, is a light row, background/50, in full ink, where it was filled with the theme's 600 under white. Reached by the keyboard it also draws a 2px inset ring in theme 600 (decision 26), 4.9:1 or more against the row in both themes, so the keyboard's place meets WCAG 1.4.11; under the pointer it draws none. The list reads which hand moved last from the events themselves, not `:focus-visible`, so it holds for Select's Radix items, which take focus under the pointer too, and for Combobox's, which never take it. A modifier pressed alone (Shift, Control, Alt, Meta, as for a Shift- or Cmd-click) is not the keyboard; a modifier with another key is.
  - **The chosen row** is background/100, its check at the end in theme 600; it had no fill. `Select`'s check moves from the start of its item to the end, as Combobox's is, and its items and labels lose the start indent the check kept.
  - No API changes: the same parts, props and states.

- 7374f95: In forced colours (Windows' high contrast), the list rows of `Combobox`, `MultiSelect`, `Select`, `Listbox` and the SDK's `LanguageSwitcher` mark the active row again. Forced colours drop the rows' fills and the keyboard's ring, so neither the pointer's row nor the keyboard's was marked, and every row drew a 2px outline round itself: each row's `outline-none` is a transparent outline, which forced colours paint. Now only the active row, under the pointer or the keyboard, draws an inset 2px outline in the system's `Highlight`, so nothing moves. The chosen row's check takes `CanvasText`, where Chromium kept its brand colour.
- bce6433: `MultiSelect`'s clear and open buttons are drawn as `Combobox`'s (owner, 24 Oct): each as tall as the field, 44 at touch density and 40 at compact (decision 82), where they were 28 at both. They sit at the field's end, inside its border, in either direction.
  - **On one line the field keeps its height**, 44, or 40 at compact. Taller content grows the field as before, and the buttons stay centred on it.
  - **Chips wrap sooner.** The field keeps Combobox's room for the buttons at its end: 96, or 48 without the clear, at touch; 88 or 44 at compact. So each line has 16px less room for chips and typing than before (4px less without the clear), and chips wrap 16px sooner.
  - **A caller's padding:** `px-*` still sets the field's start. A caller's `p-*` or `pe-*` replaces the room, and the chips and text then run under the buttons, as text does on Combobox.
  - **Forced colours** (Windows' high contrast): hovering Combobox's or MultiSelect's clear or open no longer erases the field's edge. Forced colours repaint the hover fill in the page's colour; these buttons now hover with no fill there.
  - **Focus:** with its clear or open focused, MultiSelect's field no longer draws its own ring around the button's. The button rings alone, as on Combobox. With the input focused, the field rings as before.

  The props and labels are unchanged.

- 2d3dbcd: In forced colours (Windows' high contrast), `MultiSelect`'s text input no longer draws a 2px box of its own inside the field. The input's `outline-none` hides the browser's focus ring, because the field draws the ring for it. That `outline-none` is a transparent outline, which forced colours paint, so the box showed at rest and while typing. Now the field draws the only edge. With the input focused, the field's outline still marks focus, as `Combobox`'s does. With the clear or open button focused, the button's outline alone marks focus. Normal colours are unchanged. `Combobox`'s input and `Select`'s trigger draw no such box, and are unchanged.
- 302fa49: POIDetailPanel's tags, services and group items draw `layers-three-01` and `walking`, the map controls' layers glyph and walking figure, which SwiftUI's and Compose's `KozmosIcon` now draw by name (GAP-181), so a tag draws the same icon on all three. Each draws `@kozmos-ds/icons`' own artwork, `LayersThree01` and `Walking`, the source the natives' copies are generated from, at 16px in the label's colour; on the web they drew only the label. `Icon`, its `name` prop and the `KozmosIconKey` type are unchanged.
- 1e83692: The stylesheet no longer declares Tailwind's 51 compiler-variable defaults (`--tw-translate-x`, `--tw-ring-color` and the rest) on every element inside a provider, on its pseudo-elements and on every owned part. It registers the 17 that its utilities both set and read with `@property` and `inherits: false` instead, so an element that sets none starts at its default without carrying its own copy, and no element inherits one from an ancestor. Where a name is registered without an initial value, the reads carry Tailwind 3's default as their fallback. What every utility draws is unchanged.

  Re-theming the site's home page now restyles it in 100 ms in WebKit, down from 124. Chromium takes 22 ms, up from 19, and Firefox 11, down from 13.

  A registration applies to the whole document. Each name is registered as Tailwind 4 (4.3.3) registers the same name: its syntax, and its initial value or none. A page that also runs Tailwind 4 therefore gets the same registrations whichever stylesheet loads last. Read from script, a registered name now gives its registered initial value on any element where nothing sets it, outside a provider too (`--tw-translate-x` reads `0` where it read an empty string). The names Tailwind 4 registers without an initial value read empty inside a provider: `--tw-skew-x` and `--tw-skew-y`, which read `0` before, and `--tw-ring-color`, which read `rgb(59 130 246 / .5)`.

- 43ffbac: `ToastClose` is named "Dismiss notification" when the caller passes no `aria-label`, as SwiftUI's and Compose's toast closes are (GAP-182). It shows only a cross, and had no accessible name of its own: a close left unnamed was a button a screen reader announced with no name. A caller's `aria-label` still replaces it, which is how a product that translates passes its own words.
- Updated dependencies [bfc1ce8]
- Updated dependencies [273a44f]
  - @kozmos-ds/tokens@0.8.1
  - @kozmos-ds/icons@0.7.0

## 0.12.2

### Patch Changes

- 9017b62: A framed `MapView` has the control radius, 16, as SwiftUI's and Compose's `KozmosMapView` have; it was the container radius, 20, on the web only. A `fill` MapView, the map that is the screen inside `AdaptiveMapShell`, still has no corners, and the map controls keep the control radius they had.
- 7109aa3: POIDetailPanel falls back to an item's `iconName` icon when its `iconUrl` is unsafe or fails to load, as iOS and Android do (GAP-178, the owner's rule): a service, a group's item and a tag draw the glyph their name draws, and a summary fact its kind's glyph, where they drew no icon at all. With no name Kozmos draws, the label still stands alone. A safe asset that loads draws as before, and root-relative URLs are still accepted on the web.
- 9a9605b: POIDetailPanel's tags, services and group items draw every icon name `KozmosIcon` draws on iOS and Android, so a tag draws the same icon on all three. The web looked a tag's `iconName` up in the `Icon` registry alone, so 27 names drew an icon in the SwiftUI and Compose tags and only the label on the web: the 23 wayfinding glyphs of Pointr Maps - Express by the kebab case of their export names (`elevator-up`, `elevator-down`, `stairs-up`, `stairs-down`, `escalator-up`, `escalator-down`, `ramp-up`, `ramp-down`, `route-enter`, `route-exit`, `elevator-up-and-down`, `escalator-no-direction`, `stairs-no-direction`, `ramp-no-direction`, `route-entrance-exit`, `hard-left`, `hard-right`, `turn-back`, `follow-the-line`, `arriving`, `custom-transition`, `security-control` and `shuttle`), and the Pointr outlines `log-in-01`, `log-out-01`, `arrow-up-right` and `arrow-down-right`. Each draws `@kozmos-ds/icons`' own artwork, the source the natives' copies are generated or taken from, at 16px in the label's colour. The registry's 57 names and 17 aliases draw as before, and a name Kozmos does not know still draws only the label. `Icon`, its `name` prop and the `KozmosIconKey` type are unchanged.
- a8b92cb: Stepper marks its current step `aria-current="step"`, so a screen reader hears which step the visitor is on; it set none, and the steps were heard in order with nothing of the progress. No other step carries it, and once `currentStep` is past the last step none does. The look, the props and the markup are otherwise unchanged.

## 0.12.1

### Patch Changes

- e86e8a3: **ColorPicker** mirrors in a right-to-left field. Its swatch sits 8 in from the inline start and its open button 4 in from the inline end, each inside the 48 the text keeps at that end; right to left, both sat at the wrong end, with the swatch over the end of the text and the button over its start. The panel's hue and opacity gradients now run the same way as their sliders, from the inline start. Right to left, a native range has its lowest value at the right, and the gradients still ran left to right, so the opacity slider showed clear under a thumb set to opaque. Left to right, nothing changes.
- e02d3bf: Safari 26.0 to 26.3 draw every Kozmos field as Chrome and Firefox do (GAP-174). Those versions, on macOS and iOS, apply no `@scope` rule to an `<input>` or a `<textarea>` (Apple fixed it in Safari 26.4), so a field there took only Kozmos's unscoped CSS and none of its utilities. The fields that relied on utilities now carry owned CSS, and nothing changes in Chrome, Edge or Firefox:
  - **OTPInput**'s cells are 44 squares with the digit centred at 18/28, at any density; in Safari they were 53 wide, 40 tall in compact, with 12 of padding and the digit at the start in 14px.
  - **ColorPicker**'s swatch sits over the field's start, 32 square with its border, radius and focus ring; in Safari it was a native colour well in the field's row, which pushed the text aside. The text starts 48 in, clear of the swatch, and ends 48 before the open button, in mono capitals; in Safari it started at 12, under the swatch, in the sans face and as typed. The panel's hue and opacity sliders fill its width at 20 tall, and its number and HEX fields are 36 tall with the control radius, border and fill, in light and dark; in Safari those were native.
  - **AIInputBar**'s field is bare inside its pill, in the pill's type and colours, and takes the width the pill leaves; in Safari it was a native field with a 2px inset border, a white fill and 11px text, 148 wide.
  - **RoutingInputGroup**'s and **FeedbackCard**'s fields sit on their wash with no edge (black at 5 % on light, white at 10 % on dark, more when focused), RoutingInputGroup's 40 tall and FeedbackCard's comment not resizable; in Safari they were the plain field on white with its border, RoutingInputGroup's 44 tall and the comment resizable.
  - **WayfindingInputRow**'s fields are 40 tall, raised on half the muted fill with no edge, and keep 64 at the end for the swap button; in Safari they were the plain field, 44 tall, and the text ran under the button.

  A utility class a caller passes to a field's `className` still wins in Chrome, Edge, Firefox and Safari 26.4. In Safari 26.0 to 26.3 it cannot reach the field, which keeps its own look: style a field there through its props, the provider's `tokens`, an inline `style` or your own CSS, and the layout around it through `wrapperClassName` (the README's "Fields in Safari").

## 0.12.0

### Minor Changes

- 8ceb3bb: `ThemeProvider density` (decision 82): `"touch"`, the default, or `"compact"`, for pointer-first desktop tools such as Pointr Cloud. Touch keeps every size as it was.
  - **Compact sizes:**
    - Button: 32 at `sm`, 40 by default, 48 at `lg`.
    - IconButton: 28, 32 and 40.
    - Single-line fields: 40. That covers Input, Select, Combobox, MultiSelect, NumberInput and PasswordInput, and DatePicker, DateRangePicker, TimePicker, Search and ColorPicker, which are drawn on Input's recipe. Combobox's clear and open, NumberInput's steppers and PasswordInput's show-password button are as tall as the field; MultiSelect's clear and open stay 28 at both densities.
    - A stacked Dialog footer's buttons: each its size's height, 40 by default, 32 at `sm` and 48 at `lg`.
    - Pagination's Previous and Next are the small Button now, as tall as the page links: 44 in touch as before, 32 in compact, with the same padding.
    - Dialog's and Drawer's close are the icon button's size, 32, and stay centred on the title as touch centres them; the title and Drawer's header leave room for them.
    - Combobox's input and PasswordInput's field leave exactly the room their actions take, under a caller's `px-*` too.
  - **Where it applies:**
    - The provider marks its root and its portal root, so popovers and menus follow it.
    - A nested provider inherits the density unless it names its own.
    - `DesignConfigProvider` and `KozmosTheme` take `density` too.
    - Outside any provider the controls draw at touch sizes.
  - **`DensityScope`**, new: one region at another density inside a provider, such as a compact tool panel on a touch page. Its controls, the providers nested in it and the popovers it opens take its `density`, and the theme, tokens and design configuration around it carry on. `asChild` marks its one child instead of adding an element; a fragment gets an element of its own. The elements a Kozmos portal renders directly now carry `data-kozmos-density` for the density where it opened; a fragment there, or a component that doesn't pass `data-*` on to its element, doesn't get the mark.
  - **SDK parts keep the SDK's touch geometry under any density** (decision 89): an SDK screen previewed in a compact page draws as the apps draw it. The root of every component the 42 SDK directories export, MapInfo included, is a touch `DensityScope`, so a provider nested in one and the popovers it opens stay touch too. A product's own content inside an SDK part, such as `AdaptiveMapShell`, is touch as well unless the product wraps it in `DensityScope density="compact"`.
  - **Overriding:** a caller's own `h-*`/`w-*` class still wins over a control's density size.
  - It needs `@kozmos-ds/tokens` with `css/density.css`, which `style.css` includes.

- 08207f4: LocationPin draws the SDK's map result markers (decision 71, GAP-120), as the boards draw them. In a product these come from the map style's sprite sheet, and a featured place's tile from the featured sprite Pointr's back end makes with its logo; LocationPin draws the same markers for prototypes and boards (decision 81).
  - **A result** is its number in a pill on a pointer, anchored at the pointer's tip: 32 tall, as wide as its number and 8 more each side (32 at least), theme 600 on background/0 at rest, filled theme 600 under foreground/1000 when selected. Without a number it shows a dot.
  - **A featured place** (`featured`) is its logo (`markerContent`, normally an image, fitted inside the rim, never cropped) in a 44 tile with a 3 rim in foreground/0, 52 when selected, on a dot whose centre is the anchor. It shows no number, no star and no accent colour. Its name still adds `featuredLabel`.
  - **A place on its own** (`place`, new) is the green pin, emotional success 800 round a disc, on a dot whose centre is the anchor. It is the marker for a place whose details are open, the only one shown, and it wins over `featured` and `number`.
  - **Its name** is `label`, whole, as your product writes it with the number in it ("Result 3, Burger King"); LocationPin adds only `featuredLabel` on a featured tile.
  - **`onOpen`** (new): a double tap on the marker opens the place's details rather than zooming the map, with the same gate as `POIResultList.onOpen`. The first tap is the ordinary press. Its target is 44 square at least.
    - **On a map:** with `onOpen`, a second touch tap within 500 ms stops at the pin, and so does its `dblclick`. MapLibre zooms on that second tap and cancels its click, so the pin would never open (measured with MapLibre GL 4.7.1 in Chromium and WebKit, a portalled marker too). A first tap, and a pan that starts on the pin, still reach the map.
    - **By keyboard:** Enter opens a pin that is already the current one (selected, or a place) or whose only action is `onOpen`. Otherwise Enter, and Space always, is the ordinary press. A held Enter opens once.
    - **`openHint`** (new): while Enter opens the pin, its description says so, "Press Enter to open details" by default. Pass it translated.
  - **Pointers:** a pin with no `onClick` or `onOpen`, or a disabled one, lets presses through to the map (`pointer-events: none`), as SwiftUI does. A disabled pin with an action is still a disabled button for assistive technology. Handlers passed through to a static pin (`onMouseEnter` and the like) no longer fire; give it `onClick` to make it interactive.
  - **Its name beside it** (`externalLabel`) is Semibold, as on SwiftUI and Compose. A label at the `left` or `right` is the map's left or right in either direction, as MapLibre places a symbol's text, and is centred on the marker's shape.
  - **A shadow** (new) under the marker: the floating elevation, `--semantics-elevation-floating`, as on SwiftUI and Compose, under `DesignConfigProvider` too.
  - **In forced colours** (Windows' high contrast), a selected result keeps the system's highlight.
  - **A featured tile's logo** fits inside the rim inside a wrapper too (a `<picture>`, an image component's span).
  - **`aria-current="location"`** is now on a place as well as on a selected result.
  - **Analytics:** `location_pin_clicked` carries `kind` where it carried `variant` and `size` (`number` and `selected` stay), and a new `location_pin_opened` event carries `kind` and `number`.

  **Removed** (decisions 79 and 80):
  - **`variant`, `size` and `tint`:** the SDK's markers have one look. Remove the props.
  - **`offFloor`:** don't mark results on another level. The level switcher counts them (`showResultCounts`). Remove the prop.

  **Styling hooks:** `data-featured` and `data-off-floor` are gone. `data-kind` (`result`, `featured` or `place`), `data-interactive` and `data-disabled` are new, and `data-selected` stays. The anchor's translate and the 44 target (a `::before`) are in Kozmos's own stylesheet, not utility classes, so the pin's box is its marker's size. A pin no longer grows on hover or when selected.

  **What you'll see:** every pin changes shape, from a teardrop to the pill, the tile or the green pin. A pin is still anchored by a physical point, but a featured tile and a place are anchored at their dot's centre, 3 above their foot, where the old pin's foot was its anchor. A selected result is filled in theme 600, as the SDK's sprite is, not the theme fill.

### Patch Changes

- 9a85dd7: Core fixes from an independent review:
  - **Switch** keeps a caller's `aria-describedby` and joins its own error to it, and keeps a caller's `aria-invalid`; it replaced both.
  - **Checkbox** runs a caller's `onCheckedChange` and still reports `checkbox_toggled`: the caller's handler replaced the analytics wrapper. A caller's `aria-describedby` is joined with the error's, and a caller cannot clear an error with `aria-invalid={false}`.
  - **Toast** reads its direction: the room for its close (`pe-8`), the close itself (`end-2`) and the space between its words and its action (`gap-4`, which was `space-x-4`) follow a right-to-left toast. A toast marked `destructive` draws its close in the destructive roles, not Tailwind's red-300 to red-600.
  - **Search**'s icon and the room the text leaves for it are at the inline start, in a right-to-left field too; in Safari the text no longer runs under the icon. A caller's `aria-describedby` is joined with the error's, a caller cannot clear an error, and a caller's `id` coming or going no longer breaks the hook order.
  - **Tag**'s remove button has a target 24 wide and the Tag's own height round its 16px mark (WCAG 2.2's 2.5.8, with its spacing), from owned CSS, so the Tag draws no larger and a flush scrolling row of Tags doesn't scroll for it, and a new `removeLabel` prop names it in the product's language ("Remove" by default).
  - **Slider** documents `thumbLabels`, which names each thumb in the product's language.

- 08207f4: POIResultCard's double tap and LocationPin's share one gate, so a result's card and its marker open alike: a second press within 300 ms of a touch tap, or a counted double click within 2 s, on the same target, with a quick third tap ignored. POIResultCard behaves as in 0.11.0.
- Updated dependencies [08207f4]
- Updated dependencies [8ceb3bb]
- Updated dependencies [08207f4]
  - @kozmos-ds/tokens@0.8.0
  - @kozmos-ds/product-contracts@0.9.1

## 0.11.0

### Minor Changes

- da7c7a7: `Notice` takes `iconAlign` (GAP-118): `start`, the default, keeps the icon on the first line of a summary that wraps; `center` centres it on a one-line summary that holds a control, such as "Not finding it? [Search with AI]". `icon={null}` or `icon={false}` now draws no icon and leaves no empty column: the summary, the detail and the action start at the notice's edge, where an 8px gap and a 24px indent were left before.
- da7c7a7: The map shell's panel and the scroll regions inside it.
  - **16 below the content's end** (GAP-085): AdaptiveMapShell's panel leaves 16px below its content, as it does above it, so a short result list ends 16px above the panel's edge, beside the map and in a sheet, where it sits above the device's safe area. It publishes `--kozmos-panel-inset-bottom`. The details card, the route preview and the category browser end with padding of their own and give it back, so they end where they did; a part that fills the panel (the assistant) gets none.
  - **No lasting scrollbar on a phone** (decision 75, GAP-138): in a sheet, the panel's content, ManoeuvreCard's open itinerary and FloorSelector's level list draw no scrollbar at rest, as touch platforms don't. They still scroll by touch, wheel and keys.
  - **Kozmos's thin scrollbar beside the map and alone** (GAP-139): the same regions draw a thin thumb in `--semantics-scrollbar-thumb` on a transparent track, kept off a rounded panel's corners in Chromium and Safari.

  **What you'll see:** a fitted panel is 16px taller under a short list. If your panel content pads its own bottom to stand in for this space, remove that padding, or the space doubles (Kozmos's own examples did, and no longer do). A desktop panel's scrollbar is thin and grey instead of the browser's own. A phone layout drawn by a desktop browser shows no scrollbar in the sheet, the direction card or the level list.

- da7c7a7: `POIResultList`, `POIResultGroup` and `POIResultCard` take `onOpen(poiId)` (decision 72, GAP-143). A double tap or double click on a result, selected or not, a group's member included, opens its details: `onOpen` is called once, and the second tap is not passed on as a second `onSelect`, so the first tap's selection stands. A second press counts when the same result took the first and the browser counts it as one (`detail` 2, which follows the OS's double-click setting), or, for a touch browser that reports each tap as 1, within 300 ms; a double click whose first press landed on another result (a group's "Show more" that moved the list), or whose first press on this result is more than 2 s old, selects. A quick tap after an open does nothing, as on SwiftUI and Compose. A keyboard press always selects; the action row's details action is the keyboard's way in. Without `onOpen`, every press selects, as before. It is reported as `poi_result_opened`.

### Patch Changes

- da7c7a7: AICompanionPanel's banner has 12px of space and a divider under it, as its header does (GAP-063), so the thread no longer scrolls up flush against a pinned notice.
- da7c7a7: AICompanionPanel's close button is the details card's close (decision 73, GAP-145): an outline, neutral `IconButton`, 44px square with a 20px X, as POIDetailPanel draws it. It was a 36px bordered pill with a 44px target drawn round it, so the assistant's header is 8px taller.
- da7c7a7: CategoryTile gives a name in Han, kana or Hangul a third line (decision 78, GAP-010), so a long word such as カスタマーサービス shows whole rather than cut at two lines; other scripts keep two. SwiftUI and Compose do the same.
- da7c7a7: Combobox's overlay popup and MultiSelect's popup are drawn in the theme's portal under the field, so a panel, a sheet or a card that clips its overflow no longer cuts the list off. Focus stays in the field, which keeps its keyboard, Escape (IME and host vetoes included) and outside-press handling, and the popup is as wide as the field. In its portal it is fixed to the window, so it is as tall as the room the window leaves, 16rem at most: on a phone on its side it no longer runs out of view. MultiSelect's list is a layer, as Combobox's is, so a press on it works inside a modal Dialog or Drawer, and Escape on the field's own buttons closes the list before the dialog. The listbox itself is now the scroll region, in both layouts, rather than an unnamed wrapper around it (GAP-137), so axe's scrollable-region-focusable no longer fails on an open list that overflows. The scrollbar follows the presentation: none at rest in a map shell's sheet, Kozmos's thin one elsewhere. `@radix-ui/react-popper` and `@radix-ui/react-portal`, already installed with Popover and Select, become direct dependencies.
- da7c7a7: LanguageSwitcher's menu opens straight above its trigger, from its start edge, over a side panel and anything else, as the Web SDK's does (decision 77, GAP-122). It kept to the map's popup region, which with a side panel open put it beside the panel, half way up the map. A long list stays above and scrolls in the room there rather than flipping below.
- da7c7a7: ManoeuvreCard's drag indicator sits 4px above the card's bottom edge and 12px under its content, so the closed card ends 21px under its instruction where it ended 60px under it: about 50px of empty space sat around the grip (decision 74, GAP-140). Its 44px target reaches up from the card's edge, over that space and the instruction's foot, invisibly; a press there opens the card, as the instruction does. Open, the itinerary stops 44px above the card's edge, outside what scrolls, so the target covers no row at any scroll position and the open card is 16px shorter than before. On the theme fill the grip is the guidance foreground at 62%, quieter than the instruction and still 3.09:1 on `#135BEC`, and so is the itinerary's thin scrollbar thumb, where the neutral thumb read about 1.4:1; the background card's grey bar is unchanged.
- da7c7a7: A result's button sets `touch-action: manipulation` (GAP-144), so a double tap on a result on a mobile browser never zooms the page instead of opening its details. Pinch zoom still works. The rule is owned, so it holds in a host without `@scope`.
- Updated dependencies [da7c7a7]
  - @kozmos-ds/tokens@0.7.0

## 0.10.0

### Minor Changes

- aabf75c: `ClientAppBanner`, Express's Client App Banner (GAP-127), for `AdaptiveMapShell`'s `topBar`. It draws the five fields a customer sets in Pointr Cloud and one action, and it can be dismissed. SwiftUI's `KozmosClientAppBanner` and Compose's `KozmosClientAppBanner` draw the same.
  - **Fields.** `promotionText` is the line above the name, `appName` the app's name, and `description` what the app is for, drawn on two lines at most but read in full. `appIconSrc` is the app's icon. `actionLabel` and `onAction` are the button. Every word is the customer's; nothing is invented when a field is left out.
  - **The icon** is 48 square at every text size, as on SwiftUI and Compose, with the Control corner and the subtle edge; an image of any size is cropped to the square, never stretched. Without one, or until it loads, the app's initial stands in for it, as an Avatar's fallback does, and it is gone once the icon loads, so it never shows through a transparent icon. It is decoration beside the name; `appIconAlt` names it only when it says more.
  - **Dismissing.** `onDismiss` adds a dismiss button named by `dismissLabel` ("Dismiss"), the 44 target at every text size. The banner never removes itself: the product does, decides for how long, and moves focus on, as the docs' example does. Left out, there is no dismiss button.
  - **The surface** is its own, since the top bar draws none: the solid surface, the Container corner and map chrome's floating elevation. It is 16 inside and fills the top bar's width.
  - **Narrow widths.** The words and the action share a line while the words keep 10rem beside the icon; past that, the action goes under the icon and the words and spans them both, so the words keep the width beside the icon. The layout, the icon and the targets are owned CSS in logical sides only, so they hold in a host without `@scope`, and right to left mirrors them.
  - **Accessibility.** It is a region named by the app (`aria-label` names it otherwise). It reads the promotion, the name and the description, then the action, then dismiss. The action's name is its words. Every target keeps 44, and nothing moves focus or is announced.

- 60944a9: EmptyState takes `progress`: a long wait it explains, such as a download, and how far it has got, drawn under the description and above the action with a label that names the bar and an optional value in words (`{ value: 40, label: "Downloading the assistant", valueText: "12 of 30 MB" }`, value from 0 to 100, clamped, and NaN as 0). The label is read once, as the bar's name. SwiftUI and Compose take the same, from 0 to 1 (GAP-115).
- 8186d4d: GAP-23: the stylesheet's token variables carry the tokens package's references, declared on each `ThemeProvider` root, so one override of `--primitives-colors-theme-500` in `tokens` re-brands every prominent fill: the filled Button, IconButton, FloatingActionButton, SplitButton, a filled MapControlButton, FloorSelector's selected level and CategoryField's count now follow it, as the Checkbox, Chip and Tag already did. With the ramp's other steps set, the filled Button's hover, focus and pressed and the outline, ghost and link Buttons' ink follow too. Every token computes the value it had, and `DesignConfigProvider`'s `shadow` option still reaches only its legacy `--shadow-*` aliases, not the elevation roles. `ThemeProvider`'s `tokens` also takes a set per theme, `{ light, dark }`: every provider, a nested one that forces the other theme included (DynamicIsland's island is always dark), applies the set for its own resolved theme and inherits both. A flat set still applies to both themes.

  **What you'll see:** nothing without an override. With one on the provider, the Buttons change with the ramp; set it on the provider, not a descendant, since a reference resolves where it is declared. Set the steps around 500 as well (600 and 700, 400 and 300 in the dark): the filled Button's hover, focus and pressed and the hover of a selected Chip, a default Tag, a default Badge and an on ToggleButton read them. With one flat set under a light app, a forced-dark island took the light set's 700 as its outline and link ink (2.26:1 on its black); pass `{ light, dark }`.

- eda3fe0: Itinerary can end its From and To rows in a Change button, as the Web SDK's route card has Edit beside them (GAP-104). Pass `onEditOrigin`, `onEditDestination` or both; a row whose callback is left out draws nothing new, so existing lists, ManoeuvreCard's among them, are unchanged. The button shows `changeLabel` ("Change", RouteLocationField's verb) and is named for its endpoint with that verb first: `editOriginLabel` and `editDestinationLabel`, which, left out, are `changeLabel` and the row's caption (`originLabel`, `destinationLabel`), "Change From" and "Change To" by default. Those are words the product already translates, so a translated verb never sits beside an English noun. It is a ghost button, 44 tall, on the name's first line at the row's inline end, and takes the next line when the name would keep under 80px beside it. SwiftUI and Compose take the same parameters after their released ones.

  The From and To rows' layout is now component-owned CSS, so it holds in a browser without `@scope`: a long unbroken endpoint name breaks rather than widen the page, and Change keeps its place at the row's end. With `@scope` the rows draw as before.

- 65f4d19: `LocationPin` draws its featured, accent and secondary pins as SwiftUI, Compose and Figma do (decisions 62, 66 and 68).
  - **Featured:** a featured pin is the accent, `--semantics-accent-fill` (`#FAB735` in both themes unless you set your own), whatever its variant or tint. It shows the place's logo, passed as `markerContent`, and without one a star in the accent's ink, `--semantics-accent-on-fill` (black), where the number would be. It never shows its number, and the star badge at its corner is gone. Its accessible name is `label` followed by the new `featuredLabel` prop ("Featured" by default; pass it translated), so the colour is never the only way to tell it.
  - **Accent:** the `accent` variant is brand variant 1's 500 (`#4135F1`) with a white number (6.99:1). At rest, its ring and number are the variant's 700. The variant keeps its name: it is brand variant 1, not the new accent colour.
  - **Secondary:** a filled `secondary` pin is foreground/400 under foreground/1000. It was background/200, 1.6:1 against the page.

  **What you'll see:**
  - A featured pin is amber with its logo, or a black star, where it was its variant's colour (blue for `primary`) with its number and a star badge.
  - A filled accent pin is violet with a white number, where it was the theme blue with black in the dark. A quiet accent pin's ring is violet.
  - A selected secondary pin is dark grey with a white number in light, and warm grey with a black number in dark.
  - Screen readers hear "…, Featured" on a featured pin. If your `label` already says it, drop it from the label.
  - To brand Featured, set your accent on `ThemeProvider`: `--primitives-colors-accent-500` and, for a dark accent, `--semantics-accent-on-fill`.

- 112fc78: Add optional `POIResultPresentation.summaryLanguage`, the BCP 47 tag for the language a result's summary is written in, when it differs from the interface language (GAP-125). The model writes the summary in the query's language, so a visitor who asks in Spanish on an English device gets a Spanish summary among English labels. POIResultCard sets it as the summary's `lang`, as it does `nameLanguage` on the name, in a card on its own, in POIResultList and in POIResultGroup, so a screen reader says the summary in its own language's voice (WCAG 3.1.2). With no tag the summary has no `lang` attribute, as before. Existing calls need no change.

  The card's name and summary now take their direction from their own words (`dir="auto"`), tagged or not: an Arabic or Hebrew summary in an English card runs right to left, with its full stop and a clamped summary's ellipsis at its end, and a Latin brand name in an Arabic card runs left to right. Their lines still start at the card's start, so text in the card's own direction draws as before.

  The SwiftUI and Compose contracts gain the same field, and their result cards give VoiceOver and TalkBack both languages. **Native migration:** the SwiftUI and Compose `KozmosPOIResultCard` now draw `result.summary`, muted and two lines at most, after the location, which they did not before: a native card for a result that already passes `summary` is taller, so review native screenshot baselines and any layout that assumes a fixed row height, or leave `summary` unset to keep the old card. On Compose the row gives TalkBack its words as semantics text, never as a content description, and the texts drawn inside it are no longer read a second time: a product UI test that found a row with `onNodeWithContentDescription(...)` now finds it with `onNodeWithText(...)`, `substring = true` for one phrase.

- f333b61: RouteSummary's navigation layout takes `actions` after its progress, for Previous and Next in static wayfinding, and draws them in equal columns in reading order, where a Kozmos Button wraps its label, keeps its 44px and reads `aria-disabled="true"` as unavailable. It can also draw the route preview: `onEndRoute` is optional in the navigation layout, End is drawn only when it is passed, and `locationText` adds the place's line under the destination. Every existing `<RouteSummary>` still compiles and draws as before; only code that reads the End handler from the props types needs one change:

  **Types:** `onEndRoute` is now optional on `RouteSummaryNavigationProps`, and so on the `RouteSummaryProps` union; it stays required on `RouteSummaryEstimateProps`. Code that calls it through those types, such as a wrapper's `props.onEndRoute()` or a `RouteSummaryNavigationProps["onEndRoute"]` handler, no longer type-checks (TS2722, "possibly 'undefined'"). Call it as `props.onEndRoute?.()`, or narrow to `RouteSummaryEstimateProps` where End is always there.

- 8186d4d: Decision 59: prominent filled parts draw the theme fill, theme 500 (the client's base colour), with the theme foreground, white, on it, in both themes. The filled primary Button, IconButton, FloatingActionButton and SplitButton (and every call to action drawn as a default Button) follow the token. A checked Checkbox, a checked Switch (its thumb white on the track), Radio's dot, a selected Chip, the default Tag and Badge, the brand Counter, FloorSelector's result-count badge, a filled primary LocationPin and its number, SaveLocationCard's saved disc, the Stepper's completed step, an on ToggleButton, ManoeuvreCard's `theme` appearance, the UserMessage bubble and POIResultCard's selected number tab move from theme 600 (black on it in the dark) to the new `theme-fill` role. Text, icons, borders and focus rings in the theme's colour stay theme 600: Radio's ring, the current step's ring, Slider, Progress, RouteProgressRail, the Menu, Select and Listbox highlight. On a list's selected level, itself the theme fill, FloorSelector's result count inverts: the theme foreground with its number in the fill, so it keeps an edge. CategoryField's default accent (its icon) moves from 500 to 600, and the MapSheet grip's focus ring from 500 to 600. Rating's chosen thumb is the theme's tint ringed in 600, as the other platforms draw it, instead of a 600 fill. No props change.

  **What you'll see:** primary buttons are brighter (`#135BEC` where they were `#0D44C2`), and in the dark theme they change from light blue with black text to `#135BEC` with white text. Checked checkboxes and switches, selected chips, default tags, badges and counters, filled pins and the visitor's message bubble are `#135BEC` with white on them in both themes; in the dark they were a lighter blue (`#5887F3`) with black on it.

  States on the fill (Olcay, 2026-10-07): the filled Button is its pressed token (`#0D44C2`) while the pointer holds it and its focus token (`#1051E8`) when focused from the keyboard, inside its focus ring; so are IconButton's default, FloatingActionButton, both halves of SplitButton (Firefox never applies `:active` to the menu half, because the menu opens on the press) and a filled MapControlButton. A press shows at once rather than fading in, and an unavailable filled Button (`aria-disabled`, as RouteSummary's Previous and Next) keeps its rest colour under the pointer and a press. Every filled emotion, and `destructive`, reads its own pressed and focus tokens. A hovered selected Chip, default Tag or default Badge is the hover token (`#1051E8`), opaque, where it was the fill at 90% (the Tag's at 80%), which let the page through; an on ToggleButton, which showed no hover, now does too. The default Badge's counter inverts: white with its number in the theme fill, in both themes; the destructive Badge's is unchanged. An on ToggleButton, a selected Chip's remove button and the default Tag's remove button draw Button's offset focus ring (the Tag's drew none), and the remove buttons hover in the theme foreground at 20% on the fill (a selected destructive chip's in its own foreground). Right to left, a checked Switch's thumb slides to the inline end instead of out of the track, and SplitButton's halves meet square on the right sides. No props change.

  **What you'll see:** a pressed primary button darkens to `#0D44C2`, and a keyboard-focused one is `#1051E8` inside its ring. A default Badge's counter is white with a blue number. Right-to-left switches stay in their track.

### Patch Changes

- 1d7ded1: AICompanionPanel's header joins the map shell panel's top inset. In a sheet with a grab handle its title and close button sat 8 lower than a panel header's search field; the header now tops its own 12 up to what the shell leaves rather than adding to it, so it sits where the search field does, and at 16 in a gripless sheet or side panel (GAP-121). Outside a shell it keeps its 12.
- 46612ad: AdaptiveMapShell never clips the map credits into a scroll region (GAP-135, decision 58: the logo first, then the corners, and the credits never clip). When an opened top-bar card and the sheet leave the attribution less room than its full height, MapAttribution's Pointr logo gives way first and the credits keep their full height, so nothing is cut off and no scroll area that a keyboard can't reach is left behind. On a phone where the two bottom corners lift the attribution above them, that room counts the lift; credits that would still reach the card send the corners away, hidden and inert as when they don't fit, and return to the bottom row. The logo comes back once it fits again: MapAttribution keeps a brand that has given way laid out, unseen and out of reach, so the shell measures it whatever is drawn. The panel's sizing is unchanged: it still reserves the attribution's full height, so the logo giving way never moves the sheet.
- a72c7cc: Right to left follows the reading direction, wherever the stylesheet goes.
  - **Arrows and sides.** Right to left, Pagination's Previous and Next, the breadcrumb's separator, a submenu's arrow, a closed tree item's arrow and RoutePreviewPanel's Back now point to the start or the end edge rather than staying left or right, as SwiftUI's `.forward` and `.backward` symbols and Compose's AutoMirrored icons do. Their spacing (Pagination's link padding, Menu's inset, indicator and shortcut, Tree's text, actions and depth indent) follows the reading direction too, so nested tree rows indent from the start edge. Left-to-right layouts are unchanged.
  - **Without `:dir()`.** The package's right-to-left rules, these and the ones it already had (POIMediaGallery's arrows, the gradient Progress track and its flow, the map overlay's and MapInfo's corners), read the nearest `dir` attribute through a `--kozmos-rtl` custom property instead of `:dir(rtl)`. Chrome and Edge match `:dir()` only from 120, below the package's declared 118, and a build that lowers CSS for those browsers (Vite 8's lightningcss) rewrites `:dir(rtl)` into `:lang()` guesses, which mirrored nothing on an English right-to-left page and everything on an Arabic left-to-right one. The only rules the stylesheet adds to elements it does not own set `--kozmos-rtl` on `[dir]` elements.

- 2f12ee8: Decision 68: POIResultCard's Featured tab and a featured card's edge draw the accent, `--semantics-accent-fill` under `--semantics-accent-on-fill`, as a featured `LocationPin` does. They were the alert fill pair.

  **What you'll see:** Featured tabs and edges are `#FAB735` in both themes. They were `#F9A707` in light and `#FBC459` in dark. To brand Featured, set your accent on `ThemeProvider`: `--primitives-colors-accent-500` and, for a dark accent, `--semantics-accent-on-fill`.

- 3dae9d5: The opt-in host reset, `@kozmos-ds/react/reset.css`, sets the page's font. It was Tailwind's preflight copied as written, with eight `theme('…')` calls that only Tailwind resolves, so browsers dropped those declarations and a page with the reset kept the browser's serif. Each now takes the default it names: the system sans stack on `html`, the system monospace stack for code, `currentColor` borders and `#9ca3af` placeholders.
- 3dae9d5: `NavigationItem`'s `asChild` works. It threw on every render ("React.Children.only expected to receive a single React element child"), so a router's link could not be the item. Now the one child, such as a router's link component, becomes the item: it takes the item's classes, `aria-current` and handlers, its own handler runs first, and the icon, the label (the child's own text) and the badge or trailing content are drawn inside it.
- 1d7ded1: A navigation RouteSummary passed to AdaptiveMapShell's `panelHeader` is now hosted there, as it is in the panel's content: no card, padding, radius or shadow of its own, on the panel's one surface (decision 43). It drew its standalone card in the header. An explicit `presentation` still wins, and SwiftUI and Compose already hosted it in either slot.
- c48e982: POIDetailPanel's summary tones show. A toned summary item (success, warning, danger, brand) set its colour on the item, but the value's own foreground won, and its mark inherited that, so every tone drew as plain foreground. The value and its mark now take the tone's text colour, as SwiftUI and Compose draw them; the detail line keeps its muted colour.
- 56ecafc: MapAttribution's Pointr logo ships as a shorter data URL: the artwork's own bytes, with only the characters a URL can't carry raw percent-encoded (spaces, `=`, `/`, `:` and `,` stay as they are). It decodes to the official artwork exactly, draws pixel for pixel as before in Chromium, Firefox and WebKit, and costs the bundle 0.2 KB less gzipped.
- a72c7cc: Progress fills from the inline start: right to left it now fills from the right, as SwiftUI's and Compose's bars do. Its indicator is as wide as the value instead of a full-width bar translated left. The native bars draw React's colours: SwiftUI theme 600 through `.tint` (it drew theme 500 through the deprecated `LinearProgressViewStyle(tint:)`), and Compose theme 600 on background 200 (theme 500 on background 300 read 2.56:1 against its track, 1.58:1 dark).
- a4cafcc: Decision 61: the secondary Button draws the neutral emotion's Primary Buttons tokens in every state, with their ink, as SwiftUI and Compose do. The same goes for IconButton, FloatingActionButton and SplitButton, which render it. It was `bg-secondary text-secondary-foreground` (background/200 under foreground/0), with no hover, focus or pressed colour.

  A press shows at once, and an `aria-disabled` secondary keeps its rest colour. The rules are owned, so they hold in a host without `@scope`. An explicit `emotion` still wins.

  **What you'll see:**
  - **In dark:** the secondary fill is `#464A53` (was `#2E3138`). Hovered and focused it is `#2E3138`, and pressed `#17191C`, under white.
  - **In light:** it stays `#C7CAD1` under black, now `#ABAFBA` hovered and focused, and `#9095A2` pressed.

- d35e14c: A disabled `SegmentedControl` is dimmed once. The group draws itself at 50%, and its segments no longer halve themselves again, so they are at 50%, not 25%. This is how SwiftUI and Compose draw a disabled control. A segment disabled on its own, in an enabled control, still dims itself.
- 01f231d: AICompanionPanel fills a map shell's side panel. Beside the map the shell's panel hugs its content, so the assistant grew with the conversation and its title, close button and input scrolled away with the thread. It now takes the panel's whole height, as it does in the phone sheet, and only the thread scrolls (GAP-124). Other side-panel content still hugs.
- 3dae9d5: `Toast` draws on the background, background/0 under the foreground ink, as SwiftUI and Compose do. It had a border and a shadow but no fill, so whatever was behind it showed through.
- Updated dependencies [2f12ee8]
- Updated dependencies [7471bf0]
- Updated dependencies [8186d4d]
- Updated dependencies [112fc78]
- Updated dependencies [8186d4d]
- Updated dependencies [7471bf0]
- Updated dependencies [2f12ee8]
  - @kozmos-ds/tokens@0.6.0
  - @kozmos-ds/product-contracts@0.9.0

## 0.9.0

### Minor Changes

- fc16560: Add a reusable decorative ProgressTrack and compact UserLocationMarker. RouteProgressRail can now show a host-selected active leg in theme colour or a theme-to-success gradient, fixed transition landmarks and a separate position dot. Invalid or unavailable route positions do not claim zero progress. Existing step-disc consumers retain their presentation until they supply activeLeg.

  Explicit static mode colours only the selected section without a position dot; live mode grows its fill and gradient from journey start to the supplied position, including across transitions. Opt-in directional dash flow is independent of progress, stops at the next transition, honours reduced motion and background lifecycle, and can be disabled by the host without changing position.

  Web respects both OS and application reduced-motion settings, and uses system colours for visible filled distance in forced-colour mode.

- fc16560: Add host-confirmed ArrivalPanel with optional actual journey metrics, localized labels, destination media and a full-width Done action. Extend navigation RouteSummary with hosted presentation, optional estimates and destination media, preserving its estimate layout. Left unset, its presentation is hosted in AdaptiveMapShell's panel (decision 43) and stays standalone anywhere else; pass `presentation="standalone"` to keep its card in the shell. Hosts continue to own routing, arrival confirmation, announcements and dismissal.
- fc16560: Share the semantic DirectionKind vocabulary across platforms while retaining DirectionType as a source-compatible alias. Add walking, enter, exit and directional ramps. Draw directions with Pointr's own wayfinding artwork from the Pointr Maps - Express design, generated from one source for React, SwiftUI and Compose as solid shapes in the current colour: distinct lift, escalator, stairs and ramp glyphs up and down replace the generic arrows, and turns, turning back, the destination, walking, entrance and exit take Express's HardLeft, HardRight, TurnBack, Arriving, FollowTheLine, Entrance and Exit. Straight on, level changes and transitions keep their arrows. The rest of the Express set (no-direction variants, entrance/exit, custom transition, security, shuttle) is exported by name. Existing lift-up/lift-down spellings remain unchanged; update exhaustive switches for the new cases. Native source consumers should rebuild: type aliases preserve source calls, not binary enum identity. Unknown engine directions must be handled by the adapter rather than guessed as a turn.
- fc16560: Correct navigation foundations: join optional direction metrics without stray separators, scope route warning descriptions to each rendered instance, disable stale route options outside ready state, use the proper two-way swap symbol, and provide independent localized route field and action labels. **Analytics:** the wayfinding swap event (`wayfinding_route_swapped`) no longer carries the raw origin and destination strings; a product that needs location analytics must make its own explicit privacy decision. Native source mirrors metric, readiness and labeling corrections and normalizes non-finite progress safely; native source delivery is separate from npm publication.
- fc16560: Add optional per-step distance and duration labels to Itinerary, with matching SwiftUI and Compose source APIs. Missing values remain absent; metrics retain instruction language and current-step semantics. Kotlin copy/destructuring compatibility is preserved. These labels are step estimates, not actual journey totals.
- fc16560: Add an explicit host-filtered RouteLocationField mode for SDK-ranked, synonym and translated search results while preserving local filtering by default. Prevent arrival and routing actions from submitting host forms, and allow long arrival/summary action labels to wrap at narrow widths and enlarged text sizes. The controlled journey restores focus after resolving or clearing either endpoint. Native location fields support the same opt-in filtering mode; existing Compose Combobox overloads remain source compatible.
- fc16560: **Analytics: one press, one event.** Where a component reports a press with its
  own event, the Core Button inside it no longer also sends the generic
  `Button:button_clicked`. Affected presses: SearchBar's clear (`search_cleared`),
  POIResultCard's actions (`poi_result_action`), WayfindingCard's close and swap,
  RoutingInputGroup's add, remove and swap, FeedbackCard's submit, SaveLocationCard's
  save and route, SplitButton's main action, FloorSelector's levels and stepper
  (`floor_selected`), FileUpload's remove and Dialog's close (`dialog_closed`).
  Presses no component reports (a plain Button, SaveLocationCard's note edit,
  SplitButton's menu, the collapsible floor tile) still send `button_clicked`.
  Dashboards that counted `button_clicked` for those presses should count the
  component's own event instead. No props change.
- fc16560: POIDetailPanel's labelled actions are text-only, apart from Go/Directions, which
  keeps the canonical outlined navigation pointer. **What you'll see:** Share,
  Order and the supplementary actions (Book, Call and the rest) lose their icons;
  Go keeps its arrow. Icon-only header controls (close, favourite, save) and
  loading feedback are unchanged. No props change.
- fc16560: Add RouteLocationField for controlled origin/destination search with stable resolved identity, secondary place context, explicit clearing and a separate map-selection action. Loading, empty and error states do not offer stale suggestions. SwiftUI and Compose counterparts are provided from the repository; native Combobox fields retain their accessible labels and SwiftUI selection no longer writes its binding twice.

  Combobox disclosure/clear controls have 44 px/pt web/iOS and 48 dp Android targets and localizable labels. Initial uncontrolled search drafts no longer disappear on mount; subsequent selected-identity changes still update the display. SwiftUI option accessibility includes secondary location context.

  RouteLocationField omits location IDs from automatic selection analytics. Generic web Combobox retains its legacy value event by default and gains an explicit includeValueInAnalytics opt-out.

- fc16560: Add explicit Change and Cancel callbacks for host-controlled location editing. RouteLocationField uses text actions to distinguish clearing a search or changing a place from closing its containing panel; the map action uses a map-pin icon. Hosts without onEdit retain the original clearing callback. The React preview includes cancellable drafts and focus restoration; native parity remains pending design review.

  Move map selection into the dropdown and offer an opt-in host-resolved current position independently of search results. Combobox supports keyboard-accessible popup commands separate from its selectable values; these never write a command label into the query. Current-position validation and lifecycle remain host-owned.

- fc16560: Add optional route transition waypoints and a static completed-track treatment to RouteProgressRail. Markers follow logical reading direction, avoid visual collisions and retain all valid localized descriptions for assistive technology. Invalid positions and ambiguous waypoint IDs are omitted; the host owns route identity and progress basis. Existing rails keep their plain track unless showCompletedTrack is enabled. Matching SwiftUI and Compose source APIs are included separately from native registry delivery.
- fc16560: Add RouteSetupPanel in React, SwiftUI and Compose for hosted setup and map-point confirmation content. Continue requires explicit host readiness and is disabled during calculation; cancellation remains available. Document resolved point identity, request cancellation, map/list alternatives, recovery and sheet/focus ownership.
- fc16560: Compose POI result actions, category clear/count, assistant close/send and wayfinding
  inputs from Core Button, IconButton, Counter and Input. Preserve domain callbacks
  and explicit form behavior while using shared focus, disabled and theme treatments.
  Core Button's generic `button_clicked` is not sent for a press the component already reports with its own event (see the analytics changeset). Custom selection,
  voice/input and native counterparts remain tracked migration work.
  The category group names its count once; its visual Counter is decorative rather
  than carrying an unsupported accessible label on a generic span.

  Allow translated POI action labels to wrap within their card at enlarged text
  sizes. Keep a Combobox's keyboard-highlighted choice by identity across host
  rerenders, and respect composition/caller-handled Escape when dismissing its popup.

  Native source mirrors also reuse Core for Swift saved-location Save/Remove and
  Guide actions and legacy route End, and Compose saved-location Remove. Preserve
  domain callbacks and telemetry while inheriting the Core target sizes and styles.
  Compose Guide now uses Core success styling and the canonical navigation pointer.
  Native neutral note-edit icon actions remain tracked work, not completed migration.

- fc16560: Make ManoeuvreCard theme-filled by default with contrast-paired text and itinerary content. A caller that already sets `surface` keeps that surface (the background appearance), so existing `surface="glass"` cards stay glass; `appearance="background"` asks for the neutral solid/glass surfaces explicitly, and `appearance="theme"` stays opaque whatever the surface; enlarge the disclosure target while retaining focus and language behavior. SwiftUI and Compose expose equivalent appearance choices in their source distributions.
- fc16560: Allow explicit unknown route progress and localized accessible value text. Use logical RTL timeline placement without mirroring turn symbols, and keep rail geometry bounded in narrow containers. Numeric non-finite inputs retain their defensive zero fallback; progress never confirms arrival.

### Patch Changes

- fc16560: Register open Combobox suggestions with Core overlays' dismissable-layer stack.
  Escape closes suggestions first, returns focus to the field, and leaves enclosing
  Dialog, Popover or assistant surfaces open until a subsequent Escape. Host-prevented
  and IME-composing Escape events retain the popup and parent without cancelling the
  browser's IME behavior. Inline popups follow the same contract; an open popup with
  nothing to show is not drawn and takes no layer, so it never swallows a parent's Escape.

  The already-used Radix dismissable-layer 1.1.11 is now a direct dependency; no
  dependency versions are upgraded. Native platform behavior is unchanged.

- fc16560: Refine Dialog typography and spacing and compose its dismiss control from Core IconButton. Add an opt-in `DialogFooter layout="stacked"` for full-width, wrapping actions in DOM order; existing responsive footer ordering remains the default. Navigation recovery examples distinguish the recommended action from returning to the map and restore focus to the actual action destination.
- 7097e1a: UserLocationMarker draws as SwiftUI and Compose do: the heading cone is native's 64-unit wedge, fading out 32 from the dot; the dot casts no shadow; the full marker's ring is white in both themes (the compact dot's stays the surface's colour); and the dot, halo, pulse and cone use the marker's own fixed blue, `Semantics.Map marker.dot`, so the dot reads against its ring in dark mode too.
- fc16560: Allow localized itinerary endpoint captions and long place names to wrap without overflowing. Native endpoints adapt to large type; iOS no longer truncates place names after two lines.
- fc16560: Give routing swap, add, remove and close actions actual 44px targets rather than 32–40px bounds. Reserve enough input space for the enlarged swap control. Native equivalents use 44pt on iOS and 48dp on Android; iOS WayfindingCard also accepts a localized closeLabel.
- fc16560: Prevent ambiguous navigation snapshots from choosing a route or current step silently. RoutePreviewPanel requires unique non-empty IDs and exactly one selected available option before continuation; Itinerary omits current emphasis when several steps are marked current. The host remains responsible for validating and correcting its snapshot. Matching SwiftUI and Compose protections are included.
- 33c1c8d: **MapAttribution links no credit that carries credentials, whitespace or control characters.**
  A credit's destination now passes the same rule as MapInfoPanel's links, shared by both and
  matched on iOS and Android: an absolute HTTP(S) URL with a host, with no user name or password
  (`https://maps.example@evil.example` reads as one host and goes to another) and no whitespace or
  control characters. Such a credit used to be a live link; it now shows as plain text, as any
  other unsafe destination does. Credits with ordinary HTTP(S) links are unchanged.
- fc16560: Omit blank and duplicate Combobox popup command IDs rather than allowing ambiguous
  keyboard activation. Commands remain distinct from selectable values even when
  their string IDs match. Render matching empty-state/supporting messages once while
  retaining field descriptions and nested-overlay Escape ownership. The entry made
  active as the query changes is the first option that can be chosen, never a command,
  so Enter on text that matches nothing chooses nothing; a command runs only when the
  visitor moves to it. Enter ignores Safari's composition commit (keyCode 229).
- fc16560: Make the existing web dialog dismiss control a full touch target, allow its accessible name to be localized, reserve heading clearance and bound overflowing content to the viewport. Text resizing updates the layout immediately without animating geometry independently of the close control; entrance animations are retained. Recovery examples preserve confirmed route points and restore focus through the existing dialog instead of introducing a separate modal implementation.
- 1b483be: RouteProgressRail's route-mode waypoints draw their 1px edge on the web, as SwiftUI and Compose do. The rule that drew it had one class's weight and lost to the scoped preflight's border reset, so each waypoint was a white disc with no edge.
- fc16560: Compose SearchBar's clear action from Core IconButton. Disabled and read-only
  fields now also disable clearing, so the action cannot mutate a locked value.
  The clear label, 44px target, decorative circle, non-submit behavior and domain
  callbacks are retained. Enabled clearing also emits Core's normal Button event.

  Clearing returns focus to the input before host callbacks run and preserves
  forwarded refs. Host keyboard handlers compose with search initiation; prevented
  or IME-composing Enter events do not initiate search analytics.

- fc16560: Preserve SearchBar input styling in WebKit using component-owned CSS instead of native-control scoped utilities. Its input remains shrinkable and chrome-free, keeping the Core clear action inside narrow layouts at enlarged text sizes. The recipe uses a SearchBar-specific class so Core Search retains its independent bordered field styling. The existing callbacks and public API are unchanged; this does not introduce the separately planned Core decorated-field capability.
- fc16560: Reduce stylesheet size by sharing identical light/dark token declarations while retaining both selectors and their original specificity. Public token names, values, utility styles and component styles are unchanged. Include PostCSS helpers in the build cache inputs so compiler changes cannot restore stale stylesheets.
- Updated dependencies [7097e1a]
- Updated dependencies [fc16560]
  - @kozmos-ds/tokens@0.5.0
  - @kozmos-ds/product-contracts@0.8.0
  - @kozmos-ds/icons@0.6.0

## 0.8.1

### Patch Changes

- 55239e5: Accessibility fixes found in the 0.8.0 audit. No props change.
  - **LanguageSwitcher keeps focus while the host applies a language.** In the documented async flow the trigger was disabled while `pending`, which dropped keyboard focus to the page for the whole wait. It is now `aria-disabled` and stays focusable; opening and requesting are still refused. The pending status region stays mounted, so its text is announced. A test that expected the trigger to be `disabled` while pending should expect `aria-disabled="true"`.
  - **MapInfo beside the map ignores an Escape from the map.** It closed on any Escape and moved focus to its trigger, even while the visitor typed in the map's search. It now closes on Escape only with focus in the pane, and hands focus to the trigger only if it was there. Its dialog is named once, by the panel's visible heading (no hidden copy), and inside the dialog the panel is no longer a second landmark of the same name.
  - **FloorSelector reads each level once.** The full-name hint is visual: no longer each button's description, which read every name twice. It no longer pops up for the focus the selector moves itself as the column opens or closes; keyboard focus and hover still show it.
  - **MapAttribution's credit line is a tab stop only when it overflows**, as a group named by `label`, so a keyboard can scroll it. A line that fits is no longer an unnamed stop before its link.
  - **The default result look keeps its layout without native `@scope`.** POIResultCard's selection button and its SDK name are owned rules, so the SDK tab stays flush with the card's top and long names wrap in a browser without `@scope`. Nothing changes where `@scope` is supported.

## 0.8.0

### Minor Changes

- b734587: Add optional `POIResultPresentation.languageNotListed` and localized result-card/list/group disclosure. Only explicit `true` renders a note; missing data, authored-name language and interface language never imply staff-language availability. Existing calls stay unchanged. Native source mirrors the contract, and Swift selection copies now preserve the existing summary as well as the new language evidence.
- aa32bb7: Correct the declared Firefox minimum from 128 to 146. This is a breaking support-policy correction: the remaining scoped utility CSS requires native `@scope`, enabled by default in Firefox 146. Firefox 128 was incorrectly advertised as supported; Badge and Separator lose their styling there even though owned-CSS controls such as Button and Input still render correctly.

  Consumers must use Firefox 146 or newer, or defer adoption while their browser requirements are reviewed. There is no legacy-browser polyfill or CSS fallback in this change. Existing published packages are not modified. Other declared browser minimums are unchanged, and this prerequisite does not certify every component or a product's embedded WebView. Add a manifest regression guard and exercise built scoped utility styles with nested themes in Firefox CI.

- b94423b: Accept ordered instruction parts in DirectionStep, ManoeuvreCard and Itinerary, preserving secondary emphasis, caller-supplied word order and per-part speech language alongside legacy strings. SwiftUI and Compose equivalents retain native string calls and itinerary source-copy compatibility. Hosts still own translated wording; physical assistive-technology and product adoption require separate acceptance.
- d096d4f: Make the approved SDK result presentation the default: shared neutral selected/hover surfaces, combined numbered Featured and badge tabs, matching corner radii, wrapping names and an outlined navigation icon on Go actions. Grouped and standalone results share the treatment. `presentationStyle="legacy"` preserves the prior appearance for staged migration; numbering remains opt-in and product-supplied.

  Add themed result surface tokens. SwiftUI and Compose source implementations adopt the same default and add directly composable expandable result groups. Existing callbacks and positional native calls remain supported. Review changed card heights and accessible names; SDK sprite integration and physical accessibility acceptance are separate from this source change.

### Patch Changes

- 13347cf: Give AdaptiveMapShell's controls and registered bottom corners distinct named accessibility regions. New optional controlsLabel and bottomControlsLabel props default to "Map controls" and "Map corner controls" and accept translated names. Child controls stay independently accessible, and hidden or omitted regions do not introduce navigable empty landmarks. SwiftUI and Compose source implementations expose equivalent named containers while preserving existing native call signatures. Layout and keyboard behavior are unchanged.
- 13347cf: Keep ManoeuvreCard's accessible container name when expanded, including with custom itinerary content. The existing manoeuvreLabel now names both states, while itinerary content and the close control remain separately accessible. Matching SwiftUI and Compose source changes preserve the same behavior.
- 59ff7d4: Disable POI result-card actions when no `onAction` handler is supplied, matching iOS and Android. The actions remain visible but cannot produce analytics-only presses. Supply an `onAction` handler to make them actionable; an explicitly disabled action stays disabled.
- 393cdc4: Give AdaptiveMapShell a 16-unit gap below its fixed panel header and a 16-unit top inset in gripless sheets. Hosted surfaceless POI, browse and route components consume that supplied inset instead of doubling it. Content-fitted sheets include their border and do not retain empty height after the grip appears. SwiftUI and Compose source follow the same spacing contract.

  Remove product-owned 16-unit spacer workarounds directly below panelHeader, and redundant top padding on outer content wrappers in gripless sheets or side panels. For example, a navigation panel wrapper using `p-4` becomes `px-4 pb-4`: the shell supplies its top 16. Bordered cards retain padding inside their own border; do not remove that padding. Publication, Figma regeneration and consuming-app adoption are separate steps.

- 13347cf: Give POIResultCard actions a 44px-equivalent minimum target instead of a fixed 40px height, allowing growth with larger text. SwiftUI and Compose source implementations and the Figma importer now use the same minimum painted height; SwiftUI includes padding in the tappable label and Android retains its larger platform touch-target policy. Selected results may be taller than before; handlers and disabled behavior are unchanged.
- Updated dependencies [b734587]
- Updated dependencies [b94423b]
- Updated dependencies [d096d4f]
- Updated dependencies [0d6b764]
  - @kozmos-ds/product-contracts@0.7.0
  - @kozmos-ds/tokens@0.4.0

## 0.7.0

### Minor Changes

- ccc6580: Add MapAttribution: provider-neutral, single-line horizontally scrollable credits with safe links and independently optional branding. The host supplies approved content and owns SDK provider resolution and map placement. Matching SwiftUI and Compose components accompany the web presentation.

  Use compact text-height credit rows and 4-unit spacing across all three platforms, without map-button minimum heights.

  Bundle the official Pointr logo by default on all three platforms. Supply brand to replace it for white-label use, or showBrand=false to hide branding without hiding credits. Artwork loads locally with no network dependency.

  Encode the web artwork as a compact SVG data URL without changing the canonical image, and keep generated branding stable under repository formatting.

  Default to transparent map appearance with tokenized grey text and a thin white halo across all three platforms. The optional surface appearance retains the opaque themed treatment. Preserve underlines, a single accessible label per credit, one-line scrolling and independent branding.

- ccc6580: Add a controlled, web-only LanguageSwitcher for AdaptiveMapShell's bottom-start slot. Show native language names, retain the committed locale during pending/failed changes, expose localized status and retry, and bound the selection menu to the registered shell region. Empty and already-selected single-language lists remain visible but disabled. Native apps deliberately keep device/app-language behavior without a language button.

  Mirror Select item padding and selection indicators correctly in right-to-left interfaces.

- ccc6580: Add MapInfoPanel and MapInfo for host-supplied venue information, FAQs, credits,
  support/legal links and labelled versions. Reserve a logical-end pane on wide
  maps and use a full-screen modal on compact hosts, preserving map/browse state.
  SwiftUI and Compose counterparts ship in the repository alongside the React API.
- ccc6580: Add a measured attribution slot to AdaptiveMapShell, matching SwiftUI and Compose.
  Credits stay centered across the full map, independent of side panels, or above bottom sheets.
  Equal reservations for the larger corner keep unequal controls from shifting attribution.
  Tall side panels leave the footer band clear.
  Controls retain equal side/bottom insets; only attribution moves above oversized corners
  when their middle gap is too narrow. Credits use one horizontally scrollable, scalable
  line (10px default on web); large sheets preserve attribution room.
  Transparent attribution aligns the credit line itself with the 16-unit bottom inset,
  without adding inner padding beneath it.
  Web layout snapshots identify attribution occlusions and include their bottom camera
  inset independently of optional control padding. Omitting the slot preserves existing layout.
- ccc6580: Refine the collapsible level switcher with floor-availability arrows and full-name hints. The whole tile opens the level list; arrows are non-interactive indicators. Preserve the 48px tile and close the list with one Escape even when a hint is open.

  Make per-floor result counts opt-in with `showResultCounts` (default `false`). Hosts upgrading from 0.6.0 must explicitly enable it to retain badges in the expanded, vertical or horizontal lists. Hidden badges are also omitted from accessible names. The collapsed tile and compact stepper never display counts.

  Add logical `top-start`, `top-end`, `bottom-start` and `bottom-end` MapOverlay positions that mirror in RTL while respecting physical collision insets. Existing web left/right positions remain physical. Corresponding SwiftUI and Compose source changes are included in the repository; native packages are not published to npm. Native left/right overlay positions now correctly stay physical in RTL—use start/end for mirroring.

  Correct compact-stepper separators in RTL. Native selectors preserve missing selected IDs instead of substituting the first floor or emitting fabricated selections; stepping stays disabled until the host selects a supplied floor. The Android source API retains existing positional count-formatter calls without implicitly enabling counts.

  Add independently measured logical `controlsBottomStart` and `controlsBottomEnd` slots to AdaptiveMapShell across React, SwiftUI and Compose. Opposite corners share a row when they fit and stack without shrinking controls when they do not. They clear the shell's panel and top controls, mirror in RTL, retain mounted state during resize, and become unavailable when the remaining vertical band cannot fit them. `bottomControlsPadCamera` is opt-in (false by default); React reports the region as a conservative controls occlusion regardless. The legacy controls slot remains supported.

  Native shells now respect a bounded host shorter than 448pt/dp. Give native shells a bounded parent; the shell no longer forces that old minimum. Compose now reports measured panel/top-bar/safe-area camera padding rather than echoing caller insets alone. These changes are source-only for native consumers and are not native registry releases.

  Bound expanded floor lists to the registered map-shell region, scroll long lists without shrinking targets, reveal the selected floor after measurement, and dismiss the popup when its region disappears. Preserve standalone viewport behavior and existing small-list geometry.

  Keep full-name tooltips inside the floor dialog's accessible ownership but outside its scrolling viewport, preserving keyboard descriptions and preventing clipped hints.

### Patch Changes

- ccc6580: Fit wide AdaptiveMapShell panels to short content and bound long content above
  the bottom control row. Keep bottom-start/end controls at the outer map edges
  in LTR and RTL, rather than pushing them beside the panel. Bound corner popups
  below short panels or in the clear map beside long panels.
  Permit a shell-bound floor menu to move horizontally away from its trigger when a
  same-side panel occupies that column, instead of overlapping the panel on web or
  refusing to open on native.

  SwiftUI and Compose mirror the layout policy. The iOS QA search header now uses
  equal top and side padding on wide screens.

- Updated dependencies [ccc6580]
- Updated dependencies [ccc6580]
  - @kozmos-ds/tokens@0.3.0
  - @kozmos-ds/product-contracts@0.6.0

## 0.6.0

### Minor Changes

- 58ca08d: `AICompanionPanel` gains an optional `open` prop. With `open` omitted, mounting the panel opens it and takes focus, as in 0.5.0; unmounting returns focus to its opener. Existing consumers that mount the panel to open it do not need to change that pattern.

  With `open` supplied, keep the panel mounted and turn it from `false` to `true` when the visitor opens it, usually from `AISearchButton`: that transition takes focus. A panel mounted with `open={true}` is already on screen and does not take focus or call `onOpenAutoFocus`. Closed, it draws nothing. Closing or unmounting returns focus to the opener unless the product has already moved focus outside the panel.

  `onOpenAutoFocus` and `onCloseAutoFocus` let the product prevent the default handoff and choose a focus target. Place the panel itself through its `className`, rather than a wrapper that would remain over the sheet after it closes.

- 7da92a8: `AIInputBar` draws a microphone that starts a spoken conversation with the assistant, which answers aloud, when the product passes `onVoiceStart`. Without it there is no microphone, so voice stays off unless the product has a voice model and turns it on: an App Clip leaves it out. The microphone sits between the field and send, 44px. The product keeps `voiceState` (`AIVoiceState`: `idle`, `connecting`, `listening`, `speaking`, `unavailable`, `error`) and ends the conversation in `onVoiceEnd`. Kozmos records and plays nothing: the voice model, its connection, the microphone permission and the audio are the product's.

  The control is named for what a press does, "Start voice conversation" or "End voice conversation", with no `aria-pressed`. A polite live region announces each change of state, and while the conversation is live the empty field shows it in place of its placeholder. `unavailable` is `aria-disabled`, so it stays focusable and a press does nothing. Offline, `disabled` shows a microphone that is not in use as unavailable, while a live one can still be ended. Every string is a prop with an English default (`voiceStartLabel`, `voiceEndLabel`, `voiceConnectingLabel`, `voiceListeningLabel`, `voiceSpeakingLabel`, `voiceEndedLabel`, `voiceUnavailableLabel`, `voiceErrorLabel`); an empty string leaves that announcement out.

- a67223c: `FloorSelector` gains `variant="collapsible"`, the SDK's level switcher for a control parked in a corner of a map (row 79, GAP-080), as iOS and Android have it. At rest it is one `MapControlButton` showing the current level's short label. Activated, it grows into a column of every level over itself in a `Popover`, in the supplied order: pass floors top-floor-first. The current level is outlined in the theme's primary and a closed level muted; the tile says `aria-expanded`. A choice, Escape or a press outside closes the column, and focus goes back to the tile, which is named by the level now shown, unless the press put focus on another control. The column's level counts sit at their bottom corner.

  It also gains `userFloor`, the level the visitor is on by the same id as `selectedFloor`, and `userFloorLabel` (default "your level"). The switcher marks that level with a dot: on the closed tile while it shows that level, and on that level in the open column. It is said with the level's name, "Level 1, your level". Only the switcher draws it; the other variants take the props and ignore them.

  Migration: exhaustive switches over React's floor-selector variant union or Android's `KozmosFloorSelectorVariant` must handle the added `collapsible`/`Collapsible` case. The existing variants remain supported.

- 00e857b: - **`MapControlsGroup` remembers heading** (decision 45). With `locationState="heading-paused"` the location control shows the SDK's rotational Off — the upright pointer in outline and "Focus / Off" in the off grey — and a screen reader hears `locationHeadingPausedDescription` after the words (default "press to turn the map with you again", for the product to translate). The next press should bring `heading` back, which is the product's to do. `"heading-paused"` is new in `@kozmos-ds/product-contracts`, released with this: react pins its siblings exactly, so the two go out together.
  - **`MapOverlay` passes presses in its room to the map** (decision 46). The room around what an overlay holds stays for the shadows, but while what it holds fits, only what it holds takes a press: a press or a drag in the room, or between the overlay's items, reaches the map beneath. While what it holds overflows, and only then, the room takes presses again, so that a wheel or a touch over what it holds scrolls the overlay in every engine (Linux WebKit scrolls a box from a wheel only if the box takes presses), and a scrollbar a platform draws there takes its drag; focus scrolls it either way. The overlay marks its stack `data-scrolls` while it overflows.

  Migration: consumers that switch exhaustively over `UserLocationState` must handle `heading-paused`. Existing values and callbacks remain available.

- 24c7530: LocationPin: a numbered pin is quiet at rest and filled when selected, so it pairs with the result card's number tab (decision 55). **The look of unselected numbered pins changes, by design; no prop changes.**
  - **At rest**, a pin with a `number` is the outlined marker on the background, with its ring and number in the pin's colour, as the SDK's map draws its unselected results. Before, every numbered pin was filled with a white number, selected or not.
  - **Selected**, it is filled as before, with the ink made for the fill on the number, and still grows.
  - **Unchanged:** a featured pin, a pin showing `markerContent` (a logo or an icon) and a pin with no number keep their fill.
  - **Off the floor**, the outlined marker's ring is now dashed, so it is never taken for a quiet pin at rest, in forced colours and for any colour vision. It still takes the number in the foreground and is never filled.
  - **Variants** keep their colours in the ring and number. `secondary`, whose own colour is a surface grey (1.6:1 on the background), takes the muted foreground as a ring and a number, off the floor too, where its ring had not shown.
  - **A tint** outlines a numbered pin at rest in the category's fill, with the number in the foreground: six of the eight fills fail 4.5:1 as text on the background.

  Measured in Chromium, Firefox and WebKit: the primary number reads 6.24:1 on the light background and 6.17:1 on the dark, and its ring at least 4.68:1 against Pointr's light map. On the dark map it reads 3.27:1 or more, except over food-and-drink rooms (2.76:1), where the filled pin is the same colour. iOS and Compose make the same change.

- 9070b0f: `ManoeuvreCard` shows the whole instruction, and the card grows with it (GAP-094). It cut the instruction at two lines, which lost ordinary words: "Take the escalator near Fountain Court up to…" lost the level, and German "Biegen Sie bei Marlow Apotheke auf der linke…" lost the turn itself, "rechts ab". This is a deliberate change of default, asked for by MAP-111 (US1-EC8): a card with a long instruction is now taller. A product that wants a limit passes the new `instructionLines`, the most lines drawn before an ellipsis (`instructionLines={2}` draws what 0.5 drew; under one line is no limit). Assistive technology hears the whole instruction either way, as it did. The itinerary keeps its own cap, `maxItineraryHeight`.

  Open, the itinerary that scrolls past the cap is a stop in the tab order (GAP-100): a group named after the itinerary it holds, by the new `itineraryLabel` ("Itinerary" until the product passes its own words, as `Itinerary`'s `label` is). It could not take focus, so a keyboard could not reach the steps past the cap (axe's `scrollable-region-focusable`, serious). It is a group, not a second landmark, and it draws the focus ring.

  Focus goes with the disclosure (review T4). Opening removed the instruction button that had focus, and focus fell to the page; closing from the grab bar left focus on the bar, hidden from assistive technology and out of the tab order. Now focus on the part that goes moves to the part in its place: from the instruction to the itinerary as the card opens, from Hide or from inside the itinerary to the instruction as it closes. Focus anywhere else is left where it is, whether a key, a pointer or the product changed `expanded`, and a pointer never puts focus on the closed, silent bar. Every existing prop and callback is unchanged.

  **Native (iOS and Android):** `KozmosManoeuvreCard` shows the whole instruction by default too, with `instructionLines` to cut it. On opening, iOS requests accessibility focus on the itinerary container and Android requests keyboard focus on Hide; closing requests focus back on the instruction when focus belonged to the removed part. Human VoiceOver and TalkBack behaviour still needs verification on a device with the product's actual itinerary; a focus request is not proof that assistive technology follows it. A ManoeuvreCard call written against 0.5.0 still compiles, on Android through an overload with 0.5.0's parameters.

- 36db8b6: The map controls take the SDK's current look (decision 40): the Tracking Indicator of Pointr's Location Tracking Buttons. Every map control wears it — `MapControlButton`, so the zoom pair, the compass, the location and step-free control and the floor tile.
  - **The surface.** A 48px square (above the 44px touch target), the Control corner (16), no border in any state, and the map controls' own elevation, three shadows, with the SDK's 32px backdrop blur. The zoom pair is one such surface, its buttons its segments. It is owned CSS now, so it holds in a host without `@scope`, and a caller's class still wins over it.
  - **The words.** Two equal lines, "Focus" over "Off" or "On", bold 16 on a 16 line. A toggle's state is its tone: off, the words and the mark are grey (foreground/400); on, the words are navy (theme/1000) and the mark the theme's blue (theme/600). "On" no longer draws a primary border or a lower shadow. A control that is not a toggle (`pressed` unset) keeps the ink. Marks are the SDK's 24px.
  - **`MapControlButton`** gains `stateDescription`, said after the state and never drawn, and `showLabel`, which draws a state alone while its name still starts the accessible name.
  - **`MapControlsGroup`**: with no position (`unavailable`, `permission-denied`) the location control reads its state alone, on one line — the SDK's "No Location". Heading reads "On", as following does; its mark tells them apart, and a screen reader hears `locationHeadingDescription` after the words (default "map turns with you", for the product to translate).
  - **`MapOverlay`**'s room is the reach of the map controls' shadow as well as the floating one's: 32px above and at the sides and 48px below, where it was 4, 8 and 12.

- e3cbdbf: `MapStatusPill`, one status on the map in five tones (decision 39). The SDK's PositionStatus, Downloading Content and Turn Back indicator are all this part, and so is the step-free route being calculated (GAP-102). The words, the tone and when it shows are the product's; place it in a `MapOverlay`, for example at the bottom centre.
  - **Tones.** `neutral` draws the words alone; `progress` turns the system's arc in the theme's blue; `success` draws a check and its words in the success colour; `danger` draws a warning triangle in the danger colour and keeps the words ink; `warning` fills the surface with the new `Emotion/alert/fill` under its `onFill`, the SDK's bright amber under black words in both themes (Turn Back), 10.56:1 light and 13.14:1 dark. The words read at 4.5:1 or more, and the marks at 3:1 or more, in both themes.
  - **The surface** is the map controls' own (decision 40), from the same owned rule: the page's surface, the Control corner, no border in either theme, the map controls' three shadows and the 32px blur, at least 48px tall, 8px above and below and 12px at the sides. The words are 13px on a 16px line in `foreground/300`; it wraps at 16rem rather than cutting them.
  - **`icon`** replaces the tone's own mark, drawn at 24px in the tone's colour; `icon={null}` draws none. The mark is never announced.
  - **Announced politely.** It is `role="status"` by default; `live` takes Alert's and Notice's `"off" | "polite" | "assertive"`. With no words it draws nothing and keeps its live region, so a product that keeps it rendered where it shows has its first words read too.
  - **`MapControlButton`'s surface rule** now dresses both parts; nothing about a map control changes.

- 31eb28d: `BottomNavigation` labels are now 11px on 14px lines, wrapping to at most two lines. It keeps its own items rather than reusing the rail's redesigned side-menu items: `compact` remains the default, with a 64px minimum item height and 6px padding; `default` uses a 72px minimum and 8px padding.

  This is a visible typography change for bottom navigation. Rail sizing and selection follow the separate side-menu change in this release; the intermediate 72px/64px rail-tile design does not ship.

- 9013c31: The rail takes the dashboard side menu's design. A `NavigationItem` with `placement="rail"` no longer draws a fixed 72px tile (64px compact): it fills the width of its rail, 96px, and grows with its label. It is padded 16px by 8px, with a 24px icon 6px above an 11px regular label on 14px lines that wraps to two lines, so an item is 76px tall, or 90px with two lines. At rest it is the muted foreground, with no fill. Selected, it is primary on the lightest theme tint (theme/0), with a 2px primary bar down its inline end (the right in LTR, the left in RTL), where it was primary on the grey muted fill. It is square, and its focus ring is drawn inside it. `density` still sizes top and side items; a rail item draws the same with `compact` as without it.

  `Sidebar`'s `rail` variant is that 96px rail: it was 80px with 8px of inline padding, and its items now fill it. Its background is the surface (`bg-surface-0`, the same colour as before), and its 1px edge is at its inline end (`border-e`) in both variants, so a right-to-left sidebar draws it on the left.

  `BottomNavigation` keeps its own items: it no longer renders `NavigationItem` rail tiles, so it does not take the rail's padding, width or selected bar. It preserves the icon-over-label layout, equal-width items and muted selected fill. Labels now use 11px text on 14px lines, as described in the separate typography change. Its items are no longer marked `data-placement="rail"`; they are `data-slot="bottom-navigation-item"`.

  This is a visible change: screenshot tests of a rail or a sidebar rail will see it, and a product that sized rail tiles itself (`className="w-24"`) no longer needs to.

- 6f9b048: `POIResultList`, `POIResultGroup` and `POIResultCard` take an optional `idPrefix`, and `getPOIResultDomId` an optional second argument, so a page can show the same place in two lists without drawing its ids twice. A card's id came from the place's id alone, and its action row's and unavailable note's from that, so a second list's `aria-controls` and `aria-describedby` resolved into the first list. With `idPrefix`, every id in the list becomes `getPOIResultDomId(poiId, idPrefix)` and its references stay inside it; a map pin names the intended card with the same call, through `LocationPin`'s `resultId`. Without it the ids are exactly what they were, and a card's own `id` still wins.

  Give each independent list a distinct, stable prefix when the same POI can appear more than once on a page. Keep that prefix consistent between server rendering and hydration, and use the matching prefix for a pin's result reference; do not change the POI's business identifier.

- 8eae92c: `POIResultList`, `POIResultGroup` and `POIResultCard` gain `numbered`, off unless the product turns it on. A numbered result shows its `result.resultIndex`, the number its pin shows on the map, in the card's tab (before its name in a group's row), for a list whose pins are numbered: quick access, where a category chosen in the browse grid lists that category's places. Kozmos draws the number it is given and never renumbers. One tab per card: Featured wins over the number, so a featured result keeps its Featured tab and no number, as its pin shows its logo; the number wins over a badge. At rest the number's tab is quiet, outlined on the card's grey edge; selected, it fills with the primary colour. The number leads the result's accessible name ("2, Burger King") and its tab is decorative; a `selectionLabel` replaces the whole name, as before.

  The badge tab is quiet, as the contract always said (GAP-054): a neutral tab with no star, on the card's grey edge. It drew the Featured star, colour and edge, so an "Alternative" read as featured. The tabs now sit inside the card's top-start corner, sharing its outer curve and edge, with only the inner corner rounded. They sit on the right in a right-to-left language, and their colours and corners are owned rules that hold without `@scope`.

  **A deliberate visual change to Featured:** the Featured tab is the SDK's bright amber under dark words, the alert fill pair (`--semantics-emotion-alert-fill` and `--semantics-emotion-alert-on-fill`), for its words and its star, and a featured card's edge takes the same amber, selected or not. It was the darker warning fill under white words, with a darker edge. The words read at 10.56:1 in the light theme and 13.14:1 in the dark.

- 15b5524: `POIResultCard` draws a walk as a band when the product sets `result.travelEstimate.band` (decision 50, GAP-088): **Nearby**, **1–2 min**, **2–5 min**, **5–10 min** or **More than 10 min**, in place of the exact minutes. Nearby is drawn in the success colour, the success emotion's Text role, which reads at 7.1:1 on the card in the light theme and 17.7:1 in the dark; the other bands keep the card's text colour. The word itself says Nearby, so the tone is never carried by colour alone. The colour is an owned rule, so it holds in a browser without `@scope`.

  The words are English until the product passes its own as `travelTimeBandLabels`, for one band or all five; `POIResultList` and `POIResultGroup` take the same prop and hand it to every result. A result with no band shows `durationLabel` as before, and `POIDetailPanel` keeps the exact minutes from the same estimate.

### Patch Changes

- 5a7f5da: `AICompanionPanel` keeps what it covers out of reach while it is open (the site's GAP-93, WCAG 2.2 2.4.11). It covers the frame and moves focus in, but Shift+Tab from the panel landed on the search's tiles beneath it, where nobody could see them. While open, a panel laid over the box it fills, `absolute inset-0` in its positioned container as its docs place it, now makes the rest of that box inert, and nothing beyond it; fixed over the whole viewport, it covers the page. It measures what it covers as it opens and again whenever it or that box changes size while it is open, so a layout that moves it from covering its frame to half of it gives the other half back, and the other way takes what it now covers, moving focus into the panel from a control it has just covered. Live regions beneath still speak, whether they are marked with `aria-live` or live by their role (`status`, `alert`, `log`, `marquee` or `timer`, or an `output`), as `MapStatusPill`, `Alert`, `Notice` and `Spinner` are; an open `Select` now leaves those role-only regions out of what it makes inert too. Popups a part inside the panel opens in the page's portal stay in reach. It gives everything back as it closes, before it hands focus back, so focus returns to the button it covered and `onCloseAutoFocus` can focus anything under it. A panel in flow, or over only part of its box, makes no background content inert. Initial focus follows the documented mount/controlled-open policy; responsive focus recovery applies only when the previously focused control becomes newly inert. A product's own `inert` on the covered box is left to it.
- 836257b: `AICompanionPanel` composes Escape with the product's own key handler. A product's `onKeyDown` replaced the panel's handler, so adding analytics or a shortcut stopped Escape from closing the panel; and an Escape a part inside had already handled, and marked with `preventDefault()`, closed the panel anyway. The product's `onKeyDown` now runs first, and Escape closes the panel after it unless the event has been default-prevented, by the product's handler or by a part inside. It still closes this panel only, and other keys never close it.
- 9e8d657: Keep focus on assistant inputs and other intentionally reachable controls when a responsive assistant panel grows to cover its frame. Move focus into the panel only when the previously focused control becomes inert.
- 641be45: `BottomNavigation`'s `density` says what it does for the bar: `compact`, the default, is an item at least 64px tall and 6px in from its edges; `default` is at least 72px tall and 8px in. It was typed as `NavigationItemProps["density"]`, whose docs describe the rail's item and say the compact tile is retired; it is now `"default" | "compact" | null`, the same values.
- dd06e4a: `POIDetailPanel`'s `sheet` presentation, hosted in `AdaptiveMapShell`'s sheet under a grip, now sits its close button as far from the panel's top as from its side: 17px and 17px, where it sat 21px and 17px (decision 51, row 82 / GAP-083).
  - The header tops its 16px up to the grip's row and no longer adds the grip's 4px clearance, wherever its buttons stay clear of the grip's target anyway. The grip is a 16px row, an undersized target, and WCAG 2.5.8 keeps a 24px circle on its centre clear of every other target.
  - Where they would not, on a narrow panel, the header keeps the clearance, 21px and 17px, as every other part at the panel's top does (decision 14). With favourite, save and close that is a panel under 340px wide, such as a 320px phone; with one toggle and close, under 240px; with close alone, under 140px.
  - The header reads the card's width from a container query. Hosted in `AdaptiveMapShell`'s panel, the details card is a size container of its own, inline size only, and fills the panel's content box; on its own, in a box that shrinks to fit, it is no container and keeps its width. The panel itself is not a container, so a product's own container queries in content it hosts, unnamed ones and `cqi` or `cqw` units among them, read the product's own containers. Fixed and absolutely positioned parts inside the card place as they did.

  In the `sheet` presentation the header's buttons now draw their keyboard focus ring inside their edge, as the actions strip draws its own. Flush against the card's top, in a side panel since the header first topped up and now under a grip, a ring drawn outside lost its top edge to the card's and the panel's scrolling boxes.

  A side panel, a single-detent sheet, a sheet with a `panelHeader`, and the `panel` and `inline` presentations keep their insets.

- ddfcc5a: Decision 48 on every glass surface: text that is muted elsewhere takes the foreground colour on glass, so it reads at 4.5:1 over any map.
  - The cards that take `surface` draw their muted text through `kozmos-muted-text`, which reads the glass surface's `--kozmos-surface-muted-foreground`. That covers `ManoeuvreCard`'s detail, `Itinerary`'s captions and origin (inside a glass manoeuvre card), `RouteSummary`'s distance, and the descriptions of `FeedbackCard` and `SaveLocationCard`. Muted over a saturated map they read 3.6:1 to 4.2:1; on glass they now read 9.7:1 or more. On a solid card they look as they did.
  - `POIMediaGallery`'s position follows wherever the gallery sits, hosted on its own too.
  - `POIDetailPanel`'s muted lines read the property directly. Its `panel` and `inline` presentations say they are a card of their own, so their text stays muted even on a glass sheet.
  - In `AdaptiveMapShell`'s panel, `POIDetailPanel`'s summary strip paints no fill of its own (decision 43): across a glass sheet it was an opaque band. On its own it keeps its fill.

- 04ed458: Every part at the top of `AdaptiveMapShell`'s panel now keeps the grip's clearance, not only the panel header and the details card (decision 14).
  - `BrowseCategoriesPanel`: as the panel's content, its first row (the search row, or the tiles when there is none) tops its 16px up to what the panel leaves above it (`max(--kozmos-panel-clearance-top, 16px − --kozmos-panel-inset-top)`) rather than adding 16px to it. Its search field sat 33px from the panel's top and 17px from its side; it now sits 21px down under a sheet's grip and 17px down in a side panel or a single-detent sheet. The tiles under a search row keep their 16px, and on its own it is unchanged.
  - `POIResultList`: under a grip it keeps the grip's 4px above its first result, which sat inside the grip's 24px target circle (WCAG 2.5.8). It adds nothing anywhere else.

  The two custom properties describe the panel's top: a part placed under a row of your own should have both set to `0px`, or its row belongs in `panelHeader`.

- b51f1be: In `AdaptiveMapShell`'s panel, sheet or side, a hosted part paints no fill of its own: the panel's surface, solid or glass, is the one surface (decision 43).
  - The panel sets `--kozmos-panel-part-fill` to `transparent` on its content and its header, in a sheet and a side panel alike.
  - `BrowseCategoriesPanel` and `RoutePreviewPanel` paint nothing there. They filled their box with the background colour wherever they were, so on a glass panel each was an opaque block from under the grip's row down; the glass now shows through them. On a solid panel they look as they did, its fill being the same colour, and their text keeps the theme's foreground. On their own they keep the background colour.
  - Their fill moves from `bg-background` to owned CSS (`kozmos-browse-categories`, `kozmos-route-preview`), which reads the property. A background class passed in `className` still outranks it.

  On a glass surface, text that is muted elsewhere takes the foreground colour, so it reads at 4.5:1 over any map; the glass itself is unchanged (decision 48).
  - `.kozmos-surface-glass` sets `--kozmos-surface-muted-foreground` to the foreground colour, and `.kozmos-surface-solid` resets it. Owned CSS reads it, falling back to the muted colour: the `kozmos-muted-text` class, and `POIDetailPanel`'s `sheet` presentation.
  - The muted text a hosted part draws straight on the panel reads it: `RoutePreviewPanel`'s "To", its count of options and its status text; the empty states of `BrowseCategoriesPanel` and `POIResultList`; and, in `POIDetailPanel`'s `sheet` presentation, the level and hours line, the prices, the summaries' notes, the section headings and the gallery's position. Muted over a saturated map, they read as low as 3.6:1; they now read 9.7:1 or more, in light and dark.
  - Muted text on a card of its own keeps its colour: a result, a route option, and a `panel` or `inline` details card.

- 1213847: `MapControlsGroup` passes the presses in the gaps between its controls to the map (decision 46). Its box took every press in the 8px between the zoom pair, the compass and the location control; now only the controls take presses, so a press or a drag in a gap reaches the map beneath, as one in a `MapOverlay`'s room does. While the overlay holding the group overflows, a press in a gap is the overlay's, whose scroll box takes its room then, so a wheel there still scrolls it in every engine. The group keeps its role, its name and its controls' tab order. Its box is the owned `kozmos-map-controls-group` rule, and no longer carries `pointer-events-auto`.
- ddfcc5a: `AdaptiveMapShell`'s panel carries `data-slot="map-shell-panel"`, a short, stable name for a check that reads the panel's markup. Axe cuts every attribute value in a node's snippet to 20 characters once its opening tag passes 300, and the website's exclusion for the known nested-landmark finding (GAP-17), which read the panel's class, stopped matching when the panel's style grew. It now reads this attribute.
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

- df63812: `MultiSelect` hands focus to its field when every choice is cleared. The clear button goes with the choices it clears, and a keyboard that pressed it lost focus to the page. The field now takes focus, with its list closed, since the visitor cleared the choice and did not ask for options; typing or an arrow key opens it, as before. Removing one chip still hands focus to the field, and a disabled or read-only field still offers nothing to clear.
- e141c57: `POIResultList` brings the selected result into view when its results arrive after the selection. A pin's tap that came before the search answered, or a batch of results without the selected place, used to mark the selection as shown with nothing to show, and the result then stayed out of sight when it arrived. Each selection is now brought in once, when its result is in `items`; a new array of the same results still moves nothing, and a result that leaves the list and comes back is brought in again. A selection made while `scrollSelectedIntoView` is off is brought in when it is turned back on.
- ddfcc5a: `RouteOptionCard`: the chosen option's 5% tint of the theme now sits on the option's own background colour (the owned `kozmos-route-option` class). It was `bg-primary/5` over nothing, so on a glass sheet the map showed through the chosen option while the others stood opaque; it now reads like them. On a solid sheet it looks as it did, the tint over the sheet's background colour being the same mix.
- 9c955d1: `RoutePreviewPanel` keeps the grip's clearance at the top of `AdaptiveMapShell`'s panel, as the category browser and the details card do (decision 14). As the panel's content, its destination row tops its 16px up to what the panel leaves above it (`max(--kozmos-panel-clearance-top, 16px − --kozmos-panel-inset-top)`) rather than adding 16px to it. Under a sheet's grip and in a side panel, "To" sat 33px from the panel's top and 17px from its side; it now sits 21px down under a grip and 17px down in a side panel, as it already did in a single-detent sheet. The options under the row keep their 16px, and on its own it is unchanged.

  Placed under a row of your own inside the panel, the preview is not at the panel's top: set both custom properties to `0px` on it, or move that row into `panelHeader`.

- d6df00f: `SegmentedControl` can hold an empty choice: `value={null}` is nothing chosen. `onValueChange` still reports a choice taken back as `undefined`, so a product that holds the choice passes `value={choice ?? null}`; the segment it took back is no longer left pressed, and Radix no longer warns about the control switching between controlled and uncontrolled. `value={undefined}`, or no `value` at all, leaves the choice to the control, exactly as in 0.5.0, so a wrapper that forwards its own optional `value` keeps working when it is used without one.
- Updated dependencies [0956f93]
- Updated dependencies [8f51ba1]
- Updated dependencies [f028338]
- Updated dependencies [6ce1001]
- Updated dependencies [b46112a]
- Updated dependencies [a957142]
- Updated dependencies [a6f288d]
  - @kozmos-ds/tokens@0.2.0
  - @kozmos-ds/product-contracts@0.5.0
  - @kozmos-ds/icons@0.5.0

## 0.5.0

### Minor Changes

- 415e486: The assistant's parts can be found, named and told apart.

  **`AICompanionPanel` is a region named by its title**, and the title is a heading: an `h2` by
  default, set with `titleLevel` (2 to 6) to fit the page's outline. It was a `p`. The panel moves
  focus into itself when it mounts and hands it back when it closes; `onOpenAutoFocus` and
  `onCloseAutoFocus` let a product send focus elsewhere, or keep it where it is with
  `event.preventDefault()`.

  **`AIMessage` and `UserMessage` say who spoke.** Each begins with a visually hidden "Assistant said"
  or "You said", so a screen reader reading the log can tell the turns apart. The defaults are
  English; pass a translated `speakerLabel`.

  **`AIInputBar`** draws its focus ring around the whole bar while the field has focus, draws a
  disabled field as disabled, takes `inputRef` to reach the field, and its send button is 44px.

- 415e486: A one-of-several choice is a radio group, two small marks become targets you can hit, a notice can
  interrupt, and Skeleton holds a shape.

  **`ChipGroup selectionMode="single"`** is a radio group: one Tab stop, and the arrow keys move the
  choice, mirrored right to left (`dir`). It takes `value`, `defaultValue` and `onValueChange`, and
  each `Chip` a `value`. `"multiple"` stays the default and behaves as before.

  ```tsx
  <ChipGroup
    selectionMode="single"
    value={sort}
    onValueChange={setSort}
    aria-label={t("sort.label")}
  >
    <Chip value="distance">{t("sort.nearest")}</Chip>
    <Chip value="name">{t("sort.name")}</Chip>
  </ChipGroup>
  ```

  **Chip's remove mark is 24px.** It was 20px at every chip size, under WCAG 2.5.8's minimum. Its
  44px-tall target is laid on by owned CSS, so the chip itself doesn't grow.

  **`Notice` can interrupt.** It gains `live`: `"off"`, `"polite"` (the default) or `"assertive"`, the
  same words `Alert` takes, so an emergency notice can cut in while a dietary one waits its turn. A
  caller's own `role` still wins.

  **`Skeleton` holds a shape and a size.** `shape` is `"line"` (text-high, filling its row),
  `"block"` (no default height: it is as tall as what it stands in for) or `"circle"` (`width` is its
  diameter), with `width` and `height`. Its grey is Figma's `background/200`, one step darker than the
  `background/100` it was, and the same on iOS and Android.

- 415e486: The levels say where the results are.

  `FloorPresentation` gains `resultCount` (in the iOS and Android contracts too), and `FloorSelector`
  marks each level that holds results and says so in the level's name, worded by
  `resultCountLabel`. By default that is "1 result" or "3 results"; a count of zero or less is neither
  drawn nor said.

  ```tsx
  <FloorSelector
    floors={floors.map((floor) => ({
      ...floor,
      resultCount: counts[floor.id],
    }))}
    resultCountLabel={(count) => t("floors.results", { count })}
  />
  ```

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

- 415e486: `AdaptiveMapShell` learns the chrome it cannot see, stops padding the camera for its controls, and
  gains a header that stays put.

  **`deviceSafeAreaInsets`.** The device's safe areas as a prop, merged with CSS `env()` so the larger
  wins: passing them can only add room. `env()` isn't always the truth — inside a device frame on a
  canvas, or a web view whose host paints its own bar — and the controls ended up under the status bar.

  **`controlsPadCamera`, off by default.** Collision insets are edge bands, so a 44px column of
  controls handed the camera the whole edge it sat on, at every height (120px, measured), and a map
  following the visitor centred itself off to one side. The controls stay in the snapshot's
  `occlusions` with their true bounds, so a product that wants to fit around them still can;
  `controlsPadCamera` brings the old padding back.

  **The controls sit where map apps put them on a sheet.** They were placed opposite the panel — right
  for a docked side panel, wrong for a bottom sheet, which spans the width. On a sheet they now sit at
  the inline end, mirrored right to left.

  **`panelHeader` stays put while the content scrolls.** It is drawn under the grip and above the
  scrolling content, and counted in the detent heights (`PanelDetentMeasures.headerBottom`). Its first
  control keeps 4px under the grip, so the grip's 16px target keeps the spacing WCAG 2.5.8 asks for. A
  sheet fitted to its content now counts its grip as well: it is 16px taller when `content` is offered
  with another detent.

- 61b121d: `AdaptiveMapShell` now tells its panel content how much space it leaves above it, through two custom properties on that content (GAP-083):
  - `--kozmos-panel-inset-top`: the grip's row on a sheet, `1rem` in a side panel, `0px` with no grip or under a `panelHeader`;
  - `--kozmos-panel-clearance-top`: how far the first control must still sit below that — 4px under a grip, which keeps the grip's target clear (WCAG 2.5.8); `0px` otherwise.

  A `POIDetailPanel` hosted there with `presentation="sheet"` pads its header's top to `max(clearance, 16px − inset)` instead of adding 16px to what the panel leaves. Its close button used to sit 33px from the panel's top and 17px from its side; it now sits 17px down in a side panel and 21px down under a sheet's grip. The bordered `panel` and `inline` presentations keep their own padding. Host the card with `presentation="sheet"` in the shell.

- 415e486: A result says more of what it knows, and the search field stops fighting the product.

  **The result card draws the whole contract.** `unitLabel` and `nameLanguage` have been in the
  contract since 0.4.0, and `POIResultCard` drew neither. The unit now leads the location line
  (`Unit 214 · Level 2 · Building A`), and the name carries its own `lang`, so a screen reader reads an
  authored Japanese name in Japanese. `POIResultPresentation` gains `summary`: one generated line,
  already localised, clamped to two lines so a long one can't push the cards below it around.

  **The current result is current, not a button stuck unpressed.** The selected card says
  `aria-current="location"` — the word `LocationPin` uses for the same state — instead of
  `aria-pressed`: a second tap never released the selection, so "not pressed" described a toggle that
  was never there. A test that queries `{ pressed: true }` should query `{ current: "location" }`.

  **It moves between its states on owned rules.** Selecting a card transitions its border,
  background and shadow; its action row grows open and leaves when the selection does. It has no
  closing move on purpose: collapsed actions must not stay tabbable. Both honour reduced motion.

  **The list carries its notice, and speaks the product's words.** `POIResultList` gains a `header`
  slot inside its own region, so a notice that qualifies the results goes when they go. A grouped list
  now passes its two words on — `showMoreLabel` and `hideLabel`, set once on the list — and a group's
  `expanded` state can live in the product through `onGroupExpandedChange`, so it survives the panel
  closing.

  ```tsx
  <POIResultList
    header={allergenNotice}
    showMoreLabel={(hidden) => t("results.showMore", { count: hidden })}
    hideLabel={t("results.hide")}
    onGroupExpandedChange={(groupId, expanded) =>
      setExpanded(groupId, expanded)
    }
  />
  ```

  **The selected result comes into view.** `scrollSelectedIntoView` is on by default: a result
  selected from the map scrolls into the list, even at a sheet detent where a finger can't scroll. A
  product that scrolled the panel itself should pass `false`.

  **The browser's own clear is gone.** A `type="search"` field drew a second, unlabelled × in
  Chrome, Edge and Safari that emptied the field behind the product's back: the DOM cleared, the
  product's state didn't, and the next render put the text back. `SearchBar`, `Search` and the inputs
  built on `.kozmos-input` hide it; the component's own clear, which calls `onClear`, stays.

  **A search response says what it was limited to.** `SearchResponsePresentation` gains
  `appliedScope`, a `SearchScopePresentation` with `kind` (`SearchScopeKind`: `"building"` or
  `"area"`), `id`, `label` and an optional `queryWithoutScope`. Absent means the whole venue. The React
  parts draw nothing from it yet; the iOS and Android contracts carry the same fields.

### Patch Changes

- 273e562: `FloorSelector`'s compact stepper now calls its two buttons "Floor up" and "Floor down", as iOS and Android do. They were "Previous floor" and "Next floor". "Floor up" is the up chevron, which steps to the previous level in `floors`, so list the levels top first and up goes up.

  This is a behaviour change products may match on in their own tests: a query such as `getByRole("button", { name: "Previous floor" })` no longer finds the button, so use the new names. A product that passes `previousFloorLabel` and `nextFloorLabel` keeps its own words.

- ded56bc: `MapOverlay` no longer cuts what floats in it (GAP-082). Its content scrolls when it is taller than the map leaves room for, and that scroll box clipped at the content's own edges, so a `MapControlButton`'s or `FloorSelector`'s floating shadow was cut off on every side, and with it the 1px ring that draws a map control's edge. The scroll box now keeps the floating elevation's reach clear around its content (4px above, 8px at each side, 12px below, read from `--semantics-elevation-floating` when the package is built) and takes the same space back with negative margins, so nothing moves: content sits where it did, and controls in an overlay draw as the same controls placed by hand, focus rings included. The only pixels left out are a shadow tail one level (of 255) deep, which Chromium and Firefox draw a little past the blur distance on Linux. While the content scrolls, it shows through that room too, and a press on the room, as on the space between the overlay's items, does not reach the map.
- Updated dependencies [415e486]
- Updated dependencies [415e486]
- Updated dependencies [415e486]
  - @kozmos-ds/product-contracts@0.4.0
  - @kozmos-ds/icons@0.4.0

## 0.4.0

### Minor Changes

- 3e3a6d3: Four things a product could only work around, and the gate that should have
  caught the first of them.

  **The three product-contract files are one contract, and now something checks
  that.** `pnpm contracts:parity:check` compares
  `@kozmos-ds/product-contracts`, `ProductContracts.swift` and
  `ProductContracts.kt` — the set of types, the fields of every shared struct,
  whether a field may be omitted, and the wire values of every enumeration.
  Nothing compared them before. What it found on its first run was ten drifts:
  `POIResultMatch`, `SearchEmptyKind`, `SearchResponsePresentation`,
  `unitLabel`, `nameLanguage` and optional `floorId`/`floorLabel` existed on the
  web alone, so a single-storey venue still had to invent a floor on iOS and
  Android — and `CategoryPresentation.iconUrl`, the taxonomy's own category
  artwork, was web-only too, leaving a native SDK no way to show a category's
  image at all. All ten are fixed here.

  **`Card` takes a `padding`.** It was 24 on every side with no option, so the
  only route to 16 was a caller passing `className="p-4"` — restyling the
  component from outside, and on the web alone, since both native cards
  hard-coded 24 as well (GAP-034). It is set on the card and reaches the header,
  content and footer through context, because a card padded 16 at the top and 24
  at the bottom is the bug, not the fix. On all three platforms.

  **`Alert` no longer interrupts by default.** `role="alert"` was hard-coded
  with no way out. That is an assertive live region, so a static page notice —
  "View only. Only Dashboard admins can change these settings." — was read out
  over whatever the visitor was doing, every time the page opened (GAP-006).
  `live` is `off` by default, which is what SwiftUI and Compose already do:
  neither native Alert announces anything. `live="polite"` is `role="status"`
  and `live="assertive"` is the old behaviour, for a notice that really has just
  appeared.

  **`AlertTitle` has a size, and stops being an `h5`.** It carried no size class
  at all, and the reset makes every heading `font-size: inherit`, so the title
  rendered at the same size as the `text-sm` description below it, separated
  only by weight (GAP-007). It is `text-base` now, which is what Compose already
  uses. It is also a `<p>` by default, as it is on both native platforms — an
  alert's title labels a notice, it does not open a section of the document, and
  a hard-coded `h5` after a page's `h2` sections is a skipped level. Pass
  `level={3}` where the alert really is a region of the page.

  **`EmptyState` takes a `size`, and a slot can ask for it.** Measured inside
  `POIResultList`: the same no-result content came to 258px, of which 48 was the
  slot's own padding and 64 this component's. The slot stopped padding a
  component last release; `size="compact"` takes the rest, bringing it to about
  128 (GAP-009). A product does not have to know — the empty slot draws the box,
  so it asks for compact itself, and an explicit `size` still wins. On all three
  platforms.

- c7d802f: Six places that read wrongly in another language.

  `Text` aligns from the **start**, not the left, and `align` gains `start` and
  `end` beside the physical `left`. The default is what matters: almost nothing
  passes `align`, so whatever it defaults to is what an Arabic interface gets.
  `left` stays for the rare thing that means LEFT in any direction.

  `POIResultCard`'s row aligns from the start too.

  `SearchBar` takes `clearLabel` — its clear button said "Clear search" in
  English whatever the interface language — and uses logical margins, so the
  search icon sits before the field rather than always to its left.

  `AdaptiveMapShell` takes `panelHandleLabel`. The sheet handle is a slider, and
  "Panel height" was all a screen reader had to go on.

  `NavigationItem` wraps a rail label over two lines instead of truncating it:
  "Overvi…" loses the word where two lines shorten nothing. A side row stays
  truncated, because it is wide enough that one line is the right compromise.

  `CategoryTile` no longer breaks a CJK name mid-word. `line-clamp` alone splits
  レストラン across two lines as two words that do not exist.

- 4773abd: A thumbs scale, a character count, and the state `Rating` was actually in.

  **`Rating` takes a `variant`.** `thumbs` is the two-option form the Express
  Maps prompt asks on — "Are you enjoying this?" is a yes or a no, not a mark
  out of five. Stars are an ordinal scale, so choosing four fills four; thumbs
  are a choice between two, so exactly the one chosen fills. The value stays a
  number either way — **0 unanswered, 1 down, 2 up** — so a product stores one
  shape whichever scale it asks on, and choosing what is already chosen clears
  it. On all three platforms.

  **And four things that were wrong with it underneath.** Measured in a browser
  rather than read off the source:
  - `aria-checked` was taken from the _hover_ value, so a pointer passing over
    the fifth star made a screen reader announce five when the answer was three.
  - There were **five tab stops**. A radiogroup is one, with the arrows moving
    inside it. There were no arrow keys at all, so a keyboard visitor could
    reach the scale and not use it. Left and right now follow the writing
    direction, so the first option is still first in Arabic.
  - `readOnly` set `disabled` on every option, which drops the whole rating out
    of the tab order: a rating meant only to be read could not be reached. It is
    one `role="img"` with the rating as its label.
  - `"Rating"` and `"Rate 3 out of 5 stars"` were fixed English — and the second
    says "stars" whatever the scale is. `label`, `itemLabel` and `valueLabel`
    are the caller's now.

  On iOS every option was an `Image` with `.onTapGesture`: VoiceOver could not
  activate it and announced nothing, so the rating existed only for people using
  their eyes and a finger. On Compose every star carried
  `contentDescription = null` and a bare `clickable`, with the same result for
  TalkBack. Both are real controls now, with `Role.RadioButton` on Compose.

  **Android's star was a different colour.** `primitivesColorsEmotionalAlert600`
  — #f9a707 against iOS's and the web's #d97706, and #fbc459 against #fbbf24 in
  dark mode. It reads `semanticsDataYellow` now, like the other two.

  **`Input` and `Textarea` take a `count`.** `limit` is a **soft** maximum,
  deliberately not `maxLength`: a browser refuses the keystroke past
  `maxLength`, so someone pasting a long answer loses the end of it in silence
  instead of being told it is too long. `minimum` only applies once something
  has been typed — an empty field is unanswered, not wrong. The count is never
  in the `role="alert"` element while it is only a count, because it changes on
  every keystroke and a screen reader would read the number back after each
  letter; it joins the message there only when there is a reason to speak. It
  counts what a person sees rather than UTF-16 units, so an emoji is one
  character.

  **`FeedbackCard` passes both through**, and loses three things of its own: the
  success mark was `bg-green-100` / `dark:bg-green-900/30`, which compile to a
  fixed `rgb(220 252 231)` — a product that re-themed Kozmos got Tailwind green
  there and nowhere else — and the mark itself was the emoji 🎉, which a screen
  reader reads as "party popper". It takes the success role and a real icon.
  `submitLabel`, `submittingLabel` and `commentPlaceholder` were fixed English
  inside the component; the card's heading level is the caller's.

- f4dc59a: Show a result's attributes: access restrictions, dietary, accessibility and
  services.

  Four meanings and one shape — a short localized label with an optional icon —
  so they share `poi.services` rather than gaining three more lists.
  `POIAttributeKind` says which a chip is, so a card can order, tone or filter
  them:

  ```tsx
  services: [
    { id: "1", label: "Vegan", kind: "dietary" },
    { id: "2", label: "Step-free", kind: "accessibility" },
    { id: "3", label: "Takeaway" },
  ];
  ```

  A restriction is drawn apart from the rest. "Staff only" is not a feature like
  "Vegan": it is the reason a visitor cannot go, and a row of identical grey
  chips would bury it among the things they can have. It comes first, in the
  warning tone, and is folded in from `accessRestrictionsLabel` — which is its
  own field rather than a service.

  Android and iOS gain the same `kind`, and also `iconUrl` and
  `iconMonochrome`, which the web contract had and they did not.

- 942d7cd: Four result contracts MAP-474 needs, on all three platforms.

  **Opening and closing soon.** `POIAvailability` gains `openingSoon` and
  `closingSoon`, drawn in a third tone rather than folded into open or closed:
  "closing soon" is a reason to hurry or pick somewhere else, and drawing it as
  plain open is the difference between arriving and arriving too late. Where the
  boundary sits is the product's call.

  **Why a result is in the list.** `POIResultMatch` is `exact`, `alternative` or
  `unconfirmed`, so the further lists MAP-474 shows under their own headings come
  from data rather than from the order a product happened to build. A result also
  carries `unitLabel` for venues with units, and `nameLanguage` so an authored
  name can be announced in the language it was written in.

  **What an empty search means.** `SearchResponsePresentation` carries an
  `emptyKind` — no match, filtered out, or nothing mapped — plus `emptiedBy`,
  the filter that emptied the list, and `languageFallback` when results came back
  in another language. An empty list is not one situation, and "nothing found"
  leaves the visitor to guess what to undo.

  **Venues without levels.** `floorId` and `floorLabel` are optional on both
  `POIPresentation` and `POIResultPresentation`. A single-storey venue where
  every result reads "Ground Floor" is noise; the card now draws what is left.

  Android and iOS carry all four. They did not at first: when this was written
  only the availability change had crossed over, and `POIResultMatch`,
  `SearchResponsePresentation`, `SearchEmptyKind`, `unitLabel`, `nameLanguage`
  and the optional `floorId`/`floorLabel` existed on the web alone — so a
  single-storey venue still had to invent a floor on iOS and Android, which is
  the exact noise this was meant to remove. `pnpm contracts:parity:check` now
  compares the three files field by field, and it is what found this.

- b9467b1: Six pieces of search polish, four of them defects a product would have had to
  work around.

  **A search row is the component's, not the caller's.** `CategoryField` gains a
  `trailing` slot, the one `SearchBar` already has, because the field takes the
  search bar's place when a category is chosen and the row around it does not
  change. Without it the field shrinks to its content in a caller's flex row and
  will not grow: Storybook's own example knew to pass `flex-1` through
  `className`, and an integrator composing the same pair had no way to know. The
  slot draws a gapped row, so the assistant button beside Filters keeps the row's
  spacing rather than touching it — which is what both components did before.

  **One separator for a place.** `poiLocationLabel` joins floor and building the
  way Kotlin and Swift already join them on the model, with `·`. The web had no
  shared derivation, so `POIResultCard` and `POIDetailPanel` each built it by
  hand and the panel had drifted to `/`: the same place, described two ways, in
  one product. It is exported, so a product composing its own row joins them
  identically instead of inventing a third separator.

  **The empty slot pads a string and never a component.** `POIResultList` added
  `p-6` whatever it held. A string needs it. A component pads itself, and an
  `EmptyState` adds `p-8` on top, which turned a one-line "no results" into a
  222px box. The slot decides on what it is given rather than on a flag, because
  nothing was passing a flag and nothing would have.

  **`EmptyState` centres its own text.** `Text` aligns from the start now, so a
  block that centres itself does not centre the text inside it; a description
  that wrapped to two lines had its second line against the leading edge.

  **`Container` takes an `inset`.** `lg:px-8` reads the window, so a 390px side
  panel in a 1280px window took the widest step — the same content with 32px of
  padding each side on a desktop and 16px on a phone. `inset="panel"` holds 16
  whatever the window is doing. `window` stays the default.

  **A side panel gets the space the sheet's grip makes.** A sheet's content
  starts below its grip; a side panel has no grip and nothing stood in for one,
  so the search field sat a pixel under the panel's top edge.

### Patch Changes

- Updated dependencies [3e3a6d3]
- Updated dependencies [f4dc59a]
- Updated dependencies [942d7cd]
  - @kozmos-ds/product-contracts@0.3.0

## 0.3.0

### Minor Changes

- cc3dc32: Add the AI Companion parts, and let a selected result offer actions.

  **The assistant surface.** `AICompanionPanel`, `AIMessageList`, `AIMessage`,
  `UserMessage`, `ActionCard` and `AIInputBar` — the six parts MAP-474 Story 5
  needs. Built to the behaviours rather than to a screen:

  ```tsx
  <AICompanionPanel onClose={close}>
    <AIMessageList>
      <AIMessage>What are you looking for?</AIMessage>
      <UserMessage>Somewhere quiet to work.</UserMessage>
      <AIMessage status="streaming">Looking through this building…</AIMessage>
      <AIMessage actionCard={<ActionCard title="2 results">{rows}</ActionCard>}>
        The closest one is on the second floor.
      </AIMessage>
    </AIMessageList>
    <AIInputBar value={value} onValueChange={setValue} onSubmit={ask} />
  </AICompanionPanel>
  ```

  `AIMessageList` is a polite `role="log"` that follows a reply as it grows, not
  only as turns arrive. `AIMessage` streams its acknowledgement beside the dots,
  because Story 10 counts that as the first visible response, and draws a
  timed-out turn rather than falling silent. `AIInputBar` never emits an empty or
  whitespace-only question and hands over trimmed text. `AICompanionPanel` closes
  on Escape and works with no close button at all, which Story 18 allows.

  No new icon was needed: `Stars01` and `Send01` were already in the package.

  **A notice that is one line until asked.** `Notice` carries the Story 14
  dietary warning above AI-assisted results, where the full legal wording ran to
  four lines — 114px above the results that are the answer.

  ```tsx
  <Notice summary="AI results may be incomplete. Check allergens with the venue.">
    These results are AI-assisted and may be incomplete or out of date…
  </Notice>
  ```

  It is not `Alert` with a flag: an Accordion inside an Alert drew its own
  divider through the middle and barely shrank. Collapsed detail is hidden by the
  `hidden` attribute rather than a class, so it stays hidden when the stylesheet
  does not load and stays out of the accessibility tree either way. A `critical`
  tone with `collapsible={false}` and an `action` slot carries the emergency
  notice — help first, not a result list, so nothing is behind a "More" link.

  **A selected result offers what the product gave it.** `POIResultPresentation`
  gains `actions` and `badge`; `POIResultCard` gains `onAction`, and
  `POIResultList` forwards it.

  ```tsx
  result={{
    selected: true,
    actions: [
      { action: "navigate", label: "Go", primary: true },
      { action: "details", label: "Details" },
      { action: "bookmark", label: "Book" },
    ],
  }}
  ```

  The action row is a sibling of the select button, never inside it: a button
  within a button is invalid, and the browser closes the outer one. `featured`
  stays a boolean — it is set in the CMS and the map marker draws a featured POI
  with its logo — while `badge` carries "Alternative", "Similar", "Close by" in
  the same amber tab, since the label distinguishes them rather than the colour.

  `POIResultAction` is `POIAction | "details"`, kept separate so a detail panel's
  exhaustive maps never have to handle opening themselves.

  **One venue, many branches.** `POIResultGroup` shows one representative and
  folds the rest behind a count of what is HIDDEN — an airport has five Starbucks
  and a visitor asking for coffee wants one row, not five.

  ```tsx
  <POIResultGroup
    items={branches}
    onSelect={select}
    label="Starbucks, 9 results"
  />
  // collapsed: one row + "Show 8 more"   expanded: nine rows + "Hide"
  ```

  Which branch represents the group is the product's choice — nearest by walking
  distance when there is a blue dot, otherwise the current level — so the group
  takes them in the order it should show them and never reorders.

  `POIResultCard` gains `appearance="card" | "row"` for this: a member draws no
  border of its own, because nine bordered cards inside one bordered box reads as
  a mistake, and the container separates them with dividers instead. Nothing in
  the group is specific to a brand; a group is a representative and a remainder,
  as true of "other floors" as of Starbucks.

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

### Patch Changes

- Updated dependencies [cc3dc32]
- Updated dependencies [558344b]
  - @kozmos-ds/product-contracts@0.2.0
  - @kozmos-ds/icons@0.3.0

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

### Patch Changes

- Updated dependencies
  - @kozmos-ds/icons@0.2.0

## 0.1.0

### Minor Changes

- a06ca47: Add optional platform-neutral POI detail sections, summaries, opening hours,
  descriptions, tags and supplementary book/call capabilities. Keep the existing
  required POI action labels unchanged. Update the detail anatomy for wrapping
  titles, optional logos, controlled header save actions and reachable actions.
  Add labelled media-error fallback and remove forced smooth gallery movement.
- eb68e53: Support decorative POI asset icons, generic highlighted properties, semantic metadata tones and price scales. Demonstrate taxonomy-driven attribute labels/icons/order with a pinned Pointr 10.12.0 dictionary outside the public component runtime.

### Patch Changes

- 0cf155f: `AISearchButton`'s gradient ring is a band two and a half wide all the way
  round. It was drawn as a 43 disc stacked inside a 48 circle, and Chromium
  painted the disc's rounded rect about 0.44px right and down of the ring's — at
  every device pixel ratio, animated or frozen — so the band ran 1.9 on one side
  and 3.1 on the other. WebKit and Firefox drew it evenly, which is why it looked
  like nothing, and the only check on it read `offsetWidth` and `offsetLeft` and
  called the difference the band.

  The band is cut out of the ring itself now, by a radial mask, so nothing else
  decides where it ends; the disc behind it moves to inset 2, inside the band, and
  is painted first. Measured in the paint on 36 rays at eight device pixels to the
  CSS pixel: a spread of 0.24 in Chromium and Firefox and 0.21 in WebKit, against
  1.33 before.

  No API change: the button is the same 48 circle with the same gradient and the
  same turn.

- 7775c73: Button keeps 8px between its icon and its label, as Figma's Button and iOS's
  always have (GAP-56). `.kozmos-button` takes the spacing scale's 100 as a gap,
  and the loading spinner loses its own `mr-2`, which spaced it on one side only:
  in right-to-left the spinner touched the label. An icon passed to a Button no
  longer needs `mr-2`; one that keeps it sits 16px away, so remove it.
- 71e31bd: Keep scoped preflight at zero specificity so it does not override consumer
  heading styles. Move Text and Heading to component-owned typography recipes,
  preserving their public type scale and props without requiring native CSS scope.
- 1edef7b: The package declares the browsers it actually works in: Chrome and Edge 118,
  Safari and iOS 17.4, Firefox 128, Android WebView 118. It declared nothing
  before, which promised everything.

  The floor is `@scope`, which fences the component styles off from a host page.
  A browser below those versions discards the whole block rather than ignoring
  the rule, and 955 of the stylesheet's 1,227 rules live inside one. What that
  costs is not all or nothing: measured across 43 elements, 30 render identically
  without `@scope` and 13 do not — the 31 components carrying their own CSS are
  unaffected, the 73 styled by utilities lose their layout and colour.

  Declaring it also narrows what autoprefixer emits: `-moz-user-select` and
  `-moz-column-gap` go, both unprefixed in Firefox long before 128. Nothing else
  in the stylesheet changes, and it is 1,189 bytes smaller.

  Lowering the floor is the work of moving the remaining components to owned CSS.
  Raising one would be a breaking change, so it starts where the code is.

- 42fbe70: Emotion text reads on every neutral surface. `Semantics.Emotion.*.Text` was
  measured on white alone, and four of six failed 4.5:1 on the greys a panel,
  card or sheet paints (background/50 and /100): success and alert move from 800
  to 900, informative from 700 to 800, danger from 600 to 700; themed and neutral
  already passed. The contrast contract now holds every emotion's text on
  background/0, /50 and /100 in both themes.

  React draws status text and glyphs with the new Tailwind `*-text` roles
  (`text-success-text`, `text-warning-text`, `text-info-text`,
  `text-destructive-text`), which read those tokens; `success`, `warning`, `info`
  and `destructive` stay the fills, edges and rings they were.

- de7a409: The map sheet's drag handle is a 16px row again, with a 40 × 4 grip (GAP-38).
  Its three declarations read layout tokens straight — `height:
var(--primitives-layout-spacing-200)` — and those tokens are bare numbers
  (`16`, `6`, `40`). A bare number is not a length, so every browser dropped all
  three: the handle rendered 4px tall, the grip 0px wide, in every engine since
  `AdaptiveMapShell` shipped. Each now converts with `calc(var(…) * 1px)`, the
  conversion the owned blur and slide rules already make, and iOS's grabber row
  and Android's `SheetHandle` already matched.

  `pnpm tokens:unitless:check` is new and fails on any owned length that reads a
  bare-number token without converting it.

- 3bedd72: AdaptiveMapShell's bottom sheet eases only between detents — after a new
  detent or a drag's release — and takes its first placement and a change of
  the host's size at once; it no longer flies in from the shell's top when it
  mounts. A panel with no room is hidden again (its flex display had outranked
  the `hidden` attribute), and map controls a bottom sheet leaves no band for
  are hidden rather than drawn under the sheet, where a keyboard or a screen
  reader still reached them; they no longer pad the camera then.
- 1d4e323: Use the shared 16px control radius throughout POI detail surfaces, chips and
  gallery media. IconButton now inherits Button's control radius instead of
  forcing a circular pill. Edge-attached POI sheets retain square bottom corners.
- c7c35d6: Synchronize the media gallery's controlled/default index, keyboard and native
  scroll position without scrolling ancestor panels. Preserve selection through
  resize and RTL changes, clamp stale indices, localize the controls group, and
  give the gallery component-owned CSS. Reset detail scroll when the POI changes
  and omit failed logos until their source changes.
  Reflow detail summary cells before normal words fragment on narrow hosts.
- ddb2656: Align POI navigation typography/icon sizes and compact informational chips with
  the supplied SDK measurements. Reuse Pointr action glyphs and show controlled
  save selection with a themed fill and outline icon. Detail group items now
  accept the existing optional service iconName field; unknown icons preserve text.
- ad1a23b: Keep POI action buttons on one horizontally scrollable row. Add a localizable action-group name, keyboard scrolling and visible focus, while preserving native button tab navigation and resetting scroll on POI changes.
- a9e9cb3: Compose POI summary facts with the shared MetaStrip instead of a wrapping
  duplicate. Keep facts on one keyboard-scrollable row and align icon/text groups
  and primary-action text. MetaStrip now owns its CSS and allows its minimum 64px
  height to grow with content instead of clipping enlarged text.
- 95ccf34: Cap POI highlighted metadata at three priority-ordered items and share the available width equally. Reflow labels/details within cells instead of scrolling the strip; keep the generic MetaStrip behavior unchanged.
- a03d3fd: The ES build ships one file per module, so an app's bundler keeps only what it
  imports. Importing `Button` alone cost an app 48.7 KB gzip of Kozmos code,
  nearly the whole library, because the build was one file its bundler could not
  trim; it now costs 1.1 KB, and the heaviest single component, POIDetailPanel,
  6.2 KB. Import paths do not change, and `require()` still gets one UMD file.
- 550b561: Every animation that loops now rests when the visitor has asked for less
  motion, and by either route (GAP-50). `Skeleton`'s pulse read neither the
  preference nor the design config; the spinner and the assistant's ring read the
  preference only. One owned rule governs all three, last in the owned block
  because they are all a single class and source order is what decides.

  The design config's `motion: reduced` reaches them too. It scales
  `--semantics-motion-duration-scale` to 0.001, which turns a transition into a
  cut — and a one-second spin into a strobe, so an animation that loops has to be
  told to stop rather than scaled. `DesignConfigProvider` marks its scope
  `data-kozmos-motion="reduced"` and the rules read the mark.

  On the natives the same: SwiftUI's skeleton holds its sheen still under
  `accessibilityReduceMotion`, and Compose's under the system's animation scale,
  as the spinner and the ring already did on both.

  `ToggleButton` keeps 8 between an icon and its label, and `Tag` 4 (GAP-75).
  `ToggleButton` is a Radix Toggle styled on its own, so `Button`'s fix left it at
  zero while SwiftUI and Compose had been drawing 8 all along; `Tag` takes
  arbitrary children on React alone, where an icon beside its text touched, and 4
  is the spacing SwiftUI's `Tag` uses. `Chip` is unchanged: its 6 is `Chip/gap`,
  bound to `Layout/spacing/75` in Figma.

- b9dd0d6: Keep Navbar context, navigation and actions available in narrow containers using
  content-driven wrapping. Navbar now has a minimum rather than fixed 64px height;
  hosts must allow it to grow. Add an optional navigation landmark label.

  Allow SearchBar inputs to shrink beside their controls. Make UserLocationMarker
  SVG gradient IDs instance-local and respect reduced-motion preferences for rings.

- 81812c4: `SearchBar` takes a `trailing` slot, and owns the row it makes. The field is as
  wide as its container and always has been, so a caller composing the assistant's
  button beside it got the field on one line and the button on the next, unless
  they happened to know to pass `flex-1` through `containerClassName`. Storybook's
  example knew; the reference site's did not, and neither would an integrator's.

  ```tsx
  <SearchBar placeholder="Search this building" trailing={<AISearchButton />} />
  ```

  The row's rules are owned CSS — `.kozmos-search-row` — not utilities, because
  the utility layer does not reach a browser without `@scope`, and a promise that
  holds only where Tailwind's layer applies is not one. `rowClassName` styles the
  row; `containerClassName` still styles the field inside it.

  The same slot on SwiftUI (`KozmosSearchBar(text:placeholder:) { … }`) and on
  Compose (`trailing = { … }`), where a row never wraps but the one-call form
  should be the same shape on every platform. Vue needs nothing: the adapter
  already bridges a named slot to the React prop of the same name, so
  `<template #trailing>` works.

- 4ef471f: The spinner is one drawing on every platform. It was four: lucide's `Loader2`
  in React, `ProgressView().tint(.blue)` on iOS — a hard-coded blue that ignored
  the theme, at a size the caller could not set — material3's
  `CircularProgressIndicator` on Android, and in Figma an ellipse with
  `dashPattern: [8, 4]`, a dashed ring standing in for motion a static node
  cannot show. No two matched.

  `Spinner` now draws the system's arc: three quarters of a circle of radius 9 in
  the icons' own 24 box, round caps, stroke 2, so its weight scales with its size
  as every Kozmos icon's does, in `currentColor` so it follows the text around it.
  `size` reaches iOS and Android for the first time — 16, 24, 32, 48 — and
  `label` names the wait for assistive technology. `Button`'s loading state draws
  the same arc, as do `KozmosButton` on SwiftUI and Compose.

  The turn now rests under `prefers-reduced-motion` (part of GAP-50), on one
  owned rule, so `Spinner` and a loading `Button` cannot drift apart; the status
  role keeps announcing the wait when the turn stops.

- Updated dependencies [42fbe70]
- Updated dependencies [c5ec97c]
- Updated dependencies [ddb2656]
- Updated dependencies [a06ca47]
- Updated dependencies [eb68e53]
  - @kozmos-ds/tokens@0.1.0
  - @kozmos-ds/icons@0.1.0
  - @kozmos-ds/product-contracts@0.1.0
