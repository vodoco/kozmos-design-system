/**
 * Hotspot (GAP-324): the dot on a control's corner, where it goes and when it
 * ripples. While it is on the page it reads its target every frame, as
 * Backdrop's cut-out and a tour step's anchor do, so a control that scrolls,
 * resizes or is moved by the layout above it is followed, and a ref filled
 * later is marked. What it draws is owned-hotspot.css. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { zoomOf } from "./kiosk";
import { motionReduced } from "./reduced-motion";
import { readTourTarget, tourTargetBox } from "./tour-step";

/**
 * The layer the dot is drawn in: over the window, and taking no pointer. It
 * fades out in 0.15 s, as Dialog's scrim does, and not under reduced motion.
 */
export const HOTSPOT_CLASS =
  "kozmos-hotspot data-[state=closed]:animate-out data-[state=closed]:fade-out-0";
/** The dot itself, which draws its ripple and its still circle. */
export const HOTSPOT_DOT_CLASS = "kozmos-hotspot-dot";

/** The ripples it is drawing, 3 as it arrives or 1 more; away at rest. */
const RIPPLES = "data-ripples";

/** How far past what clips its control the dot's centre may be: its radius. */
const EDGE = 4;

/** The elements that can clip `element`, up to the first one that is fixed. */
function clipping(element: Element, view: Window) {
  const found: Element[] = [];
  const body = element.ownerDocument.body;
  for (
    let node: Element | null = element;
    node && node !== body;
    node = node.parentElement ?? (node.getRootNode() as ShadowRoot).host ?? null
  ) {
    const { overflow, position } = view.getComputedStyle(node);
    if (node !== element && overflow && overflow !== "visible")
      found.push(node);
    if (position === "fixed") break;
  }
  return found;
}

/** One hotspot: `sync` after every render, `release` as it leaves. */
export function createHotspot() {
  let dot: HTMLElement | null = null;
  let target: unknown;
  let element: Element | null = null;
  let clips: Element[] = [];
  let shown = false;
  let frame = 0;

  const view = () => dot?.ownerDocument.defaultView ?? null;

  const rest = () => dot?.removeAttribute(RIPPLES);
  const still = (win: Window) => !dot || motionReduced(dot, win);
  /** From the start, even while others are being drawn; none, motion reduced. */
  const ripple = (count: "3" | "1") => {
    const win = view();
    rest();
    if (!dot || !win || still(win)) return;
    dot.style.animationIterationCount = count;
    dot.getBoundingClientRect();
    dot.setAttribute(RIPPLES, count);
  };
  /** The control is hovered or focused: one more, once the three are done. */
  const again = () => {
    if (!dot?.hasAttribute(RIPPLES)) ripple("1");
  };

  const listen = (next: Element | null) => {
    element?.removeEventListener("pointerenter", again);
    element?.removeEventListener("focusin", again);
    element = next;
    element?.addEventListener("pointerenter", again);
    element?.addEventListener("focusin", again);
  };

  const place = () => {
    const win = view();
    const layer = dot?.parentElement;
    if (!dot || !win || !layer) return;
    const source = readTourTarget(target);
    const next = source && "nodeType" in source ? (source as Element) : null;
    if (next !== element) {
      listen(next);
      clips = next ? clipping(next, win) : [];
      shown = false;
    }
    const box = tourTargetBox(source);
    // The top corner at the end of the line: the right, or the left in a
    // right-to-left interface.
    const rtl = win.getComputedStyle(element ?? layer).direction === "rtl";
    const x = box ? (rtl ? box.left : box.right) : 0;
    const y = box ? box.top : 0;
    const origin = layer.getBoundingClientRect();
    const seen =
      !!box &&
      [layer, ...clips].every((clip) => {
        const { left, right, top, bottom } = clip.getBoundingClientRect();
        return (
          x >= left - EDGE &&
          x <= right + EDGE &&
          y >= top - EDGE &&
          y <= bottom + EDGE
        );
      });
    const style = dot.style;
    const visibility = seen ? "visible" : "hidden";
    if (style.visibility !== visibility) style.visibility = visibility;
    if (!box) shown = false;
    if (!seen) return;
    const zoom = zoomOf(layer);
    const at = `translate(${(x - origin.left) / zoom}px, ${(y - origin.top) / zoom}px)`;
    if (style.transform !== at) style.transform = at;
    if (!shown) ripple("3");
    // Motion turned off part-way through a ripple.
    else if (dot.hasAttribute(RIPPLES) && still(win)) rest();
    shown = true;
  };

  const loop = () => {
    place();
    frame = view()?.requestAnimationFrame(loop) ?? 0;
  };

  const release = () => {
    view()?.cancelAnimationFrame(frame);
    frame = 0;
    dot?.removeEventListener("animationend", rest);
    listen(null);
    dot = null;
    shown = false;
  };

  return {
    /** The dot as it is drawn, or null, and what it marks. */
    sync(nextDot: HTMLElement | null, nextTarget: unknown) {
      target = nextTarget;
      if (nextDot !== dot) {
        release();
        dot = nextDot;
        dot?.addEventListener("animationend", rest);
      }
      if (!dot) return;
      place();
      if (!frame) frame = view()?.requestAnimationFrame(loop) ?? 0;
    },
    release,
  };
}
