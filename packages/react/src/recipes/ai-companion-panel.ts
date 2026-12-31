/**
 * AICompanionPanel's recipe: the assistant's surface, its header and its
 * banner, and what opening and closing it does to focus and to what it covers
 * (row 60, GAP-93), for every framework that draws one. React's
 * `AICompanionPanel` and Vue's `KozmosAICompanionPanel` draw and open from
 * it. Framework-free (`recipes.framework-free.test.ts`).
 */
import { inertOutside } from "./modal-inert";

/**
 * The panel, before a caller's class. Focused as it opens so a screen reader
 * announces it, but it is a region, not a control: no ring round the whole
 * frame.
 */
export const AI_COMPANION_PANEL_CLASS =
  "flex h-full min-h-0 w-full flex-col bg-background text-foreground focus-visible:outline-none";

/**
 * How the header draws, and the title on its Text. `default` stands the
 * assistant's mark before the title and a line under the two. `panel` is the
 * header of a product's own side panel (GAP-506): no mark and no line, its
 * title a level 5 Heading's type, 16 from the panel's top and side as in a
 * Container on the panel's inset. The top padding is owned
 * (owned-components.css): in a map shell's panel it tops the 12, or the 16,
 * up to what the shell leaves.
 */
export type AICompanionPanelHeaderVariant = "default" | "panel";
export const AI_COMPANION_PANEL_HEADER = {
  default: {
    class:
      "kozmos-ai-companion-header kozmos-place-actions flex shrink-0 items-center gap-2 border-b border-border px-4 pb-3",
    title: { size: "base", weight: "semibold" },
  },
  panel: {
    class:
      "kozmos-ai-companion-panel-header kozmos-place-actions flex shrink-0 items-center gap-2 px-4 pb-3",
    title: { size: "lg", weight: "bold" },
  },
} as const;

/**
 * What holds the header: the size container its stylesheet asks. Where the
 * panel is under 18rem, as a phone's is once text is half as large again, the
 * actions stand on a line of their own under the title and the close, as on
 * the phones; beside it they left it no letter (owned-components.css).
 */
export const AI_COMPANION_PANEL_HEAD_CLASS =
  "kozmos-ai-companion-head shrink-0";

/** The assistant's mark, and the stars in it. */
export const AI_COMPANION_PANEL_MARK_CLASS =
  "inline-flex h-8 w-8 items-center justify-center rounded-pill border border-border text-primary";
export const AI_COMPANION_PANEL_MARK_ICON_CLASS = "h-4 w-4";

/** The title, on its Text. */
export const AI_COMPANION_PANEL_TITLE_CLASS = "min-w-0 flex-1";

/**
 * The header's actions, before the close (GAP-501): as wide as they are, so
 * it is the title that gives way; in a panel too narrow for them all they
 * wrap at its end, and none leaves it.
 */
export const AI_COMPANION_PANEL_ACTIONS_CLASS =
  "kozmos-ai-companion-actions flex min-w-0 flex-wrap items-center justify-end gap-2";

/**
 * The close, on its IconButton: a place's (decisions 73 and 319, GAP-145),
 * black in the pale edge, which the header's `kozmos-place-actions` gives it,
 * and 44 square.
 */
export const AI_COMPANION_PANEL_CLOSE_CLASS = "shrink-0";
export const AI_COMPANION_PANEL_CLOSE_LOOK = {
  emotion: "neutral",
  variant: "outline",
} as const;
export const AI_COMPANION_PANEL_CLOSE_ICON_SIZE = 20;

/**
 * Space and a divider under the banner, as under the header, so the thread
 * does not scroll up flush against a pinned notice (GAP-063).
 */
export const AI_COMPANION_PANEL_BANNER_CLASS =
  "shrink-0 border-b border-border px-4 pb-3 pt-4";

/** Whatever has focus in the page, where there is a page to ask. */
export const focusedElement = () =>
  typeof document === "undefined" ? null : document.activeElement;

/**
 * What the open panel covers (GAP-93): the box it is laid over and fills,
 * taken out of flow to cover it — `absolute inset-0` in its positioned
 * container, as its docs place it — or the page, for a panel that fills the
 * viewport (fixed) or the whole page. A panel in flow, or one over only part
 * of its box, covers nothing: what is beside it stays in reach. Read from
 * the layout, not the screen, so a transform the product animates it in with
 * does not change the answer.
 */
function coveredBy(panel: HTMLElement): Element | null {
  const doc = panel.ownerDocument;
  const position = doc.defaultView?.getComputedStyle(panel).position;
  if (position !== "absolute" && position !== "fixed") return null;
  const { offsetWidth: width, offsetHeight: height, offsetParent: box } = panel;
  // Nothing laid out, hidden or without a layout at all, covers nothing.
  if (!width || !height) return null;
  if (box && box !== doc.body)
    return panel.offsetLeft <= 1 &&
      panel.offsetTop <= 1 &&
      width >= box.clientWidth - 1 &&
      height >= box.clientHeight - 1
      ? box
      : null;
  const page = doc.documentElement;
  return width >= page.clientWidth - 1 &&
    height >= (position === "fixed" ? page.clientHeight : page.scrollHeight) - 1
    ? doc.body
    : null;
}

/**
 * The panel `node` is on screen: moves focus in when the visitor `opened` it,
 * and makes what it covers inert for as long as it is open. Returns its
 * close, which gives back what it covered and then hands focus back to
 * `opener`, what had it as the panel opened.
 *
 * `onOpen` and `onClose` are the product's, called first with an event each
 * may prevent: focus is then the product's to place. Neither is called when
 * focus is not the panel's to move: a part inside has taken it already, or
 * the product has put it outside as it closes.
 */
export function openAICompanionPanel(
  node: HTMLElement,
  {
    opened,
    opener,
    onOpen,
    onClose,
  }: {
    opened: boolean;
    opener: Element | null;
    onOpen?: (event: Event) => void;
    onClose?: (event: Event) => void;
  },
): (rehearsal?: boolean) => void {
  const doc = node.ownerDocument;
  if (opened && !node.contains(doc.activeElement)) {
    const opening = new Event("kozmos.aiCompanionPanel.openAutoFocus", {
      cancelable: true,
    });
    onOpen?.(opening);
    if (!opening.defaultPrevented) node.focus({ preventScroll: true });
  }
  // What the panel covers is out of reach while it is open (GAP-93):
  // stepping back out of it with Shift+Tab landed on the search's tiles
  // beneath, where nobody could see them (WCAG 2.2, 2.4.11). Only what it
  // covers, never the page beyond its frame; live regions beneath still
  // speak, and the page's portals, where a part inside opens its popups,
  // stay in reach. After focus has moved in, so the button that opened
  // it does not lose focus to the page on the way.
  //
  // Measured again whenever the panel or the box it is laid against
  // changes size while it is open: a layout that moves it from covering
  // its frame to half of it gives the other half back, and the other way
  // takes it (it was decided once, as it opened).
  let covered: Element | null = null;
  let release: (() => void) | undefined;
  const measure = (moved: boolean) => {
    const next = coveredBy(node);
    if (next === covered) return;
    // Native inert may drop focus as soon as it is applied. Remember
    // what had focus so only a newly unreachable control is moved in.
    const active = doc.activeElement;
    const wasInert = active?.closest("[inert]");
    release?.();
    covered = next;
    release = next
      ? inertOutside(node, { within: next, keep: "[data-kozmos-portal]" })
      : undefined;
    // Own children, portals and live regions stay reachable. Sharing
    // the covered frame does not mean their focus should be taken.
    if (
      moved &&
      next &&
      active &&
      next.contains(active) &&
      !wasInert &&
      active.closest("[inert]")
    )
      node.focus({ preventScroll: true });
  };
  measure(false);
  let against = node.offsetParent;
  const observer =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(() => {
          if (node.offsetParent !== against) {
            if (against) observer?.unobserve(against);
            against = node.offsetParent;
            if (against) observer?.observe(against);
          }
          measure(true);
        });
  observer?.observe(node);
  if (against) observer?.observe(against);
  return (rehearsal) => {
    observer?.disconnect();
    // Given back first: the control focus returns to was under the panel.
    release?.();
    // A rehearsal (React's StrictMode) leaves the panel where it is.
    if (rehearsal) return;
    // Only focus that went down with the panel is handed back. A product
    // that has already put it somewhere — the details of a place picked
    // from the thread — keeps it there. Radix's Dialog hands focus back
    // after its exit animation whatever happened meanwhile, and undoes
    // exactly that.
    const active = doc.activeElement;
    const lost =
      !active ||
      active === doc.body ||
      !active.isConnected ||
      node.contains(active);
    if (!lost) return;
    const closing = new Event("kozmos.aiCompanionPanel.closeAutoFocus", {
      cancelable: true,
    });
    onClose?.(closing);
    if (closing.defaultPrevented) return;
    const target = opener as HTMLElement | null;
    if (target && target !== doc.body && target.isConnected)
      target.focus?.({ preventScroll: true });
  };
}
