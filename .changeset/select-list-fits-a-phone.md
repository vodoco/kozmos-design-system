---
"@kozmos-ds/react": patch
---

Select's open list (`position="popper"`, the default) is no taller than the room the popper gives it on the side it opens to, `--radix-select-content-available-height`, and 384 at most as before, so on a phone's short screen it stays on the screen and scrolls inside (GAP-314). It was a fixed `max-h-96`, which ran 73 to 80px off an iPhone 15's screen.
