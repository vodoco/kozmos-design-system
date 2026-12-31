import {
  defineComponent,
  h,
  normalizeClass,
  ref,
  type PropType,
  type SlotsType,
  type StyleValue,
  type VNode,
  type VNodeRef,
} from "vue";
import { Presence } from "reka-ui";
import {
  cn,
  DYNAMIC_ISLAND_ANCHOR_CLASS,
  DYNAMIC_ISLAND_CLASS,
  DYNAMIC_ISLAND_COMPACT_SLOT_CLASS,
  DYNAMIC_ISLAND_MINIMAL_CONTENT_CLASS,
  DYNAMIC_ISLAND_REGION_CLASS,
  DYNAMIC_ISLAND_REGION_ROW_CLASS,
  DYNAMIC_ISLAND_REGIONS_CLASS,
  DYNAMIC_ISLAND_STATES,
  dynamicIslandLayerClass,
  dynamicIslandLayerState,
  dynamicIslandSize,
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
    // Each is a number, so Vue renders again only when a measure changes.
    const expandedHeight = ref<number>();
    const minimalWidth = ref<number>();
    // The expanded layer and the minimal content, as they are drawn.
    const boxes: Array<HTMLElement | null> = [null, null];
    const measure = () => {
      // A layer that is not drawn keeps its last measure.
      if (boxes[0]) expandedHeight.value = boxes[0].offsetHeight;
      if (boxes[1]) minimalWidth.value = boxes[1].offsetWidth;
    };
    // Each box's ref: keeps the box on the element as Presence mounts and
    // unmounts it, with the island's ResizeObserver on it, which measures
    // whenever it resizes, and measures the element as it arrives. Vue hands
    // a function ref the element on every render of the island, so the
    // island measures after each render as React's does, and null when the
    // element goes, the island's unmount too, which unobserves it.
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(measure);
    const [expandedRef, minimalRef] = [0, 1].map((index) => (el: unknown) => {
      // A ref on a plain element is that element, or null.
      const node = el as HTMLElement | null;
      const last = boxes[index];
      if (last && last !== node) observer?.unobserve(last);
      boxes[index] = node;
      if (node) {
        observer?.observe(node);
        measure();
      }
    });

    // A box of the given class around a slot: the compact ends, the
    // regions and the minimal content. A slot is passed, not called, so the
    // one optional call here stands for each.
    const box = (className: string, slot?: () => VNode[], ref?: VNodeRef) =>
      h("div", { class: className, ref }, slot?.());
    // The expanded layer's content: the regions, drawn in place of
    // `expandedContent` when any is given.
    const expanded = () => {
      const top = slots.expandedLeading || slots.expandedTrailing;
      return top || slots.expandedCenter || slots.expandedBottom
        ? [
            h("div", { class: DYNAMIC_ISLAND_REGIONS_CLASS }, [
              top
                ? h("div", { class: DYNAMIC_ISLAND_REGION_ROW_CLASS }, [
                    box(
                      DYNAMIC_ISLAND_REGION_CLASS + "leading",
                      slots.expandedLeading,
                    ),
                    box(
                      DYNAMIC_ISLAND_REGION_CLASS + "trailing",
                      slots.expandedTrailing,
                    ),
                  ])
                : null,
              slots.expandedCenter
                ? box(
                    DYNAMIC_ISLAND_REGION_CLASS + "center",
                    slots.expandedCenter,
                  )
                : null,
              slots.expandedBottom
                ? box(
                    DYNAMIC_ISLAND_REGION_CLASS + "bottom",
                    slots.expandedBottom,
                  )
                : null,
            ]),
          ]
        : slots.expandedContent?.();
    };

    const content = (layer: KozmosDynamicIslandState) =>
      layer === "compact"
        ? [
            box(DYNAMIC_ISLAND_COMPACT_SLOT_CLASS, slots.compactLeading),
            box(DYNAMIC_ISLAND_COMPACT_SLOT_CLASS, slots.compactTrailing),
          ]
        : layer === "expanded"
          ? expanded()
          : [
              box(
                DYNAMIC_ISLAND_MINIMAL_CONTENT_CLASS,
                slots.minimalContent,
                minimalRef as VNodeRef,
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
                  // Its new state is said, as React's (GAP-333).
                  role: "status",
                  "aria-live": "polite",
                  "aria-relevant": "additions",
                  "aria-atomic": "false",
                  ...rest,
                  "data-motion": motion,
                  style: [
                    style as StyleValue,
                    dynamicIslandSize(
                      state,
                      expandedHeight.value,
                      minimalWidth.value,
                    ),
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
                            class: dynamicIslandLayerClass(layer),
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
