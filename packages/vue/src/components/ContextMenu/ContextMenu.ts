import {
  computed,
  defineComponent,
  h,
  inject,
  mergeProps,
  nextTick,
  normalizeClass,
  onBeforeUnmount,
  provide,
  shallowRef,
  watch,
  type InjectionKey,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  ContextMenuCheckboxItem as RekaCheckboxItem,
  ContextMenuContent as RekaContent,
  ContextMenuItem as RekaItem,
  ContextMenuItemIndicator as RekaItemIndicator,
  ContextMenuPortal as RekaPortal,
  ContextMenuRadioGroup as RekaRadioGroup,
  ContextMenuRadioItem as RekaRadioItem,
  ContextMenuRoot as RekaRoot,
  ContextMenuSub as RekaSub,
  ContextMenuSubContent as RekaSubContent,
  ContextMenuSubTrigger as RekaSubTrigger,
  Primitive,
  injectContextMenuRootContext,
} from "reka-ui";
import {
  cn,
  createMenuHeader,
  MENU_HEADER_CLASS,
  MENU_HEADER_POPUP,
  menuContentClass,
  menuHeadedContentClass,
  menuHeadedRowsClass,
  openContextMenuAt,
  opensContextMenuFromKeyboard,
  densityPlacement,
} from "#kozmos-recipes";
import {
  composed,
  createMenuParts,
  elementOf,
  given,
  markDismissing,
  MenuModalKey,
  PANEL_EVENTS,
  panelOf,
  POINT_POPPER_PROPS,
  usePanel,
} from "../Menu/menuParts";
import type { KozmosMenuDirection } from "../Menu/types";

/** A rect at a point: where a right click opened the menu. */
interface Point {
  x: number;
  y: number;
}
const PointKey: InjectionKey<{
  point: { value: Point };
  reference: { getBoundingClientRect: () => DOMRect };
}> = Symbol("KozmosContextMenuPoint");

/**
 * Vue's counterpart of React's ContextMenu (GAP-155): Menu's panel and
 * rows, opened where it is asked for: a right click at the pointer, a long
 * press on touch, and the keyboard's context-menu key or Shift+F10 at the
 * focused item. Its root, on Reka UI's ContextMenuRoot, draws no element;
 * `@open-change` is React's onOpenChange. Modal unless `:modal="false"`.
 */
export const KozmosContextMenu = defineComponent({
  name: "KozmosContextMenu",
  props: {
    dir: {
      type: String as PropType<KozmosMenuDirection>,
      default: undefined,
    },
    open: { type: Boolean, default: undefined },
    modal: { type: Boolean, default: true },
  },
  emits: {
    /** React's onOpenChange: the menu asks to open or to close. */
    "update:open": (_open: boolean) => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { emit, slots }) {
    provide(
      MenuModalKey,
      computed(() => props.modal),
    );
    const point = shallowRef<Point>({ x: 0, y: 0 });
    const open = shallowRef(false);
    provide(PointKey, {
      point,
      reference: {
        getBoundingClientRect: () =>
          DOMRect.fromRect({ width: 0, height: 0, ...point.value }),
      },
    });
    return () =>
      h(
        RekaRoot,
        {
          dir: props.dir,
          modal: props.modal,
          // Held here, so a change is said as Radix's says it (ContextMenu
          // 2.3.1, on its controllable state): a menu the app holds at once,
          // one it does not once the change is drawn.
          open: props.open ?? open.value,
          "onUpdate:open": (next: boolean) => {
            if (props.open !== undefined) {
              if (next !== props.open) emit("update:open", next);
              return;
            }
            if (next === open.value) return;
            open.value = next;
            void nextTick(() => emit("update:open", next));
          },
        },
        () => slots.default?.(),
      );
  },
});

const isTouchOrPen = (event: PointerEvent) => event.pointerType !== "mouse";

/**
 * The area a right click opens the menu in: a `<span>`, or with `as-child`
 * the element in its slot, drawn as Radix's trigger draws it. A right click
 * opens the menu at the pointer, a long press (700 ms) on touch or a pen at
 * the press, and the context-menu key or Shift+F10 at the focused item's
 * inline start, below it (React's own). Reka's trigger also turns the
 * pointer back on over itself while a modal menu is open, and cancels the
 * browser's menu a microtask late; Radix's does neither, nor does this one.
 */
export const KozmosContextMenuTrigger = defineComponent({
  name: "KozmosContextMenuTrigger",
  inheritAttrs: false,
  props: {
    asChild: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = injectContextMenuRootContext();
    const at = inject(PointKey)!;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clearLongPress = () => clearTimeout(timer);
    onBeforeUnmount(clearLongPress);
    watch(
      () => props.disabled,
      (disabled) => {
        if (disabled) clearLongPress();
      },
    );
    const open = (event: { clientX: number; clientY: number }) => {
      at.point.value = { x: event.clientX, y: event.clientY };
      root.onOpenChange(true);
    };
    const setElement = (instance: unknown) => {
      const element = elementOf(instance);
      if (element) root.triggerElement.value = element;
    };
    return () => {
      const disabled = !!props.disabled;
      const {
        style,
        onContextmenu,
        onPointerdown,
        onPointermove,
        onPointercancel,
        onPointerup,
        onKeydown,
        ...rest
      } = attrs as Record<string, unknown>;
      const touch =
        (handler: unknown, ours: (event: PointerEvent) => void) =>
        (event: PointerEvent) =>
          disabled
            ? composed(handler, () => {})(event)
            : composed(handler, (e: PointerEvent) => {
                if (isTouchOrPen(e)) ours(e);
              })(event);
      return h(
        Primitive,
        {
          ref: setElement,
          as: "span",
          asChild: props.asChild,
          "data-state": root.open.value ? "open" : "closed",
          "data-disabled": disabled ? "" : undefined,
          ...rest,
          style: [{ "-webkit-touch-callout": "none" }, style],
          onContextmenu: disabled
            ? onContextmenu
            : composed(onContextmenu, (event: MouseEvent) => {
                clearLongPress();
                open(event);
                event.preventDefault();
              }),
          onPointerdown: touch(onPointerdown, (event) => {
            clearLongPress();
            const { clientX, clientY } = event;
            timer = setTimeout(() => open({ clientX, clientY }), 700);
          }),
          onPointermove: touch(onPointermove, clearLongPress),
          onPointercancel: touch(onPointercancel, clearLongPress),
          onPointerup: touch(onPointerup, clearLongPress),
          // React's own: the keyboard opens it at the focused item.
          onKeydown: composed(onKeydown, (event: KeyboardEvent) => {
            if (disabled || !opensContextMenuFromKeyboard(event)) return;
            event.preventDefault();
            openContextMenuAt(event.target as HTMLElement);
          }),
        },
        () => slots.default?.(),
      );
    };
  },
});

const parts = createMenuParts(
  "ContextMenu",
  {
    Sub: RekaSub,
    SubTrigger: RekaSubTrigger,
    SubContent: RekaSubContent,
    Item: RekaItem,
    CheckboxItem: RekaCheckboxItem,
    RadioGroup: RekaRadioGroup,
    RadioItem: RekaRadioItem,
    ItemIndicator: RekaItemIndicator,
    Portal: RekaPortal,
  },
  () => {
    const root = injectContextMenuRootContext();
    return () => !!root.open.value;
  },
);

/**
 * A panel's header and, under it, the rows, which are the menu (GAP-499), as
 * React's: a field in `role="menu"` is no child a menu may have. Drawn as
 * the panel's own element, so Reka's `role="menu"` is taken off it.
 */
const HeadedPanel = defineComponent({
  name: "KozmosContextMenuHeadedPanel",
  inheritAttrs: false,
  props: {
    label: { type: String, default: undefined },
    labelledby: { type: String, default: undefined },
    keys: {
      type: Object as PropType<ReturnType<typeof createMenuHeader>>,
      required: true,
    },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
    header?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const said = shallowRef<string>();
    watch(
      () => props.label,
      (label) => {
        said.value = props.keys.says(label, document);
      },
      { flush: "post" },
    );
    const panel = shallowRef<HTMLElement | null>(null);
    watch(
      panel,
      (element, _, onCleanup) => {
        if (element) onCleanup(props.keys.head(element));
      },
      { flush: "sync" },
    );
    /** The pointer gives a row focus from a field too: Reka's leaves it there. */
    const onPointermove = (event: PointerEvent) => {
      const row = (event.target as Element).closest<HTMLElement>(
        '[role^="menuitem"]:not([data-disabled])',
      );
      const menu = event.currentTarget as HTMLElement;
      if (
        event.pointerType === "mouse" &&
        row &&
        menu.previousElementSibling?.contains(document.activeElement)
      )
        row.focus({ preventScroll: true });
    };
    return () =>
      h(
        "div",
        {
          ...attrs,
          role: undefined,
          "aria-orientation": undefined,
          ref: panel,
        },
        [
          h(
            "div",
            {
              class: MENU_HEADER_CLASS,
              onClick: props.keys.click,
              onFocusCapture: props.keys.focusCapture,
              onKeydown: props.keys.keyDown,
            },
            slots.header?.(),
          ),
          h(
            "div",
            {
              role: "menu",
              "aria-orientation": "vertical",
              "aria-label": props.label,
              "aria-labelledby": props.labelledby,
              class: menuHeadedRowsClass,
              onPointermove,
            },
            slots.default?.(),
          ),
          h(
            "div",
            { role: "status", "aria-live": "polite", class: "sr-only" },
            said.value,
          ),
        ],
      );
  },
});

/** A portal of the theme's, which ContextMenuContent draws itself in. */
export const KozmosContextMenuPortal = parts.Portal;

/**
 * The open menu: Menu's panel, at the point it was opened at (to the
 * inline end of it, its start aligned), in the theme's portal (or
 * `portal-container`). The browser's own menu stays shut over it: Chromium
 * on Windows fires `contextmenu` on the menu key's keyup, after its keydown
 * opened this menu and moved focus into it.
 */
export const KozmosContextMenuContent = defineComponent({
  name: "KozmosContextMenuContent",
  inheritAttrs: false,
  props: {
    portalContainer: {
      type: null as unknown as PropType<Element | DocumentFragment | null>,
      default: undefined,
    },
    asChild: { type: Boolean, default: undefined },
    forceMount: {
      type: Boolean as unknown as PropType<true>,
      default: undefined,
    },
    ...POINT_POPPER_PROPS,
    loop: { type: Boolean, default: false },
  },
  emits: {
    /** Focus is about to go back as the menu closes. */
    closeAutoFocus: (_event: Event) => true,
    ...PANEL_EVENTS,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
    /**
     * React's `header`: what the menu acts on, above its items, a Combobox
     * or a Select of the features under the pointer (GAP-499). It takes the
     * focus as the menu opens; the down arrow goes from it to the first item
     * and the up arrow back, and choosing in it leaves the menu open. Name
     * the menu for the one chosen with `aria-label`: a screen reader hears
     * the new name once.
     */
    header?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const root = injectContextMenuRootContext();
    const at = inject(PointKey)!;
    const modal = inject(MenuModalKey, undefined);
    const keys = createMenuHeader();
    const self = shallowRef<unknown>(null);
    // A press or focus outside a menu that is not modal, as Radix's
    // ContextMenuContent marks it.
    let interacted = false;
    const panel = usePanel({
      props,
      attrs,
      emit: emit as never,
      loop: () => props.loop,
      element: () => panelOf(self.value),
      modal: () => !!modal?.value,
      open: () => root.open.value,
      keep: () => (slots.header ? MENU_HEADER_POPUP : undefined),
    });
    /** The header's keys, before the panel's own, which the header has none of. */
    const onKeydownCapture = (event: KeyboardEvent) => {
      const box = event.currentTarget as HTMLElement;
      if (keys.keyDownCapture(event, box)) return;
      if (!box.firstElementChild!.contains(event.target as Node))
        panel.listeners.onKeydownCapture(event);
    };
    return () => {
      const to = panel.portal.to.value;
      if (to === null) return null;
      const {
        class: className,
        onContextmenu,
        ...others
      } = attrs as Record<string, unknown>;
      // Radix places it to the point's inline end, its start aligned,
      // whatever an app asks.
      const rest = { ...others };
      for (const name of ["side", "sideOffset", "side-offset", "align"])
        delete rest[name];
      const headed = !!slots.header;
      const label = rest["aria-label"] as string | undefined;
      const labelledby = rest["aria-labelledby"] as string | undefined;
      // With a header the rows are the menu, not the panel around them both.
      if (headed) {
        delete rest["aria-label"];
        delete rest["aria-labelledby"];
      }
      return h(
        RekaPortal,
        { to: to as HTMLElement | string, forceMount: props.forceMount },
        () => [
          h(
            RekaContent,
            mergeProps(
              {
                ...densityPlacement(
                  given(props, Object.keys(POINT_POPPER_PROPS)),
                  panel.portal.density.value,
                ),
                asChild: headed || props.asChild,
                forceMount: props.forceMount,
                loop: props.loop,
                ref: (instance: unknown) => {
                  self.value = instance;
                },
                reference: at.reference,
                class: cn(
                  menuContentClass,
                  headed && menuHeadedContentClass,
                  normalizeClass(className),
                ),
                "data-kozmos-density": panel.portal.density.value,
                ...panel.listeners,
                ...(headed ? { onKeydownCapture } : {}),
                onInteractOutside: panel.once(
                  "onInteractOutside",
                  (event: CustomEvent) => {
                    emit("interactOutside", event as never);
                    markDismissing(event);
                    if (event.defaultPrevented) return;
                    if (!root.modal.value) interacted = true;
                    // A right press on the trigger: Reka keeps the menu
                    // open (ContextMenuContent prevents this press, so its
                    // layer does not dismiss), Radix's layer dismisses, and
                    // the contextmenu after it opens the menu again at its
                    // point. Closed here, as Radix's dismiss closes it.
                    const original = event.detail?.originalEvent as
                      | PointerEvent
                      | undefined;
                    if (
                      original?.button === 2 &&
                      event.target === root.triggerElement.value
                    )
                      root.onOpenChange(false);
                  },
                ),
                onCloseAutoFocus: panel.once(
                  "onCloseAutoFocus",
                  (event: Event) => {
                    emit("closeAutoFocus", event);
                    // Radix's keeps focus where a press outside a menu that
                    // is not modal put it; Reka's, here, never heard one.
                    if (!event.defaultPrevented && interacted)
                      event.preventDefault();
                    interacted = false;
                  },
                ),
              },
              rest,
              {
                onContextmenu: (event: MouseEvent) => {
                  for (const handler of [onContextmenu].flat())
                    if (typeof handler === "function") handler(event);
                  event.preventDefault();
                },
              },
            ),
            () =>
              headed
                ? h(
                    HeadedPanel,
                    { keys, label, labelledby },
                    { default: slots.default, header: slots.header },
                  )
                : slots.default?.(),
          ),
        ],
      );
    };
  },
});

export const KozmosContextMenuGroup = parts.Group;
export const KozmosContextMenuLabel = parts.Label;
export const KozmosContextMenuItem = parts.Item;
export const KozmosContextMenuCheckboxItem = parts.CheckboxItem;
export const KozmosContextMenuRadioGroup = parts.RadioGroup;
export const KozmosContextMenuRadioItem = parts.RadioItem;
export const KozmosContextMenuSeparator = parts.Separator;
export const KozmosContextMenuShortcut = parts.Shortcut;
export const KozmosContextMenuSub = parts.Sub;
export const KozmosContextMenuSubTrigger = parts.SubTrigger;
export const KozmosContextMenuSubContent = parts.SubContent;
