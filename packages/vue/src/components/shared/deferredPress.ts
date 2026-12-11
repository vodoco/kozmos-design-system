import { onBeforeUnmount } from "vue";

/** What a layer tells an app, as Radix's DismissableLayer tells it. */
interface Deliver {
  pointerDownOutside: (event: CustomEvent) => void;
  interactOutside: (event: CustomEvent) => void;
}

const OUTSIDE_EVENTS = [
  "pointerup",
  "mousedown",
  "mouseup",
  "touchstart",
  "touchend",
  "click",
] as const;

const isPrimaryMousePress = (event: unknown): event is PointerEvent =>
  typeof event === "object" &&
  event !== null &&
  (event as Event).type === "pointerdown" &&
  (event as PointerEvent).pointerType !== "touch" &&
  (event as PointerEvent).button === 0;

/**
 * A primary press outside a layer, heard on the click that ends it, as
 * Radix's Popover and Dialog hear it from their 15 June 2026 releases
 * (DismissableLayer 1.1.13's `deferPointerDownOutside`). Reka UI's layer,
 * under Vue's, hears a mouse or pen press on its `pointerdown` (a touch
 * press it already waits for); this holds that press back:
 *
 * - its `pointerDownOutside` and `interactOutside` are told on the click,
 *   with the press's own `pointerdown` as `originalEvent`, and the layer is
 *   dismissed then unless an app prevented either;
 * - if anything outside stopped one of the press's events on its way to the
 *   document (`pointerup` to `click`), nothing is told and the layer stays,
 *   unless it was stopped on a dismissable surface (`surfaces`: a modal's
 *   overlay, as Radix's Dialog registers its own);
 * - focus moving outside while the press is held is not outside;
 * - a next `pointerdown` anywhere forgets it.
 *
 * Any other press (a touch, a secondary button) is told as Reka tells it.
 */
export function useDeferredOutsidePress(options: {
  dismiss: () => void;
  surfaces?: () => readonly (Element | null | undefined)[];
}) {
  /** Reka's events this held back, so its interactOutside is too. */
  const held = new WeakSet<Event>();
  let pending:
    | {
        document: Document;
        press: PointerEvent;
        deliver: Deliver;
        intercepted: Map<string, boolean>;
      }
    | undefined;

  const onSurface = (target: EventTarget | null) =>
    target instanceof Node &&
    (options.surfaces?.() ?? []).some((surface) => surface?.contains(target));

  const capture = (event: Event) => {
    if (!pending) return;
    if (!onSurface(event.target)) pending.intercepted.set(event.type, true);
    // A click stopped before the document never reaches `finish`: end the
    // press anyway, as intercepted.
    if (event.type === "click") window.setTimeout(() => finish(), 0);
  };
  const bubble = (event: Event) => {
    pending?.intercepted.set(event.type, false);
  };
  const forget = () => {
    if (!pending) return;
    const { document } = pending;
    for (const name of OUTSIDE_EVENTS) {
      document.removeEventListener(name, capture, true);
      document.removeEventListener(name, bubble);
    }
    document.removeEventListener("click", finish);
    document.removeEventListener("pointerdown", forget, true);
    pending = undefined;
  };
  function finish() {
    if (!pending) return;
    const { press, deliver, intercepted } = pending;
    const wasIntercepted = [...intercepted.values()].some(Boolean);
    forget();
    if (wasIntercepted) return;
    const told = new CustomEvent("dismissableLayer.pointerDownOutside", {
      bubbles: false,
      cancelable: true,
      detail: { originalEvent: press },
    });
    deliver.pointerDownOutside(told);
    deliver.interactOutside(told);
    if (!told.defaultPrevented) options.dismiss();
  }

  onBeforeUnmount(forget);

  return {
    /** Reka's `pointerDownOutside`, held back when it is a mouse's press. */
    pointerDownOutside(event: CustomEvent, deliver: Deliver) {
      const press = (event.detail as { originalEvent?: unknown } | null)
        ?.originalEvent;
      if (!isPrimaryMousePress(press)) {
        deliver.pointerDownOutside(event);
        return;
      }
      held.add(event);
      // Reka dismisses unless its event is prevented.
      event.preventDefault();
      forget();
      const document =
        (press.target as Node | null)?.ownerDocument ?? globalThis.document;
      pending = { document, press, deliver, intercepted: new Map() };
      for (const name of OUTSIDE_EVENTS) {
        document.addEventListener(name, capture, true);
        document.addEventListener(name, bubble);
      }
      document.addEventListener("click", finish, { once: true });
      // The next press starts again: an outside one is held anew.
      document.addEventListener("pointerdown", forget, true);
    },
    /** Reka's `interactOutside`: one held back with its press is not told. */
    interactOutside(event: CustomEvent, deliver: (event: CustomEvent) => void) {
      if (held.has(event)) {
        event.preventDefault();
        return;
      }
      deliver(event);
    },
    /** Reka's `focusOutside`: not outside while a press is held. */
    focusOutside(event: CustomEvent, deliver: (event: CustomEvent) => void) {
      if (pending) {
        held.add(event);
        event.preventDefault();
        return;
      }
      deliver(event);
    },
  };
}
