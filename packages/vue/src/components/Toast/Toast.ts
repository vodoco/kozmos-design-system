import {
  computed,
  defineComponent,
  h,
  inject,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  Teleport,
  watch,
  type InjectionKey,
  type PropType,
  type Ref,
  type ShallowRef,
  type SlotsType,
  type VNode,
} from "vue";
import { Presence as RekaPresence, Primitive } from "reka-ui";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  InfoCircle,
  XClose,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  TOAST_ACTION_CLASS,
  TOAST_CLASS,
  TOAST_CLOSE_CLASS,
  TOAST_CLOSE_HOVER_CLASS,
  TOAST_CLOSE_ICON_CLASS,
  TOAST_CLOSE_LABEL,
  TOAST_DESCRIPTION_CLASS,
  TOAST_ICON_CLASS,
  TOAST_TITLE_CLASS,
  TOAST_VIEWPORT_CLASS,
  TOAST_WITH_ICON_CLASS,
  toastTone,
} from "#kozmos-recipes";
import { ThemeKey, useKozmosDensity } from "../../theme/injection";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { useControllable } from "../shared/controllable";
import { useLayerBranch } from "../shared/layers";
import { callAll } from "../shared/listeners";
import type {
  KozmosToastCloseVisibility,
  KozmosToastSwipeDirection,
  KozmosToastSwipeEvent,
  KozmosToastTone,
} from "./types";

/*
 * Radix's Toast, drawn by hand as Radix draws it, and Kozmos's parts on it,
 * as React's ToastProvider, ToastViewport, Toast, ToastTitle,
 * ToastDescription, ToastAction and ToastClose are on Radix's. Reka UI 2.11's
 * Toast differs where an app can see: its toast draws stacking properties
 * and marks Radix does not, its announcement is an alert where Radix's is a
 * status, and its Escape closes every open toast where Radix's closes the
 * highest layer only. What Radix does, it does here: the hotkey (F8) that
 * moves focus to the viewport, the focus proxies that Tab into and out of
 * the toasts newest first, pausing while the toasts are hovered or focused
 * or the window is in the background, swiping, the announcement read once
 * by a polite or assertive status in the theme's portal, and the alternative text an
 * action is announced by.
 */

const VIEWPORT_PAUSE = "toast.viewportPause";
const VIEWPORT_RESUME = "toast.viewportResume";
const TOAST_SWIPE_START = "toast.swipeStart";
const TOAST_SWIPE_MOVE = "toast.swipeMove";
const TOAST_SWIPE_CANCEL = "toast.swipeCancel";
const TOAST_SWIPE_END = "toast.swipeEnd";

/** Radix's VisuallyHidden, as its span is drawn. */
const VISUALLY_HIDDEN = {
  position: "absolute",
  border: "0px",
  width: "1px",
  height: "1px",
  padding: "0px",
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  wordWrap: "normal",
} as const;

interface ToastProviderContext {
  label: Ref<string>;
  duration: Ref<number>;
  swipeDirection: Ref<KozmosToastSwipeDirection>;
  swipeThreshold: Ref<number>;
  toastCount: Ref<number>;
  viewport: ShallowRef<HTMLElement | null>;
  announcerContainer: Ref<Element | DocumentFragment | undefined>;
  isFocusedToastEscapeKeyDown: { value: boolean };
  isClosePaused: { value: boolean };
}

const ProviderKey: InjectionKey<ToastProviderContext> = Symbol(
  "KozmosToastProvider",
);
/**
 * Told the toast's `<li>` as it is drawn and null as it goes, after its exit
 * animation: a KozmosToaster's queue lets a closed toast go then. Internal.
 */
export const ToastDrawnKey: InjectionKey<(node: HTMLElement | null) => void> =
  Symbol("KozmosToastDrawn");
/** The open toast's close, for its ToastClose and ToastAction. */
const InteractiveKey: InjectionKey<() => void> = Symbol("KozmosToastClose");

function useProvider(part: string) {
  const context = inject(ProviderKey, undefined);
  if (!context)
    throw new Error(`\`${part}\` must be used within \`KozmosToastProvider\``);
  return context;
}

/**
 * Radix's provider: what each toast in it reads (its announcement's label,
 * its time, the way it is swiped), swiping toward the inline end unless it
 * is told: `right`, or `left` under a right-to-left KozmosThemeProvider, as
 * React's ToastProvider. It draws no element.
 */
export const KozmosToastProvider = defineComponent({
  name: "KozmosToastProvider",
  props: {
    /** Said before each toast's words as it is announced. */
    label: { type: String, default: "Notification" },
    /** Each toast's time, in milliseconds, unless it gives its own. */
    duration: { type: Number, default: 5000 },
    /** The way a toast is swiped, and leaves. The inline end by default. */
    swipeDirection: {
      type: String as PropType<KozmosToastSwipeDirection>,
      default: undefined,
    },
    /** How far a swipe goes before it closes the toast, in pixels. */
    swipeThreshold: { type: Number, default: 50 },
    /**
     * Where each toast's announcement is drawn: the theme's portal unless it
     * names another box, as React's (GAP-302); the body with no theme.
     */
    announcerContainer: {
      type: Object as PropType<Element | DocumentFragment>,
      default: undefined,
    },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { slots }) {
    const theme = inject(ThemeKey, undefined);
    if (!props.label.trim())
      console.error(
        "Invalid prop `label` supplied to `ToastProvider`. Expected non-empty `string`.",
      );
    provide(ProviderKey, {
      label: computed(() => props.label),
      duration: computed(() => props.duration),
      swipeDirection: computed(
        () =>
          props.swipeDirection ??
          (theme?.dir.value === "rtl" ? "left" : "right"),
      ),
      swipeThreshold: computed(() => props.swipeThreshold),
      toastCount: ref(0),
      viewport: shallowRef(null),
      announcerContainer: computed(() => props.announcerContainer),
      isFocusedToastEscapeKeyDown: { value: false },
      isClosePaused: { value: false },
    });
    return () => slots.default?.();
  },
});

/** Every toast's element while it is drawn (Radix's collection). */
const toastElements = new WeakSet<Element>();

/** The toasts' elements in the viewport, oldest first. */
const toastsIn = (viewport: HTMLElement | null) =>
  viewport
    ? [...viewport.children].filter(
        (child): child is HTMLElement =>
          child instanceof HTMLElement && toastElements.has(child),
      )
    : [];

/** What can take focus in a toast, as Radix's tree walker reads it. */
function tabbable(container: HTMLElement) {
  const nodes: HTMLElement[] = [];
  const walker = container.ownerDocument.createTreeWalker(
    container,
    NodeFilter.SHOW_ELEMENT,
    {
      acceptNode: (node) => {
        const element = node as HTMLElement & { disabled?: boolean };
        const hiddenInput =
          element.tagName === "INPUT" &&
          (element as HTMLInputElement).type === "hidden";
        if (element.disabled || element.hidden || hiddenInput)
          return NodeFilter.FILTER_SKIP;
        return element.tabIndex >= 0
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP;
      },
    },
  );
  while (walker.nextNode()) nodes.push(walker.currentNode as HTMLElement);
  return nodes;
}

/** Focuses the first that takes it; says whether one did. */
function focusFirst(candidates: HTMLElement[]) {
  const before = document.activeElement;
  return candidates.some((candidate) => {
    if (candidate === before) return true;
    candidate.focus();
    return document.activeElement !== before;
  });
}

/** Radix's focus proxy: a hidden stop at the viewport's edge. */
const FocusProxy = defineComponent({
  name: "KozmosToastFocusProxy",
  props: {
    onFocusFromOutsideViewport: {
      type: Function as PropType<() => void>,
      required: true,
    },
  },
  setup(props) {
    const context = useProvider("ToastFocusProxy");
    return () =>
      h("span", {
        tabindex: 0,
        style: { ...VISUALLY_HIDDEN, position: "fixed" },
        onFocus: (event: FocusEvent) => {
          const previous = event.relatedTarget as Node | null;
          if (!context.viewport.value?.contains(previous))
            props.onFocusFromOutsideViewport();
        },
      });
  },
});

/**
 * Where the toasts are drawn: Radix's region named `label` (`{hotkey}` is
 * replaced by the keys that move focus to it, F8 by default), holding an
 * `<ol>` from the shared recipe; the toasts pause while it is hovered or
 * focused, and Tab moves through them newest first.
 */
export const KozmosToastViewport = defineComponent({
  name: "KozmosToastViewport",
  inheritAttrs: false,
  props: {
    /** The region's name; `{hotkey}` is replaced by the keys. */
    label: { type: String, default: "Notifications ({hotkey})" },
    /** The keys that move focus to the toasts. F8. */
    hotkey: {
      type: Array as PropType<string[]>,
      default: () => ["F8"],
    },
    asChild: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const context = useProvider("ToastViewport");
    const density = useKozmosDensity();
    const wrapper = shallowRef<HTMLElement | null>(null);
    const head = shallowRef<HTMLElement | null>(null);
    const tail = shallowRef<HTMLElement | null>(null);
    const hasToasts = computed(() => context.toastCount.value > 0);
    useLayerBranch(wrapper);
    const onHotkey = (event: KeyboardEvent) => {
      const pressed =
        props.hotkey.length !== 0 &&
        props.hotkey.every(
          (key) =>
            (event as unknown as Record<string, unknown>)[key] ||
            event.code === key,
        );
      if (pressed) context.viewport.value?.focus();
    };
    onMounted(() => document.addEventListener("keydown", onHotkey));
    onBeforeUnmount(() => document.removeEventListener("keydown", onHotkey));
    // Paused while hovered or focused, or while the window is in the
    // background; resumed when the pointer and focus leave.
    watch(
      [hasToasts, wrapper, context.viewport],
      ([has, box, viewport], _, onCleanup) => {
        if (!has || !box || !viewport) return;
        const pause = () => {
          if (context.isClosePaused.value) return;
          viewport.dispatchEvent(new CustomEvent(VIEWPORT_PAUSE));
          context.isClosePaused.value = true;
        };
        const resume = () => {
          if (!context.isClosePaused.value) return;
          viewport.dispatchEvent(new CustomEvent(VIEWPORT_RESUME));
          context.isClosePaused.value = false;
        };
        const focusOut = (event: FocusEvent) => {
          if (!box.contains(event.relatedTarget as Node | null)) resume();
        };
        const pointerLeave = () => {
          if (!box.contains(document.activeElement)) resume();
        };
        box.addEventListener("focusin", pause);
        box.addEventListener("focusout", focusOut);
        box.addEventListener("pointermove", pause);
        box.addEventListener("pointerleave", pointerLeave);
        window.addEventListener("blur", pause);
        window.addEventListener("focus", resume);
        onCleanup(() => {
          box.removeEventListener("focusin", pause);
          box.removeEventListener("focusout", focusOut);
          box.removeEventListener("pointermove", pause);
          box.removeEventListener("pointerleave", pointerLeave);
          window.removeEventListener("blur", pause);
          window.removeEventListener("focus", resume);
        });
      },
      { flush: "post" },
    );
    // Newest first, each toast and then what in it takes focus.
    const candidates = (direction: "forwards" | "backwards") => {
      const each = toastsIn(context.viewport.value).map((toast) => {
        const all = [toast, ...tabbable(toast)];
        return direction === "forwards" ? all : all.reverse();
      });
      return (direction === "forwards" ? each.reverse() : each).flat();
    };
    const onKeydown = (event: KeyboardEvent) => {
      callAll(attrs.onKeydown, event);
      const meta = event.altKey || event.ctrlKey || event.metaKey;
      if (event.key !== "Tab" || meta) return;
      const focused = document.activeElement;
      const backwards = event.shiftKey;
      if (event.target === context.viewport.value && backwards) {
        head.value?.focus();
        return;
      }
      const sorted = candidates(backwards ? "backwards" : "forwards");
      const index = sorted.findIndex((candidate) => candidate === focused);
      if (focusFirst(sorted.slice(index + 1))) event.preventDefault();
      else (backwards ? head.value : tail.value)?.focus();
    };
    const setViewport = (node: unknown) => {
      const element =
        node && typeof node === "object" && "$el" in node
          ? (node as { $el: unknown }).$el
          : node;
      context.viewport.value = element instanceof HTMLElement ? element : null;
    };
    onBeforeUnmount(() => (context.viewport.value = null));
    return () => {
      const hotkeyLabel = props.hotkey
        .join("+")
        .replace(/Key/g, "")
        .replace(/Digit/g, "");
      // Its keydown runs the app's first (onKeydown, above).
      const rest = Object.fromEntries(
        Object.entries(attrs).filter(
          ([name]) => name !== "class" && name !== "onKeydown",
        ),
      );
      const className = attrs.class;
      const proxy = (direction: "forwards" | "backwards", at: typeof head) =>
        h(FocusProxy, {
          ref: (node: unknown) =>
            (at.value =
              node && typeof node === "object" && "$el" in node
                ? ((node as { $el: HTMLElement }).$el ?? null)
                : null),
          onFocusFromOutsideViewport: () => focusFirst(candidates(direction)),
        });
      return h(
        "div",
        {
          ref: wrapper,
          role: "region",
          "aria-label": props.label.replace("{hotkey}", hotkeyLabel),
          tabindex: -1,
          style: { pointerEvents: hasToasts.value ? undefined : "none" },
        },
        [
          hasToasts.value ? proxy("forwards", head) : null,
          h(
            Primitive,
            {
              as: "ol",
              asChild: props.asChild,
              tabindex: -1,
              // The density it is asked for at, wherever it is drawn.
              "data-kozmos-density": density?.value,
              ...rest,
              class: cn(TOAST_VIEWPORT_CLASS, normalizeClass(className)),
              ref: setViewport,
              onKeydown,
            },
            () => slots.default?.(),
          ),
          hasToasts.value ? proxy("backwards", tail) : null,
        ],
      );
    };
  },
});

/** The text a toast is announced by: its words, and an action's alternative. */
function announceText(container: Element): string[] {
  const text: string[] = [];
  for (const node of container.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent)
      text.push(node.textContent);
    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as HTMLElement;
      const hidden =
        element.ariaHidden ||
        element.getAttribute("aria-hidden") === "true" ||
        element.hidden ||
        element.style.display === "none";
      if (hidden) continue;
      if (element.dataset.radixToastAnnounceExclude === "") {
        const alt = element.dataset.radixToastAnnounceAlt;
        if (alt) text.push(alt);
      } else text.push(...announceText(element));
    }
  }
  return text;
}

/**
 * Radix's announcement: a hidden status, given the provider's
 * label and the toast's words two frames after it mounts, so a reader hears
 * it, and gone a second later.
 */
const ToastAnnounce = defineComponent({
  name: "KozmosToastAnnounce",
  props: {
    text: { type: Array as PropType<string[]>, required: true },
    live: { type: String as PropType<"assertive" | "polite">, required: true },
  },
  setup(props) {
    const context = useProvider("ToastAnnounce");
    // In the theme's portal, in its ink, as everything Kozmos draws is, and
    // as React's ToastProvider gives Radix's (GAP-302), unless the provider
    // names another box; Radix's own default is the body.
    const theme = inject(ThemeKey, undefined);
    const shown = ref(false);
    const announced = ref(false);
    let first = 0;
    let second = 0;
    let timer = 0;
    onMounted(() => {
      first = window.requestAnimationFrame(
        () =>
          (second = window.requestAnimationFrame(() => (shown.value = true))),
      );
      timer = window.setTimeout(() => (announced.value = true), 1000);
    });
    onBeforeUnmount(() => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
      window.clearTimeout(timer);
    });
    return () =>
      announced.value
        ? null
        : h(
            Teleport,
            {
              to:
                context.announcerContainer.value ??
                theme?.portalContainer.value ??
                "body",
            },
            [
              h(
                "span",
                {
                  role: "status",
                  "aria-live": props.live,
                  style: VISUALLY_HIDDEN,
                },
                shown.value
                  ? [context.label.value, " ", ...props.text]
                  : undefined,
              ),
            ],
          );
  },
});

/** Which open toasts there are, in the order they opened. */
const openToasts: HTMLElement[] = [];
/** Whether a layer that is no toast opened after this toast. */
function layerOpenedAfter(toast: HTMLElement, before: Set<Element>) {
  return [
    ...toast.ownerDocument.querySelectorAll("[data-dismissable-layer]"),
  ].some((layer) => !before.has(layer));
}

/** Dispatches a swipe's custom event at the toast, its handler heard once. */
function dispatchSwipe(
  name: string,
  handler: (event: KozmosToastSwipeEvent) => void,
  detail: KozmosToastSwipeEvent["detail"],
) {
  const target = detail.originalEvent.currentTarget as HTMLElement;
  const event = new CustomEvent(name, {
    bubbles: true,
    cancelable: true,
    detail,
  }) as KozmosToastSwipeEvent;
  target.addEventListener(name, handler as EventListener, { once: true });
  target.dispatchEvent(event);
}

const inDirection = (
  delta: { x: number; y: number },
  direction: KozmosToastSwipeDirection,
  threshold = 0,
) => {
  const x = Math.abs(delta.x);
  const y = Math.abs(delta.y);
  const horizontal = x > y;
  return direction === "left" || direction === "right"
    ? horizontal && x > threshold
    : !horizontal && y > threshold;
};

/** Radix's ToastImpl: the `<li>` in the viewport, its timer, Escape and swipe. */
const ToastImpl = defineComponent({
  name: "KozmosToastImpl",
  inheritAttrs: false,
  props: {
    open: { type: Boolean, required: true },
    type: {
      type: String as PropType<"foreground" | "background">,
      default: "foreground",
    },
    duration: { type: Number, default: undefined },
    asChild: { type: Boolean, default: undefined },
    onClose: { type: Function as PropType<() => void>, required: true },
    onEscape: {
      type: Function as PropType<(event: KeyboardEvent) => void>,
      required: true,
    },
    onPause: { type: Function as PropType<() => void>, required: true },
    onResume: { type: Function as PropType<() => void>, required: true },
    onSwipe: {
      type: Function as PropType<
        (
          kind: "start" | "move" | "cancel" | "end",
          event: KozmosToastSwipeEvent,
        ) => void
      >,
      required: true,
    },
    onDrawn: {
      type: Function as PropType<(node: HTMLElement | null) => void>,
      required: true,
    },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, expose, slots }) {
    const context = useProvider("Toast");
    const tellDrawn = inject(ToastDrawnKey, undefined);
    const node = shallowRef<HTMLElement | null>(null);
    // Its element for Reka's Presence, which waits for its exit animation:
    // the `<li>`, drawn through a Teleport.
    expose(
      Object.defineProperty({}, "$el", {
        get: () => node.value,
        enumerable: true,
      }),
    );
    const duration = computed(() => props.duration || context.duration.value);
    let start = 0;
    let remaining = duration.value;
    let timer = 0;
    let pointerStart: { x: number; y: number } | null = null;
    let swipeDelta: { x: number; y: number } | null = null;
    // The layers open as it opened: one opened since is above it.
    let layersBefore = new Set<Element>();
    const handleClose = () => {
      if (node.value?.contains(document.activeElement))
        context.viewport.value?.focus();
      props.onClose();
    };
    provide(InteractiveKey, handleClose);
    const startTimer = (time: number) => {
      // No timer on a server, where nothing is shown.
      if (!time || time === Infinity || typeof window === "undefined") return;
      window.clearTimeout(timer);
      start = Date.now();
      timer = window.setTimeout(handleClose, time);
    };
    watch(
      () => context.viewport.value,
      (viewport, _, onCleanup) => {
        if (!viewport) return;
        const resume = () => {
          startTimer(remaining);
          props.onResume();
        };
        const pause = () => {
          remaining -= Date.now() - start;
          window.clearTimeout(timer);
          props.onPause();
        };
        viewport.addEventListener(VIEWPORT_PAUSE, pause);
        viewport.addEventListener(VIEWPORT_RESUME, resume);
        onCleanup(() => {
          viewport.removeEventListener(VIEWPORT_PAUSE, pause);
          viewport.removeEventListener(VIEWPORT_RESUME, resume);
        });
      },
      { immediate: true },
    );
    watch(
      [() => props.open, duration],
      ([open]) => {
        remaining = duration.value;
        if (open && !context.isClosePaused.value) startTimer(duration.value);
      },
      { immediate: true },
    );
    // Escape at the page reaches the highest layer only, as Radix's
    // DismissableLayer gives it: the newest open toast, unless a layer
    // opened since (a Dialog, a Popover) is above it.
    const onDocumentEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !node.value) return;
      if (openToasts[openToasts.length - 1] !== node.value) return;
      if (layerOpenedAfter(node.value, layersBefore)) return;
      props.onEscape(event);
      if (!event.defaultPrevented) {
        if (!context.isFocusedToastEscapeKeyDown.value) handleClose();
        context.isFocusedToastEscapeKeyDown.value = false;
        // Taken by this layer: no layer under it closes too.
        event.preventDefault();
      }
    };
    onMounted(() => {
      context.toastCount.value += 1;
      document.addEventListener("keydown", onDocumentEscape, true);
    });
    onBeforeUnmount(() => {
      tellDrawn?.(null);
      context.toastCount.value -= 1;
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onDocumentEscape, true);
      const at = node.value ? openToasts.indexOf(node.value) : -1;
      if (at !== -1) openToasts.splice(at, 1);
    });
    const setNode = (instance: unknown) => {
      const element =
        instance && typeof instance === "object" && "$el" in instance
          ? (instance as { $el: unknown }).$el
          : instance;
      const next = element instanceof HTMLElement ? element : null;
      if (next === node.value) return;
      const at = node.value ? openToasts.indexOf(node.value) : -1;
      if (at !== -1) openToasts.splice(at, 1);
      if (node.value) toastElements.delete(node.value);
      node.value = next;
      if (next) {
        toastElements.add(next);
        openToasts.push(next);
        layersBefore = new Set(
          next.ownerDocument.querySelectorAll("[data-dismissable-layer]"),
        );
      }
      props.onDrawn(next);
      tellDrawn?.(next);
    };
    return () => {
      const viewport = context.viewport.value;
      if (!viewport) return null;
      const { style, ...rest } = attrs as Record<string, unknown>;
      const direction = context.swipeDirection.value;
      return h(Teleport, { to: viewport }, [
        h(
          Primitive,
          {
            as: "li",
            asChild: props.asChild,
            tabindex: 0,
            "data-state": props.open ? "open" : "closed",
            "data-swipe-direction": direction,
            // Radix's collection marks each of its items.
            "data-radix-collection-item": "",
            ...rest,
            ref: setNode,
            style: [
              { userSelect: "none", touchAction: "none" },
              style as never,
            ],
            onKeydown: (event: KeyboardEvent) => {
              callAll(rest.onKeydown, event);
              if (event.key !== "Escape") return;
              props.onEscape(event);
              if (!event.defaultPrevented) {
                context.isFocusedToastEscapeKeyDown.value = true;
                handleClose();
              }
            },
            onPointerdown: (event: PointerEvent) => {
              callAll(rest.onPointerdown, event);
              if (event.button !== 0) return;
              pointerStart = { x: event.clientX, y: event.clientY };
            },
            onPointermove: (event: PointerEvent) => {
              callAll(rest.onPointermove, event);
              if (!pointerStart) return;
              const x = event.clientX - pointerStart.x;
              const y = event.clientY - pointerStart.y;
              const started = Boolean(swipeDelta);
              const horizontal = direction === "left" || direction === "right";
              const clamp =
                direction === "left" || direction === "up"
                  ? Math.min
                  : Math.max;
              const delta = {
                x: horizontal ? clamp(0, x) : 0,
                y: !horizontal ? clamp(0, y) : 0,
              };
              const buffer = event.pointerType === "touch" ? 10 : 2;
              const detail = { originalEvent: event, delta };
              if (started) {
                swipeDelta = delta;
                dispatchSwipe(
                  TOAST_SWIPE_MOVE,
                  (e) => props.onSwipe("move", e),
                  detail,
                );
              } else if (inDirection(delta, direction, buffer)) {
                swipeDelta = delta;
                dispatchSwipe(
                  TOAST_SWIPE_START,
                  (e) => props.onSwipe("start", e),
                  detail,
                );
                (event.target as HTMLElement).setPointerCapture?.(
                  event.pointerId,
                );
              } else if (Math.abs(x) > buffer || Math.abs(y) > buffer)
                pointerStart = null;
            },
            onPointerup: (event: PointerEvent) => {
              callAll(rest.onPointerup, event);
              const delta = swipeDelta;
              const target = event.target as HTMLElement;
              if (target.hasPointerCapture?.(event.pointerId))
                target.releasePointerCapture(event.pointerId);
              swipeDelta = null;
              pointerStart = null;
              if (!delta) return;
              const toast = event.currentTarget as HTMLElement;
              const detail = { originalEvent: event, delta };
              if (inDirection(delta, direction, context.swipeThreshold.value))
                dispatchSwipe(
                  TOAST_SWIPE_END,
                  (e) => props.onSwipe("end", e),
                  detail,
                );
              else
                dispatchSwipe(
                  TOAST_SWIPE_CANCEL,
                  (e) => props.onSwipe("cancel", e),
                  detail,
                );
              toast.addEventListener("click", (e) => e.preventDefault(), {
                once: true,
              });
            },
          },
          () => slots.default?.(),
        ),
      ]);
    };
  },
});

/**
 * Vue's counterpart of React's Toast: one toast, Radix's, in the provider's
 * viewport, from the shared recipe: the surface, its shadow and its
 * animations, and with a `tone` (GAP-167) the tone's icon at the inline
 * start in the tone's text colour. Open by default (`v-model:open`, or
 * `default-open`); it closes after its `duration`, unless the toasts are
 * hovered or focused, on Escape, on its close, or when it is swiped toward
 * the provider's `swipe-direction`. As it opens it is announced, once, by a
 * hidden status: assertive for a `foreground` toast, polite for a
 * `background` one. It reports `toast_shown` once each time
 * it appears, as React's.
 */
export const KozmosToast = defineComponent({
  name: "KozmosToast",
  inheritAttrs: false,
  props: {
    /** toast()'s tones: a tone draws its icon; none, or `neutral`, none. */
    tone: { type: String as PropType<KozmosToastTone>, default: undefined },
    /** Its time, in milliseconds; the provider's by default. */
    duration: { type: Number, default: undefined },
    asChild: { type: Boolean, default: undefined },
    /** Keeps it drawn while closed, for an exit the app animates itself. */
    forceMount: {
      type: Boolean as unknown as PropType<true>,
      default: undefined,
    },
    defaultOpen: { type: Boolean, default: undefined },
    open: { type: Boolean, default: undefined },
    /** How it is announced: `foreground` (assertive) or `background` (polite). */
    type: {
      type: String as PropType<"foreground" | "background">,
      default: undefined,
    },
  },
  emits: {
    /** React's onOpenChange: the toast asks to open or to close. */
    "update:open": (_open: boolean) => true,
    /** Its timer paused: the toasts are hovered or focused. */
    pause: () => true,
    /** Escape, before it closes; prevent its default to keep it. */
    escapeKeyDown: (_event: KeyboardEvent) => true,
    /** Its timer resumed. */
    resume: () => true,
    swipeStart: (_event: KozmosToastSwipeEvent) => true,
    swipeMove: (_event: KozmosToastSwipeEvent) => true,
    swipeCancel: (_event: KozmosToastSwipeEvent) => true,
    swipeEnd: (_event: KozmosToastSwipeEvent) => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const { value: open, set } = useControllable(
      () => props.open,
      props.defaultOpen ?? true,
      (next) => emit("update:open", next),
    );
    // Said once as the toast appears, in the browser, as React's is.
    onMounted(() =>
      watch(
        open,
        (appears) => {
          if (appears) trackEvent("Toast", "toast_shown");
        },
        { immediate: true },
      ),
    );
    const drawn = shallowRef<HTMLElement | null>(null);
    // A drawing per mount, so it is announced once each time it is drawn.
    const drawing = ref(0);
    const announce = shallowRef<string[] | null>(null);
    const onDrawn = (node: HTMLElement | null) => {
      drawn.value = node;
      if (node) {
        drawing.value += 1;
        announce.value = announceText(node);
      } else announce.value = null;
    };
    const swipe = (
      kind: "start" | "move" | "cancel" | "end",
      event: KozmosToastSwipeEvent,
    ) => {
      const target = event.currentTarget as HTMLElement;
      const { x, y } = event.detail.delta;
      if (kind === "start") emit("swipeStart", event);
      if (kind === "move") emit("swipeMove", event);
      if (kind === "cancel") emit("swipeCancel", event);
      if (kind === "end") emit("swipeEnd", event);
      if (event.defaultPrevented) return;
      target.setAttribute("data-swipe", kind);
      if (kind === "move") {
        target.style.setProperty("--radix-toast-swipe-move-x", `${x}px`);
        target.style.setProperty("--radix-toast-swipe-move-y", `${y}px`);
        return;
      }
      target.style.removeProperty("--radix-toast-swipe-move-x");
      target.style.removeProperty("--radix-toast-swipe-move-y");
      if (kind === "cancel") {
        target.style.removeProperty("--radix-toast-swipe-end-x");
        target.style.removeProperty("--radix-toast-swipe-end-y");
      }
      if (kind === "end") {
        target.style.setProperty("--radix-toast-swipe-end-x", `${x}px`);
        target.style.setProperty("--radix-toast-swipe-end-y", `${y}px`);
        set(false);
      }
    };
    return () => {
      const tone = toastTone(props.tone);
      const Icon = tone
        ? { Check, InfoCircle, AlertTriangle, AlertCircle }[tone[0]]
        : undefined;
      const { class: className, ...rest } = attrs;
      const type = props.type ?? "foreground";
      return [
        announce.value?.length
          ? h(ToastAnnounce, {
              key: drawing.value,
              text: announce.value,
              live: type === "foreground" ? "assertive" : "polite",
            })
          : null,
        h(RekaPresence, { present: !!props.forceMount || open.value }, () =>
          h(
            ToastImpl,
            {
              open: open.value,
              type,
              duration: props.duration,
              asChild: props.asChild,
              class: cn(
                TOAST_CLASS,
                Icon && TOAST_WITH_ICON_CLASS,
                normalizeClass(className),
              ),
              "data-tone": props.tone,
              ...rest,
              onClose: () => set(false),
              onEscape: (event: KeyboardEvent) => emit("escapeKeyDown", event),
              onPause: () => emit("pause"),
              onResume: () => emit("resume"),
              onSwipe: swipe,
              onDrawn,
            },
            () => [
              Icon
                ? h(Icon, {
                    "aria-hidden": "true",
                    class: cn(TOAST_ICON_CLASS, tone![1]),
                  })
                : null,
              slots.default?.(),
            ],
          ),
        ),
      ];
    };
  },
});

/** The toast's title: a `<div>`, `text-sm font-semibold`. */
export const KozmosToastTitle = defineComponent({
  name: "KozmosToastTitle",
  inheritAttrs: false,
  props: { asChild: { type: Boolean, default: undefined } },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        Primitive,
        {
          as: "div",
          asChild: props.asChild,
          ...rest,
          class: cn(TOAST_TITLE_CLASS, normalizeClass(className)),
        },
        () => slots.default?.(),
      );
    };
  },
});

/** The words under the title: a `<div>`, in the muted ink. */
export const KozmosToastDescription = defineComponent({
  name: "KozmosToastDescription",
  inheritAttrs: false,
  props: { asChild: { type: Boolean, default: undefined } },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        Primitive,
        {
          as: "div",
          asChild: props.asChild,
          ...rest,
          class: cn(TOAST_DESCRIPTION_CLASS, normalizeClass(className)),
        },
        () => slots.default?.(),
      );
    };
  },
});

/** Radix's ToastClose: a button that closes the toast, left out of its announcement. */
function closeButton(
  attrs: Record<string, unknown>,
  asChild: boolean | undefined,
  close: (() => void) | undefined,
  children: () => VNode[] | undefined,
  altText?: string,
) {
  return h(
    Primitive,
    {
      as: "button",
      asChild,
      "data-radix-toast-announce-exclude": "",
      "data-radix-toast-announce-alt": altText || undefined,
      type: "button",
      ...attrs,
      onClick: (event: MouseEvent) => {
        callAll(attrs.onClick, event);
        if (!event.defaultPrevented) close?.();
      },
    },
    children,
  );
}

/**
 * One button beside the words, which closes the toast as it runs, from the
 * shared recipe. `alt-text` says how to do the same without the toast: a
 * screen reader announces it in place of the button (Radix's `altText`).
 */
export const KozmosToastAction = defineComponent({
  name: "KozmosToastAction",
  inheritAttrs: false,
  props: {
    /** How to do the same without the toast, announced in its place. */
    altText: { type: String, required: true },
    asChild: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const close = inject(InteractiveKey, undefined);
    return () => {
      if (!props.altText.trim()) {
        console.error(
          "Invalid prop `altText` supplied to `ToastAction`. Expected non-empty `string`.",
        );
        return null;
      }
      const { class: className, ...rest } = attrs;
      return closeButton(
        {
          ...rest,
          class: cn(TOAST_ACTION_CLASS, normalizeClass(className)),
        },
        props.asChild,
        close,
        () => slots.default?.(),
        props.altText,
      );
    };
  },
});

/**
 * The toast's close, a cross at the inline end named `aria-label`
 * ("Dismiss notification" by default). `visible` is when it shows: `hover`,
 * only while the toast is hovered or the button has focus where the primary
 * input can hover, or `always` (GAP-268).
 */
export const KozmosToastClose = defineComponent({
  name: "KozmosToastClose",
  inheritAttrs: false,
  props: {
    /** The close's accessible name. */
    ariaLabel: { type: String, default: TOAST_CLOSE_LABEL },
    /** When it shows: `hover` (the default) or `always`. */
    visible: {
      type: String as PropType<KozmosToastCloseVisibility>,
      default: "hover",
    },
    asChild: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs }) {
    const close = inject(InteractiveKey, undefined);
    return () => {
      const { class: className, ...rest } = attrs;
      return closeButton(
        {
          "aria-label": props.ariaLabel,
          class: cn(
            TOAST_CLOSE_CLASS,
            props.visible === "hover" && TOAST_CLOSE_HOVER_CLASS,
            normalizeClass(className),
          ),
          "toast-close": "",
          ...rest,
        },
        props.asChild,
        close,
        // Its cross, as React's draws it in place of any children.
        () => [h(XClose, { class: TOAST_CLOSE_ICON_CLASS })],
      );
    };
  },
});
