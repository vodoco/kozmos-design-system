import {
  defineComponent,
  h,
  normalizeClass,
  ref,
  shallowRef,
  useId,
  watch,
  type PropType,
  type VNode,
} from "vue";
import {
  ArrowDown,
  ArrowUp,
  MarkerPin01,
  Plus,
  SwitchVertical01,
  XClose,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  createRouteMove,
  focusRoutePoint,
  impliedLive,
  listboxOptionId,
  onLeaveRouteSteps,
  orderByGroup,
  ROUTE_POINT_ACTION_ICON_CLASS,
  ROUTE_POINT_ACTIONS_CLASS,
  ROUTE_POINT_CLASS,
  ROUTE_POINT_FIELD_CLASS,
  ROUTE_POINT_GRIP,
  ROUTE_POINT_GRIP_CLASS,
  ROUTE_POINT_HANDLE_CLASS,
  ROUTE_POINT_HANDLE_STYLE,
  ROUTE_POINT_INPUT_CLASS,
  ROUTE_POINT_INPUT_ROOM_CLASS,
  ROUTE_POINT_INPUT_STYLE,
  ROUTE_POINT_LABEL_CLASS,
  ROUTE_POINT_LAST_ACTION_CLASS,
  ROUTE_POINT_LINE_OVER_CLASS,
  ROUTE_POINT_LINE_UNDER_CLASS,
  ROUTE_POINT_MARK_CLASS,
  ROUTE_POINT_PIN_CLASS,
  ROUTE_POINT_PLACE_CLASS,
  ROUTE_POINT_SEARCH_CLASS,
  ROUTE_POINTS_ADD_CLASS,
  ROUTE_POINTS_ADD_ICON_CLASS,
  ROUTE_POINTS_LIST_CLASS,
  ROUTE_POINTS_LIST_OF_PLACES_CLASS,
  ROUTE_POINTS_ROW_CLASS,
  ROUTE_POINTS_STATUS_CLASS,
  ROUTE_POINTS_SWAP_ICON_SIZE,
  routeActivePlace,
  routeFocusLost,
  routeNextPlace,
  routePointLabel,
  routePointLine,
  routePointMovedLabel,
  routePointMoveLabel,
  routePointNameClass,
  routePointPlaceholder,
  routePointRemoveLabel,
  routePointRingClass,
  routePointSaid,
  routePointsClass,
  routingPointIsStop,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosIconButton } from "../IconButton/IconButton";
import { KozmosListbox } from "../Listbox/Listbox";
import { useInputModality } from "../Listbox/options";
import type { KozmosComboboxOption } from "../Listbox/types";
import { elementOf } from "../Menu/menuParts";
import { KozmosWithoutGenericClick } from "../shared/layers";
import type { KozmosSurfaceVariant } from "../Surface/types";
import type { KozmosRoutePoint } from "./types";

/** KozmosRoutingInputGroup's props, as its fields read them. */
export interface RoutePointGroup {
  surface: KozmosSurfaceVariant;
  presentation: "hosted" | "standalone";
  points: KozmosRoutePoint[];
  editingPointId: string | null;
  query: string;
  options?: KozmosComboboxOption[];
  statusText?: string;
  pointLabel?: (index: number, count: number) => string;
  swapLabel: string;
  addPointLabel?: string;
  removePointLabel?: (point: KozmosRoutePoint) => string;
  cancelEditLabel: string;
  movePointLabel?: (point: KozmosRoutePoint) => string;
  moveUpLabel: string;
  moveDownLabel: string;
  movedPointLabel?: (
    point: KozmosRoutePoint,
    position: number,
    count: number,
  ) => string;
}
/** What a field asks of the app: the group emits each. */
export interface RoutePointAsks {
  pointChange: [id: string, value: string];
  editPoint: [id: string];
  selectPlace: [id: string, place: KozmosComboboxOption];
  cancelEdit: [id: string];
  swap: [];
  addPoint: [];
  removePoint: [id: string];
  movePoint: [id: string, index: number];
}
/** What the app listens for, which is what is drawn. */
export type RoutePointCan = Record<
  "add" | "cancel" | "move" | "remove" | "swap",
  boolean
>;

/**
 * KozmosRoutingInputGroup with each point a place in a field of its own
 * (decision 345), drawn while something listens for `edit-point`, from
 * React's recipe (`recipes/route-points.ts`). Internal: not exported from the
 * package.
 */
export const RoutePointFields = defineComponent({
  name: "RoutePointFields",
  inheritAttrs: false,
  props: {
    group: { type: Object as PropType<RoutePointGroup>, required: true },
    can: { type: Object as PropType<RoutePointCan>, required: true },
    ask: {
      type: Function as PropType<
        <Name extends keyof RoutePointAsks>(
          name: Name,
          ...words: RoutePointAsks[Name]
        ) => void
      >,
      required: true,
    },
  },
  setup(props, { attrs }) {
    const { trackEvent } = useKozmosAnalytics();
    const modality = useInputModality();
    const placesId = useId();
    const list = shallowRef<HTMLElement | null>(null);
    const add = shallowRef<HTMLElement | null>(null);

    const editedAt = () =>
      props.group.points.findIndex(
        (point) => point.id === props.group.editingPointId,
      );
    // In the order the list draws them, which the arrows follow.
    const places = () => orderByGroup(props.group.options ?? []);
    const movedTo = ref<{ place: string | null; query: string }>({
      place: null,
      query: "",
    });
    const active = () =>
      routeActivePlace(
        places(),
        movedTo.value.query === props.group.query ? movedTo.value.place : null,
        props.group.query,
      );
    const moveTo = (place: string | null) => {
      movedTo.value = { place, query: props.group.query };
    };

    // What the focus goes back to, once the app has drawn what it was asked.
    let back: { id: string; index: number } | null = null;
    // Said once the app has moved the point, not when it is asked to.
    let moved: { id: string; to: number; by: number } | null = null;
    const said = ref("");
    // The point whose handle was pressed: Move up and Move down stand in its
    // buttons' place.
    const stepped = ref<string | null>(null);
    const move = (from: number, to: number) => {
      const { id } = props.group.points[from];
      trackEvent("RoutingInputGroup", "point_moved", { pointId: id });
      moved = { id, to, by: to - from };
      props.ask("movePoint", id, to);
    };
    const handle = createRouteMove(() => ({
      move,
      steps: (index) => {
        stepped.value =
          index === null ? null : (props.group.points[index]?.id ?? null);
      },
    }));
    watch(
      stepped,
      (now, before, onCleanup) => {
        const rows = list.value;
        if (!rows) return;
        handle.refocus(
          rows,
          props.group.points.findIndex((point) => point.id === (now ?? before)),
        );
        if (now !== null)
          onCleanup(
            onLeaveRouteSteps(rows, () => {
              stepped.value = null;
            }),
          );
      },
      { flush: "post" },
    );

    watch(
      [
        () => props.group.editingPointId,
        () => JSON.stringify(props.group.points.map((point) => point.id)),
      ] as const,
      ([editing], [before]) => {
        const rows = list.value;
        const { points, movedPointLabel = routePointMovedLabel } = props.group;
        const was = back;
        const went = moved;
        moved = null;
        if (went && points[went.to]?.id === went.id) {
          said.value = movedPointLabel(
            points[went.to],
            went.to + 1,
            points.length,
          );
          // A row that is moved loses the focus it held.
          if (rows) handle.refocus(rows, went.to, went.by);
        }
        const edited = editedAt();
        const opened = edited >= 0 && before !== editing;
        if (!rows || (edited >= 0 && !opened)) return;
        back = null;
        if (opened) focusRoutePoint(rows, edited);
        else if (was && routeFocusLost(rows)) {
          const at = points.findIndex((point) => point.id === was.id);
          if (!focusRoutePoint(rows, at < 0 ? was.index : at))
            add.value?.focus();
        }
      },
      { flush: "post" },
    );

    const cancel = () => {
      const { points } = props.group;
      const edited = editedAt();
      if (edited < 0) return;
      back = { id: points[edited].id, index: points.length };
      props.ask("cancelEdit", points[edited].id);
    };
    const choose = (place: string | null) => {
      const edited = editedAt();
      const option = places().find((one) => one.value === place);
      if (edited < 0 || !option || option.disabled) return;
      const { id } = props.group.points[edited];
      back = { id, index: edited };
      props.ask("selectPlace", id, option);
    };

    /** A button that reports its own event, never a generic click. */
    const ownEvent = (button: () => VNode) =>
      h(KozmosWithoutGenericClick, null, () => [button()]);
    const moveLabel = (point: KozmosRoutePoint) =>
      (props.group.movePointLabel ?? routePointMoveLabel)(point);
    const cross = () => h(XClose, { class: ROUTE_POINT_ACTION_ICON_CLASS });

    const drawTyped = (point: KozmosRoutePoint, label: string) => {
      const { group } = props;
      const offered = places();
      const now = active();
      return h("div", { class: ROUTE_POINT_SEARCH_CLASS }, [
        h("label", { class: ROUTE_POINT_INPUT_ROOM_CLASS }, [
          h("input", {
            type: "text",
            role: "combobox",
            "aria-label": label,
            "aria-autocomplete": "list",
            "aria-expanded": String(offered.length > 0),
            "aria-controls": offered.length ? placesId : undefined,
            "aria-activedescendant": listboxOptionId(placesId, offered, now),
            autocomplete: "off",
            enterkeyhint: "search",
            class: ROUTE_POINT_INPUT_CLASS,
            style: ROUTE_POINT_INPUT_STYLE,
            placeholder: routePointPlaceholder(
              point,
              editedAt(),
              group.points.length,
            ),
            value: group.query,
            onInput: (event: Event) =>
              props.ask(
                "pointChange",
                point.id,
                (event.target as HTMLInputElement).value,
              ),
            onKeydown: (event: KeyboardEvent) => {
              if (event.isComposing) return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp")
                moveTo(
                  routeNextPlace(
                    places(),
                    active(),
                    event.key === "ArrowDown" ? 1 : -1,
                  ),
                );
              else if (event.key === "Enter") choose(active());
              else if (event.key === "Escape" && props.can.cancel) cancel();
              else return;
              event.preventDefault();
            },
          }),
        ]),
        props.can.cancel
          ? h(
              KozmosIconButton,
              {
                type: "button",
                emotion: "neutral",
                class: ROUTE_POINT_LAST_ACTION_CLASS,
                "aria-label": `${group.cancelEditLabel} ${label}`,
                onClick: cancel,
              },
              () => [cross()],
            )
          : null,
      ]);
    };

    const drawHandle = (point: KozmosRoutePoint) =>
      ownEvent(() =>
        h(
          KozmosIconButton,
          {
            type: "button",
            emotion: "neutral",
            class: ROUTE_POINT_HANDLE_CLASS,
            style: ROUTE_POINT_HANDLE_STYLE,
            "aria-label": moveLabel(point),
            "data-moves": "",
            onPointerdown: handle.pointerDown,
            onKeydown: handle.keyDown,
            onPointermove: handle.pointerMove,
            onPointerup: handle.pointerUp,
            onPointercancel: handle.pointerLost,
            onLostpointercapture: handle.pointerLost,
            onClick: handle.click,
          },
          () => [
            h(
              "svg",
              {
                "aria-hidden": "true",
                viewBox: "0 0 16 16",
                class: ROUTE_POINT_GRIP_CLASS,
                fill: "none",
                stroke: "currentColor",
                "stroke-linecap": "round",
                "stroke-width": "2.5",
              },
              [h("path", { d: ROUTE_POINT_GRIP })],
            ),
          ],
        ),
      );

    const drawStep = (by: 1 | -1, label: string, arrow: typeof ArrowUp) =>
      ownEvent(() =>
        h(
          KozmosIconButton,
          {
            type: "button",
            emotion: "neutral",
            "aria-label": label,
            "data-moves": by,
            onClick: (event: MouseEvent) => handle.step(event, by),
          },
          () => [h(arrow, { class: ROUTE_POINT_ACTION_ICON_CLASS })],
        ),
      );

    const drawChosen = (
      point: KozmosRoutePoint,
      index: number,
      label: string,
    ) => {
      const { can, group } = props;
      const count = group.points.length;
      const placeholder = routePointPlaceholder(point, index, count);
      const settled = count > 2 && editedAt() < 0;
      const removable =
        settled && routingPointIsStop(index, count) && can.remove;
      const movable = settled && can.move;
      const stepping = movable && stepped.value === point.id;
      return h("div", { class: ROUTE_POINT_FIELD_CLASS }, [
        h(
          "button",
          {
            type: "button",
            class: ROUTE_POINT_PLACE_CLASS,
            "aria-label": routePointSaid(point, label, placeholder),
            onClick: () => {
              const edited = editedAt();
              if (edited >= 0) props.ask("cancelEdit", group.points[edited].id);
              props.ask("editPoint", point.id);
            },
          },
          [
            h(
              "span",
              { class: ROUTE_POINT_LABEL_CLASS },
              routePointLine(point, label),
            ),
            h(
              "span",
              { class: routePointNameClass(!!point.value) },
              point.value || placeholder,
            ),
          ],
        ),
        stepping
          ? h(
              "div",
              {
                key: "steps",
                role: "group",
                "aria-label": moveLabel(point),
                "data-steps": "",
                class: ROUTE_POINT_ACTIONS_CLASS,
                onKeydown: handle.stepsKeyDown,
              },
              [
                index > 0 ? drawStep(-1, group.moveUpLabel, ArrowUp) : null,
                index < count - 1
                  ? drawStep(1, group.moveDownLabel, ArrowDown)
                  : null,
              ],
            )
          : removable || movable
            ? h("div", { key: "actions", class: ROUTE_POINT_ACTIONS_CLASS }, [
                removable
                  ? ownEvent(() =>
                      h(
                        KozmosIconButton,
                        {
                          type: "button",
                          emotion: "neutral",
                          "aria-label": (
                            group.removePointLabel ?? routePointRemoveLabel
                          )(point),
                          onClick: () => {
                            trackEvent("RoutingInputGroup", "point_removed", {
                              pointId: point.id,
                            });
                            back = { id: point.id, index };
                            props.ask("removePoint", point.id);
                          },
                        },
                        () => [cross()],
                      ),
                    )
                  : null,
                movable ? drawHandle(point) : null,
              ])
            : null,
      ]);
    };

    const drawMark = (index: number, isLast: boolean) =>
      h("span", { "aria-hidden": "true", class: ROUTE_POINT_MARK_CLASS }, [
        index > 0 ? h("span", { class: ROUTE_POINT_LINE_OVER_CLASS }) : null,
        isLast && index > 0
          ? h(MarkerPin01, { class: ROUTE_POINT_PIN_CLASS })
          : h("span", { class: routePointRingClass(index === 0) }),
        isLast ? null : h("span", { class: ROUTE_POINT_LINE_UNDER_CLASS }),
      ]);

    return () => {
      const { can, group } = props;
      const { class: className, ...rest } = attrs;
      const { points, pointLabel = routePointLabel } = group;
      const count = points.length;
      const edited = editedAt();
      const editing = edited >= 0;
      const offered = places();
      const labels = points.map(
        (point, index) => point.label || pointLabel(index, count),
      );
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            class: cn(
              routePointsClass(group.presentation === "hosted", group.surface),
              normalizeClass(className),
            ),
            ...rest,
          },
          [
            h("div", { class: ROUTE_POINTS_ROW_CLASS }, [
              h(
                "div",
                { ref: list, role: "list", class: ROUTE_POINTS_LIST_CLASS },
                points.map((point, index) =>
                  h(
                    "div",
                    {
                      key: point.id,
                      role: "listitem",
                      "data-point": point.id,
                      class: ROUTE_POINT_CLASS,
                    },
                    [
                      drawMark(index, index === count - 1),
                      index === edited
                        ? drawTyped(point, labels[index])
                        : drawChosen(point, index, labels[index]),
                    ],
                  ),
                ),
              ),
              count === 2 && can.swap && !editing
                ? ownEvent(() =>
                    h(
                      KozmosIconButton,
                      {
                        type: "button",
                        variant: "outline",
                        emotion: "neutral",
                        "aria-label": group.swapLabel,
                        onClick: () => {
                          trackEvent("RoutingInputGroup", "points_swapped", {});
                          props.ask("swap");
                        },
                      },
                      () => [
                        h(SwitchVertical01, {
                          size: ROUTE_POINTS_SWAP_ICON_SIZE,
                        }),
                      ],
                    ),
                  )
                : null,
            ]),
            can.add && !editing
              ? ownEvent(() =>
                  h(
                    KozmosButton,
                    {
                      ref: (instance: unknown) => {
                        add.value = elementOf(instance);
                      },
                      type: "button",
                      variant: "link",
                      class: ROUTE_POINTS_ADD_CLASS,
                      onClick: () => {
                        trackEvent("RoutingInputGroup", "point_added", {});
                        props.ask("addPoint");
                      },
                    },
                    () => [
                      h("span", { class: ROUTE_POINTS_ADD_ICON_CLASS }, [
                        h(Plus, { class: ROUTE_POINT_PIN_CLASS }),
                      ]),
                      group.addPointLabel ?? "Add a stop",
                    ],
                  ),
                )
              : null,
            editing && offered.length
              ? h(KozmosListbox, {
                  embedded: true,
                  id: placesId,
                  "aria-label": labels[edited],
                  class: ROUTE_POINTS_LIST_OF_PLACES_CLASS,
                  tabindex: -1,
                  "data-modality": modality.value,
                  options: offered,
                  modelValue: "",
                  activeValue: active(),
                  "onUpdate:activeValue": moveTo,
                  "onUpdate:modelValue": (
                    _: string | string[],
                    option: KozmosComboboxOption,
                  ) => choose(option.value),
                })
              : null,
            // Each is on the page before its words (GAP-226).
            h("div", { role: "status", "aria-live": impliedLive("status") }, [
              editing && group.statusText
                ? h("p", { class: ROUTE_POINTS_STATUS_CLASS }, group.statusText)
                : null,
            ]),
            h(
              "span",
              {
                role: "status",
                "aria-live": impliedLive("status"),
                class: "sr-only",
              },
              said.value,
            ),
          ],
        ),
      ]);
    };
  },
});
