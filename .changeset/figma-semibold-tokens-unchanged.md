---
---

`@kozmos-ds/tokens` needs no release for GAP-374: the only change under it is a note in `src/component-contracts.json` (CategoryField's label is drawn Inter Semi Bold in Figma now), a file its build never reads and its package never ships (`files` is `dist`); only the repository's contract checks read it. The change is the Figma importer's, which is not published.
