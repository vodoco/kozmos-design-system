---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

SearchBar's disabled and read-only states take the natives' look (decision 267, the owner's ruling of 20 Dec 2026, GAP-494). A disabled bar draws its query in the muted foreground, as Search does; read only, the query is as it was. The clear, inert while the bar is disabled or read only, is its 24 grey mark at half opacity, and no longer draws decision 197's disabled fill over the whole 44 button, a disc as tall as the bar. The classes come from a new shared recipe, `recipes/search-bar.ts`, so Vue's SearchBar, React's through the bridge today, draws the same. `@kozmos-ds/styles` carries the two owned rules (`kozmos-searchbar-input`'s disabled colour, `kozmos-search-clear`'s inert look) and the new `kozmos-search-clear-mark` class.
