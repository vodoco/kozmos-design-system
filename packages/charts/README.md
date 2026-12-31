# @kozmos-ds/charts

Kozmos's charts: a donut, bars and lines, and charts on a MapLibre map. Internal: it is not on npm, and stays private
until its owner decides on a first release.

What is here so far has no look of its own. It is the reckoning the drawn charts stand on, on React, Vue, SwiftUI and
Compose alike:

- `@kozmos-ds/charts`: value axes, bars and their parts, lines with gaps, the donut's segments, the order series take
  their colours in, and the step an arrow key goes to.
- `@kozmos-ds/charts/map`: spaces by value, a heatmap, places by value, and flows and paths, as MapLibre sources and
  layers in plain JSON, each with its legend and the rows of its table. It loads no map: the app adds the layers to the
  map it has. Colours come in as hex, since a map's layer can't read a token's name.

`fixtures/charts.json` holds what this code answers for a set of cases. The phones' own tests are to read the same file.
After a change, `npx vitest run -u` writes it again: read the difference before you commit it.

No D3, and no other dependency. `tests/map.test.ts` runs every layer through MapLibre's own validator, and
`tests/colour-order.test.ts` measures the order of colours on the tokens as they are.
