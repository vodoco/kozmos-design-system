---
"@kozmos-ds/react": patch
---

Select's open list scrolls in the listbox its trigger controls (GAP-337). Radix scrolled the options in a `role="presentation"` viewport inside the listbox, so axe's `scrollable-region-focusable` flagged a long list, and any list on a small screen: its exemption for a combobox's popup covers only a scroller that is itself the listbox the trigger's `aria-controls` names. The viewport is now that listbox, with the list's id, and the panel around it, which holds the scroll buttons and draws the fill, is `role="presentation"` with no id. The keyboard, typeahead and what a screen reader hears of the options are unchanged; a product that found Select's list by `role="listbox"` and read the panel's box or classes from it now reads the listbox's parent. `@kozmos-ds/vue`'s `KozmosSelectContent` draws the same, in its next prerelease.
