import {
  defineComponent,
  h,
  normalizeClass,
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
  DYNAMIC_ISLAND_STATES,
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
    minimalContent?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    // The first state is drawn still, and every state after it moves in:
    // the layers carry `data-motion` from the first change on, as React's.
    const first = props.islandState;
    let moved = false;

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
          ? slots.expandedContent?.()
          : slots.minimalContent?.();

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
                  style: [
                    style as StyleValue,
                    dynamicIslandSize(state),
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
