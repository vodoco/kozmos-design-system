import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type StyleValue,
  type VNode,
} from "vue";
import type { MapCollisionInsets } from "@kozmos-ds/product-contracts";
import {
  MAP_OVERLAY_STACK_CLASS,
  mapOverlayClass,
  mapOverlayInsets,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useScrollsMark } from "../shared/useScrollsMark";

/**
 * Vue's counterpart of React's MapOverlay: the box a product's map chrome
 * floats in, in a corner or along an edge of the map, under a touch
 * KozmosDensityScope (decision 89). It draws the `<div>` React's draws from
 * the same recipe (`recipes/map-overlay.ts`): kept from the map's edges by
 * the safe area, 16px and the map adapter's `collision-insets`; start and
 * end corners mirror with the interface direction, left and right stay
 * physical. The overlay itself lets presses through to the map; what it
 * holds takes them. Its stack scrolls when it is taller than the map leaves
 * room for, marked `data-scrolls` while it does (`recipes/scrolls-mark.ts`).
 * Attributes, `class` and `style` land on the overlay, a caller's style over
 * its insets.
 */
export const KozmosMapOverlay = defineComponent({
  name: "KozmosMapOverlay",
  inheritAttrs: false,
  props: {
    /** Use start/end corners to mirror with interface direction; left/right stay physical. */
    position: {
      type: String as PropType<
        | "top-left"
        | "top-right"
        | "bottom-left"
        | "bottom-right"
        | "top-start"
        | "top-end"
        | "bottom-start"
        | "bottom-end"
        | "top-center"
        | "bottom-center"
      >,
      default: "top-left",
    },
    width: {
      type: String as PropType<"auto" | "sm" | "md" | "lg" | "full">,
      default: "auto",
    },
    /** Extra renderer/attribution clearance supplied by the map adapter. */
    collisionInsets: {
      type: Object as PropType<Partial<MapCollisionInsets>>,
      default: undefined,
    },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const stack = useScrollsMark();
    return () => {
      const { class: className, style, ...rest } = attrs;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            class: mapOverlayClass(
              props.position,
              props.width,
              normalizeClass(className),
            ),
            style: [
              mapOverlayInsets(props.collisionInsets),
              style as StyleValue,
            ],
            ...rest,
          },
          [
            h(
              "div",
              { ref: stack, class: MAP_OVERLAY_STACK_CLASS },
              slots.default?.(),
            ),
          ],
        ),
      ]);
    };
  },
});
