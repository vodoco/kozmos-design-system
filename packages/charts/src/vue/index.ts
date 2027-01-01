import {
  computed,
  defineComponent,
  h,
  useId,
  type PropType,
  type SlotsType,
} from "vue";
import {
  chartSummary,
  numberFormat,
  placesSummary,
  type BarDirection,
  type BarLayout,
  type ChartPoint,
  type ChartSeries,
  type DonutPart,
  type FormatValue,
} from "../core";
import {
  boxOf,
  donutChart,
  mapLegend,
  partUnder,
  plotChart,
  scrollTable,
  stepUnder,
  widthsOf,
  type DonutSize,
  type PlotModel,
} from "../draw";
import type { MapChart } from "../map";
import {
  useLocale,
  usePart,
  useReader,
  useSizes,
  useWidth,
} from "./composables";
import { toVue } from "./render";

export {
  foldSmall,
  type BarDirection,
  type BarLayout,
  type ChartPoint,
  type ChartSeries,
  type ChartTone,
  type DonutPart,
  type FormatValue,
} from "../core";
export type { DonutSize } from "../draw";

const table = { onKeydown: scrollTable };

const chartProps = {
  /** What the chart is of, for a screen reader. A title beside it is the app's own. */
  label: { type: String, required: true },
  /**
   * The chart in a sentence or two, said with its name. Written in English
   * when it is left out, from the chart's numbers.
   */
  summary: { type: String, default: undefined },
  /** The drawing, or the same numbers as a table. A screen reader always has the table too. */
  view: { type: String as PropType<"chart" | "table">, default: "chart" },
  /** What a step is, such as "Day": the table's first column. */
  stepLabel: { type: String, default: undefined },
  /** Said in place of a chart with nothing measured. */
  emptyLabel: { type: String, default: "No data" },
  /** The language numbers are written in, the page's own by default. */
  locale: { type: String, default: undefined },
  /** Writes a value everywhere the chart shows one. Whole numbers in the locale by default. */
  formatValue: { type: Function as PropType<FormatValue>, default: undefined },
} as const;

const plotProps = {
  ...chartProps,
  /** The steps, in order: a day, a floor, a month. */
  data: { type: Array as PropType<readonly ChartPoint[]>, required: true },
  /** What is measured at each step, in the order it is drawn. */
  series: { type: Array as PropType<readonly ChartSeries[]>, required: true },
  /** The plot's height in px, its axis's names not counted. */
  height: { type: Number, default: undefined },
} as const;

interface PlotInput {
  label: string;
  summary?: string;
  view: "chart" | "table";
  stepLabel?: string;
  emptyLabel: string;
  locale?: string;
  formatValue?: FormatValue;
  data: readonly ChartPoint[];
  series: readonly ChartSeries[];
  height?: number;
}

/** What both charts with steps do: measure themselves, and read what is under a pointer. */
function usePlot(
  props: Readonly<PlotInput>,
  own: () => Pick<
    PlotModel,
    "kind" | "layout" | "area" | "domain" | "totalLabel"
  >,
) {
  const id = useId() ?? "";
  const locale = useLocale(() => props.locale);
  const format = computed(
    () => props.formatValue ?? numberFormat(locale.value),
  );
  const numbers = usePart();
  const names = usePart();
  const total = usePart();
  const reader = useReader(() => ({
    count: drawn.value.count,
    along: drawn.value.along,
    under: (event, control) => stepUnder(drawn.value, event, control),
  }));
  const width = useWidth(reader.element);
  const numbersWidth = useWidth(numbers.element);
  const nameWidths = useSizes(names.element, widthsOf, () =>
    props.data.map(({ label }) => label).join("\n"),
  );
  const totalSize = useSizes(total.element, boxOf);
  const drawn = computed(() =>
    plotChart({
      ...own(),
      label: props.label,
      view: props.view,
      stepLabel: props.stepLabel,
      emptyLabel: props.emptyLabel,
      data: props.data,
      series: props.series,
      height: props.height,
      format: format.value,
      id,
      summary:
        props.summary ?? chartSummary(props.data, props.series, format.value),
      width: width.value,
      nameWidths: nameWidths.value,
      numbersWidth: numbersWidth.value,
      totalSize: totalSize.value,
      at: reader.step.value,
      open: reader.open.value,
    }),
  );
  const parts = {
    control: reader.control,
    numbers: { ref: numbers.tie },
    names: { ref: names.tie },
    total: { ref: total.tie },
    table,
  };
  return () =>
    h(
      "figure",
      { class: "kozmos-chart", "aria-label": props.label },
      drawn.value.children.map((child) => toVue(child, parts)),
    );
}

/**
 * Bars, for amounts side by side: one series, several as parts of one bar, or
 * several bars at each step. Its axis always starts at zero.
 */
export const KozmosBarChart = /* @__PURE__ */ defineComponent({
  name: "KozmosBarChart",
  props: {
    ...plotProps,
    /** `up` from a baseline at the foot, or `along`, a row a step, for long names. */
    direction: { type: String as PropType<BarDirection>, default: "up" },
    /** Several series as parts of one bar, or bars side by side. */
    layout: { type: String as PropType<BarLayout>, default: "parts" },
    /** What a bar's parts come to, in the tooltip and the table. */
    totalLabel: { type: String, default: "Total" },
  },
  setup: (props) =>
    usePlot(props, () => ({
      kind: props.direction,
      layout: props.layout,
      totalLabel: props.totalLabel,
      area: false,
      domain: undefined,
    })),
});

/** Lines, for what changes over time. A value that is missing breaks its line. */
export const KozmosLineChart = /* @__PURE__ */ defineComponent({
  name: "KozmosLineChart",
  props: {
    ...plotProps,
    /** Tints the room between each line and its baseline. */
    area: { type: Boolean, default: false },
    /** Where the axis starts and ends, in place of zero and a round number. */
    domain: {
      type: Array as unknown as PropType<readonly [number, number]>,
      default: undefined,
    },
  },
  setup: (props) =>
    usePlot(props, () => ({
      kind: "line",
      layout: "parts",
      totalLabel: "",
      area: props.area,
      domain: props.domain,
    })),
});

/** The parts of one whole, six at most. `total` is what stands in its middle. */
export const KozmosDonutChart = /* @__PURE__ */ defineComponent({
  name: "KozmosDonutChart",
  props: {
    ...chartProps,
    /** The parts of the whole, clockwise from the top. */
    parts: { type: Array as PropType<readonly DonutPart[]>, required: true },
    /** What the middle's number counts, such as "levels". */
    totalLabel: { type: String, default: "" },
    /** 144 across, or 192. */
    size: { type: String as PropType<DonutSize>, default: "md" },
    /** The table's column of amounts. */
    valueLabel: { type: String, default: "Value" },
    /** The table's column of shares. */
    shareLabel: { type: String, default: "Share" },
  },
  slots: Object as SlotsType<{ total: Record<string, never> }>,
  setup(props, { slots }) {
    const id = useId() ?? "";
    const locale = useLocale(() => props.locale);
    const format = computed(
      () => props.formatValue ?? numberFormat(locale.value),
    );
    const reader = useReader(() => ({
      count: props.parts.some(({ value }) => value > 0)
        ? props.parts.length
        : 0,
      along: "both",
      under: (event, control) =>
        partUnder(props.parts, props.size, event, control),
    }));
    return () => {
      const { children } = donutChart({
        parts: props.parts,
        size: props.size,
        ownTotal: slots.total !== undefined,
        totalLabel: props.totalLabel,
        label: props.label,
        summary: props.summary,
        view: props.view,
        id,
        stepLabel: props.stepLabel,
        valueLabel: props.valueLabel,
        shareLabel: props.shareLabel,
        emptyLabel: props.emptyLabel,
        format: format.value,
        locale: locale.value,
        at: reader.step.value,
        open: reader.open.value,
      });
      return h(
        "figure",
        { class: "kozmos-chart", "aria-label": props.label },
        children.map((child) =>
          toVue(
            child,
            { control: reader.control, table },
            { total: () => slots.total?.({}) ?? [] },
          ),
        ),
      );
    };
  },
});

/** What the colours or the sizes of a chart on a map stand for, and its places as a table. */
export const KozmosMapChartLegend = /* @__PURE__ */ defineComponent({
  name: "KozmosMapChartLegend",
  props: {
    ...chartProps,
    /** What `spacesByValue`, `heatmap`, `placesByValue` or `flows` answered. */
    chart: {
      type: Object as PropType<Pick<MapChart, "legend" | "rows">>,
      required: true,
    },
    /** The table's column of values. */
    valueLabel: { type: String, default: "Value" },
    /** The cool end of a heatmap's colours. */
    lessLabel: { type: String, default: "Less" },
    /** The warm end. */
    moreLabel: { type: String, default: "More" },
  },
  setup(props) {
    const id = useId() ?? "";
    const locale = useLocale(() => props.locale);
    const format = computed(
      () => props.formatValue ?? numberFormat(locale.value),
    );
    return () =>
      h(
        "figure",
        { class: "kozmos-chart", "aria-label": props.label },
        mapLegend({
          chart: props.chart,
          valueLabel: props.valueLabel,
          lessLabel: props.lessLabel,
          moreLabel: props.moreLabel,
          label: props.label,
          summary:
            props.summary ?? placesSummary(props.chart.rows, format.value),
          view: props.view,
          stepLabel: props.stepLabel,
          emptyLabel: props.emptyLabel,
          format: format.value,
          id,
        }).map((child) => toVue(child, { table })),
      );
  },
});
