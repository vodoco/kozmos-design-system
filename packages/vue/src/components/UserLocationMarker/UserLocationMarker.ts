import {
  defineComponent,
  h,
  normalizeClass,
  useId,
  type SlotsType,
  type VNode,
} from "vue";
import {
  USER_LOCATION_CONE_CLASS,
  USER_LOCATION_CONE_COLOR,
  USER_LOCATION_CONE_PATH,
  USER_LOCATION_HALO_CLASS,
  USER_LOCATION_RING_CLASS,
  userLocationConeId,
  userLocationConeStyle,
  userLocationDotClass,
  userLocationMarkerClass,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";

/**
 * Vue's counterpart of React's UserLocationMarker: the visitor's blue dot,
 * with its still halo, its pulsing ring (still under reduced motion) and its
 * heading cone, or the dot alone (`compact`). Off the level in view
 * (`offFloor`) the dot goes hollow and the halo and cone go, so the state is
 * carried by shape, not colour alone (GAP-069). It draws the elements
 * React's draws from the same recipe (`recipes/user-location-marker.ts`),
 * under a touch KozmosDensityScope (decision 89): an image named by `label`
 * (`offFloorLabel` off the level), its cone's gradient id its own, so two
 * markers never paint with each other's. Attributes land on the marker.
 *
 * React's `children` is never drawn (its own children replace them), so the
 * default slot is declared and not drawn, as React's is.
 */
export const KozmosUserLocationMarker = defineComponent({
  name: "KozmosUserLocationMarker",
  inheritAttrs: false,
  props: {
    /** 0 to 360 degrees. */
    heading: { type: Number, default: 0 },
    showHeading: { type: Boolean, default: true },
    /** Dot only, without the map halo, heading cone or pulse (for compact compositions). */
    compact: { type: Boolean, default: false },
    /** What the marker is called, for a visitor who cannot see it. */
    label: { type: String, default: "User location" },
    /** The visitor is on another level than the one in view. */
    offFloor: { type: Boolean, default: false },
    /** What the marker is called while the visitor is on another level. */
    offFloorLabel: {
      type: String,
      default: "User location, on another level",
    },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs }) {
    const gradientId = userLocationConeId(useId());
    return () => {
      const { class: className, ...rest } = attrs;
      const full = !props.offFloor && !props.compact;
      return h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        {
          default: () => [
            h(
              "div",
              {
                role: "img",
                "aria-label": props.offFloor
                  ? props.offFloorLabel
                  : props.label,
                "data-off-floor": props.offFloor || undefined,
                class: userLocationMarkerClass(
                  props.compact,
                  normalizeClass(className),
                ),
                ...rest,
              },
              [
                ...(full
                  ? [
                      h("div", { class: USER_LOCATION_HALO_CLASS }),
                      h("div", { class: USER_LOCATION_RING_CLASS }),
                    ]
                  : []),
                props.showHeading && full
                  ? h(
                      "div",
                      {
                        class: USER_LOCATION_CONE_CLASS,
                        style: userLocationConeStyle(props.heading),
                      },
                      [
                        h(
                          "svg",
                          {
                            viewBox: "0 0 64 64",
                            overflow: "visible",
                            class: "h-full w-full",
                          },
                          [
                            h("path", {
                              d: USER_LOCATION_CONE_PATH,
                              fill: `url(#${gradientId})`,
                              opacity: "0.4",
                            }),
                            h("defs", [
                              h(
                                "radialGradient",
                                {
                                  id: gradientId,
                                  gradientUnits: "userSpaceOnUse",
                                  cx: "32",
                                  cy: "32",
                                  r: "32",
                                },
                                [
                                  h("stop", {
                                    offset: "0%",
                                    "stop-color": USER_LOCATION_CONE_COLOR,
                                    "stop-opacity": "1",
                                  }),
                                  h("stop", {
                                    offset: "100%",
                                    "stop-color": USER_LOCATION_CONE_COLOR,
                                    "stop-opacity": "0",
                                  }),
                                ],
                              ),
                            ]),
                          ],
                        ),
                      ],
                    )
                  : null,
                h("div", {
                  class: userLocationDotClass(props.offFloor, props.compact),
                }),
              ],
            ),
          ],
        },
      );
    };
  },
});
