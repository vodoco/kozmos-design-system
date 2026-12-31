# Kozmos DS Foundations Importer

Development-only Figma plugin for importing the generated Kozmos foundations payload into `Kozmos DS - Core Library`.

## Use

1. Generate the payload:

   ```bash
   pnpm figma:foundations
   ```

2. In Figma desktop or browser, open `Kozmos DS - Core Library`.
3. Open **Plugins > Development > Import plugin from manifest...**.
4. Select `figma/foundations-importer/manifest.json`.
5. Run **◆ Kozmos DS Foundations Importer**.
6. Choose `docs/figma-foundations-payload.json` in the file picker.
7. Click **Import Foundations**.

The plugin creates the planned library pages and local variables with Light/Dark modes. It uses Figma's Plugin API inside the open file, so it does not need Figma Variables REST scopes.

After importing foundations, use the **Components** picker to select a builder, then click **Build** or **Update**. Build is for the first creation pass. Update patches an existing component in place so Code Connect node IDs stay stable. The status row above the log shows which selected action is running and whether it finished.

Typography primitives such as Text, Heading, and Label are published as local Figma text styles rather than component sets. Use **Apply Text Styles** after component updates to create or refresh those styles and attach them to generated component text layers. The React package still exposes `Text`, `Heading`, and `Label` primitives for semantic code composition.

The **Typography** box names the family and its four weights, as code draws them: Regular (400), Medium (500), Semibold (600) and Bold (700); by default Inter Regular, Medium, Semi Bold and Bold. Every `Text / … / Semibold` style, and every component style whose text code draws `font-semibold` (Card / Title and its sizes, CategoryField / Label, Counter / Default and Small, Dialog / Title, Field / Label, Itinerary / Text Strong, LocationPin / Label, Menu / Item Strong, POIResultCard / Live Status, Toast / Title, TourStep / Eyebrow and Instruction), takes the semibold font; until GAP-374 the plugin loaded three weights and drew these Medium. Where a family has no semibold, the plugin uses its Medium and the run warns.

Open **Examples** after the Core audit is green to generate composed templates on the `Examples` page. The starter set creates a dashboard table page, a settings form page, a mobile drawer flow, an operations console, an SDK route flow, and a kiosk handoff flow using live Core component instances when available, with placeholders for any missing component sets. Product and SDK context in these templates is intentional example content; it should not be promoted into Core component sets unless the underlying pattern is domain-neutral without maps, routing, venues, or Pointr-specific SDK behavior.

Select **Link** and click **Build** after text styles are available. It creates Default/Subtle visual variants with Default/Focus states, editable `Link Text`, and a `Focus Visible` ring binding using the accessible brand and muted foreground tokens from the Core v1 contrast pass. Its `External` boolean, off by default, shows the new-tab icon after the words, as React's `external` draws it (GAP-202): Pointr's `link-external-01`, drawn from the path `@kozmos-ds/icons` exports as `LinkExternal01` rather than placed from the Icons page (decision 121 keeps UI glyphs out of the by-name icons), at the text's 14 (`Link/icon/size`), 4 after the words (`Link/gap`), stroked in the variant's colour. **Update** Link to add it; the set keeps its node ID.

Select **Separator** and click **Build** for the layout boundary primitive. It creates Horizontal and Vertical orientation variants with variable-bound length/thickness and the same foreground boundary color used by the contrast-safe Core v1 controls.

Select **Kbd** and click **Build** after text styles are available. It creates `Kbd` (GAP-156), a keyboard key as React's `Kbd` draws it: a cap 20 tall and at least 20 wide (`Kbd/height`, `Kbd/min-width`), 4 inside each side (`Kbd/padding/x`), the marker radius (`Kbd/radius`), a 1 edge in `Border/Subtle` laid inside the cap on `Colors/background/100`, and its key in Text / XS / Medium (12/16) in `Colors/foreground/0`. Its `Keys` axis is `Single`, one cap, or `Combination`, two caps 4 apart (`Kbd/gap`) with a `+` between in `Colors/foreground/400`. `Key Text` is the key and `Modifier Text` the chord's first; Kbd maps no platform glyphs, so write the key as the product shows it. The `+` is a text layer named `Plus`, which the glyph rule allows, as it allows a Separator's dot.

Select **ListItem** and click **Build** after text styles are available. It creates `ListItem` (GAP-195, decision 135), React's `ListItem` with its slots filled in, the Get started checklist row: a row 360 wide (`List/width/default`), padded 16 across and 12 down (`List/item/padding/x`, `List/item/padding/y/default`), its columns 12 apart (`ListItem/gap`). `Leading` is the status mark, 20 across (`ListItem/status/size`), Done the theme fill with a check; the body takes the rest, its lines 2 apart (`ListItem/body/gap`): `Title Text` 14/20 medium with a tag (`Addon Text`) 8 after it (`ListItem/heading/gap`), `Description Text` 14/20 and `Meta Text` 12/16 in `Colors/foreground/400`; `Trailing` is one 32-tall outline action (`Action Text`). `Show Leading`, `Show Title Addon`, `Show Description`, `Show Meta` and `Show Trailing` show each slot. Its `Selected` axis is `False` or `True`, the row tinted `Colors/theme/0`, as React's `selected` is. Its `Status` axis (GAP-357, decision 244) is the leading `ListItemStatus`'s `status`, the one step status for Pointr Cloud's publish steps and MapScale's processing: `Done` (the default, and what a row drawn before the axis reads as, so Update renames it in place), `Not Started` (a 1 ring in `Colors/foreground/500`), `In Progress` (a 2 ring in `Colors/theme/600` round an 8 dot), `Running` (Spinner's arc in `Colors/theme/600`, still in the file; code turns it, and stills it under reduced motion; the title takes `Text / Small / Semibold`), `Failed` (the `alert-circle` icon at 20 in `Emotion/danger/text`) and `Skipped` (the not started ring with an 8 by 2 dash in `Colors/foreground/500`). Only the mark is coloured; every title stays `Colors/foreground/0`.

Select **SettingsRow** and click **Build** after ListItem. It creates `SettingsRow` (GAP-040, decision 135), ListItem's row with a setting in it, 560 wide (`SettingsRow/width/default`): `Label Text` and, beside it, the state's tag (`Inherited` outlined, `Overridden` on the muted fill), `Description Text` under it (`Show Description`), and Switch's 44 by 24 track at the end (`Switch/track/width`, `Switch/track/height`), standing for the control. Its axes are `State` (`None`, `Inherited`, `Overridden`) and `Disabled` (`False`, `True`): Overridden draws Reset to default in `Colors/theme/600`; Disabled draws `Reason Text` instead, the label in the disabled grey and the switch a disabled one.

Select **PageHeader** and click **Build** after Breadcrumb, Button, IconButton, Avatar and Curated Icons. It creates `PageHeader` (GAP-036, decision 135), the top of a page as React's `PageHeader` draws it: 960 wide (`PageHeader/width/default`), padded as its Container is, 24 a side (`Container/padding/x/window`), 32 above (`Container/padding/y/large`) and 24 below (`Container/padding/y/medium`, GAP-116). Its `Tone` axis is `Subtle`, the band in `Colors/theme/0`, or `Default`, none; its `Size` axis is `Medium`, the title in Heading / H3 (24/32), or `Large`, Heading / H2 (30/36). A live `Breadcrumb` sits 8 above the title (`PageHeader/breadcrumb/gap`); the title's line holds `Title Text` and, 8 after it (`PageHeader/title/gap`), the Info button, IconButton's Ghost at Small with info-circle; `Description Text` is 4 under it (`PageHeader/text/gap`), 14/20 in `Colors/foreground/400`; and a live `Button` sits 16 after the text (`PageHeader/gap`), centred on the title's line. The `Breadcrumb`, `Info` (off), `Description` and `Actions` booleans show each. `Show Leading` (GAP-327), off, shows the `Leading Slot` 12 before the title (`PageHeader/leading/gap`) and on its middle, a client's logo or the Avatar that is in it; a `Leading Offset` over the actions, shown with it, keeps them on the title's middle for a leading 40 tall. Update keeps the slot and what is in it. Update it after IconButton, which it tints inside.

Select **ImageCropper** and click **Build** after Curated Icons. It creates `ImageCropper` (GAP-273), an image framed to a ratio as React's `ImageCropper` draws it: a column 320 wide (`ImageCropper/width/default`), the frame and the zoom row 12 apart (`ImageCropper/gap`). Its `Ratio` axis is `Square` (320 by 320, React's default `aspectRatio` of 1, MAP-32's logo) or `Landscape` (320 by 180, 16:9). The frame is on the control radius (`ImageCropper/radius`) in `Colors/background/100` with a 1 inner edge in `Border/Input`, clipping an `Image Slot` for the product's image. The `Zoom Row` is Zoom out, a `Zoom Slider Slot` (Core's Slider) and Zoom in, 8 apart (`ImageCropper/zoom/gap`), two 44 outline icon buttons with the curated minus and plus (React draws its zoom-out and zoom-in magnifiers, not curated yet); the `Zoom Controls` boolean shows it.

Select **SpriteIcon** and click **Build**. It creates `SpriteIcon` (GAP-150, decisions 86 and 219), one cell of a published MapLibre sprite atlas drawn as published, the bubble, glyph and marker dot, never tinted, as React's `SpriteIcon` draws it. Its `Size` axis is `16`, `20` or `24`, the box the cell is scaled into with its aspect ratio kept. At Build and Update the plugin reads the atlas's `@2x` index with `fetch` and its image with `figma.createImageAsync`, from the set's `Sprite` text property (by default Pointr's light atlas pinned to the current maps release, `https://mapscdn.pointr.tech/sprite/10.17.0/light/sprite`, bumped with the maps release; `latest` is a mutable alias, not a release, and products pass their own pinned URL) and `Cell Name` (`desk`), and fills the `Cell` rectangle with the atlas cropped to that cell. To draw another cell, change the set's `Cell Name` or `Sprite` and run **Update**; an instance's own override changes the words, not the picture. Where the atlas cannot be read, the box is left empty and the run's warnings say why: nothing stands in for the cell. The plugin's `manifest.json` allows network access to `https://mapscdn.pointr.tech` only, for this.

Select **ChipInput** and click **Build** after Chip. It creates `ChipInput` (GAP-222, decision 216), a field that takes free text and holds each entry as a removable chip inside it, as React's `ChipInput` draws it: MultiSelect's field with no clear and no open, 320 wide (`ChipInput/width/default`), at least 44 tall (`ChipInput/field/min-height`), padded 8, on the control radius in the input family's colours. Its `State` axis is `Default`, `Focus` (the focus ring), `Disabled`, `Readonly` (the chips not removable), `Error` (the danger edge and label, and `Error Text` under the field), or `Warning` and `Success` (GAP-379: the edge the ramp's 800, the label and `Helper Text` the status's text role); its `Content` axis is `Filled`, two entries as live `Chip` instances (Small, Selected, Removable), 6 apart (`ChipInput/field/gap`) and exposed so each one's words are edited on the chip, or `Empty`, the `Placeholder Text`. `Label Text`, `Placeholder Text`, `Helper Text` and `Error Text` edit the words.

Select **DescriptionList** and click **Build** after Curated Icons. It creates `DescriptionList` (GAP-221, decision 199), a record's values each under its label with no field chrome, as React's `DescriptionList` draws it: each item's label 12/16 regular in `Colors/foreground/400` over its value 14/20 in `Colors/foreground/0`, 4 apart (`DescriptionList/item/gap`). Its `Layout` axis is `Stack` (React's default, the items 16 apart, `DescriptionList/gap`, in a column 320 wide) or `Row` (side by side 24 apart, `DescriptionList/row/gap`, each 160 wide, `DescriptionList/item/min-width`). The third item, FID, carries an `Action` after its value on the value's 20 line, the curated `copy-01` at 16 (`DescriptionList/action/icon/size`), shown by the `Action` boolean; `Label N Text` and `Value N Text` edit the words. `Show Long Value` (GAP-331), off, shows a fourth item whose value is held to its first three lines, React's `maxLines={3}`, over a `Read More` link 44 tall that starts where the value does: `Show Read More` hides the link, as code does where no words are cut, and `Read More Text` edits it.

Select **CodeBlock** and click **Build** after Curated Icons. It creates `CodeBlock` (GAP-216, decision 225), a read-only block of code as React's `CodeBlock` draws it: 320 wide and as tall as its code, 12 inside (`CodeBlock/padding`), on the control radius in `Colors/background/100`, the code 14/20 in `Colors/foreground/0` in the Primitives mono family, Fira Mono, or the file's UI font with a warning where Fira Mono cannot be loaded. Its `Overflow` axis is `Wrap` (React's default, the long line broken onto the lines under it) or `Scroll` (each line whole, clipped at the block's end). `Code Text` edits the code; the `Copy` boolean shows the copy, a 44 square 4 in from the top end (`CodeBlock/copy/inset`) with the curated `copy-01` at 16 in `Colors/foreground/400`, and the gutter that keeps the code clear of it. No colouring.

Select **ResizeHandle** and click **Build**. It creates `ResizeHandle` (GAP-530), the edge of a panel as React's `ResizeHandle` draws it: a line 1 wide in `Border/Subtle`, which is all the room it takes in a row. Its `State` axis is `Default`, the line alone; `Hover`, a drag's look too, the line 2 wide and a grip 6 by 40 half way down in `Colors/theme/600`; `Focus`, the same with a focus ring round the grip; or `Touch`, the grip in `Colors/foreground/400`. Its `Panel` axis is `Open`, or `Away At Start` or `Away At End`, a panel put away, whose handle stays at the page's edge with its grip inside. It has no text and no component property.

Select **Hotspot** and click **Build**. It creates `Hotspot` (GAP-324), the dot on the corner of the control to press, as React's `Hotspot` draws it: 8 across (`Hotspot/dot/size`) in the theme's fill with no edge, in the middle of a box 32 across (`Hotspot/size`), which is what its ripple grows to. Its `State` axis is `Rest`, the dot in a still circle 24 across (`Hotspot/circle/size`) at 25 %, or `Ripple`, a moment of the ripple. Place its middle on the control's top corner at the end of the line. It has no text and no component property.

Select **TreeSelect** and click **Build** after Curated Icons. It creates `TreeSelect` (GAP-322), a field that picks one item of a tree, as React's `TreeSelect` draws it: Select's field, on Select's own tokens, with the path to the choice in it. Its `State` axis is `Default`, `Focus`, `Error`, `Readonly` or `Disabled`; its `Content` axis is `Empty`, the placeholder, `Selected`, the path, or `Open`, at `Default` only: the tree in a list 4 under the field (`TreeSelect/list/offset`), as wide as it, 12 round its rows (`TreeSelect/list/padding`), each 32 tall (`TreeSelect/row/height`) with a corner of 4, the chosen one filled with its check at its end. `Placeholder Text`, `Value Text` and `Row 1 Text` to `Row 7 Text` edit the words; `Show Error Text` and `Error Text` say why it is in error. Code cuts a long path at its start, so the choice stays, and Figma cuts only the end: shorten the start by hand.

Select **PersonaMark** and click **Build**. It creates `PersonaMark` (GAP-106), a persona's colour as React's `PersonaMark` draws it: a diamond 12 by 12 (`PersonaMark/size`), a square turned an eighth with its points on the box's edges, drawn as a path. Its `Form` axis is `Single`, one mark, or `Group`, three marks 2 apart (`PersonaMark/gap`), as `PersonaMarkGroup` draws the personas a row is visible to. The fill is the persona's colour, product data that no variable holds: the set carries example personas' colours, and a designer overrides the fill. It has no text and no component property: the persona's name is never drawn.

Select **Skeleton** and click **Build** for loading placeholders. It creates Line, Block, and Circle shapes with variable-bound dimensions; runtime animation stays in React and product code.

Select **Surface**, **ActionCard** and **Calendar** and click **Build** for the Core parts GAP-206 found without a set. `Surface` draws React's `Surface` as its stories do, the Container corner, 16 inside (`Surface/padding`), 320 wide and the floating elevation, with a `Content Slot`; its `Variant` axis is `Solid`, `Colors/background/0` with the `Border/Subtle` edge, or `Glass`, the glass colour (`Colors/background/0`, white in Light and black in Dark) at `Effect/glass/opacity`'s 0.7 over a background blur of `Effect/glass/blur`'s 20, with an `Effect/glass/border/color` edge at `Effect/glass/border/opacity`'s 0.2. The glass fill and every edge are layers of their own, since a strength on a bound colour does not hold; Figma has no backdrop saturation. `ActionCard` is an assistant turn's rich content: its `Content` axis is `Titled`, a `Title Text` in Text XS semibold muted 8 over a `Content Slot` (`ActionCard/gap`), or `Basic`, the slot alone; it draws no surface. `Calendar` is React's month grid (decision 104) with `Mode` (`Single`, `Range`) by `Months` (`One`, `Two`), drawn in en-US for May 2026 with today the 22nd: 36 days (40 in a range, `Calendar/day/size`, `Calendar/day/size/range`) 4 apart with the Control corner, the chosen day or a range's ends on the theme fill, the days between on `Colors/theme/100`, today on `Colors/background/100`, the months either side muted, and the month buttons on the last month. It has no surface and no component property. Run Curated Icons first for its chevrons.

Select **Box** and click **Build** before heavier composition work. It creates Transparent, Surface, and Outlined examples with an editable `Content Slot`, sharing the same radius, padding, and boundary tokens used by Core surfaces.

Select **Stack** and click **Build** after Box. It creates canonical Row and Column layout examples across Gap 2, 4, and 6; broader alignment, justification, and wrapping remain product-code choices for now to avoid variant explosion.

Select **Grid** and click **Build** after Stack. It creates canonical one-, two-, three-, and four-column layout examples across Gap 2, 4, and 6 with row-major `Cell` slots for the visible preview cells. The updater consolidates each `Cell n Slot` into one shared slot property across variants, so Figma does not show conflicting property names. The slots fill flexible auto-layout rows so resizing the Grid redistributes the cells; responsive breakpoints, item spans, and dense placement stay in product code.

Select **Container** and click **Build** after Grid. It creates centered and fluid page-container examples with an editable `Content Slot`, on its `Inset` axis (`Window`, 24 a side, and `Panel`, 16) and its `Block` axis (GAP-116): `None`, as every Container drawn before it, or `Small`, `Medium` and `Large`, 16, 24 and 32 above and below (`Container/padding/y/small`, `medium` and `large`, the layout spacing steps 200, 300 and 400). Responsive breakpoints and max-width behavior remain runtime CSS concerns.

Select **Breadcrumb** and click **Build** for navigation trails. It creates Basic and Ellipsis examples with editable item text while keeping separators and the ellipsis as composition primitives.

Select **Pagination** and click **Build** for paged lists, tables, and search results. It creates Basic, Ellipsis, and Compact content variants in Small and Default sizes with editable page labels; routing, totals, and disabled edge behavior stay in product code.

Select **Accordion** and click **Build** for disclosure groups. It creates Closed and Open examples with editable trigger/content text, and the boxed form's Closed, Open, Disabled and Loading headers with an editable label and icon, while leaving Radix interaction behavior, collapsibility, and animation in product code.

Select **Curated Icons** and click **Build** to create the curated Kozmos icon source set on the `Icons` page. The first pass imports the icons `packages/icons/src/registry.ts` names (57 today) from `docs/figma-pointr-icon-catalog.json` by Pointr component key — the plugin's `KOSMOS_ICON_DEFINITIONS` is the registry's twin, and `pnpm components:contract:check` holds both to the catalog — then applies them as preferred values for Button and IconButton `Icon` instance-swap slots.

Select **Curated Icons** and click **Update** when the curated registry or Pointr source components change. It updates icon source components in place, preserves their node IDs, and keeps each nested `Pointr Source` stretched to the 24px icon bounds so resized Button/IconButton slots do not clip or overflow the source artwork.

The venue set's `Icon / utensils` and `Icon / accessibility` are Kozmos's own artwork, which the Pointr library has no outline for: the pass draws each from the SVGs the plugin carries in `KOZMOS_OWNED_ICON_SVGS`, a block `pnpm icons:native:generate` writes from `packages/icons/src/owned/icons.ts`, as an `Owned Source` frame. A category's slot offers them; a Button's does not.

The same pass draws the 23 wayfinding glyphs from Pointr Maps - Express (`Icon / elevator-up`, `Icon / shuttle` and the rest) from the SVGs the plugin carries in `KOZMOS_WAYFINDING_ICONS`, a block `pnpm icons:navigation:generate` writes from `packages/icons/src/owned/navigation-glyphs.json`, the source the code draws them from on every platform. Each is a `Wayfinding Source` frame of solid shapes, kept while its artwork is unchanged so the tints laid through it survive. They are offered to no Button, IconButton or Badge slot, which tint a stroke; DirectionStep's turns, turn-back, destination, walking, lift, escalator, stairs, ramp, entry and exit types draw them, tinted through their fills, and Itinerary and ManoeuvreCard reuse DirectionStep's marks. Run **Curated Icons → Update**, then **Update** DirectionStep, Itinerary and ManoeuvreCard.

Select **Button** and click **Build** to create the first code-aligned component set on the `Components` page. The result log includes both the internal Figma node ID and URL-safe node ID for Code Connect.

Select **Button** and click **Update** after token changes or safe Button polish. It updates the existing `Button` component set in place so the Code Connect node ID stays stable.

`State=Disabled` is drawn from the disabled pair (decision 197, GAP-218), as React draws a disabled Button: the label, icon and spinner in `Disabled/foreground`; a filled variant (Default, Destructive, Secondary, Subtle) and Ghost on `Disabled/fill`; Outline on `Surface/0` with its edge in `Disabled/foreground`; Link its words only; Glass keeps its glass and bevel. Nothing is dimmed. `State=Loading` is busy, not unavailable: the variant's own idle paint at full strength, its spinner in the label's colour. IconButton (its counter, disabled, a `Disabled/foreground` pill with `Disabled/fill` digits), SplitButton, FloatingActionButton, MapControlButton (its surface the pair's fill, on or off), TourStep's disabled Next, RoutePreviewPanel's Continue, MapEditToolbar's disabled items, ImageField's Buttons and AISearchButton (its disc and icon) draw the same. Run **Import Foundations** first, so the Kozmos Semantics collection has `Disabled/fill` and `Disabled/foreground`; until it has, the painters draw their fallbacks unbound.

`Variant=AI` (GAP-532) is the assistant's, on Button, IconButton and SplitButton: the page's words on no fill, in a still ring 2 wide (`Button/ai/stroke/width`) of AISearchButton's six colours, and the icon in the same colours from its bottom left to its top right. The ring and the icon are gradients whose stops are bound, so both follow the mode; the icon's green is `Colors/emotional/success/700`, the step nearest the share of ink the code mixes in. A SplitButton wears one ring round both halves. Disabled it is the disabled pair with no ring. Update adds the variants after the ones a set has. An icon swapped in on a board keeps the colours where its layers match; where they do not, it is black, as with any other tint.

Component updates also ensure component-level float variables for fixed geometry that is not present in the foundations payload yet: widths, heights, padding, gap, radius, stroke width, icon size, spinner size, and text size/line-height where applicable. Interactive component bounds are kept at 44px minimum across all generated sizes so Figma, React, Vue, iOS, and Android share the same touch-target contract. The repo-level source for this contract is `packages/tokens/src/component-contracts.json`; run `pnpm components:contract:check` after platform or generator changes to catch drift. Where an existing primitive/layout token has the same value, the component token aliases to it instead of duplicating a raw number. The updater applies geometry variables to generated component roots and child icon/spinner layers where the Figma runtime supports numeric variable bindings. Generated text uses the plugin Typography config (`Inter` Regular/Medium/Bold by default, with same-family, Inter, and Arial fallbacks — Inter stands in for the System family role, since Figma takes one family and the role is a stack) across components, examples, docs, and local text styles, while font size and line height still bind to component variables. The library audit checks that local text styles and generated component text match the active Typography config; after changing font settings, run **Apply Text Styles** and update any component sets that still report stale generated text. Figma does not expose font family and weight as normal variable bindings, so the resolved family and styles remain token-aligned direct typography values.

Click **Reorganize Components** after creating or updating multiple component sets if the `Components` page starts to overlap. It moves existing top-level component-set nodes into one generous measured column, using visible child bounds plus extra safety gaps for dense or wide variant sets. It does not delete, duplicate, detach, or recreate nodes, so Figma node IDs and Code Connect anchors remain intact.

Button icon-size variants expose a single `Icon` instance-swap slot. If the curated icon set exists, the slot defaults to `Icon / search-md` and prefers all local `Icon / ...` source components. If the icon set has not been built yet, the slot falls back to `Icon / Slot Default` on the `Utilities` page. Button and IconButton now recolor icon instances through direct Figma fill/stroke overrides, so the slot stays a normal swappable icon instance instead of a mask wrapper.

Select **IconButton** and click **Build** after Button is stable. It creates `IconButton` with `Variant`, `Size`, and `State` axes plus the same `Icon` instance-swap slot. Every variant is a rounded square at every size, 16 on `IconButton/radius` with Figma's corner smoothing at 60% (decision 302); FloatingActionButton stays round. Use **Update** after token or slot changes to preserve the Code Connect node ID.

Select **Counter** and click **Build** before refreshing Badge. It creates a standalone count primitive with `Tone`, `Size`, and editable `Counter Text`, so counts can be reused without being baked into Badge anatomy.

Select **Badge** and click **Build** after Counter and the Button/IconButton icon slots are stable. It creates `Badge` with `Variant`, `Size` and `Counter` axes from the React Badge API. Use **Update** after token or visual changes to preserve the Code Connect node ID. Badge exposes `Label Text`, an `Icon` instance-swap slot for icon-sized badges, and a `Counter` axis: `Counter=True` draws a live `Counter` nested instance, the end beside it (height − 20) / 2 so the counter sits concentric with the round end (decision 238). Update renames the variants a set has `Counter=False`, keeping their node ids, and adds the `Counter=True` ones.

Select **Card** and click **Build** after the core content/status primitives are stable. It creates `Card` with `Content` variants for Basic, Header, and Full card anatomy plus editable title, description, and body text. Full cards compose live `Button` instances for footer actions instead of hand-drawn button frames. Use **Update** after token or documentation changes to preserve the Code Connect node ID.

Select **TreeSection** and click **Update** (or **Build**) for a tree's section headings (GAP-151). Update builds the set when the file has none, so the owner's Update, or Update All Core, puts it in the file; once it exists, Update keeps its node id. It draws React's `TreeSectionRow`: the section's name in Tree / Section (11/14 medium) in `Colors/theme/600`, the rows' count pill after it, 6 apart (`Tree/section/gap`), at least 32 tall, 24 compact (`Tree/section/height/*`), indented by depth as a row is (depth × 20 + 8), with no surface and no divider. Its axes are `Density` (Default, Compact) and `Depth` (0, 1, 2); `Label Text`, `Count Text` and `Show Count` (on) are its properties. TreeParentItem, TreeChildItem and TreeItem take `Meta Below` (off) and `Meta Text` (GAP-107): a `Meta` line under the label in Text / XS (12/16) and `Colors/foreground/400`, `metaPlacement="below"` in code. The label and its meta share a column padded 6 (4 compact, `Tree/item/padding/y/*`) and the row hugs it above a floor of its height (`Tree/item/height/*` on Min H), so it is 48 (44 compact) with its meta and as it was without. The three row sets also take `Checkable` (off), `Checked` (off), `Disclosure Start` (on) and `Disclosure End` (off) (GAP-277): a `Checkbox` box before the leading icon, 20 square with a 1px `Border/Input` edge and radius 4, and inside it `Checkbox Checked`, the theme fill with the check mark, `checkable` and a row's `checked` in code; and a `Disclosure End` chevron (a 16 spacer on a row with no children) after the row's actions, `disclosurePosition="end"` in code. A boolean shows a layer but cannot hide another, so a designer turns Disclosure Start off and Disclosure End on. At their defaults a row is as it was.

Select **Tabs** and click **Build** after Card is stable. It creates `Tabs` with `Count`, `Active`, `State` and `Content` axes plus editable trigger labels. `Content` is `Label`, the words alone, or `Icon Over Label` (GAP-152): each trigger stacks a 20 icon 4 above its words, centred, 6 above and below, so a trigger is 56 and the list 64 (`Tabs/trigger/height/stacked`, `Tabs/list/height/stacked`, `Tabs/trigger/icon/size`, `Tabs/trigger/icon/gap`, `Tabs/trigger/padding/y`), the icon in its words' colour; `Tab 1 Icon` to `Tab 4 Icon` swap them. Use **Update** after token, copy, or focus-state changes to preserve the Code Connect node ID; on a set drawn before `Content`, Update renames today's variants `Content=Label` in place and creates the `Icon Over Label` ones. Run Curated Icons first.

Select **Stepper** and click **Build** after Tabs is stable. It creates `Stepper` with `Count` and `Current` axes plus editable step labels, using completed, current, and upcoming indicator states for short ordered flows.

Select **Tooltip** and click **Build** after Tabs is stable. It creates `Tooltip` with `Side` and `Tone` variants, editable `Content Text`, and a side-aware triangular `Tip` layer that points toward the trigger, matching the React `TooltipContent` surface, radius, border, padding, shadow, arrow, and side offset contract. `Tone` is `Default`, the popover surface, or `Inverse` (decision 192, GAP-210): its body, edge and arrow `Inverse/surface` and its words `Inverse/onSurface`, the same size. Run **Import Foundations** before the Update that adds it; Update renames the four `Side=` variants `Tone=Default` in place and adds the four `Inverse`. Use **Update** after token or copy changes to preserve the Code Connect node ID.

Select **Dialog**, **Popover**, then **Menu** for the next overlay pass. Dialog exposes Basic, Form, and Footer content variants with editable title, description, and body text, and a `Tone` axis (GAP-531) on Basic and Footer: Warning, Critical, Success and Info put the status's mark before the title and its surface at 35 % behind it, gone where the words start; Form composes live `Input` instances and footer actions compose live `Button` instances. Its close is Drawer's, borderless and grey with a 44 target, and its `Show Close` boolean, on by default, hides it, as React's DialogContent `showClose={false}` does (decision 245, GAP-360). In a Dialog, a Drawer, a BottomSheet and every other card with a button in its corner (decision 313) the card's corner is 24 and the button's 16, the button is 8 from the top and 8 from the side, out of the flow, the content is 16 in, and the title's first line is level with the button. Popover exposes `Side` variants plus editable title and description text. Menu exposes Basic, Checkbox, Radio, and Submenu content variants with editable label, item, and shortcut text. Its `External` boolean, off by default, shows the new-tab icon at the end of Basic's and Submenu's second item, as React's MenuItem `external` draws it (decision 152): Link's `link-external-01` at the menu's glyph size, 16 (`Menu/icon/size`), in the item's colour; checkbox and radio items take no `external`, so those variants carry none. **ContextMenu** (GAP-155) is Menu's panel, painted by Menu's own code with the same Content variants, texts and External boolean, so the two cannot drift, and one of its own, `Content=Header` (GAP-499): a live `Select` over the rows, the picker of what they act on; build it after Menu and Select, and Update it after theirs. Use **Update** after token, copy, or composition changes to preserve each Code Connect node ID.

Select **TourStep** and click **Build** once Button and IconButton are current, after Curated Icons. It creates `TourStep` (GAP-188), a product tour's step card as React draws it and as the MAP-64 design draws it (decision 136): Popover's surface at the panel's corner, 24, 372 wide (432 for the welcome card) with no top edge, an Arrow above its middle, and a `Content` axis of the design's states: First step (no Back), Step, Last step (Next drawn disabled, D11), Warning (the instruction in the alert tone, Back and Finish without adding), Coachmark (GAP-157: no position, progress, instruction, Back or Next) and Welcome (no Close; Don't show again, Not now and Show me the tours). Tour, title, body and instruction texts are editable and share one sample across the six variants, as a text property has one default; the position is the variant's own, as the bar beside it is; the `Instruction` and `Arrow` booleans show the instruction and the arrow; the instruction is drawn as Notice draws it, with cursor-02's pointer for info and alert-triangle for the warning; the progress is a bar with the position beside it; Back, the secondary action, Next and the dismiss link are live, exposed Button instances at Size Small, as wide as their words, the dismiss link starting where the text starts (decision 312), and Close is IconButton's Ghost with the x-close glyph, 8 from the card's top and 8 from its side (decision 313). The set draws Touch density, the only one the file has (GAP-146): compact, as the design and Pointr Cloud are, Close and the buttons are 32 and the card 12 shorter. Update after Button or IconButton changes.

After the core controls are stable, build the next field/control batch one component at a time: **PasswordInput**, **NumberInput**, **Textarea**, **Search**, **Select**, **Slider**, then **Rating**. PasswordInput mirrors the Input field contract with `State` and `Status` axes, adds a `Visibility` axis, and keeps the reveal control as a 44px target. NumberInput mirrors the Input field contract with `State` and `Status` axes, adds a `Steppers` axis, and exposes editable label, value, placeholder, and helper text, with `Show Unit` and `Unit Text` for a unit drawn after the value (GAP-098). Textarea and Search mirror the Input field contract with `State` and `Status` axes plus editable label and placeholder text; Search adds `Show Clear`, the clear at the field's end (GAP-161). Select maps to the React `SelectTrigger` API, so its Figma component exposes `Placeholder Text` but not a standalone label. Its `Content` axis is `Closed`, the trigger alone, or `Open` (GAP-164): the trigger with SelectContent 4 under it, Combobox's list and three of its rows, each `[words] [count] [check]` with the count the neutral Counter's pill; every row keeps the check's 16 at its end (an empty `Check Slot` where the row is not chosen), so the counts form one column. `Option 1 Text` to `Option 3 Text` and `Option 1 Count` to `Option 3 Count` edit them, and `Show Counts` (on) shows the counts. `Open` is drawn at `State=Default` only, with both `Status` values, since an open list is neither disabled nor the trigger's focus ring: the set is 6 `Closed` and 2 `Open` variants. Update renames a set drawn before `Content` to `Content=Closed` in place and creates the 2 `Open` variants; a `Focus` or `Disabled` `Open` variant left by an earlier run is kept and redrawn, with a warning, never removed, since instances may use it. Each Update redraws the `Open` variants' `Select Listbox` from scratch, so its layers get new ids: an instance keeps its `Option N Text`, `Option N Count` and `Show Counts` values, which are properties, but loses any other override made inside the list, and Update resets the properties' defaults to Everything 128, POI 96, Interior asset 32. Slider exposes `Label Text`, `State`, and `Status`, with focus visible shown on the thumb to match the React focus ring, and `Show Value` with `Value Text` for the readout that stays at the track's end (GAP-163). Each of Textarea, Search, Select, Slider and SegmentedControl says why it is in error (GAP-377, GAP-378): `Show Error Text`, off, shows `Error Text` 6 under the field on its error variants, 14/20 in `Emotion/danger/text`, as React says a string `error`; Select's `Open` holds none, since its list lies there. Rating exposes `Scale`, `Value` and `State` axes for editable ratings and readonly score display, with `Size` for the small marks of a line of small controls and `ThumbsUpFirst` for thumbs up before thumbs down (GAP-507).

After that batch is green, build the display/feedback primitives: **Progress**, **Spinner**, **Avatar**, **Alert**, **Notice**, then **Toast**. Progress exposes a `Value` axis for common determinate examples and `Indeterminate`, a bar with no value whose quarter-wide segment is drawn at the inline start (code sweeps it every 2 s and stills it centred under reduced motion), and a `Placement` axis: `Inline`, the 8 tall bar, or `Top`, the page's loading bar, 4 tall (`Progress/height/top`, spacing 50) and square (GAP-159). Only the bar takes `Indeterminate` and `Top`; a ring is `Inline`. Spinner exposes `Size`. Avatar exposes `Content` plus editable `Image URL`, `Alt Text`, and `Fallback` strings for Code Connect. Alert exposes `Variant`, `Title`, and `Description` and composes the React `AlertTitle` and `AlertDescription` subcomponents; a status variant is React's (decision 256): no fill of its own, its edge its emotion's fill step at 50 % as the `Alert Edge` layer (danger 600, alert 800, success 800, info 700), and its words and icon the text role, `Emotion/danger/text`, `Emotion/alert/text` and `Emotion/success/text` (a green and an amber in dark, decision 250) and Info's `Emotion/informative/text`. A field's label and message in a status are its text role too, Error's `Emotion/danger/text` (decision 255), and its value, placeholder, steppers and password toggle are as at rest; its edge and focus ring are danger 600 or the ramp's 800, as the code's `border-warning`, `border-success` and their rings are. A Notice's success edge is its fill, success 800, at 50 %. Notice (GAP-160) is React's `Notice`: `Tone` (`Warning`, `Info`, `Critical`, `Success`) and `Status` (`None`, `Progress`, `Done`), 344 wide, 12 by 8 inside the container corner, its tone's fill at 5 % and edge at 50 % (critical 60 %) as layers, a 16 mark in the tone's text role beside the `Summary` (Text / Small / Semibold, React's font-semibold summary; Alert / Title until GAP-374), the `Detail` (Alert / Description) 6 under it behind `Show Detail`, and a live outline Small Button 12 under the text behind `Show Action`; `Show Icon` off is `icon={null}`. `Progress` draws the loading arc where the mark is; `Done` ends the summary in a 16 check and draws no mark at its start. `Dismissible` (off) shows the close, x-close at 16 in the tone's text role at the summary row's end, 2 down and 8 past the row's gap (decision 243, GAP-356; `onDismiss`, its 44 target code's). Build Button first. Toast exposes Basic and Action content variants with editable title, description, and action text.

## Product / SDK Lane

The **Product / SDK** group in the Components picker builds the map, wayfinding,
and venue compositions. These are deliberately _not_ Core: POI cards, wayfinding
cards, floor selectors, map controls, and markers stay out of the domain-neutral
Core library. They still need canonical Figma nodes so
Code Connect can link React, SwiftUI, and Compose, so they live in their own
`Product / SDK` section on the `Components` page.

Build Core first. `POICard` composes a live `Button` instance and
`WayfindingCard` composes a live `IconButton` instance, so both report a
placeholder and a warning until those Core sets exist.

Each set uses a single variant axis, matching the Core layout and data-display
convention that avoids variant explosion:

- **AISearchButton** — `State` of Default and Disabled: the search row's AI
  search, a 48 circle whose ring is a 2.5 band of the six data colours around a
  43 disc, with a 16 stars-01 icon; Disabled, the disc `Disabled/fill` and the
  icon `Disabled/foreground` in one still grey ring. Run Curated Icons first.
- **The assistant** (GAP-206), five sets in this order, each after the sets it
  holds instances of. **UserMessage** — `Content` of Default (React has no
  variant): the visitor's bubble at the end of a 328 turn, the theme fill under
  the theme foreground, 16 across and 12 down on the container radius, its
  words 14/20 sizing themselves up to 85 % of the turn and wrapping there
  (their max width); `Message Text`. **AIMessage** — `Status` of Complete,
  Streaming (`Activity Text`, what the assistant is doing, in the muted
  foreground, until the reply's first word is here; decision 330) and
  TimedOut (`Timed Out Text` in the muted foreground): the same bubble in
  `Colors/background/0` with a 1 border-border; `Message Text`, and `Show Action Card` over
  an `Action Card Slot`. **AIMessageList** — `Content` of Conversation,
  Streaming and TimedOut: the thread 360 wide, 16 inside and between, its turns
  live, exposed AIMessage and UserMessage instances. **AIInputBar** — `State`
  of Empty, Filled and Disabled by `VoiceState` of Off, Idle, Connecting, Listening,
  Speaking, Unavailable and Error (decision 22): the 44 pill field, the 44
  microphone and send, a live Large IconButton (for its icon of 20) at 44 with
  send-01; Disabled is the disabled pair; `Placeholder Text` and
  `Value Text`. **AICompanionPanel** — `Content` of the thread's three: 360 by
  560, the header (stars-01 mark, `Title Text`, the close, a live IconButton
  in the neutral outline shown by `Show Close`), a `Banner Slot` shown by
  `Show Banner`, a live AIMessageList and AIInputBar. `Show Actions` (GAP-501),
  off, shows an `Actions Slot` before the close, one ghost IconButton in it.
  `Header=Panel` (GAP-506), on Conversation, is a product's own side panel's:
  no mark and no line, the title 18/28 Bold and 16 from the top. Run Curated Icons
  (send-01, microphone-01, microphone-off-01 and volume-max are UI icons,
  decision 121) and IconButton first; an Update of IconButton is followed by
  AIInputBar and AICompanionPanel, which tint the swapped icons again.
- **CategoryField** — `Tint` of Theme and the taxonomy's eight category colours:
  the search field's form once a category is chosen, 48 tall with a 28 icon, a
  15/20 label, a 22 count pill (`Show Count`) and a 32 clear. Run Curated Icons
  first.
- **DirectionStep** — `Type` of the nineteen cases: Straight, Left, Right,
  Destination, the lift, escalator and stairs up and down, LevelUp, LevelDown,
  Transition, TurnBack, Walking, Enter, Exit, RampUp and RampDown, plus
  editable instruction, distance, and duration
  text. A step is 66 tall with a distance or without. Each symbol is a 24 icon
  from the Icons page in the theme's colour, in the middle of a 32 box with
  nothing behind it (decision 315): Pointr Maps - Express's solid wayfinding glyphs, but for straight on, the level changes and the transition,
  which keep the Pointr arrows; an instance does not mirror, so a left turn
  stays a physical left turn in RTL. Run Curated Icons first.
- **FloorSelector** — `Variant` of VerticalList, HorizontalList, CompactStepper.
  CompactStepper is deprecated (decision 304): it keeps its name and node id until it
  is removed, and its own description says so. Every floor target stays 44px so it satisfies the shared touch-target contract.
  Floor identity and ordering remain product data, not Figma variants.
- **Itinerary** — `Content` of Default, NoCurrentStep and StepMetrics: a route's
  From and To captions and the steps between them, each with DirectionStep's mark
  from the Icons page, the current one semibold in the theme's 600. No surface of
  its own. Run Curated Icons first.
- **LocationPin** — the SDK's map result markers (decision 71): `Kind` of Result,
  Featured and Place by `State` of Default and Selected by `Content` of Number and
  Dot on a Result and None on a Featured tile or a Place, 7 variants. Every
  variant names every axis: a variant without one holds the whole set in error,
  with no property panel and nothing for Code Connect to read. A Result is its number in a pill on a pointer;
  a Featured place its logo in a tile with a dark rim, on a dot; a Place the
  green pin on a dot. A pin's name is its `Pin Label` layer, hidden until a design
  shows it: 12 medium with a thin outline and no pill, as the map style draws a
  name (decision 305). Products take these markers from the map style's sprites;
  Kozmos draws them for prototypes. A name is 4 under its pin. `labelPlacement` is renderer layout, not an
  axis. Like Tag, Tree and the other planned sets, it is built by the
  planned-matrix builder.
- **ManoeuvreCard** — `State` Closed and Open by `Appearance` Theme and Background:
  the current manoeuvre (DirectionStep's mark from the Icons page, the
  instruction and the detail) or, open, the itinerary's rows, over the grab bar.
  Theme is the theme's 600 with everything on it in foreground/1000; Background
  `Colors/background/0`. Glass is not drawn yet. Two axes, through the single-axis
  builder's second axis, as POIResultCard's. Run Curated Icons first.
- **ClientAppBanner** — `Layout` of Wide (560, the action beside the words)
  and Narrow (320, the action under them, as wide): Express's Client App
  Banner (GAP-206, GAP-127) on the solid surface with the Container corner and
  the floating elevation, a 48 icon showing the app's initial (fill it with
  the app's icon), `Promotion Text`, `App Name Text` and `Description Text`
  (two lines at most), a live Button and a live IconButton dismiss with
  x-close, pulled 4 inside the edge. `Show Promotion`, `Show Description` and
  `Show Dismiss` turn them off. Build Button and IconButton and run Curated
  Icons first.
- **LanguageSwitcher** — `State` of Default, Pending, Failed and Disabled: the
  map's closed language control (GAP-206, SDK-UI-003), Select's trigger at 48
  with no edge and the floating elevation, `Language Text`; Pending and
  Disabled the disabled pair, Pending with `Pending Text` under it, Failed with
  `Error Text` and a live ghost Button, Retry. The open list is Select's.
- **MapView** — `Content` of Empty and Overlay, plus editable attribution text.
  Figma models only the surface, its insets, and the overlay slot; the map canvas
  is renderer output and must not be drawn in Figma.
- **POICard** — `Content` of Basic, Media, Full. Omit the Media variant when no
  licensed venue imagery exists rather than substituting stock photography.
- **POIDetailPanel** — `Presentation` of Inline, Sheet and Panel by `GoState` of
  Ready, Finding location and Finding route (decision 248): Go while the SDK
  waits after a tap, loading, "Go" over "Finding your location…" or
  "Finding your route…" in POIDetailPanel / Go Second Line (11/14 regular, the
  estimate's type), the spinner in the arrow's place, in its own fill. Go is
  56 tall in every GoState, and the strip with it (decision 249): Ready is "Go"
  alone, centred in the 56, as the code's default story draws it, and
  `Show Estimate` (off) shows its travel estimate under it, its words
  `Estimate Text`. `Host Action` and `Host Action Text` show the product's own
  action (GAP-130). Panel is a card of its own, so its close is in its corner,
  44, 8 from the top and 8 from the side (decision 313), and Sheet's is as far
  from the sheet's corner, beside the small bar (decision 316). Inline is a card
  with no close. Go is the one coloured button; the others are black in a pale
  edge (decision 303).
  An Update renames the three variants drawn before GoState
  to GoState=Ready, keeping their node ids, and adds six.
- **POIResultCard** — the name, `Category Text`, `Meta Text` (the unit, the
  level and the building) and the logo at the end, on a corner of 16. Chosen is
  told by its fill, `Result/selected surface`; Featured by the accent edge and a
  tab in its top corner. `State` of Default, Selected, Featured and Unavailable by
  `Appearance` of Card and Row, and `LiveStatus` (decision 241, GAP-348) of
  None, Available, Busy, Unknown and Stale, a status drawn on the Default card
  and the Default row (the row POIResultGroup draws its members with): the
  place's live status under the meta, in the text style
  `POIResultCard / Live Status` (12/16 Semi Bold), Available in
  Emotion/success/text, Busy in Emotion/danger/text, Status unknown in
  Emotion/alert/text, and Stale "Busy · As of 09:36" in foreground/400. None
  draws nothing. A status's words are its own text property, so they survive
  an Update: `Available Text`, `Busy Text`, `Unknown Text`, and out of date
  `Stale Status Text` and `Stale Time Text` (one property for every status
  would draw one word on all of them: a set's text property has one default).
  Update renames the variants it has `LiveStatus=None`, keeping their node
  ids, and adds the eight statuses. The opening hours (GAP-381) are over the
  live status in the same type: `Hours Open`, `Hours Soon` and `Hours Closed`,
  each off and each with its words, one for each tone the code gives them. The
  walk is under the logo, 14/20: `Travel Time`, or `Nearby` in the success
  text role, both off. An unavailable result draws them in the disabled grey.
- **RouteProgressRail** — `Content` of the step disc's Start, Midway, Arriving,
  Unknown and Waypoints, and the route mode's ActiveLeg (static),
  WalkingWithinLeg, AtTransition, AfterTransition, RoutePositionUnknown,
  ThemeRoute, GuidancePaused, LiveStart, NextWaypointAndPoints and StepFree
  (decision 237): the 4 bar with plain dots at its ends, the active leg (theme
  or the theme-to-success gradient), the still flow, the next waypoint as
  DirectionStep's mark on the bar and the rest ahead as points, and the
  visitor's marker over them, the walking figure (`walk-cycle3`) or in
  StepFree the wheelchair (`wheelchair-accessible`). Run Import Foundations
  and Curated Icons first.
- **RouteSummary** — `State` of Preview and Active, with editable time and
  distance. Preview is the estimate over a full-width Start. `End Route` (off) shows End on Active, as `onEndRoute` does
  (decision 314): a 48 icon button in the middle of the card's height, 8 from
  the top, the foot and the side, on a card 66 tall. Off, the card is 16 in all
  round and 82 tall. The symbol is DirectionStep's, 24 in a clear 32 box.
  `Layout` (GAP-371) is `Estimate`, all of that, or `Navigation`, on Active
  alone: the way itself, as the code draws it given a destination.
  `Destination Text` (20/25 Semi Bold) over its `LiveStatus` (decision 241, in
  POIResultCard's words and colours at 14) and `Location Text`, then
  `Duration Text`, `Route Distance Text` and, at the end, `Arrival Text`, 15 on
  22.5. Its `End Route` is the outline Button in the danger ink, 44, in the
  card's corner and level with the name. The card is the one on its own: the
  shell's panel hosts the same without a card, and its picture, progress and
  actions are the app's to put there. Update renames the two it has
  `Layout=Estimate, LiveStatus=None`, keeping their node ids.
- **RouteOptionCard** — `State` of Default, Selected, Warning and Unavailable:
  the way of travelling with its icon, over `Option Duration Text` and
  `Option Meta Text`, the distance; a warning stands at the end. Unavailable is
  the disabled grey. **RoutePreviewPanel** — `Status` of the five
  RouteReadiness values: where to, then a row of live RouteOptionCard instances
  and their count, or why there is none, over Back and Continue. It draws no
  surface of its own.
- **RoutingInputGroup** — `Content` of TwoPoints and ThreePoints: the points'
  marks, the fields, the swap (two points only), the add, and a stop's remove.
- **FeedbackCard** — `State` of Default, Submitting and Success. The send is
  off until there is a star, and while it sends.
- **WayfindingCard** — `Content` of Basic and Titled. `Input Row` (off) shows
  WayfindingInputRow: the origin and the destination, their marks and the swap.
  Compose route content into the slot instead of extending this set.

The map and route parts (GAP-206) hold instances of other Kozmos sets, so they
run after them: Core's sets first, then POIResultCard before POIResultGroup and
RouteLocationField before RouteSetupPanel, as Update All Product / SDK does.

- **MapStatusPill** — `Tone` of Neutral, Progress, Success, Danger and Warning
  (decision 39): the map controls' surface, 48 tall, the 12/15 words in
  foreground/300. Progress is the loading ring, 20; Success a check and the words
  in Emotion/success/text; Danger a warning triangle in Emotion/danger/text;
  Warning, Turn Back, Emotion/alert/fill under Emotion/alert/onFill. Status Text
  and Show Mark.
- **MapAttribution** — `Appearance` of Map and Surface: the brand slot over one
  line of 11/14 credits, in Map attribution/text on the map (its halo is a
  text shadow Figma cannot bind) and the ink on the surface. Show Brand, on by
  default, and Show Credits, off by default: a phone draws the Pointr logo
  alone unless the product turns the credits on (decision 246), so a board
  that shows the credits turns it on.
- **MapInfoPanel** — `Content` of Default, ExpandedFAQ and Minimal: the
  title, the introduction, an Accordion FAQ, the credits, a Link and the
  versions, with a ghost IconButton close.
- **POIResultGroup** — `State` of Collapsed and Expanded: POIResultCard Row
  instances (the row with `LiveStatus=None`) under one edge, divided, over the
  Show more or Hide toggle.
- **RouteLocationField** — `State` of Search, Loading, Empty, Error and
  Resolved: the label over a Combobox (its own label hidden, as React's is)
  or the resolved place in its box, with a ghost Button action.
- **RouteSetupPanel** — `State` of Incomplete, Ready and Pending by
  `Presentation` of Hosted and Standalone: two RouteLocationField instances
  and the Continue Button, disabled until Ready. Standalone's close is in the
  card's corner (decision 313); Hosted's is in the header's row. It is drawn,
  44 with an X of 24, a size IconButton does not have.
- **ArrivalPanel** — `State` of Default and Pending by `Presentation` of
  Hosted and Standalone: the destination, the journey as travelled and Done.

Use **Update** rather than **Build** after the first pass so the Code Connect node
IDs stay stable, exactly as with Core sets.

## Dashboard Lane

The **Dashboard** group builds Pointr Cloud's web modules, which ship from
`@kozmos-ds/react/dashboard` and exist in React only (decision 183). They live
in their own `Dashboard` section on the `Components` page, after Platform /
Form-Factor, and **Update All Product / SDK** updates them with the rest.

- **BrandLoader** — Pointr Cloud's brand loader (CLOUD-UI-008, decisions 133
  and 176): `Overlay` of False, the loader alone in its 120 box
  (`BrandLoader/size`), and True, the loader centred on Backdrop's example
  scrim, 320×180 in `Overlay/Scrim`. A frame cannot ripple, so the set draws
  the still state, as reduced motion draws it: the first ring at rest round
  the pin, 108 (`BrandLoader/ring/size`) and 6 thick
  (`BrandLoader/ring/stroke/width`, border-width lg + md), and the pin,
  `marker-pin-01` at 32 (`BrandLoader/pin/size`), both in the theme fill, theme
  500 (decisions 176 and 59). The second ring is a hidden `Second Ring` layer
  at its ripple's start, 40 and 4 thick (`Border Width/lg`). React's `label` is
  screen-reader text, never drawn, so the set has no text property. Run
  Curated Icons first.
- **PropertyField**, **OpeningHoursEditor**, **RatingEditor** and
  **KeyValueList** — Pointr Cloud's property editors (CLOUD-UI-004, decisions
  177–181). PropertyField is the frame (`Removable` True or False, a `Name`
  text property, a `Content Slot` for the editor); OpeningHoursEditor's
  `State` is Default, Overnight (+1 day) or Mixed; RatingEditor's is Default
  (with its preview, Rating's own Readonly instance at Value=4.5 when the
  Rating set has half values, else 4, and the words wrapped under it whole),
  Error or Mixed;
  KeyValueList's is Default, Empty or Mixed. Their fields are drawn as Core's
  fields look, not nested, so an Update keeps their words. Run Core and
  Curated Icons first.
- **PropertyPicker** — Pointr Cloud's "+ Add additional field" (CLOUD-UI-003,
  decision 133): the subtle Button (GAP-200) in Cloud's 368 column and, 4
  below, the popup on Popover's surface, 12 in: the labelled search, the
  Suggested and Others tabs, the property rows (name over type and
  description, as Listbox draws an option's description) and the Custom field
  ghost Button. `State` is Closed, Open, Suggested and Empty (a search that
  finds nothing); `Label` is the button's words, React's `label`. The rows are
  examples: in code they are data. Run Curated Icons first.
- **MapEditToolbar** — Pointr Cloud's map edit toolbar (CLOUD-UI-005,
  decisions 139 and 151): `Mode` is each of Cloud's seven toolbars (Create,
  Draw Polygon, Draw Circle, Draw Point, Geometry Set, JSON, Edit Existing),
  drawn with Cloud's items, and `Overflow` True draws it on a 320 map, the
  items that do not fit behind More. A card of `Surface/0` with no edge, 60
  tall (`MapEditToolbar/height`), padding 6 and 8, corner 16, the floating
  elevation; items 48 tall and at least 56 wide, each hugging its label as
  React's do (`MapEditToolbar/item/*`, the width their minimum), a 24 icon
  over an 11/14 label (MapEditToolbar / Label); a chosen tool is the theme fill, a disabled
  item the disabled pair (`Disabled/fill` under `Disabled/foreground`); dividers `Border/Subtle`, 32 tall. Its icons are UI
  icons the Pointr library holds (decision 121); run Curated Icons first.
- **ImageField** — Pointr Cloud's image field (CLOUD-UI-004's image part,
  decisions 133 and 183): a bordered group 368 wide, the `Label` text property
  in Field / Label and the count in Field / Meta; one image, a 120 × 68 (16:9)
  thumbnail beside its alt-text Input slot and its Preview (`eye`), Frame
  (`crop-01`) and Remove (`trash-01`) ghost icon buttons; the FileUpload slot,
  112 tall; and the URL row, an Input slot and an outline Add. `State` is
  Default, Full (the count at max, the drop zone and URL field the disabled pair, Add a
  disabled Button) and Disabled (Frame, Remove and Add disabled, the disabled
  pair, Preview enabled, and the slots as Full's; the field itself as it is). The cropper and the full-screen preview
  are dialogs React opens, not drawn. Run Curated Icons first: it carries
  `crop-01` from the Pointr icon library, which the Frame button draws.

Click **Document Components** after the component audit is green. This creates a generated `Docs` page with a side-by-side documentation grid for every generated component set, adds title, category, usage, properties, Code Connect, accessibility notes, and a small live preview, and refreshes each component set's Figma description field from the same documentation source. The docs preview uses representative examples instead of blindly sampling the first variants, so Badge previews avoid icon-size label clipping. The source component sets stay on the `Components` page so existing node IDs and Code Connect links remain stable. If an older run created split `Docs / ...` pages, the next documentation run removes those generated pages.

Click **Build Surface QA** after the component audit is green and before closing Core v1. It creates or refreshes the generated `QA / Transparent Surfaces` page with Light/Dark `Surface/0` panels and representative product-map panels labeled `fill-extrusion` and `symbol_label`. The page uses live instances from the canonical component sets so Button, IconButton, Badge, fields, selection controls, Progress, and Spinner can be reviewed on the surfaces that produced the audit advisories without changing component node IDs. `Audit Library` also checks those live QA instances against their host surface fills, so dark-on-dark transparent or glass regressions are reported as `surface-contrast` issues.

Use **Audit Library** after designer edits or component builds. It produces a JSON report in the plugin log with:

- Page counts
- Top-level page node samples and unexpected top-level nodes on the `Components` page
- Variable collection summaries
- Component set summaries
- Variant axes
- Component property keys
- Variable binding counts
- Bound variable field coverage for color, layout, sizing, spacing, radius, and typography fields
- Accessibility warnings
- Light/Dark contrast checks for text and icon/control layers
- Icon source count and icon slot integrity
- Icon source sizing and constraint issues
- Transparent surface QA page coverage when the generated QA page exists
- Composition integrity warnings for composite components that still contain cloned Button/Input frames instead of live nested instances

Use **Copy Log** to copy that JSON for review. If the Figma iframe blocks the Clipboard API, the plugin falls back to legacy copy and then selects the log text so `Cmd+C` still works.

## Expected Payload

The payload is generated by `scripts/figma-build-foundations-payload.mjs` and contains:

- Target file metadata
- Planned pages
- Variable collections and modes
- Figma variable candidates with CSS, iOS, and Android syntax metadata
- Style/documentation-only token records

Run the plugin again after regenerating the payload to update existing variables in-place.
