# @kozmos-ds/charts

Kozmos's charts for React and Vue: a donut, bars and lines, and charts on a MapLibre map. Internal: it is not on npm, and
stays private until its owner decides on a first release.

```tsx
import "@kozmos-ds/styles/style.css";
import "@kozmos-ds/charts/style.css";
import { BarChart } from "@kozmos-ds/charts";

<BarChart
  label="Visits a day"
  stepLabel="Day"
  data={[
    { id: "mon", label: "Mon", values: { visits: 820 } },
    { id: "tue", label: "Tue", values: { visits: 940 } },
  ]}
  series={[{ id: "visits", label: "Visits" }]}
/>;
```

Vue's are `KozmosBarChart`, `KozmosLineChart` and `KozmosDonutChart` in `@kozmos-ds/charts/vue`, with the same props. Both
stand inside a `ThemeProvider`, whose tokens their stylesheet reads.

| Part         | For                                                         | Its own props                                                           |
| ------------ | ----------------------------------------------------------- | ----------------------------------------------------------------------- |
| `BarChart`   | amounts side by side: one series, a bar's parts, or several | `direction` up or along, `layout` parts or beside, `totalLabel`         |
| `LineChart`  | what changes over time; a missing value breaks the line     | `area`, `domain`                                                        |
| `DonutChart` | the parts of one whole, six at most (`foldSmall` folds)     | `parts`, `total`, `totalLabel`, `size` 144 or 192 across, table columns |

- **Colours** come from the order the series are in, so a series keeps its colour when a chart is drawn again. A series
  with a `tone` takes that state's colour, and always its glyph too: no state is told by colour alone.
- **Reading.** A pointer over a chart, a finger on it, or the arrows from its one Tab stop say a step's numbers. Escape
  ends it.
- **Words.** `label` names the chart and `summary` says it in a sentence; left out, an English one is written from the
  highest and the lowest. A screen reader always has the numbers as a table, and `view="table"` shows it to everyone.
- **Numbers** are written in the page's language, or in `locale`, or by `formatValue`.
- Lengths that hold words grow with the text size.

`@kozmos-ds/charts/map` has spaces by value, a heatmap, places by value, and flows and paths, as MapLibre sources and
layers in plain JSON, each with its legend and the rows of its table. It loads no map: the app adds the layers to the map
it has, and `MapChartLegend` beside it (`KozmosMapChartLegend` in Vue). Colours come in as hex, since a map's layer can't
read a token's name; `pageColours(element)` reads Kozmos's, in the page's own theme.

## How it is made

- `src/core` reckons: axes, bars, lines, the donut's segments, the colour order, the words. It draws nothing, and
  `fixtures/charts.json` holds what it answers, for SwiftUI's and Compose's charts to be tested against.
- `src/draw` says which elements a chart is made of, once, for React and for Vue.
- `src/react` and `src/vue` hand those elements to their framework and listen to the pointer and the keys.
- `src/style.css` is the look.

`pnpm test` runs the reckoning, the server's page and the size limits, after a build. `pnpm test:charts`, from the
repository's root, runs the browser tests in Chromium, Firefox and WebKit, or in the one `ADAPTIVE_BROWSER` names.
