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
  ROUTING_LINE_UNDER_CLASS,
  ROUTING_MARK_CLASS,
  ROUTING_PIN_CLASS,
  ROUTING_REMOVE_CLASS,
  ROUTING_SWAP_CLASS,
  routingAddClass,
  routingInputGroupClass,
  routingLineOverClass,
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
import type { KozmosComboboxOption } from "../Listbox/types";
import type { KozmosSurfaceVariant } from "../Surface/types";
import { RoutePointFields, type RoutePointAsks } from "./RoutePointFields";
import type { KozmosRoutePoint } from "./types";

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
 *
 * While something listens for `edit-point`, each point is a place in a field
 * of its own (decision 345): a press on it emits `edit-point`, and the
 * product sets `editing-point-id`. That point is then typed in, `query` its
 * words, over the `options` the product found: `select-place` is the one
 * chosen, `cancel-edit` the search given up. With three points or more each
 * has a handle while something listens for `move-point`, which is given the
 * point and the index it goes to; it is reported as `point_moved`.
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
    /** "standalone" draws the card; "hosted" draws the points alone, in a KozmosRouteSetupPanel or a sheet that is the card. */
    presentation: {
      type: String as PropType<"hosted" | "standalone">,
      default: "standalone",
    },
    points: { type: Array as PropType<KozmosRoutePoint[]>, required: true },
    /** The point whose place is being looked for. Its field is typed in, and takes the focus as it opens. */
    editingPointId: {
      type: [String, null] as PropType<string | null>,
      default: null,
    },
    /** The words typed in that field. */
    query: { type: String, default: "" },
    /** The places offered under the points, as given: the host searches and ranks. `group` is the heading over them, `trailing` what one adds to the way. */
    options: {
      type: Array as PropType<KozmosComboboxOption[]>,
      default: undefined,
    },
    /** What the search has to say: that it is looking, or found nothing. */
    statusText: { type: String, default: undefined },
    /** A point's name by where it stands, which changes as it is moved: "From", "Stop", "To". A point's own `label` comes first. */
    pointLabel: {
      type: Function as PropType<(index: number, count: number) => string>,
      default: undefined,
    },
    /** The buttons' accessible names. */
    swapLabel: { type: String, default: "Swap route points" },
    /** "Add route point" by default, and "Add a stop" while something listens for `edit-point`, where it is drawn. */
    addPointLabel: { type: String, default: undefined },
    removePointLabel: {
      type: Function as PropType<(point: KozmosRoutePoint) => string>,
      default: undefined,
    },
    /** The search's close: this, then the field's name. */
    cancelEditLabel: { type: String, default: "Cancel" },
    /** A handle's name: "Move Coffee" by default. */
    movePointLabel: {
      type: Function as PropType<(point: KozmosRoutePoint) => string>,
      default: undefined,
    },
    /** What a press on a handle gives, for who cannot drag. */
    moveUpLabel: { type: String, default: "Move up" },
    moveDownLabel: { type: String, default: "Move down" },
    /** Said once a point has moved: "Coffee moved to 2 of 4" by default. */
    movedPointLabel: {
      type: Function as PropType<
        (point: KozmosRoutePoint, position: number, count: number) => string
      >,
      default: undefined,
    },
  },
  emits: {
    /** React's onPointChange: a point's id, and the text typed in its field. */
    pointChange: (_id: string, _value: string) => true,
    /** React's onEditPoint: listened for, each point is a place, and a press on its field asks to change it. */
    editPoint: (_id: string) => true,
    /** React's onSelectPlace: a place was chosen for the point. */
    selectPlace: (_id: string, _place: KozmosComboboxOption) => true,
    /** React's onCancelEdit: the search was given up, or another point pressed. */
    cancelEdit: (_id: string) => true,
    /** React's onMovePoint: listened for, three points or more each have a handle. */
    movePoint: (_id: string, _index: number) => true,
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
    const listensForEdit = useListens("onEditPoint");
    const listensForCancel = useListens("onCancelEdit");
    const listensForMove = useListens("onMovePoint");
    const ask = emit as unknown as <Name extends keyof RoutePointAsks>(
      name: Name,
      ...words: RoutePointAsks[Name]
    ) => void;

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
      if (listensForEdit())
        return h(RoutePointFields, {
          ...attrs,
          group: props,
          can: {
            add: listensForAdd(),
            cancel: listensForCancel(),
            move: listensForMove(),
            remove: listensForRemove(),
            swap: listensForSwap(),
          },
          ask,
        });
      const { class: className, ...rest } = attrs;
      const { points } = props;
      const count = points.length;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            class: cn(
              routingInputGroupClass(
                props.surface,
                props.presentation === "hosted",
              ),
              normalizeClass(className),
            ),
            ...rest,
          },
          [
            h(
              "div",
              { class: ROUTING_FIELDS_CLASS },
              points.map((point, index) =>
                h("div", { key: point.id, class: ROUTING_FIELD_ROW_CLASS }, [
                  h("span", { class: ROUTING_MARK_CLASS }, [
                    index > 0
                      ? h("span", {
                          class: routingLineOverClass(index === count - 1),
                        })
                      : null,
                    ...(index === count - 1
                      ? [h(MapPin, { class: ROUTING_PIN_CLASS })]
                      : [
                          h("span", { class: routingRingClass(index === 0) }),
                          h("span", { class: ROUTING_LINE_UNDER_CLASS }),
                        ]),
                  ]),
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
                        (props.removePointLabel ?? routingRemoveLabel)(point),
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
                ? action(
                    Plus,
                    props.addPointLabel ?? "Add route point",
                    routingAddClass(count),
                    add,
                  )
                : null,
            ]),
          ],
        ),
      ]);
    };
  },
});
