import {
  defineComponent,
  getCurrentInstance,
  h,
  isVNode,
  normalizeClass,
  type Component,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type { UserLocationState } from "@kozmos-ds/product-contracts";
import {
  Accessibility,
  Compass01 as Compass,
  LocationFollowing,
  LocationHeading,
  Minus,
  NavigationPointer01,
  NavigationPointer02,
  NavigationPointerOff01,
  Plus,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  MAP_COMPASS_CLASS,
  MAP_CONTROL_GLYPH_CLASS,
  MAP_CONTROL_STACK_CLASS,
  MAP_CONTROLS_GROUP_CLASS,
  MAP_LOCATION_SYMBOL_SIZE,
  mapCompassTransform,
  mapLocationHasNoPosition,
  mapLocationMark,
  mapLocationPressed,
  mapLocationStateDescription,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosMapControlButton } from "../MapControlButton/MapControlButton";
import { drawn } from "../drawn";
import type { KozmosLocationIcon } from "./types";

/** The location control's mark for each state (recipes/map-controls-group.ts). */
function defaultLocationMark(state: UserLocationState): VNode {
  switch (mapLocationMark(state)) {
    case "following":
      return h(LocationFollowing, { size: MAP_LOCATION_SYMBOL_SIZE });
    case "heading":
      return h(LocationHeading, { size: MAP_LOCATION_SYMBOL_SIZE });
    case "heading-paused":
      return h(NavigationPointer02);
    case "no-position":
      return h(NavigationPointerOff01);
    default:
      return h(NavigationPointer01);
  }
}

/** A product's own mark for a state: a VNode as given, a component drawn. */
const ownMark = (icon: KozmosLocationIcon): VNode =>
  isVNode(icon) ? icon : h(icon as Component);

/** One 24 box for every mark the location control can draw. */
const markBox = (mark: VNode | VNode[]) =>
  h("span", { class: MAP_CONTROL_GLYPH_CLASS }, [mark].flat());

/**
 * Whether the parent listens for an event, by either spelling a template
 * gives its handler (`onUpdate:stepFree`, `onUpdate:step-free`): a declared
 * event's listener is not in `attrs`. React's group draws a control only for
 * a callback it is given; Vue's, only for a listener.
 */
function useListening() {
  const instance = getCurrentInstance();
  return (...handlers: string[]) =>
    handlers.some((handler) => !!instance?.vnode.props?.[handler]);
}

/**
 * Vue's counterpart of React's MapControlsGroup: the map's own controls in a
 * column, a `group` named by `label`, under a touch KozmosDensityScope
 * (decision 89), each a KozmosMapControlButton, drawn from the same recipe
 * (`recipes/map-controls-group.ts`). It draws a control for each listener it
 * is given, as React's draws one for each callback: zoom in and out
 * (`zoom-in`, `zoom-out`) on one surface, the compass (`compass-reset`),
 * turned to `compass-bearing`, and the location control (`my-location`),
 * whose mark, words and name follow `location-state` (the revamp's marks,
 * or the product's own in `location-icons`). During a route, `v-model:step-free`
 * draws the step-free control in the location control's place: listening
 * for `update:stepFree` is React's passing `onStepFreeChange`, and a press
 * asks for the other setting.
 *
 * Each press is reported to the nearest KozmosAnalyticsProvider under
 * React's names (component `MapControls`: `zoom_in`, `zoom_out`,
 * `compass_reset`, `my_location_triggered`, `step_free_toggled`), after the
 * control's own `button_clicked` and before the listener hears it.
 * Attributes land on the group; an app's `role` wins. React's `children` is
 * never drawn, so the default slot is declared and not drawn, as React's is.
 */
export const KozmosMapControlsGroup = defineComponent({
  name: "KozmosMapControlsGroup",
  inheritAttrs: false,
  props: {
    compassBearing: { type: Number, default: 0 },
    label: { type: String, default: "Map controls" },
    /** What each control is called, for a visitor who cannot see it. */
    zoomInLabel: { type: String, default: "Zoom in" },
    zoomOutLabel: { type: String, default: "Zoom out" },
    compassResetLabel: { type: String, default: "Reset bearing" },
    locationState: {
      type: String as PropType<UserLocationState>,
      default: "off",
    },
    locationLabel: { type: String, default: "Focus location" },
    /** The state the control shows under its name: "Off", "On". */
    locationStateLabel: { type: String, default: undefined },
    /** What heading adds to the name, for a screen reader. */
    locationHeadingDescription: { type: String, default: "map turns with you" },
    /** What a paused heading adds to the name, for a screen reader. */
    locationHeadingPausedDescription: {
      type: String,
      default: "press to turn the map with you again",
    },
    locationPresentation: {
      type: String as PropType<"icon-only" | "labelled">,
      default: "icon-only",
    },
    /**
     * The mark for any location state, in place of the group's own: a VNode
     * or a component (an icon from `@kozmos-ds/icons/vue`), drawn in the
     * control's colour.
     */
    locationIcons: {
      type: Object as PropType<
        Partial<Record<UserLocationState, KozmosLocationIcon>>
      >,
      default: undefined,
    },
    /** Let the location control widen to say its new mode for a moment. */
    locationRevealOnChange: { type: Boolean, default: false },
    /** `stacked` sets the state under the name. */
    locationLabelPlacement: {
      type: String as PropType<"inline" | "stacked">,
      default: "inline",
    },
    /** Whether the route is step-free now (`v-model:step-free`). */
    stepFree: { type: Boolean, default: false },
    /** The control's name. Default "Step-free"; the product translates it. */
    stepFreeLabel: { type: String, default: "Step-free" },
    /** The state appended to the name while on. Default "On". */
    stepFreeOnLabel: { type: String, default: "On" },
    /** The state appended to the name while off. Default "Off". */
    stepFreeOffLabel: { type: String, default: "Off" },
  },
  emits: {
    /** React's onStepFreeChange: the setting the visitor asked for. */
    "update:stepFree": (_stepFree: boolean) => true,
    /** React's onZoomIn. */
    zoomIn: () => true,
    /** React's onZoomOut. */
    zoomOut: () => true,
    /** React's onCompassReset. */
    compassReset: () => true,
    /** React's onMyLocation. */
    myLocation: () => true,
  },
  slots: Object as SlotsType<{
    /** The step-free mark, in place of the wheelchair symbol. */
    stepFreeIcon?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const listens = useListening();
    return () => {
      const { class: className, ...rest } = attrs;
      const zoomIn = listens("onZoomIn");
      const zoomOut = listens("onZoomOut");
      const state = props.locationState;
      const own = props.locationIcons?.[state];
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            "aria-label": props.label,
            class: cn(MAP_CONTROLS_GROUP_CLASS, normalizeClass(className)),
            role: "group",
            ...rest,
          },
          [
            zoomIn || zoomOut
              ? h("div", { class: MAP_CONTROL_STACK_CLASS }, [
                  zoomIn
                    ? h(
                        KozmosMapControlButton,
                        {
                          label: props.zoomInLabel,
                          variant: "ghost",
                          onClick: () => {
                            trackEvent("MapControls", "zoom_in", {});
                            emit("zoomIn");
                          },
                        },
                        { icon: () => [h(Plus)] },
                      )
                    : null,
                  zoomOut
                    ? h(
                        KozmosMapControlButton,
                        {
                          label: props.zoomOutLabel,
                          variant: "ghost",
                          onClick: () => {
                            trackEvent("MapControls", "zoom_out", {});
                            emit("zoomOut");
                          },
                        },
                        { icon: () => [h(Minus)] },
                      )
                    : null,
                ])
              : null,
            listens("onCompassReset")
              ? h(
                  KozmosMapControlButton,
                  {
                    label: props.compassResetLabel,
                    variant: "ghost",
                    onClick: () => {
                      trackEvent("MapControls", "compass_reset", {});
                      emit("compassReset");
                    },
                  },
                  {
                    icon: () => [
                      h(Compass, {
                        class: MAP_COMPASS_CLASS,
                        style: {
                          transform: mapCompassTransform(props.compassBearing),
                        },
                      }),
                    ],
                  },
                )
              : null,
            // Step-free, in the location control's place while a route is
            // active. Two controls, keyed apart: sharing one button, the
            // swap read as that button changing state, revealed a label
            // nobody had set, and handed the location control's focus to
            // the new one.
            listens("onUpdate:stepFree", "onUpdate:step-free")
              ? h(
                  KozmosMapControlButton,
                  {
                    key: "step-free",
                    "data-map-control": "step-free",
                    label: props.stepFreeLabel,
                    labelPlacement: props.locationLabelPlacement,
                    presentation: props.locationPresentation,
                    pressed: props.stepFree,
                    revealOnChange: props.locationRevealOnChange,
                    stateLabel: props.stepFree
                      ? props.stepFreeOnLabel
                      : props.stepFreeOffLabel,
                    onClick: () => {
                      trackEvent("MapControls", "step_free_toggled", {
                        stepFree: !props.stepFree,
                      });
                      emit("update:stepFree", !props.stepFree);
                    },
                  },
                  {
                    icon: () => [
                      markBox(
                        drawn(slots.stepFreeIcon?.()) ?? h(Accessibility),
                      ),
                    ],
                  },
                )
              : listens("onMyLocation")
                ? h(
                    KozmosMapControlButton,
                    {
                      key: "location",
                      "data-location-state": state,
                      isLoading: state === "locating",
                      label: props.locationLabel,
                      labelPlacement: props.locationLabelPlacement,
                      presentation: props.locationPresentation,
                      pressed: mapLocationPressed(state),
                      revealOnChange: props.locationRevealOnChange,
                      showLabel: !mapLocationHasNoPosition(state),
                      stateDescription: mapLocationStateDescription(
                        state,
                        props.locationHeadingDescription,
                        props.locationHeadingPausedDescription,
                      ),
                      stateLabel: props.locationStateLabel,
                      onClick: () => {
                        trackEvent("MapControls", "my_location_triggered", {});
                        emit("myLocation");
                      },
                    },
                    {
                      icon: () => [
                        markBox(
                          own == null
                            ? defaultLocationMark(state)
                            : ownMark(own),
                        ),
                      ],
                    },
                  )
                : null,
          ],
        ),
      ]);
    };
  },
});
