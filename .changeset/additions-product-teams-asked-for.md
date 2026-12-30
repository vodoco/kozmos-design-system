---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

Additions product teams asked for. Each is off until you ask for it, but for one fix:

- **Tree:** with `metaPlacement="below"` a row's meta stands 4 under its name. It stood straight under it, so a Tag there touched the name. Such a row is 4 taller; a row with no meta is as tall as it was.
- **NavigationItem:** `badgeVariant="count"` or `"dot"` draws a rail item's `badge` on its icon's corner, where it was a line under the label. A count reads "3" or "99+" and never covers the icon; a dot stands for the words you give in `badge`. Both are read after the item's name.
