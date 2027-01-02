import {
  cloneVNode,
  computed,
  defineComponent,
  Comment,
  Text,
  h,
  inject,
  onBeforeUnmount,
  provide,
  shallowRef,
  watch,
  type InjectionKey,
  type Ref,
  type ComputedRef,
  type SlotsType,
  type VNode,
} from "vue";
import {
  ARROW_EDGE_CLASS,
  ARROW_POINTS,
  ARROW_VIEW_BOX,
  arrowSurfacePoints,
  holdTouchClicks,
} from "#kozmos-recipes";
import {
  GenericClickKey,
  ThemeKey,
  useKozmosDensity,
} from "../../theme/injection";

/**
 * The overlays' layering, one system for every part that draws over the
 * page (Dialog, Drawer, BottomSheet, Popover, Tooltip, Select's list and
 * Combobox's popup), as Radix's DismissableLayer, FocusScope and Portal are
 * one system for React's:
 *
 * - **Layers.** Every overlay is a layer of Reka UI's DismissableLayer
 *   (its Dialog, Popover, Tooltip and Select content are), whose stack is
 *   shared across them: Escape and a press outside reach only the highest
 *   layer, a modal layer turns the body's pointer events off and keeps its
 *   own and every layer above it on, and a press in a layer opened above
 *   another (portalled after it) is inside the lower one. A popup that is
 *   no Reka layer, Combobox's, joins that stack's DOM contract
 *   (`joinLayers`): React's is a Radix DismissableLayer with no dismiss.
 *   The toasts are part of every layer (`useLayerBranch`), as Radix's
 *   viewport is.
 *   A field that claims Escape for itself (a clearable Search holding
 *   text) claims it as it handles it (`claimEscape`), as React's draws an
 *   empty Radix layer that is then the highest: the Escape is prevented,
 *   which Reka's layers (hearing Escape on the window, after the field)
 *   dismiss nothing on, and every layer's escapeKeyDown is deaf to it
 *   (`layerEscape`), as no Radix layer under the highest hears it.
 * - **Focus.** Reka's FocusScope stack: a scope opened inside another
 *   (Select's list in a Dialog) pauses the outer one until it closes.
 * - **Portals.** Each is drawn in the nearest KozmosThemeProvider's portal,
 *   or the part's `portal-container`, carrying the density where it opened
 *   (`useOverlayPortal`), as React's ThemePortal; never in the body briefly
 *   while the provider's portal is still mounting.
 * - **Inside a modal.** A modal (Dialog, Drawer, BottomSheet) makes all
 *   outside its content inert, so a part that draws in a portal of its own
 *   and must stay inside it, Backdrop (and TourStep's), is drawn in the
 *   modal's content instead (`provideOverlayContainer`,
 *   `useOverlayContainer`), as React's OverlayContainerContext; and a part
 *   opening a layer of its own there, TourStep's card, waits for that
 *   content, so it opens above the modal's layer, focus trap and hiding of
 *   the rest (GAP-298).
 */

/**
 * The content element of the modal something is drawn inside: undefined
 * outside every modal, null while the modal's content is mounting.
 */
const OverlayContainerKey: InjectionKey<
  Readonly<Ref<HTMLElement | null | undefined>>
> = Symbol("KozmosOverlayContainer");

/** The modal content a part is drawn inside (`OverlayContainerKey`). */
export function useOverlayContainer():
  | Readonly<Ref<HTMLElement | null | undefined>>
  | undefined {
  return inject(OverlayContainerKey, undefined);
}

/**
 * A modal's content gives the parts inside it its element: returns the
 * vnode ref to set on the content (Reka's, whose `$el` is the element).
 * While `inModal()` is false (a Drawer drawn as a panel, which is no modal)
 * the parts inside it are given the container outside it, as React's panel
 * provides none.
 */
export function provideOverlayContainer(
  inModal: () => boolean = () => true,
  trapped: () => boolean = inModal,
) {
  const outer = useOverlayContainer();
  const element = shallowRef<HTMLElement | null>(null);
  provide(
    OverlayContainerKey,
    computed(() => (inModal() ? element.value : outer?.value)),
  );
  useRefocusOnRemoval(element, trapped);
  return elementSetter(element);
}

/**
 * A vnode ref setter that keeps the element a component (or an element)
 * draws in `element`. A Reka popper's content is drawn inside a wrapper
 * (`data-reka-popper-content-wrapper`), and the scope is the content in it,
 * as Radix's FocusScope is the content element.
 */
function elementSetter(element: Ref<HTMLElement | null>) {
  return (instance: unknown) => {
    const node =
      instance && typeof instance === "object" && "$el" in instance
        ? (instance as { $el: unknown }).$el
        : instance;
    const drawn =
      typeof HTMLElement !== "undefined" && node instanceof HTMLElement
        ? node
        : null;
    element.value = drawn?.hasAttribute("data-reka-popper-content-wrapper")
      ? (drawn.firstElementChild as HTMLElement | null)
      : drawn;
  };
}

/**
 * A modal popover's content, as Radix's: its FocusScope traps while modal,
 * so a focused node leaving it gives the content focus (useRefocusOnRemoval,
 * GAP-298), and a non-modal one's does not trap, so focus stays lost there,
 * as in React. Returns the vnode ref to set on Reka's content. GAP-332:
 * Calendar's month button, redrawn with its month in DatePicker's modal
 * panel, is such a node.
 */
export function useModalRefocus(trapped: () => boolean) {
  const element = shallowRef<HTMLElement | null>(null);
  useRefocusOnRemoval(element, trapped);
  return elementSetter(element);
}

/**
 * Radix's FocusScope, where Reka's differs (GAP-298): while a scope traps
 * focus, nodes leaving it with focus on the body give the scope's
 * container focus, whatever else went (react-focus-scope's
 * handleMutations). Reka's refocuses only when the element it last
 * focused has gone (reka-ui dist/FocusScope/FocusScope.js, handleMutations:
 * `if (!isLastFocusedElementExist) focus(container)`), so a TourStep closed
 * in a Dialog, its cut-out leaving the Dialog's content, left focus lost
 * for the step's close to give back elsewhere. Every modal content's scope
 * runs this, through provideOverlayContainer (Dialog, Drawer) or
 * useModalRefocus (a modal Popover).
 *
 * As Radix's, a scope under another one drawn above it (trapping or not) is
 * paused, and does nothing:
 * a step's card closing in a Dialog leaves focus lost for the card's close to
 * give back, a task later. A closing scope leaves the stack a task after it
 * unmounts, as Radix's FocusScope (1.1.11) removes itself in its unmount's
 * `setTimeout`, so the removal of its own nodes is never the scope under it's.
 */
const focusScopes: object[] = [];

function useRefocusOnRemoval(
  element: Ref<HTMLElement | null>,
  enabled: () => boolean,
) {
  watch(
    element,
    (container, _, onCleanup) => {
      if (!container || typeof MutationObserver === "undefined") return;
      const doc = container.ownerDocument;
      // On the stack while drawn, trapping or not, as Radix's scope is.
      const scope = {};
      focusScopes.push(scope);
      const observer = new MutationObserver((mutations) => {
        if (!enabled()) return;
        // Paused under a scope drawn above it.
        if (focusScopes.at(-1) !== scope) return;
        if (doc.activeElement !== doc.body) return;
        if (mutations.some((mutation) => mutation.removedNodes.length > 0))
          container.focus({ preventScroll: true });
      });
      observer.observe(container, { childList: true, subtree: true });
      onCleanup(() => {
        observer.disconnect();
        setTimeout(() => {
          const at = focusScopes.indexOf(scope);
          if (at >= 0) focusScopes.splice(at, 1);
        }, 0);
      });
    },
    { immediate: true, flush: "post" },
  );
}

/**
 * Runs `give` as Radix tells a closing scope's closeAutoFocus: a task after
 * it unmounts (react-focus-scope's `setTimeout(..., 0)`), so a focus scope
 * under it has already taken focus lost to the body (useRefocusOnRemoval)
 * and `give` sees focus where Radix's handler sees it. Reka tells it at
 * once, as the scope unmounts.
 */
export function afterScopeUnmount(give: () => void) {
  setTimeout(give, 0);
}

/** Where an overlay is drawn, and the density it carries there. */
export function useOverlayPortal(
  portalContainer: () => Element | DocumentFragment | null | undefined,
): {
  /** The portal's element; null while the provider's is still mounting. */
  to: ComputedRef<Element | DocumentFragment | string | null>;
  density: ComputedRef<string | undefined>;
} {
  const theme = inject(ThemeKey, undefined);
  const density = useKozmosDensity();
  return {
    to: computed(() => {
      const own = portalContainer();
      if (own !== undefined) return own;
      return theme ? theme.portalContainer.value : "body";
    }),
    density: computed(() => density?.value),
  };
}

/**
 * While `open`, every tap on the page fires its click, so a layer's touch
 * path, which dismisses on the click after a press outside, hears a tap on
 * empty space in mobile WebKit, where a Vue app's page draws nothing
 * clickable (GAP-315, recipes/touch-click.ts), as React's layers hold it.
 * Every layer that a press outside closes holds it: Popover, Dialog,
 * Drawer, Tooltip, Menu, ContextMenu and Select's list.
 */
export function useTouchClicks(open: () => boolean) {
  let release: (() => void) | undefined;
  watch(
    open,
    (on) => {
      release?.();
      release =
        on && typeof document !== "undefined"
          ? holdTouchClicks(document)
          : undefined;
    },
    { immediate: true },
  );
  onBeforeUnmount(() => {
    release?.();
    release = undefined;
  });
}

/**
 * What a popup that is no Reka layer draws to join the layers' stack as
 * React's Radix DismissableLayer does with no dismiss of its own: marked as
 * a layer, so a layer under it hears a press in it as inside; and taking
 * the pointer while a modal layer under it has turned the body's off, as
 * Radix gives each layer above the modal one (`pointer-events: auto`).
 */
export function joinLayers(element: Element | null | undefined) {
  const body = (element?.ownerDocument ?? globalThis.document)?.body;
  return {
    "data-dismissable-layer": "",
    style:
      body?.style.pointerEvents === "none"
        ? { pointerEvents: "auto" as const }
        : undefined,
  };
}

/**
 * Makes `element` part of every layer, as Radix's DismissableLayer.Branch
 * does its toasts: a press or focus in it is outside none, so an open popover
 * stays (GAP-300). Reka keeps its own branches to itself. It tells a layer of
 * a press outside by an event dispatched on what was pressed, though, and an
 * event on its way there passes `element` first, which ends it.
 */
export function useLayerBranch(element: Ref<HTMLElement | null>) {
  watch(
    element,
    (node, _, onCleanup) => {
      if (!node) return;
      const names = [
        "dismissableLayer.pointerDownOutside",
        "dismissableLayer.focusOutside",
      ];
      const end = (event: Event) => event.stopImmediatePropagation();
      for (const name of names) node.addEventListener(name, end, true);
      onCleanup(() => {
        for (const name of names) node.removeEventListener(name, end, true);
      });
    },
    { flush: "post", immediate: true },
  );
}

/** Whether a layer opened after `element` (portalled after it) is still open. */
export function layerAbove(element: Element) {
  const layers = [
    ...element.ownerDocument.querySelectorAll("[data-dismissable-layer]"),
  ];
  const own = layers.findIndex(
    (layer) => layer === element || layer.contains(element),
  );
  return layers.some(
    (layer, index) =>
      !element.contains(layer) &&
      (own === -1
        ? !!(
            element.compareDocumentPosition(layer) &
            Node.DOCUMENT_POSITION_FOLLOWING
          )
        : index > own),
  );
}

/**
 * Its slot, with a KozmosButton in it reporting no `button_clicked`, as
 * React's WithoutGenericClick. Internal.
 */
export const KozmosWithoutGenericClick = defineComponent({
  name: "KozmosWithoutGenericClick",
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_, { slots }) {
    provide(GenericClickKey, false);
    return () => slots.default?.();
  },
});

/**
 * Radix's arrow, drawn in the tip Reka places (`<XArrow as-child>`): a
 * triangle on a 30 by 10 box scaled to its size. Reka's own draws a 12 by 6
 * path, the same triangle in other markup. It takes Reka's `rounded`, which
 * would otherwise be written on the `<svg>`. `edged`, it carries the bubble's
 * line round it, as React's does (GAP-665).
 */
const RadixArrow = defineComponent({
  name: "KozmosRadixArrow",
  inheritAttrs: false,
  props: {
    rounded: { type: Boolean, default: undefined },
    edged: { type: Boolean, default: false },
  },
  setup(props, { attrs }) {
    return () =>
      h(
        "svg",
        {
          ...Object.fromEntries(
            Object.entries(attrs).filter(
              ([name, value]) =>
                value !== undefined &&
                !/^(view-?box|preserve-?aspect-?ratio)$/i.test(name),
            ),
          ),
          viewBox: ARROW_VIEW_BOX,
          preserveAspectRatio: "none",
        },
        props.edged
          ? [
              h("polygon", { class: ARROW_EDGE_CLASS, points: ARROW_POINTS }),
              h("polygon", {
                points: arrowSurfacePoints(
                  Number(attrs.width),
                  Number(attrs.height),
                ),
              }),
            ]
          : h("polygon", { points: ARROW_POINTS }),
      );
  },
});
export const radixArrow = () => h(RadixArrow);
export const edgedArrow = () => h(RadixArrow, { edged: true });

/** A press or focus outside a layer, as Radix's (and Reka's) events. */
export type OutsideEvent = CustomEvent<{
  originalEvent: PointerEvent | FocusEvent;
}>;

/** Whether `target` is in `element`, or in a layer opened above it. */
function insideOrAbove(element: Element, target: EventTarget | null) {
  if (!(target instanceof Node)) return false;
  if (element.contains(target)) return true;
  const layer =
    target instanceof Element
      ? target.closest("[data-dismissable-layer]")
      : target.parentElement?.closest("[data-dismissable-layer]");
  return (
    !!layer &&
    !layer.contains(element) &&
    !!(
      element.compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_FOLLOWING
    )
  );
}

/**
 * Hears a press or focus outside `element` while `enabled`, as a Radix
 * DismissableLayer with no dismiss does, which tells its callbacks and
 * closes nothing: a press or focus in a layer opened above it (a Popover
 * or Select opened from inside) is inside. Each handler is given the
 * custom event Radix gives, which it may prevent. Listens a task after it
 * is enabled, so the press that opened it is not heard as outside.
 */
export function useOutsideInteractions(
  element: Ref<HTMLElement | null>,
  enabled: () => boolean,
  handlers: {
    pointerDownOutside: (event: OutsideEvent) => void;
    focusOutside: (event: OutsideEvent) => void;
  },
) {
  let stop: (() => void) | undefined;
  const dispatch = (
    name: string,
    originalEvent: PointerEvent | FocusEvent,
    handler: (event: OutsideEvent) => void,
  ) => {
    const target = originalEvent.target as Element;
    const event = new CustomEvent(name, {
      bubbles: false,
      cancelable: true,
      detail: { originalEvent },
    }) as OutsideEvent;
    target.addEventListener(name, handler as EventListener, { once: true });
    target.dispatchEvent(event);
  };
  watch(
    [element, enabled],
    ([node, on]) => {
      stop?.();
      stop = undefined;
      if (!node || !on) return;
      const doc = node.ownerDocument;
      const onPointerDown = (event: PointerEvent) => {
        if (!insideOrAbove(node, event.target))
          dispatch(
            "dismissableLayer.pointerDownOutside",
            event,
            handlers.pointerDownOutside,
          );
      };
      const onFocusIn = (event: FocusEvent) => {
        if (!insideOrAbove(node, event.target))
          dispatch(
            "dismissableLayer.focusOutside",
            event,
            handlers.focusOutside,
          );
      };
      const timer = setTimeout(() => {
        doc.addEventListener("pointerdown", onPointerDown);
        doc.addEventListener("focusin", onFocusIn);
      }, 0);
      stop = () => {
        clearTimeout(timer);
        doc.removeEventListener("pointerdown", onPointerDown);
        doc.removeEventListener("focusin", onFocusIn);
      };
    },
    { immediate: true, flush: "post" },
  );
  onBeforeUnmount(() => stop?.());
}

/**
 * A Reka trigger's element, with the app's attributes on it, for
 * `<RekaXTrigger as-child>`: Reka draws a popper trigger through a Slot
 * whose element's own props win over what Reka writes, as an app's props
 * win over Radix's in React (`aria-describedby`, `id`). With `as-child`, the
 * first element of the slot, the attributes merged onto it; otherwise a
 * `tag` holding the slot.
 */
export function triggerChild(
  asChild: boolean | undefined,
  tag: string,
  attrs: Record<string, unknown>,
  slot: (() => VNode[] | undefined) | undefined,
): VNode | VNode[] | undefined {
  if (!asChild) return h(tag, attrs, slot?.());
  const children = slot?.() ?? [];
  const index = children.findIndex(
    (node) => node.type !== Comment && node.type !== Text,
  );
  if (index === -1) return children;
  const copy = [...children];
  copy[index] = cloneVNode(children[index], attrs, true);
  return copy;
}

/** The Escapes a field above the layers claimed (`claimEscape`). */
const claimedEscapes = new WeakSet<Event>();

/**
 * A field claims this Escape for itself, as the highest layer: React's
 * draws an empty Radix DismissableLayer while it would handle it (Search's
 * clear), so no layer under it hears it. Prevented, so no Reka layer
 * dismisses on it, and no layer's escapeKeyDown is told of it
 * (`layerEscape`).
 */
export function claimEscape(event: KeyboardEvent) {
  claimedEscapes.add(event);
  event.preventDefault();
}

/**
 * A layer's escapeKeyDown handler, as every overlay hands Reka's on: deaf
 * to an Escape a field above it claimed, as a Radix layer under the
 * highest is.
 */
export function layerEscape<E extends KeyboardEvent>(
  handler: (event: E) => void,
) {
  return (event: E) => {
    if (!claimedEscapes.has(event)) handler(event);
  };
}
