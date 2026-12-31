---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

The stylesheet is half a kilobyte smaller, compressed. Eight copies of a BottomSheet's title rule, which no browser could read, are gone. A sheet's hidden title no longer takes the padding of a shown one.
