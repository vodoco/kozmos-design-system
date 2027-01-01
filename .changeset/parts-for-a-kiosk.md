---
"@kozmos-ds/react": minor
"@kozmos-ds/product-contracts": minor
"@kozmos-ds/styles": minor
"@kozmos-ds/tokens": minor
---

A kiosk, a screen on a stand that many people use: a size of its own, a map shell for it, and the parts it needs. None of this changes a screen of yours until you ask for it.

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
