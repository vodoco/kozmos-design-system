import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { mapViewClass, mapViewRole } from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import type { KozmosMapViewVariant } from "./types";

/**
 * Vue's counterpart of React's MapView: the labelled host a product's map
 * draws in, framed in page flow or filling its shell (`variant`), its own
 * stacking context either way (site GAP-40). It draws the `<div>` React's
 * draws from the same recipe (`recipes/map-view.ts`), under a touch
 * KozmosDensityScope, the SDK's touch geometry under any density (decision
 * 89). Kozmos ships no map engine: the product's map goes in the default
 * slot, with its pins mounted into the engine's markers by `<Teleport>`.
 * Attributes land on the host; an app's `role` wins, as in React.
 */
export const KozmosMapView = defineComponent({
  name: "KozmosMapView",
  inheritAttrs: false,
  props: {
    /** Accessible name for the rendered map surface. */
    mapLabel: { type: String, default: "Map" },
    variant: {
      type: String as PropType<KozmosMapViewVariant>,
      default: "framed",
    },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, role, ...rest } = attrs;
      return h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        {
          default: () => [
            h(
              "div",
              {
                "aria-label": props.mapLabel,
                class: mapViewClass(props.variant, normalizeClass(className)),
                role: mapViewRole(
                  props.variant,
                  role == null ? undefined : String(role),
                ),
                ...rest,
              },
              slots.default?.(),
            ),
          ],
        },
      );
    };
  },
});
