import {
  Comment,
  defineComponent,
  Fragment,
  h,
  isVNode,
  normalizeClass,
  onMounted,
  onUpdated,
  Text,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  AlertTriangle,
  Check,
  InfoCircle,
  TurnBack,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  MAP_STATUS_PILL_CLASS,
  MAP_STATUS_PILL_MARK_CLASS,
  MAP_STATUS_PILL_MAX_CHARACTERS,
  MAP_STATUS_PILL_WORDS_CLASS,
  mapStatusPillLive,
  mapStatusPillTooLong,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { spinnerArc } from "../Spinner/SpinnerArc";
import { drawn } from "../drawn";

type Tone = "neutral" | "progress" | "success" | "danger" | "warning" | "info";

/** Each tone's own mark, as React's MARK: `neutral` has none. */
const MARK: Partial<Record<Tone, () => VNode>> = {
  progress: () => spinnerArc({}),
  success: () => h(Check),
  danger: () => h(AlertTriangle),
  warning: () => h(TurnBack),
  info: () => h(InfoCircle),
};

let warnedLongStatus = false;

/**
 * The plain text the words say, as React's `textOf` reads a node: strings
 * and numbers, through arrays, elements and what a part is given to draw.
 */
function textOf(node: unknown): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (!isVNode(node) || node.type === Comment) return "";
  const children = node.children as unknown;
  if (
    children !== null &&
    typeof children === "object" &&
    !Array.isArray(children) &&
    typeof (children as { default?: unknown }).default === "function"
  )
    return textOf((children as { default: () => unknown }).default());
  return textOf(children);
}

/**
 * Whether the words say anything: React's `children` that is neither
 * null, false nor "". An empty slot, one that draws only comments (`v-if`)
 * or nothing but an empty text, says nothing.
 */
const says = (nodes: VNode[] | undefined): boolean =>
  (nodes ?? []).some((node) =>
    !isVNode(node)
      ? node != null && (node as unknown) !== false && (node as unknown) !== ""
      : node.type === Comment
        ? false
        : node.type === Fragment
          ? says(node.children as VNode[])
          : node.type === Text
            ? String(node.children) !== ""
            : true,
  );

/**
 * Vue's counterpart of React's MapStatusPill: one map status, a compact pill
 * over the map in one of six tones (decision 39) — PositionStatus,
 * Downloading Content and Turn Back, the step-free route being calculated
 * (GAP-102) and a route notice while navigating (GAP-338). It draws the
 * `<div>` React's draws from the same recipe (`recipes/map-status-pill.ts`),
 * under a touch KozmosDensityScope (decision 89): the map controls' surface,
 * owned CSS keyed to `data-tone`, the tone's mark (or the `icon` slot's;
 * an `icon` slot that draws nothing draws no mark, React's `icon={null}`)
 * beside the words of the default slot, three lines at most.
 *
 * It is a live region throughout, `role="status"` (polite) unless `live`
 * says `assertive` (`role="alert"`) or `off`; with no words it draws
 * nothing in it and keeps it, so a product that keeps it rendered has its
 * first words read too. Past `MAP_STATUS_PILL_MAX_CHARACTERS` (60) it warns
 * once in development, as React's does. Attributes land on the pill; an
 * app's `role` wins.
 */
export const KozmosMapStatusPill = defineComponent({
  name: "KozmosMapStatusPill",
  inheritAttrs: false,
  props: {
    /** How the pill reads (decision 39). */
    tone: {
      type: String as PropType<Tone>,
      default: "neutral",
    },
    /** How loudly a change is announced: polite, assertive or off. */
    live: {
      type: String as PropType<"off" | "polite" | "assertive">,
      default: "polite",
    },
  },
  slots: Object as SlotsType<{
    /** Replaces the tone's own mark; a slot that draws nothing draws no mark. */
    icon?: () => VNode[];
    /** The words. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    // The words' length, read as they are drawn; checked once the drawing
    // is in the page, as React's effect checks it after its commit. The
    // warning is once a page, so checking again after every update says
    // what React's effect on [length] says.
    let length = 0;
    const warn = () => {
      if (
        process.env.NODE_ENV === "production" ||
        warnedLongStatus ||
        length <= MAP_STATUS_PILL_MAX_CHARACTERS
      )
        return;
      warnedLongStatus = true;
      console.warn(mapStatusPillTooLong(length));
    };
    onMounted(warn);
    onUpdated(warn);
    return () => {
      const { class: className, ...rest } = attrs;
      const words = slots.default?.();
      const saying = says(words);
      length = textOf(words ?? []).length;
      const mark = slots.icon
        ? drawn(slots.icon())
        : MARK[props.tone as Tone]?.();
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            class: cn(
              saying && MAP_STATUS_PILL_CLASS,
              normalizeClass(className),
            ),
            "data-tone": props.tone,
            ...mapStatusPillLive(props.live),
            ...rest,
          },
          saying
            ? [
                mark
                  ? h(
                      "span",
                      {
                        "aria-hidden": "true",
                        class: MAP_STATUS_PILL_MARK_CLASS,
                      },
                      mark,
                    )
                  : null,
                h("span", { class: MAP_STATUS_PILL_WORDS_CLASS }, words),
              ]
            : [],
        ),
      ]);
    };
  },
});
