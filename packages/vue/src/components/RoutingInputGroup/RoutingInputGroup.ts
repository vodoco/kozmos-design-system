import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  MarkerPin01 as MapPin,
  Plus,
  SwitchVertical01 as ArrowDownUp,
  XClose,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  ROUTING_ACTIONS_CLASS,
  ROUTING_FIELD_CLASS,
  ROUTING_FIELD_ROW_CLASS,
  ROUTING_FIELDS_CLASS,
  ROUTING_ICON_CLASS,
  ROUTING_INPUT_CLASS,
  ROUTING_LINE_CLASS,
  ROUTING_MARKS_CLASS,
  ROUTING_PIN_CLASS,
  ROUTING_REMOVE_CLASS,
  ROUTING_SWAP_CLASS,
  routingAddClass,
  routingInputGroupClass,
  routingPointIsStop,
  routingPointLabel,
  routingPointPlaceholder,
  routingRemoveLabel,
  routingRingClass,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useListens } from "../FieldWrapper/fieldModel";
import { KozmosInput } from "../Input/Input";
import { KozmosWithoutGenericClick } from "../shared/layers";
import type { KozmosSurfaceVariant } from "../Surface/types";
import type { KozmosRoutePoint } from "./types";

/** The shared recipe's words, under the prop's own type. */
const removeLabelDefault: (point: KozmosRoutePoint) => string =
  routingRemoveLabel;

/**
 * Vue's counterpart of React's RoutingInputGroup: a route's `points` as
 * fields, start to end, their marks beside them, on a card drawn from the
 * same recipe (`recipes/routing-input-group.ts`) under a touch
 * KozmosDensityScope (decision 89). `surface` is solid, or glass where the
 * product asks for it.
 *
 * The product holds the points: typing emits `point-change` with the point's
 * id and its text, and a field shows the text `points` gives it. A stop
 * between the ends has a remove button while something listens for
 * `remove-point`, two points a swap button while something listens for
 * `swap`, and the card an add button while something listens for
 * `add-point`, as React's draws each for its callback. Each is reported
 * first, as `point_removed` with the point's id, `points_swapped` and
 * `point_added`. Attributes land on the card.
 */
export const KozmosRoutingInputGroup = defineComponent({
  name: "KozmosRoutingInputGroup",
  inheritAttrs: false,
  props: {
    /** What the card sits on: solid by default, glass where the product asks for it. */
    surface: {
      type: String as PropType<KozmosSurfaceVariant>,
      default: "solid",
    },
    points: { type: Array as PropType<KozmosRoutePoint[]>, required: true },
    /** The buttons' accessible names. */
    swapLabel: { type: String, default: "Swap route points" },
    addPointLabel: { type: String, default: "Add route point" },
    removePointLabel: {
      type: Function as PropType<(point: KozmosRoutePoint) => string>,
      default: removeLabelDefault,
    },
  },
  emits: {
    /** React's onPointChange: a point's id, and the text typed in its field. */
    pointChange: (_id: string, _value: string) => true,
    /** React's onSwap: listened for, two points have a swap button. */
    swap: () => true,
    /** React's onAddPoint: listened for, the card has an add button. */
    addPoint: () => true,
    /** React's onRemovePoint: listened for, each stop has a remove button. */
    removePoint: (_id: string) => true,
  },
  slots: Object as SlotsType<{
    /** React's `children`, which its group never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const { trackEvent } = useKozmosAnalytics();
    const listensForSwap = useListens("onSwap");
    const listensForAdd = useListens("onAddPoint");
    const listensForRemove = useListens("onRemovePoint");

    const swap = () => {
      trackEvent("RoutingInputGroup", "points_swapped", {});
      emit("swap");
    };
    const add = () => {
      trackEvent("RoutingInputGroup", "point_added", {});
      emit("addPoint");
    };
    const remove = (id: string) => {
      trackEvent("RoutingInputGroup", "point_removed", { pointId: id });
      emit("removePoint", id);
    };
    /** An icon button that reports its own event, never a generic click. */
    const action = (
      icon: typeof Plus,
      label: string,
      className: string,
      onClick: () => void,
    ) =>
      h(KozmosWithoutGenericClick, null, () => [
        h(
          KozmosButton,
          {
            type: "button",
            variant: "ghost",
            size: "icon",
            class: className,
            onClick,
            "aria-label": label,
          },
          () => [h(icon, { class: ROUTING_ICON_CLASS })],
        ),
      ]);

    return () => {
      const { class: className, ...rest } = attrs;
      const { points } = props;
      const count = points.length;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            class: cn(
              routingInputGroupClass(props.surface),
              normalizeClass(className),
            ),
            ...rest,
          },
          [
            h(
              "div",
              { class: ROUTING_MARKS_CLASS },
              points.flatMap(({ id }, index) =>
                index === count - 1
                  ? [h(MapPin, { key: `pin-${id}`, class: ROUTING_PIN_CLASS })]
                  : [
                      h("span", {
                        key: `ring-${id}`,
                        class: routingRingClass(index === 0),
                      }),
                      h("div", {
                        key: `line-${id}`,
                        class: ROUTING_LINE_CLASS,
                      }),
                    ],
              ),
            ),
            h(
              "div",
              { class: ROUTING_FIELDS_CLASS },
              points.map((point, index) =>
                h("div", { key: point.id, class: ROUTING_FIELD_ROW_CLASS }, [
                  h("label", { class: ROUTING_FIELD_CLASS }, [
                    h(KozmosInput, {
                      "aria-label": routingPointLabel(point, index, count),
                      modelValue: point.value,
                      "onUpdate:modelValue": (value: string) =>
                        emit("pointChange", point.id, value),
                      placeholder: routingPointPlaceholder(point, index),
                      class: ROUTING_INPUT_CLASS,
                    }),
                  ]),
                  routingPointIsStop(index, count) && listensForRemove()
                    ? action(
                        XClose,
                        props.removePointLabel(point),
                        ROUTING_REMOVE_CLASS,
                        () => remove(point.id),
                      )
                    : null,
                ]),
              ),
            ),
            h("div", { class: ROUTING_ACTIONS_CLASS }, [
              count === 2 && listensForSwap()
                ? action(ArrowDownUp, props.swapLabel, ROUTING_SWAP_CLASS, swap)
                : null,
              listensForAdd()
                ? action(Plus, props.addPointLabel, routingAddClass(count), add)
                : null,
            ]),
          ],
        ),
      ]);
    };
  },
});
