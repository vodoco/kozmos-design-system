# @kozmos-ds/charts

## 0.1.0

### Minor Changes

- 3f69e6f: The first release: Kozmos's charts for React and Vue, in a package of their own, so an app without charts pays for none.
  - **BarChart, LineChart and DonutChart.** They take your numbers and the words for them, and draw them in the theme's colours, light and dark, right to left, and at the reader's text size. A gridline makes way for a bar's number. In Vue they are `KozmosBarChart`, `KozmosLineChart` and `KozmosDonutChart`, from `@kozmos-ds/charts/vue`.
  - **Read by everyone.** A pointer, a finger or the arrow keys say a step's numbers. A screen reader has them as a table, and `view="table"` shows the table to everyone. A state has its mark and its name as well as its colour.
  - **Charts on a map,** from `@kozmos-ds/charts/map`: spaces by value, a heatmap, places by value, and flows, as MapLibre sources and layers in plain JSON. It loads no map: your app adds the layers to the map it has, and `MapChartLegend` beside it.
  - Import `@kozmos-ds/styles/style.css` and `@kozmos-ds/charts/style.css`, and draw inside a ThemeProvider.

### Patch Changes

- f9a4f89: A chart inside a kiosk's density grows its gaps with the rest of it in Safari, as it does in other browsers.
