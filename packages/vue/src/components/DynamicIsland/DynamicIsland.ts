import {
  defineComponent,
  h,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  shallowRef,
  type PropType,
  type SlotsType,
  type StyleValue,
  type VNode,
} from "vue";
import { Presence } from "reka-ui";
import {
  cn,
  DYNAMIC_ISLAND_ANCHOR_CLASS,
  DYNAMIC_ISLAND_CLASS,
  DYNAMIC_ISLAND_COMPACT_SLOT_CLASS,
  DYNAMIC_ISLAND_LAYER_CLASSES,
  DYNAMIC_ISLAND_MINIMAL_CONTENT_CLASS,
  DYNAMIC_ISLAND_REGION_CLASSES,
  DYNAMIC_ISLAND_REGION_ROW_CLASS,
  DYNAMIC_ISLAND_REGIONS_CLASS,
  DYNAMIC_ISLAND_STATES,
  dynamicIslandLayerState,
  dynamicIslandMeasuredEqual,
  dynamicIslandSize,
  type DynamicIslandMeasured,
} from "#kozmos-recipes";
import { KozmosThemeProvider } from "../ThemeProvider/ThemeProvider";
import type { KozmosDynamicIslandState } from "./types";

/**
 * Vue's counterpart of React's DynamicIsland: a visual activity capsule
 * fixed at the top of the window, black in both themes as the device's is,
 * in one of three states, compact (a leading and a trailing end), expanded
 * (a card of its own) and minimal (one mark). It draws the elements React's
 * draws from the same recipe (`recipes/dynamic-island.ts`): the fixed
 * anchor, a dark KozmosThemeProvider, the island at its state's size, and
 * the shown state's content layer.
 *
 * It moves as React's does (GAP-293): the island's size and corner by the
 * owned transition, and each content layer in and out by the owned
 * keyframes on its `data-state`, kept drawn while it leaves by Reka's
 * Presence (Radix's in React). The first state is drawn still; under
 * reduced motion nothing moves and a leaving layer goes at once.
 *
 * Its sizes are Apple's (decision 240): expanded as tall as its content,
 * from 84 to 160, and minimal as wide, from 36.67 to 45, measured after each
 * render, before the browser paints, and when either resizes, as React's
 * are. The expanded regions are slots of React's names: any one given draws
 * them in place of `expandedContent`.
 *
 * React's node props are slots of the same names. Attributes, `class` and
 * `style` land on the island, as React's spread props do; its size is
 * written after a caller's `style`, so it holds, as React's does. React
 * hands its ref the fixed anchor; a Vue template ref is the component, whose
 * `$el` is that same anchor (DynamicIsland.mdx says so).
 */
export const KozmosDynamicIsland = defineComponent({
  name: "KozmosDynamicIsland",
  inheritAttrs: false,
  props: {
    islandState: {
      type: String as PropType<KozmosDynamicIslandState>,
      default: "compact",
    },
  },
  slots: Object as SlotsType<{
    compactLeading?: () => VNode[];
    compactTrailing?: () => VNode[];
    expandedContent?: () => VNode[];
    expandedLeading?: () => VNode[];
    expandedTrailing?: () => VNode[];
    expandedCenter?: () => VNode[];
    expandedBottom?: () => VNode[];
    minimalContent?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    // The first state is drawn still, and every state after it moves in:
    // the island and its layers carry `data-motion` from the first change
    // on, as React's.
    const first = props.islandState;
    let moved = false;

    // Expanded is as tall as its content and minimal as wide (decision 240).
    const measured = shallowRef<DynamicIslandMeasured>({});
    let expandedLayer: HTMLElement | null = null;
    let minimalContentBox: HTMLElement | null = null;
    const measure = () => {
      const next = {
        expandedHeight:
          expandedLayer?.offsetHeight ?? measured.value.expandedHeight,
        minimalWidth:
          minimalContentBox?.offsetWidth ?? measured.value.minimalWidth,
      };
      if (!dynamicIslandMeasuredEqual(measured.value, next))
        measured.value = next;
    };
    let observer: ResizeObserver | null = null;
    onMounted(() => {
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(measure);
        for (const box of [expandedLayer, minimalContentBox])
          if (box) observer.observe(box);
      }
      measure();
    });
    onUpdated(measure);
    onBeforeUnmount(() => observer?.disconnect());
    // Keeps the observer on the element as Presence mounts and unmounts it,
    // and measures it as it arrives.
    const observed =
      (set: (box: HTMLElement | null) => HTMLElement | null) =>
      (el: unknown) => {
        const node = el instanceof HTMLElement ? el : null;
        const last = set(node);
        if (last && last !== node) observer?.unobserve(last);
        if (node) {
          observer?.observe(node);
          measure();
        }
      };
    const expandedRef = observed((box) => {
      const last = expandedLayer;
      expandedLayer = box;
      return last;
    });
    const minimalRef = observed((box) => {
      const last = minimalContentBox;
      minimalContentBox = box;
      return last;
    });

    const regions = () => {
      const top = slots.expandedLeading || slots.expandedTrailing;
      return h("div", { class: DYNAMIC_ISLAND_REGIONS_CLASS }, [
        top
          ? h("div", { class: DYNAMIC_ISLAND_REGION_ROW_CLASS }, [
              h(
                "div",
                { class: DYNAMIC_ISLAND_REGION_CLASSES.leading },
                slots.expandedLeading?.(),
              ),
              h(
                "div",
                { class: DYNAMIC_ISLAND_REGION_CLASSES.trailing },
                slots.expandedTrailing?.(),
              ),
            ])
          : null,
        slots.expandedCenter
          ? h(
              "div",
              { class: DYNAMIC_ISLAND_REGION_CLASSES.center },
              slots.expandedCenter(),
            )
          : null,
        slots.expandedBottom
          ? h(
              "div",
              { class: DYNAMIC_ISLAND_REGION_CLASSES.bottom },
              slots.expandedBottom(),
            )
          : null,
      ]);
    };

    const content = (layer: KozmosDynamicIslandState) =>
      layer === "compact"
        ? [
            h(
              "div",
              { class: DYNAMIC_ISLAND_COMPACT_SLOT_CLASS },
              slots.compactLeading?.(),
            ),
            h(
              "div",
              { class: DYNAMIC_ISLAND_COMPACT_SLOT_CLASS },
              slots.compactTrailing?.(),
            ),
          ]
        : layer === "expanded"
          ? slots.expandedLeading ||
            slots.expandedTrailing ||
            slots.expandedCenter ||
            slots.expandedBottom
            ? [regions()]
            : slots.expandedContent?.()
          : [
              h(
                "div",
                {
                  class: DYNAMIC_ISLAND_MINIMAL_CONTENT_CLASS,
                  ref: minimalRef,
                },
                slots.minimalContent?.(),
              ),
            ];

    return () => {
      const state = props.islandState;
      if (state !== first) moved = true;
      const motion = moved ? "" : undefined;
      const { class: className, style, ...rest } = attrs;
      return h("div", { class: DYNAMIC_ISLAND_ANCHOR_CLASS }, [
        h(
          KozmosThemeProvider,
          { theme: "dark" },
          {
            default: () =>
              h(
                "div",
                {
                  class: cn(DYNAMIC_ISLAND_CLASS, normalizeClass(className)),
                  ...rest,
                  "data-motion": motion,
                  style: [
                    style as StyleValue,
                    dynamicIslandSize(state, measured.value),
                  ] as StyleValue,
                },
                DYNAMIC_ISLAND_STATES.map((layer) =>
                  h(
                    Presence,
                    { key: layer, present: state === layer },
                    {
                      default: () =>
                        h(
                          "div",
                          {
                            "data-state": dynamicIslandLayerState(layer, state),
                            "data-motion": motion,
                            class: DYNAMIC_ISLAND_LAYER_CLASSES[layer],
                            ref: layer === "expanded" ? expandedRef : undefined,
                          },
                          content(layer),
                        ),
                    },
                  ),
                ),
              ),
          },
        ),
      ]);
    };
  },
});
