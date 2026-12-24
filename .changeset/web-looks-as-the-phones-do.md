---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

Parts whose web drawing differed from iPhone's and Android's by mistake now look the same. No prop changes. Three to look for in your own screens:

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
- A disabled Slider is drawn at half, and ImageCropper draws the line round its frame.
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
