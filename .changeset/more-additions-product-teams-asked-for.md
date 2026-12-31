---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
"@kozmos-ds/tokens": minor
---

More additions product teams asked for. Each is off until you ask for it:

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
