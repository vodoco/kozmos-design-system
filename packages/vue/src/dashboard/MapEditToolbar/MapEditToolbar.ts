import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  shallowRef,
  useId,
  watch,
  unref,
  type ComponentPublicInstance,
  type PropType,
  type Ref,
  type SlotsType,
  type VNode,
} from "vue";
import { DotsHorizontal } from "@kozmos-ds/icons/vue";
import {
  MAP_EDIT_TOOLBAR_MORE as MORE,
  mapEditToolbarCount,
  mapEditToolbarExplained,
  mapEditToolbarFind,
  mapEditToolbarHeld,
  mapEditToolbarHint,
  mapEditToolbarMove,
  mapEditToolbarSignature,
  mapEditToolbarSplit,
  mapEditToolbarStops,
  mapEditToolbarTabStop,
  mapEditToolbarWidths,
} from "#kozmos-dashboard-recipes";
import { KozmosButton } from "../../components/Button/Button";
import { drawsSomething } from "../../components/drawn";
import {
  KozmosMenu,
  KozmosMenuCheckboxItem,
  KozmosMenuContent,
  KozmosMenuItem,
  KozmosMenuSeparator,
  KozmosMenuTrigger,
} from "../../components/Menu/Menu";
import { KozmosSeparator } from "../../components/Separator/Separator";
import { KozmosSurface } from "../../components/Surface/Surface";
import { KozmosToggleButton } from "../../components/ToggleButton/ToggleButton";
import {
  KozmosTooltip,
  KozmosTooltipContent,
  KozmosTooltipProvider,
  KozmosTooltipTrigger,
} from "../../components/Tooltip/Tooltip";
import type {
  KozmosMapEditToolbarAction,
  KozmosMapEditToolbarItem,
  KozmosMapEditToolbarTool,
} from "./types";

type Control = KozmosMapEditToolbarTool | KozmosMapEditToolbarAction;

/** What a ref on a part, or on an element, was handed: its element. */
const elementOf = (drawn: unknown) =>
  drawn && typeof drawn === "object"
    ? (("$el" in drawn ? drawn.$el : drawn) as HTMLElement)
    : null;

/**
 * One item of a toolbar, for a KozmosTourStep's `target` or `anchor` or a
 * KozmosBackdrop's `target` to point at (GAP-328), with no looking in the
 * page: `:target="mapEditToolbarItem(toolbar, 'merge')"`, where `toolbar` is
 * the template ref on the KozmosMapEditToolbar. It is read as the toolbar
 * stands: while the item is in the More menu it is the More button, and with
 * no such item it is nothing.
 */
export function mapEditToolbarItem(
  toolbar:
    | Element
    | ComponentPublicInstance
    | Ref<Element | ComponentPublicInstance | null | undefined>
    | null
    | undefined,
  id: string,
): { readonly current: HTMLElement | null } {
  return {
    get current() {
      return mapEditToolbarFind(elementOf(unref(toolbar)), id);
    },
  };
}

/** An item and its tooltip: on hover and focus, or held open (GAP-328). */
const ItemTooltip = defineComponent({
  props: {
    held: { type: Boolean, required: true },
    hint: { type: String, required: true },
  },
  setup(props, { slots }) {
    const open = shallowRef(false);
    const away = shallowRef(false);
    watch(
      () => props.held,
      () => {
        away.value = false;
      },
    );
    return () =>
      h(
        KozmosTooltip,
        {
          open: open.value || (props.held && !away.value),
          "onUpdate:open": (next: boolean) => {
            open.value = next;
          },
        },
        () => [
          h(KozmosTooltipTrigger, { asChild: true }, slots.default),
          h(
            KozmosTooltipContent,
            {
              onEscapeKeyDown: () => {
                away.value = true;
              },
            },
            () => props.hint,
          ),
        ],
      );
  },
});

/**
 * Vue's counterpart of React's MapEditToolbar, Pointr Cloud's map edit
 * toolbar (CLOUD-UI-005): the one part behind its seven geometry toolbars. A
 * card on the map of tools, toggle buttons with one at most pressed
 * (decision 151), actions, and dividers, each a 24 icon over its label. The
 * product decides which items each mode shows. `v-model` is the chosen
 * tool's id, null for none, as React's `value` and `onValueChange`; an
 * action pressed is emitted as `action`, with its id. The `#field` slot is
 * drawn in the card before the items, outside their arrow-key order: the
 * GeoJSON field of Cloud's JSON mode.
 *
 * It is one tab stop (`role="toolbar"`): the arrow keys move between its
 * items in the writing direction, and Home and End go to the first and the
 * last. A disabled item that says why (decision 217) stays among them. On a
 * map too narrow for it, the items that do not fit go, from the end, into a
 * More menu, never off-screen.
 *
 * What an app writes on it lands on the toolbar itself, not on the frame
 * around it that is measured, as React's does.
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/vue/dashboard`, with `@kozmos-ds/styles/dashboard.css` after
 * the package's style.css.
 */
export const KozmosMapEditToolbar = defineComponent({
  name: "KozmosMapEditToolbar",
  inheritAttrs: false,
  props: {
    /** The toolbar's accessible name ("Geometry tools"). */
    label: { type: String, required: true },
    /**
     * The items, in reading order: tools, actions and dividers. The product
     * decides which show in each mode; the toolbar draws them.
     */
    items: {
      type: Array as PropType<KozmosMapEditToolbarItem[]>,
      required: true,
    },
    /** The chosen tool's id, `v-model`, or null for none: React's `value`. */
    modelValue: {
      type: String as PropType<string | null>,
      default: undefined,
    },
    /** The tool chosen at first, by a toolbar that holds its own. */
    defaultValue: { type: String as PropType<string | null>, default: null },
    /** The overflow menu's button's label. */
    moreLabel: { type: String, default: "More" },
    /**
     * The id of one item whose tooltip is shown open, with no pointer or
     * focus on it (GAP-328): its `disabledReason` while it is disabled, else
     * its `tooltip`. Escape puts it away until another id is given. An item
     * with neither, or one in the More menu, shows nothing.
     */
    openTooltip: {
      type: String as PropType<string | null>,
      default: undefined,
    },
  },
  emits: {
    /**
     * A tool was pressed: its id, or null when the chosen tool was pressed
     * again and let go. A product that must always have a tool keeps its
     * value. React's onValueChange.
     */
    "update:modelValue": (_value: string | null) => true,
    /** An action was pressed: its id. */
    action: (_id: string) => true,
  },
  slots: Object as SlotsType<{
    /** Drawn in the card before the items, with a label of its own. */
    field?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const held = shallowRef(props.defaultValue);
    const chosen = () =>
      props.modelValue !== undefined ? props.modelValue : held.value;
    const choose = (id: string, pressed: boolean) => {
      const next = pressed ? id : null;
      if (props.modelValue === undefined) held.value = next;
      emit("update:modelValue", next);
    };

    // --- Overflow -------------------------------------------------------
    const frame = shallowRef<HTMLElement | null>(null);
    const row = shallowRef<HTMLElement | null>(null);
    const fieldBox = shallowRef<HTMLElement | null>(null);
    let card: HTMLElement | null = null;
    const shown = shallowRef(props.items.length);
    // Each item's width, read while every item is drawn: the items are a
    // fixed size, so a narrower map needs no new reading.
    let widths: number[] | null = null;

    const fit = () => {
      if (!frame.value || !card || !row.value || !widths) return;
      shown.value = mapEditToolbarCount(props.items, widths, {
        frame: frame.value,
        card,
        row: row.value,
        field: fieldBox.value,
      });
    };
    // New items: draw them all, read their widths before the page paints,
    // then fit.
    watch(
      () => mapEditToolbarSignature(props.items),
      () => {
        widths = null;
        shown.value = props.items.length;
      },
    );
    const measure = () => {
      if (widths || !row.value || shown.value !== props.items.length) return;
      widths = mapEditToolbarWidths(row.value, props.items.length);
      fit();
    };
    let observer: ResizeObserver | undefined;
    onMounted(() => {
      measure();
      if (!frame.value || typeof ResizeObserver === "undefined") return;
      observer = new ResizeObserver(() => fit());
      observer.observe(frame.value);
    });
    // The field takes room from the items, which measure nothing of their own:
    // they are fitted again as it appears or goes, before the page paints, and
    // as it or the map changes size (GAP-576).
    watch(
      fieldBox,
      (box, gone) => {
        if (gone) observer?.unobserve(gone);
        if (box) observer?.observe(box);
        fit();
      },
      { flush: "post" },
    );
    onUpdated(measure);
    onBeforeUnmount(() => observer?.disconnect());

    // --- Roving focus ---------------------------------------------------
    const focused = shallowRef<string | null>(null);
    const nodes = new Map<string, HTMLElement>();
    const register = (id: string) => (drawn: unknown) => {
      const element = elementOf(drawn);
      if (element) nodes.set(id, element);
      else nodes.delete(id);
    };
    const hintId = useId();

    return () => {
      const { class: className, ...rest } = attrs;
      const value = chosen();
      const { visible, hidden, overflowing } = mapEditToolbarSplit(
        props.items,
        shown.value,
      );
      const stops = mapEditToolbarStops(visible, overflowing);
      const tabStop = mapEditToolbarTabStop(stops, focused.value, value);

      const onKeydown = (event: KeyboardEvent) => {
        const current = stops.find((id) => nodes.get(id) === event.target);
        if (current === undefined) return;
        const next = mapEditToolbarMove(event.key, stops, current, row.value);
        if (next === null) return;
        event.preventDefault();
        focused.value = next;
        nodes.get(next)?.focus();
      };

      /** An item's icon over its label, and its hint's words. */
      const face = (
        icon: Control["icon"],
        label: string,
        hint?: { id: string; words: string },
      ) => [
        h(icon, {
          "aria-hidden": "true",
          focusable: "false",
          width: 24,
          height: 24,
          class: "kozmos-map-edit-toolbar-icon",
        }),
        h("span", { class: "kozmos-map-edit-toolbar-label" }, label),
        // The tooltip's words, always the button's description: Reka
        // describes a trigger by its tooltip only while it is open, as
        // Radix does. Hidden, so no part of the name or the layout.
        hint ? h("span", { id: hint.id, hidden: true }, hint.words) : null,
      ];

      const control = (item: Control) => {
        const inert = mapEditToolbarExplained(item);
        const words = mapEditToolbarHint(item);
        const hint = words ? { id: `${hintId}-${item.id}`, words } : undefined;
        const shared = {
          ref: register(item.id),
          class: "kozmos-map-edit-toolbar-item",
          // With a reason it stays focusable: unavailable, said, not removed.
          disabled: item.disabled && !inert,
          "aria-disabled": inert ? "true" : undefined,
          tabindex: tabStop === item.id ? 0 : -1,
          onFocus: () => {
            focused.value = item.id;
          },
          "data-item": item.id,
          "aria-describedby": hint?.id,
        };
        const content = () => face(item.icon, item.label, hint);
        const button =
          item.type === "tool"
            ? h(
                KozmosToggleButton,
                {
                  ...shared,
                  key: item.id,
                  pressed: value === item.id,
                  "onUpdate:pressed": (pressed: boolean) => {
                    if (!inert) choose(item.id, pressed);
                  },
                },
                content,
              )
            : h(
                KozmosButton,
                {
                  ...shared,
                  key: item.id,
                  variant: "ghost",
                  onClick: () => {
                    if (!inert) emit("action", item.id);
                  },
                },
                content,
              );
        if (!hint) return button;
        // The button is the trigger: a pressed tool's look reads
        // aria-pressed, which the trigger's data-state leaves alone
        // (GAP-261).
        return h(
          ItemTooltip,
          {
            key: item.id,
            held: props.openTooltip === item.id,
            hint: hint.words,
          },
          () => [button],
        );
      };

      /** What did not fit, in the More menu's rows. */
      const entry = (item: KozmosMapEditToolbarItem, index: number) => {
        if (item.type === "divider")
          return h(KozmosMenuSeparator, { key: `divider-${index}` });
        const words = () => [
          h(item.icon, {
            "aria-hidden": "true",
            focusable: "false",
            width: 16,
            height: 16,
            class: "kozmos-map-edit-toolbar-menu-icon",
          }),
          item.label,
        ];
        return item.type === "tool"
          ? h(
              KozmosMenuCheckboxItem,
              {
                key: item.id,
                checked: value === item.id,
                disabled: item.disabled,
                "onUpdate:checked": (checked: boolean) =>
                  choose(item.id, checked === true),
              },
              words,
            )
          : h(
              KozmosMenuItem,
              {
                key: item.id,
                disabled: item.disabled,
                onSelect: () => emit("action", item.id),
              },
              words,
            );
      };

      const field = slots.field?.();
      return h("div", { ref: frame, class: "kozmos-map-edit-toolbar-frame" }, [
        h(KozmosTooltipProvider, null, () =>
          h(
            KozmosSurface,
            {
              ref: (drawn: unknown) => {
                card = elementOf(drawn);
              },
              role: "toolbar",
              "aria-label": props.label,
              "aria-orientation": "horizontal",
              class: ["kozmos-map-edit-toolbar", className],
              ...rest,
            },
            () => [
              drawsSomething(field)
                ? h(
                    "div",
                    { ref: fieldBox, class: "kozmos-map-edit-toolbar-field" },
                    field,
                  )
                : null,
              h(
                "div",
                {
                  ref: row,
                  class: "kozmos-map-edit-toolbar-items",
                  onKeydown,
                },
                [
                  visible.map((item, index) =>
                    item.type === "divider"
                      ? h(KozmosSeparator, {
                          key: `divider-${index}`,
                          orientation: "vertical",
                          class: "kozmos-map-edit-toolbar-divider",
                        })
                      : control(item),
                  ),
                  overflowing
                    ? h(KozmosMenu, null, () => [
                        h(KozmosMenuTrigger, { asChild: true }, () =>
                          h(
                            KozmosButton,
                            {
                              ref: register(MORE),
                              variant: "ghost",
                              class: "kozmos-map-edit-toolbar-item",
                              tabindex: tabStop === MORE ? 0 : -1,
                              onFocus: () => {
                                focused.value = MORE;
                              },
                              "data-item": "more",
                              "data-items": mapEditToolbarHeld(hidden),
                            },
                            () => face(DotsHorizontal, props.moreLabel),
                          ),
                        ),
                        h(
                          KozmosMenuContent,
                          { align: "end", side: "top" },
                          () => hidden.map(entry),
                        ),
                      ])
                    : null,
                ],
              ),
            ],
          ),
        ),
      ]);
    };
  },
});
