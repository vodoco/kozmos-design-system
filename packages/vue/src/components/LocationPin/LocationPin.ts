import {
  defineComponent,
  h,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type StyleValue,
  type VNode,
} from "vue";
import {
  Check,
  CloudOff,
  SkipForward,
  SlashCircle01,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  createDoubleTapGate,
  keepSecondTap,
  LOCATION_PIN_CLASS,
  LOCATION_PIN_GLYPH_BOX,
  LOCATION_PIN_LABEL_CLASS,
  LOCATION_PIN_MOVE_LINE_BOX,
  LOCATION_PIN_POINTER,
  LOCATION_PIN_TEARDROP,
  LOCATION_PIN_UNNAMED_WARNING,
  locationPinDescribedBy,
  locationPinKind,
  locationPinMoveLine,
  locationPinMoveRing,
  locationPinRouteMark,
  locationPinState,
  locationPinStatusColors,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useListens } from "../FieldWrapper/fieldModel";
import { callAll } from "../shared/listeners";
import type {
  KozmosLocationPinLabelPlacement,
  KozmosLocationPinPoint,
  KozmosLocationPinRoute,
  KozmosLocationPinStatus,
} from "./types";

const STATUS_GLYPHS = {
  neutral: SkipForward,
  success: Check,
  alert: CloudOff,
  danger: SlashCircle01,
};

/**
 * Vue's counterpart of React's LocationPin: the SDK's map result markers
 * (decision 71, GAP-120), drawn for prototypes and boards as the map style's
 * sprites draw them in a product (decision 81). A result is its number in a
 * pill on a pointer (a dot without one), a featured place its logo in a
 * rounded tile, and a place on its own the green pin; `place` wins over
 * `featured`, and `featured` over a number. With a `status` it is a thing
 * with a state (GAP-240): a disc in the state's tone with a glyph (the `icon`
 * slot's in its place), centred on its point, and the numbered pin once
 * `selected`; its `label` says the state. With a `route` it is a point of a
 * route (decision 350), in the mark its list of points gives it: a ring where
 * it starts, a smaller one at a stop, a pin where it ends. It draws the elements React's
 * draws from the same recipe (`recipes/location-pin.ts`), under a touch
 * KozmosDensityScope (decision 89); owned CSS draws the markers, anchors
 * them and keeps a 44 target round a pressable one.
 *
 * With a `click` listener or an `open` listener it is a button: a click is
 * the ordinary press, and a double tap opens (`open`, decisions 71 and 72)
 * through the shared double-tap gate, the second press opening once and not
 * passed on as another, and a quick third doing nothing. A second touch tap
 * and a double click are kept from the map while it opens, so a map does
 * not zoom instead. By keyboard Enter opens a pin that is already the
 * current one (selected, or a place on its own) or that has `open` alone,
 * once however long it is held, and is read so (`openHint`); otherwise
 * Enter, and Space always, press it. A disabled pin is still a disabled
 * button for assistive technology, and lets pointers through to the map.
 * Analytics as React's: `location_pin_clicked` and `location_pin_opened`.
 *
 * React's `markerContent` node is the `markerContent` slot; its `children`
 * is never drawn, so the default slot is declared and not drawn, as React's
 * is. Attributes land on the marker; an app's `click`, `dblclick` and
 * `keydown` listeners are called where React calls its `onClick`,
 * `onDoubleClick` and `onKeyDown`.
 */
/** What the pin draws itself rather than spreads: its class, its own handlers and its description. */
const OWN_ATTRIBUTES = [
  "class",
  "onClick",
  "onDblclick",
  "onKeydown",
  "aria-describedby",
];

export const KozmosLocationPin = defineComponent({
  name: "KozmosLocationPin",
  inheritAttrs: false,
  props: {
    /** The marker's accessible name. */
    label: { type: String, default: "Location" },
    /** The result's number, as its card's number tab shows it, in the pill. */
    number: { type: Number, default: undefined },
    /** Fills a result's pill, and grows a featured tile from 44 to 52. */
    selected: { type: Boolean, default: false },
    /** A featured place: its logo in a rounded tile with a dark rim. */
    featured: { type: Boolean, default: false },
    /** Added to `label` for a featured place; pass it translated. */
    featuredLabel: { type: String, default: "Featured" },
    /** A place on its own, its details open: the green pin. */
    place: { type: Boolean, default: false },
    /**
     * The state of a thing that isn't a search result, as a disc in its tone
     * with a glyph; `label` must say it in words. Chosen, the numbered pin.
     */
    status: {
      type: String as PropType<KozmosLocationPinStatus>,
      default: undefined,
    },
    /**
     * A point of a route: where it starts, a stop on its way or its end, in
     * the mark its list of points gives it; `label` must say which in words.
     * Chosen, the map's chosen pin.
     */
    route: {
      type: String as PropType<KozmosLocationPinRoute>,
      default: undefined,
    },
    disabled: { type: Boolean, default: false },
    externalLabel: { type: String, default: undefined },
    labelPlacement: {
      type: String as PropType<KozmosLocationPinLabelPlacement>,
      default: "bottom",
    },
    resultId: { type: String, default: undefined },
    /** Read after the label while Enter opens the pin; pass it translated. */
    openHint: { type: String, default: "Press Enter to open details" },
  },
  emits: {
    /** React's onOpen: a double tap, or Enter on the current pin. */
    open: () => true,
  },
  slots: Object as SlotsType<{
    /** A featured place's logo, normally an image: it fits inside the tile's rim. */
    markerContent?: () => VNode[];
    /** Drawn in place of the `status`'s glyph, at 16. */
    icon?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const doubleTap = createDoubleTapGate();
    const hintId = useId();
    const listensForOpen = useListens("onOpen");
    const node = ref<HTMLElement | null>(null);

    const kind = () => locationPinKind(props);
    const state = () =>
      locationPinState({
        opens: listensForOpen(),
        presses: attrs.onClick != null,
        disabled: props.disabled,
        selected: props.selected,
        place: props.place,
      });

    // The second tap opens the place "rather than zooming the map" (decision
    // 71): keepSecondTap listens on the pin itself, natively.
    let release: (() => void) | undefined;
    const holdSecondTap = (keeps: boolean) => {
      release?.();
      release = undefined;
      if (keeps && node.value) release = keepSecondTap(node.value);
    };
    onMounted(() => {
      // Vue leaves a prop its default when none is passed; the state is then
      // in no name.
      if (
        process.env.NODE_ENV !== "production" &&
        (props.status || props.route) &&
        props.label === "Location"
      )
        console.warn(LOCATION_PIN_UNNAMED_WARNING);
      holdSecondTap(state().keepsSecondTap);
      watch(() => state().keepsSecondTap, holdSecondTap);
    });
    onBeforeUnmount(() => release?.());

    const open = () => {
      trackEvent("LocationPin", "location_pin_opened", {
        kind: kind(),
        number: props.number,
      });
      emit("open");
    };

    const handleClick = (event: MouseEvent) => {
      if (props.disabled) return;
      if (listensForOpen()) {
        const press = doubleTap(event);
        if (press === "ignore") return;
        if (press === "open") {
          open();
          return;
        }
      }
      trackEvent("LocationPin", "location_pin_clicked", {
        kind: kind(),
        number: props.number,
        selected: props.selected,
      });
      callAll(attrs.onClick, event);
    };

    // A double click stops at the pin while it opens, so it never reaches a
    // map's container above it.
    const handleDoubleClick = (event: MouseEvent) => {
      if (listensForOpen() && !props.disabled) event.stopPropagation();
      callAll(attrs.onDblclick, event);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const { isInteractive, opensOnEnter } = state();
      if (event.key === "Enter" && opensOnEnter) {
        event.preventDefault();
        // A held Enter opens once: the repeats that follow a first Enter
        // which selected the pin would otherwise open it too.
        if (!event.repeat) open();
      } else if (
        isInteractive &&
        !props.disabled &&
        (event.key === "Enter" || event.key === " ")
      ) {
        event.preventDefault();
        (event.currentTarget as HTMLElement).click();
      }
      callAll(attrs.onKeydown, event);
    };

    return () => {
      const { class: className, "aria-describedby": describedBy } = attrs;
      // The pin's own handlers call the app's listeners, so they are not
      // spread again.
      const rest = Object.fromEntries(
        Object.entries(attrs).filter(([key]) => !OWN_ATTRIBUTES.includes(key)),
      );
      const pinKind = kind();
      const { isInteractive, opensOnEnter, takesPointers } = state();
      const selected = props.selected;
      const mark =
        props.route &&
        pinKind === "route" &&
        locationPinRouteMark(props.route, props.disabled);
      const children: (VNode | null)[] = [];
      if (mark)
        children.push(
          h(
            "span",
            { "aria-hidden": "true", class: "kozmos-location-pin-body" },
            [
              h("svg", mark.svg, [
                h("path", mark.path),
                h("circle", mark.hole),
              ]),
            ],
          ),
        );
      if (pinKind === "result")
        children.push(
          h(
            "span",
            { "aria-hidden": "true", class: "kozmos-location-pin-body" },
            [
              h(
                "span",
                { class: "kozmos-location-pin-pill" },
                props.number != null
                  ? String(props.number)
                  : [h("span", { class: "kozmos-location-pin-pill-dot" })],
              ),
              h(
                "svg",
                {
                  class: "kozmos-location-pin-pointer",
                  height: "7",
                  viewBox: "0 0 12 7",
                  width: "12",
                },
                [h("path", { d: LOCATION_PIN_POINTER })],
              ),
            ],
          ),
        );
      if (pinKind === "status" && props.status) {
        const colors = locationPinStatusColors(props.status, props.disabled);
        children.push(
          h(
            "span",
            { "aria-hidden": "true", class: "kozmos-location-pin-body" },
            [
              h(
                "span",
                {
                  class: "kozmos-location-pin-pill",
                  ...(colors && { style: colors }),
                },
                [
                  h(
                    "span",
                    {
                      class: "kozmos-location-pin-logo",
                      style: LOCATION_PIN_GLYPH_BOX,
                    },
                    slots.icon?.() ?? [h(STATUS_GLYPHS[props.status])],
                  ),
                ],
              ),
            ],
          ),
        );
      }
      if (pinKind === "featured")
        children.push(
          h(
            "span",
            { "aria-hidden": "true", class: "kozmos-location-pin-body" },
            [
              h("span", { class: "kozmos-location-pin-tile" }, [
                h(
                  "span",
                  { class: "kozmos-location-pin-logo" },
                  slots.markerContent?.(),
                ),
              ]),
              h("span", { class: "kozmos-location-pin-dot" }),
            ],
          ),
        );
      if (pinKind === "place")
        children.push(
          h(
            "span",
            { "aria-hidden": "true", class: "kozmos-location-pin-body" },
            [
              h(
                "svg",
                {
                  class: "kozmos-location-pin-teardrop",
                  height: "49",
                  viewBox: "0 0 40 49",
                  width: "40",
                },
                [
                  h("path", {
                    d: LOCATION_PIN_TEARDROP,
                    transform: "rotate(-45 20 20)",
                  }),
                  h("circle", { cx: "20", cy: "20", r: "10" }),
                ],
              ),
              h("span", { class: "kozmos-location-pin-dot" }),
            ],
          ),
        );
      // The words beside the marker: owned CSS places them by side.
      if (props.externalLabel)
        children.push(
          h(
            "span",
            {
              "aria-hidden": "true",
              class: LOCATION_PIN_LABEL_CLASS,
              "data-placement": props.labelPlacement,
            },
            props.externalLabel,
          ),
        );
      // A description need not be shown to be read: hidden, it is still the
      // pin's accessible description, and nothing draws it.
      if (opensOnEnter)
        children.push(h("span", { hidden: true, id: hintId }, props.openHint));

      return h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        {
          default: () => [
            h(
              "div",
              {
                ref: node,
                "aria-controls": props.resultId,
                "aria-current":
                  selected || props.place ? "location" : undefined,
                "aria-disabled":
                  isInteractive && props.disabled ? "true" : undefined,
                "aria-label":
                  pinKind === "featured"
                    ? `${props.label}, ${props.featuredLabel}`
                    : props.label,
                class: cn(LOCATION_PIN_CLASS, normalizeClass(className)),
                "data-disabled": props.disabled || undefined,
                "data-interactive": takesPointers || undefined,
                "data-kind": pinKind,
                "data-selected": selected || undefined,
                onClick: isInteractive ? handleClick : undefined,
                onDblclick: handleDoubleClick,
                onKeydown: handleKeyDown,
                role: isInteractive ? "button" : "img",
                tabindex: isInteractive && !props.disabled ? 0 : undefined,
                ...rest,
                ...(mark && { style: [mark.pin, rest.style as StyleValue] }),
                "aria-describedby": locationPinDescribedBy(
                  describedBy == null ? undefined : String(describedBy),
                  opensOnEnter ? hintId : null,
                ),
              },
              children,
            ),
          ],
        },
      );
    };
  },
});

/**
 * Vue's counterpart of React's LocationPinMove (GAP-249): where a thing stood
 * before it was moved, a dashed ring on the old point and a dashed line from
 * it to the new one, both given in pixels as the map projects them. The ring
 * is named by `label`; the line is not read. Put it before the pins, so they
 * are drawn over the line's end.
 */
export const KozmosLocationPinMove = defineComponent({
  name: "KozmosLocationPinMove",
  props: {
    /** Where it stood: the ring's centre, in pixels from the pins' box. */
    from: { type: Object as PropType<KozmosLocationPinPoint>, required: true },
    /** Where it is now: the point its pin stands on. */
    to: { type: Object as PropType<KozmosLocationPinPoint>, required: true },
    /** The ring's name, which says what stood there. */
    label: { type: String, required: true },
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props) {
    return () => {
      const line = locationPinMoveLine(props.from, props.to);
      return h(
        "div",
        {
          "aria-label": props.label,
          role: "img",
          style: locationPinMoveRing(props.from),
        },
        line && [
          h(
            "svg",
            {
              "aria-hidden": "true",
              fill: "none",
              height: "1",
              style: LOCATION_PIN_MOVE_LINE_BOX,
              width: "1",
            },
            [
              h("line", {
                ...line,
                stroke: "currentColor",
                "stroke-dasharray": "4",
                "stroke-width": "2",
              }),
            ],
          ),
        ],
      );
    };
  },
});
