---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
"@kozmos-ds/tokens": patch
---

ManoeuvreCard sizes itself by its own width (decision 235). Wherever the card is 343 wide or more — a 375pt phone's
card and every wider screen — it is the large card: the instruction 24 on 30, medium; the time and distance 17 on
22; a 40 glyph. Below that it keeps today's sizes (20/25 semibold, 14/20, a 24 glyph). The card is a CSS container,
so a split screen or a narrow column gets the size its card has room for. The component contracts gain
`manoeuvreCard`, which holds both sizes. The navigation examples gain a phone with a route notice between step-free
and the floors.
