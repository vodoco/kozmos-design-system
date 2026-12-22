---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

MapAttribution's credits line scrolls sideways only. Firefox lays the line out a pixel taller than its box, so it could be scrolled up and down by that pixel, in React and in Vue, and an accessibility check read credits with no link in them as a scroller no keyboard could reach. It draws as it did, and credits longer than their space still scroll sideways and are still a Tab stop.
