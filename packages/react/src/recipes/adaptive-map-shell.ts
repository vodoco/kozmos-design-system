/**
 * AdaptiveMapShell's recipe: what the shell measures and when, where it puts
 * each of its boxes and its panel from those measures, and how a finger, a
 * key or the keyboard moves the sheet, for every framework that draws one.
 * React's `AdaptiveMapShell` and Vue's `KozmosAdaptiveMapShell` hold the
 * state and draw the elements; every rule between the two is here, beside
 * the detents (`panel-detents.ts`) and the map's layout
 * (`adaptive-map-layout.ts`) it is made of. Framework-free
 * (`recipes.framework-free.test.ts`): it reads the shell's own DOM once it
 * is drawn.
 *
 * `resolveMapShell` gives each box as the attributes it is drawn with, named
 * as React names them (`className`, `tabIndex`, a style's numbers in
 * pixels), so the two frameworks cannot place one differently.
 */
import { ownBox, zoomOf } from "./kiosk";
import type {
  AdaptiveMapLayoutSnapshot,
  MapCollisionInsets,
  MapLayoutRect,
  MapOcclusion,
  MapPanelPresentation,
  PanelDetent,
} from "@kozmos-ds/product-contracts";
import { cn } from "../utils";
import {
  emptyInsets,
  positive,
  resolveAdaptiveMapLayout,
  MAP_PHONE_WIDTH,
  resolveMapCard,
  resolveMapCardCap,
  resolveMapInsets,
  resolveMapScreen,
  resolveSheetAcross,
  resolveSheetStand,
  TOUCH_SCREEN,
} from "./adaptive-map-layout";
import {
  decidePanelDrag,
  nearestPanelDetent,
  orderPanelDetents,
  panelDetentDescription,
  panelDetentEquals,
  panelDetentHeight,
  PANEL_DRAG_SLOP,
  type PanelDragKind,
} from "./panel-detents";
import { hiddenByPOIResultGroups } from "./poi-result-scroll";
import { scrollbarFor } from "./scrollbar";
import { surfaceClass, type SurfaceVariant } from "./surface";

/** Marks the row the sheet's smallest detent rests on: spread onto that element. */
export const panelPeekAnchorProps = { "data-kozmos-peek-anchor": "" } as const;

/** The detents a bottom sheet offers unless told otherwise; it rests at medium. */
export const DEFAULT_PANEL_DETENTS: readonly PanelDetent[] = [
  "collapsed",
  "medium",
  "large",
];

/** The shell's own elements, in this order; null for one it does not draw. */
export type MapShellNodes = readonly [
  root: HTMLElement | null,
  safeArea: HTMLElement | null,
  panel: HTMLElement | null,
  handle: HTMLElement | null,
  panelContent: HTMLElement | null,
  panelHeader: HTMLElement | null,
  bar: HTMLElement | null,
  controls: HTMLElement | null,
  bottomControls: HTMLElement | null,
  bottomStart: HTMLElement | null,
  bottomEnd: HTMLElement | null,
  topControls: HTMLElement | null,
  status: HTMLElement | null,
  attribution: HTMLElement | null,
];

/** What the shell reads off its elements, in layout's pixels. */
export interface MapShellMeasures {
  ready: boolean;
  width: number;
  height: number;
  /** Whether the screen's main pointer is a finger. */
  finger: boolean;
  /** Whether the shell is a kiosk's, by its density. */
  kiosk: boolean;
  direction: "ltr" | "rtl";
  barHeight: number;
  /** Whether the top bar holds the turn, a ManoeuvreCard. */
  barTurn: boolean;
  controlsWidth: number;
  controlsHeight: number;
  bottomControlsHeight: number;
  bottomStartWidth: number;
  bottomEndWidth: number;
  topControlsHeight: number;
  /** The wider of the two top corners. */
  topCornerWidth: number;
  statusHeight: number;
  statusWidth: number;
  /** The attribution with its brand, and with its credits alone. */
  attributionFullHeight: number;
  attributionCreditsHeight: number;
  panelContentHeight: number;
  /** Whether the panel's content overflows with nothing in it to Tab to. */
  panelReads: boolean;
  panelHeaderHeight: number;
  panelBorderHeight: number;
  panelHeight: number;
  /** The panel header's bottom edge from the sheet's top; 0 when none. */
  headerBottom: number;
  /** The grab handle's row, when the sheet draws one; 0 otherwise. */
  handleHeight: number;
  /** The peek anchor's bottom edge from the sheet's top; 0 when none. */
  peekBottom: number;
  safe: MapCollisionInsets;
  /** How many of the page's pixels one of the shell's is: 1 but in a kiosk. */
  zoom: number;
}

/** Before the shell has measured itself: the server's render, and the first. */
export const UNMEASURED_MAP_SHELL: MapShellMeasures = {
  ready: false,
  width: 0,
  height: 0,
  finger: false,
  kiosk: false,
  direction: "ltr",
  barHeight: 0,
  barTurn: false,
  controlsWidth: 0,
  controlsHeight: 0,
  bottomControlsHeight: 0,
  bottomStartWidth: 0,
  bottomEndWidth: 0,
  topControlsHeight: 0,
  topCornerWidth: 0,
  statusHeight: 0,
  statusWidth: 0,
  attributionFullHeight: 0,
  attributionCreditsHeight: 0,
  panelContentHeight: 0,
  panelReads: false,
  panelHeaderHeight: 0,
  panelBorderHeight: 0,
  panelHeight: 0,
  headerBottom: 0,
  handleHeight: 0,
  peekBottom: 0,
  safe: emptyInsets,
  zoom: 1,
};

const zero = { x: 0, y: 0, width: 0, height: 0 };
const mergeSafeInset = (css: number, supplied?: number) =>
  Math.max(css, positive(supplied));
/** A computed length in pixels; 0 for what is not one. */
const px = (value: string) => parseFloat(value) || 0;
const eachSide = (inset: (side: keyof MapCollisionInsets) => number) => ({
  top: inset("top"),
  right: inset("right"),
  bottom: inset("bottom"),
  left: inset("left"),
});
/**
 * The peek anchor's bottom edge from the sheet's top, by layout position:
 * the anchor's box against the sheet's, with the content's scroll added back
 * so a scrolled sheet reports the same edge as one at its top. An anchor in
 * the panel header counts as one in the content does, and does not scroll.
 */
function measurePeekBottom(
  content: HTMLElement | null,
  header: HTMLElement | null,
): number {
  const sheet = content?.parentElement ?? header?.parentElement;
  if (!sheet) return 0;
  const top = ownBox(sheet).top;
  const inHeader = header?.querySelector<HTMLElement>(
    "[data-kozmos-peek-anchor]",
  );
  const inContent = content?.querySelector<HTMLElement>(
    "[data-kozmos-peek-anchor]",
  );
  // An anchor in the content means there is content: it was found in it.
  const bottom = inHeader
    ? ownBox(inHeader).bottom - top
    : inContent
      ? ownBox(inContent).bottom - top + content!.scrollTop
      : 0;
  return positive(bottom);
}

/** The panel header's bottom edge from the sheet's top; 0 when there is none. */
function measureHeaderBottom(header: HTMLElement | null): number {
  const sheet = header?.parentElement;
  // A sheet means a header: it is the header's parent.
  if (!sheet) return 0;
  const style = getComputedStyle(header!);
  const topPadding = px(style.paddingTop);
  const bottomPadding = px(style.paddingBottom);
  // Padding belongs to layout, not to the header's visible content. In
  // particular an empty slot must not raise the collapsed detent.
  if (header!.offsetHeight <= topPadding + bottomPadding) return 0;
  const bottom = ownBox(header!).bottom - bottomPadding - ownBox(sheet).top;
  return positive(bottom);
}

/**
 * No transition starts from a value the reading writes: a product's
 * `transition: all` would have run its styles, and put back, run them back.
 * One already running on a node goes on.
 */
const STILL = { "transition-duration": "0s", "transition-delay": "0s" };

/**
 * Sets `styles` on `nodes`, as their own `!important` style, with no
 * transition, for a reading no frame sees; returns what puts each node's
 * style attribute back as it was, word for word: a shorthand with a custom
 * property in it (`flex: var(--x)`) reads as no longhand at all, so it could
 * not be put back a property at a time. Undo in the reverse order of
 * setting, for a node set twice.
 */
function override(nodes: Element[], styles: Record<string, string>) {
  const saved = nodes.map(
    (node) => [node, node.getAttribute("style")] as const,
  );
  for (const node of nodes)
    for (const [property, value] of Object.entries({ ...STILL, ...styles }))
      (node as HTMLElement).style.setProperty(property, value, "important");
  return () => {
    for (const [node, style] of saved)
      if (style === null) node.removeAttribute("style");
      else node.setAttribute("style", style);
  };
}

/** Whether `node` lays its children out in a flex column. */
function isColumn(node: Element) {
  const style = getComputedStyle(node);
  return (
    style.display.endsWith("flex") && style.flexDirection.startsWith("column")
  );
}

/**
 * The scrollers in `fills` that a part marks as taking its room
 * (`data-kozmos-fill-scroller`) and that hold more than they show, open
 * shadow roots included; and every element on the way that is scrolled,
 * with where, a product's own scroller and what it holds included. What a
 * held scroller holds keeps its place, as the scroller keeps its size.
 */
function scrollersIn(fills: HTMLElement[]) {
  const held: HTMLElement[] = [];
  const scrolled: Array<readonly [Element, number, number]> = [];
  const visit = (node: Element) => {
    if (node.scrollTop || node.scrollLeft)
      scrolled.push([node, node.scrollTop, node.scrollLeft]);
    if (
      node.hasAttribute("data-kozmos-fill-scroller") &&
      node.scrollHeight > node.clientHeight
    ) {
      held.push(node as HTMLElement);
      return;
    }
    for (const child of node.children) visit(child);
    if (node.shadowRoot)
      for (const child of node.shadowRoot.children) visit(child);
  };
  for (const fill of fills) visit(fill);
  return { held, scrolled };
}

/**
 * What the panel's content holds, not what it was given, for a sheet fitted
 * to it: its scroll height. Not so for a part that fills its panel
 * (AICompanionPanel): its height is `100%` of the box, so its scroll height
 * was the box's own, and the sheet was fitted to itself. In standards mode
 * the sheet kept whatever height it was first measured at. In WebKit in
 * quirks mode the part's `100%` resolves against the panel rather than the
 * content box, so it read the grip's row, or the content's top padding, more
 * at every measurement, and the sheet grew until it was the large detent and
 * its grip went.
 *
 * So such a part is read as content with a height of its own: laid out
 * unstretched, `height: auto` for the length of the reading, which no frame
 * sees, to its end and the content's bottom padding.
 *
 * A column part's children with a percentage basis (AIMessageList's box,
 * `flex-1`) are read at their content's height too: `flex-basis` and
 * `height` auto, their min and max kept. In the panel such a child's own
 * height does nothing, its basis decides; and a percentage of a height that
 * is indefinite means its content (CSS Flexbox, `flex-basis`), as a sheet
 * fitted to its content lays it out. Read as they were, WebKit in quirks
 * mode took the height the child was last laid out at, which the panel gave
 * it, so a sheet fitted to a growing conversation never grew (#708). A basis
 * of a length is that length in the sheet too, and is read so.
 *
 * The scroller a part marks as taking its room (AIMessageList's log,
 * `data-kozmos-fill-scroller`) is never laid out whole: that took its scroll
 * to 0, and putting it back stopped any scroll on its way, the jump
 * control's or the reader's own (#708). It is held at its height, and what
 * it hides is a margin below it, as far as its own max-height lets it grow,
 * so the part around it is laid out as if it held everything and its scroll
 * never moves. Where something around it holds it to a height, the margin
 * overflows that, as it would have. Only the part knows that its scroller's
 * height is the room it is given: from outside, a list made 256 tall reads
 * the same. Any other scroller is laid out whole, as it always was.
 *
 * An open POIResultGroup is as tall as the view it is given too, and is read
 * with what it hides (`hiddenByPOIResultGroups`).
 *
 * It is all read in layout's pixels, which the sheet is given: a zoom or a
 * scale on an ancestor draws the panel at another size. How many it draws
 * for each is read off the panel, which hides its overflow and so never
 * draws a scrollbar: Chromium leaves a scrollbar's room out of the computed
 * height of a box whose box-sizing is content-box, as Kozmos's are outside
 * its provider, and the content scrolls sideways when it overflows so.
 */
function measurePanelContent(
  content: HTMLElement | null,
  fillRoots: ReadonlySet<HTMLElement>,
  panel: HTMLElement | null,
): number {
  if (!content) return 0;
  const fills = [...fillRoots].filter((node) => content.contains(node));
  if (fills.length === 0) {
    const hidden = hiddenByPOIResultGroups(content);
    const holds = content.scrollHeight + hidden;
    // A group that hides no more than the rounding of its room has the room
    // it needs: a pixel more would let it be whole, a pixel less scroll again.
    return hidden && Math.abs(holds - content.clientHeight) <= 2
      ? content.clientHeight
      : holds;
  }
  const scrollTop = content.scrollTop;
  const flexible = fills
    .filter(isColumn)
    .flatMap((node) => [...node.children])
    .filter(
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        getComputedStyle(child).flexBasis.endsWith("%"),
    );
  const { held, scrolled } = scrollersIn(fills);
  const holds = held.map((node) => {
    const style = getComputedStyle(node);
    // Its layout height, as its box-sizing counts it, as its min and max do.
    const height = style.height;
    // As far as its own max-height lets it grow: a percentage of a part read
    // at its content's height is none.
    const hidden = Math.min(
      node.scrollHeight - node.clientHeight,
      style.maxHeight.endsWith("px")
        ? Math.max(0, px(style.maxHeight) - px(height))
        : Infinity,
    );
    return {
      "min-height": height,
      "max-height": height,
      "margin-bottom": `${px(style.marginBottom) + hidden}px`,
    };
  });
  const unstretch = override(fills, { height: "auto" });
  const unflex = override(flexible, { "flex-basis": "auto", height: "auto" });
  const unhold = held.map((node, index) => override([node], holds[index]));
  // Drawn pixels for each of layout's.
  const frame = panel ?? content;
  const framed = getComputedStyle(frame);
  const drawn =
    frame.getBoundingClientRect().height /
      (px(framed.height) +
        (framed.boxSizing === "border-box"
          ? 0
          : px(framed.paddingTop) +
            px(framed.paddingBottom) +
            px(framed.borderTopWidth) +
            px(framed.borderBottomWidth))) || 1;
  const top =
    content.getBoundingClientRect().top +
    (content.clientTop - content.scrollTop) * drawn;
  const end = Math.max(
    ...fills.map((node) => node.getBoundingClientRect().bottom),
  );
  unhold.reverse().forEach((undo) => undo());
  unflex();
  unstretch();
  // Every node's own values back with no transition, then its own
  // transitions back. Once all is back: min-height reads the style alone,
  // where a margin is read from a layout.
  const touched = [...new Set([...fills, ...flexible, ...held])];
  const calm = override(touched, {});
  touched.forEach((node) => getComputedStyle(node).minHeight);
  calm();
  // Nothing above moves the scroll of a held scroller, or of what it holds.
  // Any other that moved, laid out whole, is put back.
  for (const [node, y, x] of scrolled) {
    if (node.scrollTop !== y) node.scrollTop = y;
    if (node.scrollLeft !== x) node.scrollLeft = x;
  }
  // A shorter part may have pulled a scrolled box back while it was read.
  if (content.scrollTop !== scrollTop) content.scrollTop = scrollTop;
  const height =
    (end - top) / drawn + px(getComputedStyle(content).paddingBottom);
  return positive(height);
}

/**
 * The attribution's height with its brand, and with its credits alone. A
 * brand that MapAttribution has given way is still laid out, out of flow,
 * and is added to the first (GAP-135); one that shows is already in it.
 */
function measureAttribution(content: HTMLElement | null) {
  let full = content?.offsetHeight ?? 0;
  let brand = 0;
  content
    ?.querySelectorAll<HTMLElement>("[data-kozmos-attribution-brand]")
    .forEach((node) => {
      const style = getComputedStyle(node);
      const height =
        node.offsetHeight + px(style.marginTop) + px(style.marginBottom);
      brand += height;
      if (style.position === "absolute") full += height;
    });
  return [full, Math.max(0, full - brand)];
}
/** The top corners, in their row. */
const topCorners = (topControls: HTMLElement | null) =>
  [...(topControls?.firstElementChild?.children ?? [])] as HTMLElement[];
/** A box that scrolls is as tall as what it holds. */
const fullHeight = (node: HTMLElement | null) =>
  Math.max(node?.offsetHeight ?? 0, node?.scrollHeight ?? 0);
/**
 * The panel's place before the shell has measured itself (GAP-265): the
 * host's width, and transparent, not hidden, so a field in it can take
 * focus as it mounts (visibility: hidden can be focused by nothing). The
 * shell measures in a layout effect, before the first paint.
 */
const UNMEASURED_PANEL = {
  position: "absolute",
  left: 0,
  top: 0,
  width: "100%",
  opacity: 0,
} as const;

const position = (rect: MapLayoutRect) =>
  ({
    position: "absolute",
    left: rect.x,
    top: rect.y,
    width: rect.width,
    height: rect.height,
  }) as const;

/** Space below the panel's content, as above it (GAP-085). */
const PANEL_END_INSET = 16;
/** A corner keeps to its side of its row and takes presses from the map. */
export const MAP_SHELL_CORNER_START = {
  maxWidth: "100%",
  marginInlineEnd: "auto",
  pointerEvents: "auto",
} as const;
export const MAP_SHELL_CORNER_END = {
  maxWidth: "100%",
  marginInlineStart: "auto",
  pointerEvents: "auto",
} as const;

/**
 * Measures the shell now, and again whenever something in it or around it
 * moves what it measures, telling `report` each reading; returns what stops
 * it, and what reads it again at once. Called once the shell is drawn, and
 * again when a slot starts or stops drawing: the elements observed are those
 * there are at the call. `fillRoots` are the parts that fill its panel
 * (AICompanionPanel).
 *
 * `reread` is for a draw that changed `contentFrame`, before the browser
 * paints it. An observer's own reading is drawn a task later, often after a
 * paint: a sheet fitted to its content mounted 28 too tall, at the height
 * read in its first layout's padding, then settled. It reads twice at most
 * until something observed moves: a content whose height followed the grip
 * would otherwise have the two draw each other without end in one task.
 */
export function observeMapShell(
  nodes: () => MapShellNodes,
  fillRoots: ReadonlySet<HTMLElement>,
  report: (measures: MapShellMeasures) => void,
): { stop: () => void; reread: () => void } {
  let rereads = 0;
  const observed = () => {
    rereads = 0;
    measure();
  };
  const observer = new ResizeObserver(observed);
  // The peek anchor moves when the sheet's content changes shape.
  const contentObserver = new MutationObserver(observed);
  const touch = window.matchMedia?.(TOUCH_SCREEN);
  const measure = () => {
    const [
      root,
      safeArea,
      panel,
      handle,
      panelContent,
      panelHeader,
      bar,
      controls,
      bottomControls,
      bottomStart,
      bottomEnd,
      topControls,
      status,
      attribution,
    ] = nodes();
    const safeStyle = getComputedStyle(safeArea!);
    const [attributionFullHeight, attributionCreditsHeight] =
      measureAttribution(attribution);
    // A brand out of flow resizes without its slot doing so, and credits
    // widen without it.
    attribution
      ?.querySelectorAll(":scope > *, [data-kozmos-attribution-brand]")
      .forEach((node) => observer.observe(node));
    const panelStyle = panel ? getComputedStyle(panel) : null;
    const next: MapShellMeasures = {
      ready: true,
      width: root!.clientWidth,
      height: root!.clientHeight,
      finger: touch?.matches ?? false,
      kiosk: root!.dataset.kozmosDensity === "kiosk",
      direction: getComputedStyle(root!).direction as "ltr" | "rtl",
      barHeight: fullHeight(bar),
      barTurn: Boolean(bar?.querySelector(".kozmos-manoeuvre-card")),
      controlsWidth: controls?.offsetWidth ?? 0,
      bottomControlsHeight: bottomControls?.offsetHeight ?? 0,
      bottomStartWidth: bottomStart?.offsetWidth ?? 0,
      bottomEndWidth: bottomEnd?.offsetWidth ?? 0,
      topControlsHeight: topControls?.offsetHeight ?? 0,
      topCornerWidth: Math.max(
        0,
        ...topCorners(topControls).map((corner) => corner.offsetWidth),
      ),
      statusHeight: status?.offsetHeight ?? 0,
      statusWidth: status?.offsetWidth ?? 0,
      attributionFullHeight,
      attributionCreditsHeight,
      controlsHeight: fullHeight(controls),
      panelContentHeight: measurePanelContent(panelContent, fillRoots, panel),
      panelReads:
        !!panelContent &&
        panelContent.scrollHeight > panelContent.clientHeight &&
        !panelContent.querySelector(
          'a[href], button, input, select, textarea, [tabindex="0"]',
        ),
      panelHeaderHeight: panelHeader?.offsetHeight ?? 0,
      panelBorderHeight: panelStyle
        ? px(panelStyle.borderTopWidth) + px(panelStyle.borderBottomWidth)
        : 0,
      panelHeight: panel?.offsetHeight ?? 0,
      headerBottom: measureHeaderBottom(panelHeader),
      // The room it takes: none where it is drawn over the content (owned CSS,
      // decision 316).
      handleHeight: handle
        ? handle.offsetHeight + px(getComputedStyle(handle).marginBottom)
        : 0,
      peekBottom: measurePeekBottom(panelContent, panelHeader),
      safe: {
        top: px(safeStyle.paddingTop),
        right: px(safeStyle.paddingRight),
        bottom: px(safeStyle.paddingBottom),
        left: px(safeStyle.paddingLeft),
      },
      zoom: zoomOf(root),
    };
    // The reading's own style writes, made and undone above, are not a
    // change in what the content holds.
    contentObserver.takeRecords();
    report(next);
  };
  measure();
  // The panel and its handle are not observed: the shell sizes them itself.
  const [root, safeArea, , , panelContent, panelHeader, ...boxes] = nodes();
  // A top corner can widen and leave their row as tall as it was.
  [
    root,
    panelContent,
    panelHeader,
    ...boxes,
    ...topCorners(nodes()[11]),
  ].forEach((node) => {
    if (node) observer.observe(node);
  });
  for (const node of [panelContent, panelHeader])
    if (node)
      contentObserver.observe(node, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["data-kozmos-peek-anchor", "style", "class"],
      });
  observer.observe(safeArea!, { box: "border-box" });
  // Inherited direction can change without a resize (including a host locale switch).
  const directionObserver = new MutationObserver(observed);
  for (let ancestor = root; ancestor; ancestor = ancestor.parentElement) {
    directionObserver.observe(ancestor, {
      attributes: true,
      attributeFilter: ["dir", "class", "style"],
    });
  }
  window.addEventListener("resize", observed);
  touch?.addEventListener?.("change", observed);
  return {
    stop: () => {
      observer.disconnect();
      contentObserver.disconnect();
      directionObserver.disconnect();
      window.removeEventListener("resize", observed);
      touch?.removeEventListener?.("change", observed);
    },
    reread: () => {
      if (rereads++ < 2) measure();
    },
  };
}

/**
 * Keeps a keyboard's place when the sheet covers the turn, which then leaves
 * the page's order: from the turn, whose steps the sheet now shows, to the
 * sheet's grip. Called as the covering is drawn.
 */
export function leaveCoveredTurn(
  bar: HTMLElement | null,
  handle: HTMLElement | null,
) {
  if (bar?.contains(bar.ownerDocument.activeElement))
    handle?.focus({ preventScroll: true });
}

/** The new reading, or the one held when nothing in it moved. */
export const keepMapShellMeasures = (
  held: MapShellMeasures,
  next: MapShellMeasures,
) => (JSON.stringify(held) === JSON.stringify(next) ? held : next);

/**
 * What the on-screen keyboard covers of the shell (GAP-084), told to
 * `report` now and as it moves: on the web it overlays the page, shrinking
 * the visual viewport and not the layout one, so the shell measures it and
 * keeps out of it. Not followed, it covers nothing. Returns what stops it.
 */
export function observeMapShellKeyboard(
  root: () => HTMLElement | null,
  follows: boolean,
  report: (inset: number) => void,
): () => void {
  const viewport = follows ? globalThis.visualViewport : null;
  // A pinch zoom shrinks the visual viewport too; a keyboard does not
  // change its scale.
  const update = () =>
    report(
      viewport && Math.abs(viewport.scale - 1) < 0.01
        ? Math.max(
            0,
            Math.round(
              (Math.min(root()!.getBoundingClientRect().bottom, innerHeight) -
                viewport.offsetTop -
                viewport.height) /
                zoomOf(root()),
            ),
          )
        : 0,
    );
  update();
  const events = ["resize", "scroll"];
  events.forEach((type) => viewport?.addEventListener(type, update));
  return () =>
    events.forEach((type) => viewport?.removeEventListener(type, update));
}

/** What the shell is asked for, and what it holds, at one render. */
export interface MapShellInput {
  measured: MapShellMeasures;
  /** What the on-screen keyboard covers of the shell. */
  keyboardInset: number;
  /** The detent asked for: the product's, or the one the shell holds. */
  detent: PanelDetent | null | undefined;
  /** The sheet's height while a finger holds it; null when settled. */
  dragHeight: number | null;
  /** True while the sheet eases to a new detent. */
  settling: boolean;
  /** Whether a mounted part fills the panel (AICompanionPanel). */
  panelFills: boolean;
  /** Whether the attribution had given way at the last render. */
  attributionCompact: boolean;
  /** Which slots draw something, by their own names. */
  topBar: boolean;
  controls: boolean;
  controlsBottomStart: boolean;
  controlsBottomEnd: boolean;
  controlsTopStart: boolean;
  controlsTopEnd: boolean;
  status: boolean;
  attribution: boolean;
  panel: boolean;
  panelHeader: boolean;
  /** The product's own props, as both frameworks' shells name them. */
  panelPlacement: "start" | "end";
  panelPresentation: MapPanelPresentation;
  panelDetents: readonly PanelDetent[] | undefined;
  panelFraction: number | undefined;
  panelSizing: "fraction" | "content";
  panelSurface: SurfaceVariant;
  collisionInsets: Partial<MapCollisionInsets> | undefined;
  safeAreaInsets: Partial<MapCollisionInsets> | undefined;
  deviceSafeAreaInsets: Partial<MapCollisionInsets> | undefined;
  controlsPadCamera: boolean;
  bottomControlsPadCamera: boolean;
  usableRegions: readonly MapLayoutRect[] | undefined;
}

/**
 * Where everything in the shell goes: each box as the attributes it is
 * drawn with, the detents the sheet offers and the one it rests at, and the
 * layout it reports. Pure: every measure is in `input`.
 */
export function resolveMapShell(input: MapShellInput) {
  const {
    measured,
    keyboardInset,
    dragHeight,
    panelFills,
    controls: hasControls,
    controlsBottomStart: hasBottomStart,
    controlsBottomEnd: hasBottomEnd,
    controlsTopStart: hasTopStart,
    controlsTopEnd: hasTopEnd,
    status: hasStatus,
    attribution: hasAttribution,
    panelHeader: hasPanelHeader,
    panelPlacement,
    panelFraction,
    collisionInsets,
    safeAreaInsets,
    deviceSafeAreaInsets,
  } = input;
  const screen = resolveMapScreen(
    measured.width,
    measured.height,
    measured.finger,
    measured.kiosk,
  );
  // A desktop draws no turn: its panel has every step (decision 351). Nor does
  // a kiosk, which nobody walks with.
  const hasTopBar =
    input.topBar &&
    !((screen === "desktop" || screen === "kiosk") && measured.barTurn);
  // What the product gives, and is told, is in the map's pixels, the page's:
  // a kiosk's shell is drawn larger and its map is not (owned-kiosk.css).
  const { zoom } = measured;
  const inShell = (length: number | undefined) =>
    length === undefined ? undefined : length / zoom;
  // The device's safe areas (CSS env()) are the chrome's: the map runs
  // under them, as the prototype's does. What the host supplies — a
  // keyboard — is an exclusion the map and the panel both keep out of.
  // `env()` is the floor, not the answer: a host that knows better can only
  // widen it.
  const chrome = eachSide((side) =>
    mergeSafeInset(measured.safe[side], inShell(deviceSafeAreaInsets?.[side])),
  );
  const safe = eachSide((side) =>
    mergeSafeInset(
      0,
      side === "bottom" && keyboardInset > 0
        ? Math.max(inShell(safeAreaInsets?.bottom) ?? 0, keyboardInset)
        : inShell(safeAreaInsets?.[side]),
    ),
  );
  // The sheet's detents, in the height the sheet can use — the shell less
  // its safe areas, as the layout resolves it. The content detent and the
  // peek anchor are measured a render late, as the chrome is.
  const sheetHeight = Math.max(0, measured.height - safe.top - safe.bottom);
  const sheetStand = resolveSheetStand(screen, measured.height, measured.width);
  const detents: readonly PanelDetent[] =
    sheetStand === "card"
      ? // A kiosk's card is as tall as what it holds, and nothing moves it.
        ["content"]
      : (input.panelDetents ??
        (input.panelSizing === "content"
          ? // Beside or under more map than an upright phone has, a fitted sheet
            // can be put away by its grip (decisions 336, 337).
            sheetStand === "edge"
            ? ["content"]
            : ["content", "collapsed"]
          : panelFraction !== undefined && Number.isFinite(panelFraction)
            ? [{ fraction: panelFraction }]
            : DEFAULT_PANEL_DETENTS));
  // What the sheet holds, the header included. Whether it draws a handle is
  // decided on this, without the handle, so the handle's own height can
  // never fold two detents into one and take the handle away again. Once it
  // is drawn, two heights with it count as two as well: it stands in the
  // place of the shell's top padding, so a content just taller than the
  // collapsed sheet folds without either, and the padding that came back
  // with the handle gone would draw the handle again, for ever.
  const held =
    measured.panelHeaderHeight +
    measured.panelContentHeight +
    measured.panelBorderHeight;
  const showsHandle = [held, held + measured.handleHeight].some(
    (contentHeight) =>
      orderPanelDetents(detents, sheetHeight, {
        contentHeight,
        peekBottom: measured.peekBottom,
        headerBottom: measured.headerBottom,
      }).length > 1,
  );
  const measures = {
    // A sheet fitted to its content holds its handle too, when it draws one:
    // iOS measures its fitted sheet with the grabber in it, and without it
    // the web's was the handle's height short and clipped its last line.
    contentHeight: held + (showsHandle ? measured.handleHeight : 0),
    peekBottom: measured.peekBottom,
    headerBottom: measured.headerBottom,
    // A fifth of a tablet is more than a phone's sheet needs at rest.
    hugs: sheetStand === "centre" && detents.includes("content"),
  };
  const ordered = orderPanelDetents(detents, sheetHeight, measures);
  const activeDetent: PanelDetent =
    (sheetStand === "card" ? "content" : input.detent) ??
    (ordered.some((detent) => panelDetentEquals(detent, "medium"))
      ? "medium"
      : (ordered[Math.floor(ordered.length / 2)] ?? "medium"));
  const heightOf = (detent: PanelDetent) =>
    panelDetentHeight(detent, sheetHeight, measures);
  const smallest = ordered.length ? heightOf(ordered[0]!) : 0;
  const largest = ordered.length
    ? heightOf(ordered[ordered.length - 1]!)
    : sheetHeight;
  const clampToOffered = (height: number) =>
    Math.min(Math.max(height, smallest), largest);
  const settledHeight = clampToOffered(heightOf(activeDetent));
  const liveHeight =
    dragHeight === null ? settledHeight : clampToOffered(dragHeight);
  const atLargestOfferedDetent = settledHeight >= largest - 0.5;
  const activeIndex = Math.max(
    0,
    ordered.findIndex(
      (detent) => Math.round(heightOf(detent)) === Math.round(settledHeight),
    ),
  );
  const effectivePanelFraction =
    sheetHeight > 0 ? liveHeight / sheetHeight : undefined;
  // The attribution is never clipped into a scroll region (GAP-135,
  // decision 58). The panel's sizing reserves its height with the brand,
  // so it never moves with the brand. Very long or localized credits
  // reserve at most half of the usable chrome band, rather than consuming
  // all space and removing the panel.
  const attributionFull = hasAttribution ? measured.attributionFullHeight : 0;
  const attributionCap =
    Math.max(
      0,
      measured.height -
        chrome.top -
        chrome.bottom -
        (hasTopBar ? measured.barHeight + 32 : 0) -
        32,
    ) / 2;
  const reservedAttributionHeight = Math.min(attributionFull, attributionCap);
  const cornerWidth = Math.max(
    measured.bottomStartWidth,
    measured.bottomEndWidth,
  );
  const layout = resolveAdaptiveMapLayout({
    ...measured,
    cornerWidth,
    hasPanel: input.panel,
    panelPlacement,
    panelPresentation: input.panelPresentation,
    panelFraction: effectivePanelFraction,
    // The sheet never covers the top bar; the controls yield to it instead
    // — their band above the sheet shrinks, and with none left they hide
    // (the iOS shell bounds them to the same band) — so the largest detent
    // is reachable with controls, as the prototype's full is. On a phone on
    // its side it may, pulled up: the screen has room for one of the two, and
    // the logo stands at the map's own foot.
    minimumMapHeight: (stand) =>
      stand === "column"
        ? 0
        : (hasTopBar ? measured.barHeight + 32 : 0) +
          (reservedAttributionHeight > 0 ? reservedAttributionHeight + 32 : 0),
    safeAreaInsets: safe,
    chromeInsets: chrome,
    usableRegions: input.usableRegions,
  });
  const unavailable =
    measured.ready && (!layout.mapBounds.width || !layout.mapBounds.height);
  // Side panels hug their DOM content, with a bounded scroller for long lists.
  // Content that fills its panel takes the cap instead (GAP-124).
  // Keep a continuous bottom control row at the map's edges.
  const atFoot = layout.presentation === "bottom";
  // With no panel too: the turn stands where it does over one.
  const stand =
    atFoot || !input.panel
      ? resolveSheetStand(screen, measured.height, layout.mapBounds.width)
      : null;
  // A kiosk's card hugs its content as a side panel does.
  const isSheet = atFoot && stand !== "card";
  /** The map inside the device's edges. */
  const whole = {
    x: layout.mapBounds.x + chrome.left,
    y: layout.mapBounds.y + chrome.top,
    width: Math.max(0, layout.mapBounds.width - chrome.left - chrome.right),
    height: Math.max(0, layout.mapBounds.height - chrome.top - chrome.bottom),
  };
  const card =
    stand === "card" && atFoot && layout.panelBounds
      ? resolveMapCard(whole, cornerWidth)
      : null;
  let panelCap =
    layout.presentation === "side" && layout.panelBounds
      ? Math.max(
          0,
          layout.panelBounds.height -
            ((hasBottomStart || hasBottomEnd) &&
            measured.bottomControlsHeight > 0
              ? measured.bottomControlsHeight + 16
              : 0),
        )
      : undefined;
  if (card && layout.panelBounds) {
    // Its foot stays where it is and it grows up from there, so what is under a
    // finger, the keyboard's keys, never moves as what is over them does. It
    // stands over the corners and the logo between them, or between the corners
    // with the logo over it, and never covers a top corner it has no room
    // beside. A long list scrolls in it, and the map over it stays a map.
    const row = card.low
      ? 0
      : Math.max(measured.bottomControlsHeight, reservedAttributionHeight);
    const topRow =
      card.x - whole.x >= 24 + measured.topCornerWidth
        ? 0
        : measured.topControlsHeight;
    const clear = [
      row,
      topRow,
      hasTopBar ? measured.barHeight : 0,
      card.low ? reservedAttributionHeight : 0,
    ].reduce((sum, height) => sum + (height && height + 16), 0);
    const foot = layout.panelBounds.y + layout.panelBounds.height;
    panelCap = Math.min(
      Math.max(0, layout.panelBounds.height - clear),
      resolveMapCardCap(whole.height),
    );
    layout.panelBounds.y = foot - (row && row + 16);
  }
  if (panelCap !== undefined && layout.panelBounds) {
    const height = panelFills
      ? panelCap
      : Math.min(measured.panelHeight || panelCap, panelCap);
    layout.panelBounds =
      panelCap > 0
        ? {
            ...layout.panelBounds,
            y: layout.panelBounds.y - (card ? height : 0),
            height,
          }
        : null;
  }
  const rtl = measured.direction === "rtl";
  // Controls sit clear of a docked side panel. A bottom sheet spans the full
  // width, so there is nothing to sit clear of — and the rule, read from
  // panelPlacement alone, still fired and pushed them to the inline start:
  // the opposite side from every map app, and the wrong side for a thumb
  // (Olcay, on the US1 boards, 2026-09-27).
  const onRight = (panelPlacement === "end") !== rtl;
  // Two different questions, and only one of them is logical.
  //
  // Against a docked side panel the answer is physical: the far side from
  // wherever the panel actually is. Routing that through an inline side and
  // back inverts it in RTL, which is how a first cut put the panel and the
  // controls on the same edge there.
  //
  // Against a sheet it is logical, and mirrors: inline end, where a thumb
  // reaches — the same place iOS's `.bottom` placement already puts them.
  //
  // No prop to override it, deliberately. iOS already has a
  // `ControlsPlacement`, and it answers a different question (`.top` corner
  // versus `.bottom` band); a web prop of that name meaning "which side"
  // would be a worse bug than the one this fixes. An override, if it is ever
  // wanted, gets designed across the three platforms at once.
  const controlsOnLeft = atFoot && stand !== "column" ? rtl : onRight;
  /** The map at the far side of a panel, or of its column. */
  const beside = (panel: { x: number; width: number }) => {
    const x = onRight ? whole.x : panel.x + panel.width;
    return {
      ...whole,
      x,
      width: (onRight ? panel.x : whole.x + whole.width) - x,
    };
  };
  // Beside a panel at one side of the map, and above a sheet across it.
  const available = { ...whole };
  const footerAvailable = { ...whole };
  if (layout.panelBounds && (stand === null || stand === "column")) {
    if (layout.presentation !== "separated")
      Object.assign(available, beside(layout.panelBounds));
    // A side panel ends above a row that spans the map; a sheet stands on it.
    if (stand) Object.assign(footerAvailable, available);
  } else if (layout.panelBounds && (!card || card.low)) {
    footerAvailable.height = Math.max(0, layout.panelBounds.y - whole.y);
    if (!card) available.height = footerAvailable.height;
  }
  const gapIn = (box: MapLayoutRect) =>
    Math.min(16, box.width / 4, box.height / 4);
  const gap = gapIn(available);
  const chromeWidth = Math.max(0, available.width - 2 * gap);
  const chromeHeight = Math.max(0, available.height - 2 * gap);
  // The turn (a ManoeuvreCard in the top bar) goes with what the panel says of
  // the route: over the sheet on a phone on its side, and a phone's width on a
  // tablet. Any other bar is across the map.
  const turn = hasTopBar && measured.barTurn;
  const across = stand && resolveSheetAcross(stand, layout.mapBounds, onRight);
  const turnOverSheet = turn && stand === "column";
  const moving = dragHeight !== null || input.settling;
  const overSheet =
    (layout.panelBounds?.y ?? whole.y + whole.height) - whole.y - 2 * gap;
  // Pulled up, the sheet slides over the turn, and the steps in it say what the
  // turn did. Covered, it is not drawn, rather than left behind the sheet where
  // a keyboard would still reach it.
  const turnCovered =
    turnOverSheet && !moving && overSheet < Math.min(measured.barHeight, 96);
  const barWidth = turnOverSheet
    ? across!.width
    : Math.min(turn && stand === "centre" ? MAP_PHONE_WIDTH : 672, chromeWidth);
  const barBounds = {
    x: turnOverSheet
      ? across!.x
      : available.x + (available.width - barWidth) / 2,
    y: available.y + gap,
    width: barWidth,
    height: 0,
  };
  const barRoom = !turnOverSheet
    ? chromeHeight
    : moving || turnCovered
      ? whole.height - 2 * gap
      : overSheet;
  barBounds.height = hasTopBar ? Math.min(measured.barHeight, barRoom) : 0;
  // Under the top bar: the top corners, then the legacy controls.
  const barAcross = hasTopBar && !turnOverSheet;
  const belowBar = barBounds.y + (barAcross ? barBounds.height + gap : 0);
  // A sheet in the middle of a tablet leaves both sides of the map: the corners
  // and the controls stand there as if there were no sheet, while the widest of
  // them fits. Else they stand above it, as on an upright phone.
  const besideSheet =
    card?.low ||
    (stand === "centre" &&
      Math.min(
        across!.x - whole.x,
        whole.x + whole.width - across!.x - across!.width,
      ) >=
        32 +
          Math.max(
            measured.bottomStartWidth,
            measured.bottomEndWidth,
            measured.controlsWidth,
            measured.topCornerWidth,
          ));
  // With no sheet under it the turn still has its column: the top corners stand
  // beside that, and the foot is theirs from edge to edge.
  const edges = besideSheet
    ? whole
    : turnOverSheet
      ? beside(across!)
      : available;
  const corners = besideSheet ? whole : footerAvailable;
  const edgeGap = besideSheet ? gapIn(whole) : gap;
  const topY =
    besideSheet && (turn || !hasTopBar) ? edges.y + edgeGap : belowBar;
  // The band the controls keep above a bottom sheet. A sheet that takes it
  // all leaves them no room: they are hidden then, not drawn under the
  // sheet where a keyboard or a screen reader would still reach them, and
  // they no longer pad the camera.
  const cornersBottom = corners.y + corners.height - edgeGap;
  // The top corners, at the logical start and end. They share a row, or
  // the start sits above the end: with no room left, they stay mounted but
  // leave the region. What follows them starts below them.
  const topControlsHeight = measured.topControlsHeight;
  const topShown =
    (hasTopStart || hasTopEnd) &&
    topControlsHeight > 0 &&
    topY + topControlsHeight <= cornersBottom;
  const edgesWidth = Math.max(0, edges.width - 2 * edgeGap);
  const topBounds = {
    x: edges.x + edgeGap,
    y: topY,
    width: edgesWidth,
    height: topControlsHeight,
  };
  const controlsY = topY + (topShown ? topControlsHeight + edgeGap : 0);
  const footerBand = Math.max(0, cornersBottom - controlsY);
  // Reserve the larger corner equally on both sides: a status between them is
  // centred on the map, never on the remainder beside a wider button.
  const cornerReserve = Math.max(
    hasBottomStart ? measured.bottomStartWidth + gap : 0,
    hasBottomEnd ? measured.bottomEndWidth + gap : 0,
  );
  const footerWidth = Math.max(0, footerAvailable.width - 2 * gap);
  const statusHeight = hasStatus ? measured.statusHeight : 0;
  // Whether the corners leave a readable middle slot. Read from their widths
  // alone, so it settles in one pass. Beside a tablet's sheet they are not in
  // the status's row, which is above it.
  const middleSlot =
    besideSheet ||
    measured.bottomControlsHeight === 0 ||
    footerWidth - 2 * cornerReserve >= 128;
  // A small phone on its side has no middle slot beside its sheet, and room
  // over the corners for what a status says of the route.
  const statusLift =
    stand === "column" && !middleSlot ? measured.bottomControlsHeight + gap : 0;
  const statusBottom =
    footerAvailable.y + footerAvailable.height - gap - statusLift;
  const statusBand = besideSheet
    ? Math.max(0, statusBottom - belowBar)
    : footerBand - statusLift;
  // The status, level with the bottom corners and over the credits. It never
  // goes over the corners (GAP-338): with no middle slot, or no room under
  // what is above it, it is not drawn, and stays announced.
  const statusFits =
    (middleSlot || statusLift > 0) && statusHeight <= statusBand;
  const statusShown = statusHeight > 0 && statusFits;
  // How far up a status reaches in a box here. It comes and goes, so it costs
  // only what it covers, centred on the map: a tall panel or controls column
  // clear of it keeps its height.
  const statusUnder = (x: number, width: number) =>
    statusShown &&
    Math.abs(x + width / 2 - (footerAvailable.x + footerAvailable.width / 2)) <
      (width + measured.statusWidth) / 2 + gap
      ? statusHeight + statusLift
      : 0;
  // Decision 296: every control stands where it would with no logo and no
  // credits, and is drawn over them where they meet. The legacy top controls
  // take what they need, and the independent bottom corners the rest. The
  // corners need no more than their own height; with less, they keep their
  // state mounted but leave the region and interaction. A status never
  // decides that: its width depends on them, so it could flip them for ever.
  const hasBottomControls = hasBottomStart || hasBottomEnd;
  const bottomControlsFit =
    measured.bottomControlsHeight <=
      Math.max(
        0,
        footerBand -
          (hasControls
            ? Math.min(measured.controlsHeight, footerBand) + gap
            : 0),
      ) && corners.width > 2 * edgeGap;
  // The logo and its credits: in the middle of the map, at its foot or on the
  // sheet across it or in its middle (decision 296). On a phone on its side, in
  // the middle of the map beside the sheet's column, a sheet there or not, so
  // the corners stand clear of them (decision 349).
  const credits = stand === "column" ? beside(across!) : footerAvailable;
  const creditsBottom = credits.y + credits.height - gap;
  // Decision 58: under a top bar with no room for the whole attribution, as an
  // opened direction card is, the logo gives way to the credits. On a phone
  // (decision 246) it never does: MapAttribution marks the whole of it, which
  // gives way whole, as a logo alone does. The controls never decide it. Each
  // height is measured whatever is drawn, so this settles in one pass; leaving
  // takes a pixel to spare, so a rounding never flips it back and forth.
  const attributionCompact =
    attributionFull + (input.attributionCompact ? 1 : 0) >
    Math.min(attributionCap, Math.max(0, creditsBottom - belowBar));
  const attributionHeight = attributionCompact
    ? measured.attributionCreditsHeight
    : attributionFull;
  const controlsX = controlsOnLeft
    ? edges.x + edgeGap
    : edges.x + edges.width - edgeGap - measured.controlsWidth;
  const statusOnControls = statusUnder(controlsX, measured.controlsWidth);
  const controlsBand = Math.max(
    0,
    footerBand - (statusOnControls && statusOnControls + gap),
  );
  const controlsOutOfRoom = measured.ready && controlsBand === 0;
  const controlsBounds = {
    x: controlsX,
    y: controlsY,
    width: measured.controlsWidth,
    height: Math.min(measured.controlsHeight, controlsBand),
  };
  const bottomControlsBand = Math.max(
    0,
    footerBand - (hasControls ? controlsBounds.height + gap : 0),
  );
  const bottomControlsHeight = bottomControlsFit
    ? measured.bottomControlsHeight
    : 0;
  const bottomControlsBounds = {
    x: corners.x + edgeGap,
    y: cornersBottom - bottomControlsHeight,
    width: Math.max(0, corners.width - 2 * edgeGap),
    height: bottomControlsHeight,
  };
  // A long panel may leave only the trigger row underneath. In that case
  // the popup uses the clear map beside the panel, rather than a zero-height menu.
  const popupFitsBelowPanel =
    layout.panelBounds !== null &&
    cornersBottom - (layout.panelBounds.y + layout.panelBounds.height + gap) >=
      bottomControlsHeight + 160;
  // The credits have the whole row, in its middle; the status, what the corners
  // leave between them.
  const attributionBounds = {
    x: credits.x + gap,
    y: creditsBottom - attributionHeight,
    width: Math.max(0, credits.width - 2 * gap),
    height: attributionHeight,
  };
  const besideCorners =
    !besideSheet && bottomControlsHeight > 0 && middleSlot ? cornerReserve : 0;
  const statusBounds = {
    x: footerAvailable.x + gap + besideCorners,
    y: statusBottom - statusHeight,
    width: Math.max(0, footerWidth - 2 * besideCorners),
    height: statusHeight,
  };
  if (panelCap !== undefined && layout.panelBounds && !card) {
    // Keep a full-width footer band clear even with a tall side panel and no
    // registered corner controls. The attribution must not slide sideways,
    // and a status that reaches the panel keeps it clear too.
    const footer = Math.max(
      attributionHeight,
      statusUnder(layout.panelBounds.x, layout.panelBounds.width),
    );
    if (footer > 0) {
      panelCap = Math.min(
        panelCap,
        Math.max(0, cornersBottom - footer - gap - layout.panelBounds.y),
      );
      layout.panelBounds = {
        ...layout.panelBounds,
        height: Math.min(layout.panelBounds.height, panelCap),
      };
    }
  }
  /** The side of the map the panel takes, or its foot under a sheet across it. */
  const panelEdge =
    atFoot && stand !== "column" ? "bottom" : onRight ? "right" : "left";
  const occlusions = (
    [
      [layout.panelBounds, "panel", layout.panelBounds!],
      [hasTopBar && !turnCovered, "top-bar", barBounds],
      [attributionHeight > 0, "attribution", attributionBounds],
      [hasControls && !controlsOutOfRoom, "controls", controlsBounds],
      [
        hasBottomControls && bottomControlsHeight > 0,
        "controls",
        bottomControlsBounds,
      ],
      [topShown, "controls", topBounds],
      [statusShown, "status", statusBounds],
    ] as [unknown, MapOcclusion["kind"], MapLayoutRect][]
  ).flatMap(([shown, kind, bounds]) => (shown ? [{ kind, bounds }] : []));
  const insets = resolveMapInsets(
    layout.mapBounds,
    // The controls stay in `occlusions` whatever this says; what changes is
    // only whether they are allowed to pad the camera. A status never does:
    // it comes and goes, and the camera would move each time (GAP-079).
    occlusions
      .filter(
        ({ kind, bounds }) =>
          kind !== "status" &&
          (kind !== "controls" ||
            (bounds === bottomControlsBounds
              ? input.bottomControlsPadCamera
              : input.controlsPadCamera)),
      )
      .map(({ kind, bounds }) => ({
        bounds,
        edge:
          kind === "attribution"
            ? "bottom"
            : (kind === "top-bar" && !(turnOverSheet && layout.panelBounds)) ||
                bounds === topBounds
              ? "top"
              : kind === "controls"
                ? bounds === bottomControlsBounds
                  ? "bottom"
                  : controlsOnLeft
                    ? "left"
                    : "right"
                : panelEdge,
      })),
    eachSide((side) =>
      Math.max(inShell(collisionInsets?.[side]) ?? 0, chrome[side]),
    ),
  );
  const snapshot = JSON.stringify(
    { ...layout, screen, occlusions, collisionInsets: insets },
    (_, value) => (typeof value === "number" ? value * zoom : value),
  );

  // A reserved footer can make a smaller detent the largest physically
  // available height. Content must scroll there, just as at the full detent.
  const atLargestDetent =
    atLargestOfferedDetent ||
    (hasAttribution &&
      isSheet &&
      layout.panelBounds != null &&
      layout.panelBounds.height < settledHeight - 0.5);
  const panelHidden = unavailable || (measured.ready && !layout.panelBounds);
  const drawsHandle = isSheet && showsHandle;
  // The handle is a 16px row, and a control directly under it leaves the
  // handle's target a 16px clear space where WCAG 2.5.8 asks 24. Half the
  // shortfall keeps it clear, from the handle's own height token: a panel
  // header starts this far down, and so does a hosted card's first control.
  const gripClearance = drawsHandle
    ? "calc((24px - var(--primitives-layout-spacing-200) * 1px) / 2)"
    : "0px";
  // The content scrolls only at the largest detent, and never while the
  // sheet is being dragged: the change mid-drag cancels the content's own
  // pan, so one finger never scrolls the list and moves the sheet at once.
  const scrollEnabled = !isSheet || (atLargestDetent && dragHeight === null);
  const footerSettling =
    isSheet && input.settling && dragHeight === null ? "" : undefined;
  const mapPosition = position(layout.mapBounds);
  // What ends a part and must be pressed, a route preview's Back and Start,
  // stays at the panel's edge while the part is taller than the panel
  // (`kozmos-panel-actions`, owned CSS). Not in a sheet put away, whose room
  // is for what says where the route goes, nor in a panel they would fill.
  const panelRoom = isSheet
    ? (layout.panelBounds?.height ?? 0)
    : (panelCap ?? 0);
  const holdsActions =
    !panelFills &&
    !(isSheet && activeDetent === "collapsed") &&
    panelRoom >= 160 &&
    measures.contentHeight > panelRoom + 1;
  return {
    presentation: layout.presentation,
    /** The kind of screen the shell is on (`MapScreen`). */
    screen,
    /** The layout and its insets, as JSON: `reportMapShell` reads it. */
    snapshot,
    isSheet,
    activeDetent,
    /**
     * What the panel gives its content that decides how tall it reads: the
     * padding round it, its width, and whether it is stretched. A draw that
     * changes this has the shell read it again (`observeMapShell`).
     */
    contentFrame: [
      layout.presentation,
      layout.panelBounds?.width,
      drawsHandle,
      panelFills,
      activeDetent === "content",
      chrome.left,
      chrome.right,
      chrome.bottom,
    ].join(),
    /**
     * The detent a key on the handle asks for: the arrows step one, Home and
     * End go to either end, and any other key asks for none. A tap, with no
     * key, walks up the detents and wraps back to the shortest.
     */
    step: (key?: string): PanelDetent | undefined => {
      if (!key) return ordered[(activeIndex + 1) % ordered.length];
      const step = (
        {
          ArrowUp: 1,
          ArrowDown: -1,
          Home: -ordered.length,
          End: ordered.length,
        } as Record<string, number>
      )[key];
      return step
        ? ordered[Math.min(Math.max(activeIndex + step, 0), ordered.length - 1)]
        : undefined;
    },
    settledHeight,
    atLargestDetent,
    /** The offered detent a drag let go at `height` snaps to. */
    nearest: (height: number) =>
      nearestPanelDetent(ordered, height, sheetHeight, measures),
    attributionCompact,
    /** The sheet is pulled up over the turn, which is not drawn. */
    turnCovered,
    /** A bottom corner has room for its controls, so for their popups. */
    popupsFit: bottomControlsFit && !unavailable,
    /**
     * Beside a panel on this side, a popup uses the clear map below the
     * panel; else, and in the other corner, the map between the corners and
     * what is above them.
     */
    popupsBelow:
      layout.presentation === "side" && popupFitsBelowPanel
        ? panelPlacement
        : null,

    root: {
      "data-panel-placement": panelPlacement,
      "data-panel-presentation": layout.presentation,
      "data-map-screen": screen,
      style: {
        "--kozmos-map-inset-top": `${insets.top * zoom}px`,
        "--kozmos-map-inset-right": `${insets.right * zoom}px`,
        "--kozmos-map-inset-bottom": `${insets.bottom * zoom}px`,
        "--kozmos-map-inset-left": `${insets.left * zoom}px`,
      },
    },
    map: {
      tabIndex: -1,
      hidden: unavailable,
      style: mapPosition,
      className: "kozmos-map-section overflow-hidden",
    },
    mapStatus: {
      style: { ...mapPosition, display: unavailable ? "none" : undefined },
      hidden: unavailable,
      // A veil over the map while it is not ready: the page's surface at
      // 80%, as SwiftUI and Compose draw it. It had a 4px blur too, glass
      // outside the glass role that only the web drew (GAP-301).
      className:
        "z-20 flex items-center justify-center overflow-auto bg-background/80 p-6 text-center",
    },
    // The top bar and the controls column are each a box exactly where the
    // shell places it, and a scroll box only while what it holds overflows
    // it: until then the shadows in it are whole (GAP-334,
    // .kozmos-map-shell-room).
    topBar: {
      hidden: unavailable || !hasTopBar,
      className: "kozmos-map-shell-room absolute z-30",
      style: {
        left: barBounds.x,
        top: barBounds.y,
        width: barBounds.width,
        maxHeight: barRoom,
        visibility: turnCovered ? "hidden" : undefined,
      },
    },
    topControls: {
      role: "region",
      hidden: unavailable,
      className: "absolute z-30",
      style: {
        left: topBounds.x,
        top: topY,
        width: topBounds.width,
        visibility: topShown ? "visible" : "hidden",
        // The space between the corners is the map's.
        pointerEvents: "none",
      },
    },
    controls: {
      role: "region",
      hidden: unavailable || controlsOutOfRoom,
      className: "kozmos-map-shell-room absolute z-30",
      style: {
        left: controlsOnLeft ? controlsX : undefined,
        right: controlsOnLeft
          ? undefined
          : measured.width - edges.x - edges.width + edgeGap,
        top: controlsY,
        maxWidth: edgesWidth,
        maxHeight: controlsBand,
      },
    },
    /** The map a bottom corner's popup keeps to. */
    popups: {
      "aria-hidden": "true",
      style: {
        position: "absolute",
        pointerEvents: "none",
        left: edges.x + edgeGap,
        top: cornersBottom - bottomControlsBand,
        width: edgesWidth,
        height: bottomControlsBand,
      },
    },
    /** The clear map below a side panel, for a popup under it. */
    belowPanel:
      layout.presentation === "side" &&
      layout.panelBounds &&
      ({
        "aria-hidden": "true",
        style: {
          position: "absolute",
          pointerEvents: "none",
          left: footerAvailable.x + gap,
          top: layout.panelBounds.y + layout.panelBounds.height + gap,
          width: bottomControlsBounds.width,
          height: Math.max(
            0,
            cornersBottom -
              (layout.panelBounds.y + layout.panelBounds.height + gap),
          ),
        },
      } as const),
    bottomControls: {
      role: "region",
      "data-kozmos-bottom-controls": "",
      "data-settling": footerSettling,
      hidden: unavailable,
      className: "kozmos-map-footer absolute z-30",
      style: {
        left: bottomControlsBounds.x,
        bottom: measured.height - cornersBottom,
        width: bottomControlsBounds.width,
        visibility: bottomControlsFit ? "visible" : "hidden",
        pointerEvents: "none",
      },
    },
    attribution: {
      "data-kozmos-attribution": "",
      "data-settling": footerSettling,
      hidden: unavailable,
      // Under every control, which covers it where they meet.
      className: "kozmos-map-footer absolute z-20",
      style: {
        left: attributionBounds.x,
        bottom: measured.height - creditsBottom,
        width: attributionBounds.width,
      },
    },
    status: {
      "data-kozmos-map-status": "",
      "data-settling": footerSettling,
      hidden: unavailable,
      className: "kozmos-map-footer absolute z-30",
      style: {
        left: statusBounds.x,
        bottom: measured.height - statusBottom,
        width: statusBounds.width,
        pointerEvents: "none",
        // How far up it goes while a keyboard's focus is in the credits it
        // covers (owned CSS): 16 above them, or off the map with no room.
        "--kozmos-map-status-clear": `${
          attributionHeight + gap + statusHeight > statusBand
            ? measured.height
            : attributionHeight + gap
        }px`,
        // Not drawn without room, and still in the accessibility tree, so
        // what it says is still announced.
        clipPath: statusFits ? undefined : "inset(50%)",
      },
    },
    panel: {
      hidden: panelHidden,
      style: {
        // Before the first measure there are no bounds: laid out at width 0,
        // WebKit could keep a grid's auto row at the height that gave it
        // once the panel widened (GAP-265, #543). It is laid out at the
        // host's width first, transparent.
        ...(measured.ready
          ? position(layout.panelBounds ?? zero)
          : UNMEASURED_PANEL),
        ...(panelCap === undefined
          ? {}
          : panelFills
            ? { height: panelCap }
            : { height: "auto", maxHeight: panelCap }),
        // It grows up from its foot, in the same frame as what it holds.
        ...(card &&
          layout.panelBounds && {
            top: undefined,
            bottom:
              measured.height -
              layout.panelBounds.y -
              layout.panelBounds.height,
          }),
      },
      className: cn(
        surfaceClass(input.panelSurface),
        "z-40 flex-col overflow-hidden shadow-overlay",
        // Its own display would outrank the hidden attribute and keep a
        // panel with no room drawn and in the accessibility tree.
        panelHidden ? undefined : "flex",
        isSheet ? "kozmos-map-sheet rounded-t-panel" : "rounded-panel",
      ),
      // What names the panel to a check that reads axe's snippet of it (the
      // website's GAP-17 exclusion): a value of 20 characters or fewer,
      // which axe keeps whole however long the tag grows.
      "data-slot": "map-shell-panel",
      "data-dragging": dragHeight !== null ? "" : undefined,
      "data-settling": isSheet && input.settling ? "" : undefined,
      "data-detent": isSheet ? panelDetentDescription(activeDetent) : undefined,
    },
    /** The sheet's grip, when it offers more than one detent. */
    handle:
      drawsHandle &&
      ({
        className: "kozmos-map-sheet-handle",
        role: "slider",
        tabIndex: 0,
        "aria-orientation": "vertical",
        "aria-valuemin": 0,
        "aria-valuemax": ordered.length - 1,
        "aria-valuenow": activeIndex,
        "aria-valuetext": panelDetentDescription(activeDetent),
      } as const),
    panelHeader: {
      className: cn("flex-none pb-4", !drawsHandle && "pt-4"),
      "data-kozmos-panel-header": "",
      "data-kozmos-panel-top": "",
      style: {
        paddingLeft: stand === "edge" ? chrome.left : undefined,
        paddingRight: stand === "edge" ? chrome.right : undefined,
        // The search field a header usually starts with keeps the handle's
        // target clear (WCAG 2.5.8).
        paddingTop: drawsHandle ? gripClearance : undefined,
        // A vertical drag here is the sheet's; a sideways one stays with the
        // header, for a row of chips that scrolls.
        touchAction: isSheet ? "pan-x" : undefined,
        // What the header holds sits on the panel's surface too (decision
        // 43; the content's style says why).
        "--kozmos-panel-part-fill": "transparent",
      },
    },
    panelContent: {
      // A scroller even while it hides its overflow below the largest
      // detent: a finger cannot scroll it there, but POIResultList brings a
      // selected result into it (row 70), and a box that hides its overflow
      // is otherwise only clipping.
      "data-kozmos-scroller": "",
      // The box a button in the panel's own corner is in (owned CSS, decision
      // 316).
      "data-kozmos-panel-top": hasPanelHeader ? undefined : "",
      // A sheet draws no lasting scrollbar, as a phone shows none at rest;
      // beside the map the thin Kozmos one (decision 75).
      "data-kozmos-scrollbar": scrollbarFor(layout.presentation),
      "data-holds-actions": holdsActions ? "" : undefined,
      // Words alone, a route's steps, have nothing for a keyboard to stop at:
      // the box they scroll in is a stop then (GAP-100).
      ...(scrollEnabled &&
        measured.panelReads && { role: "group", tabIndex: 0 }),
      className: cn(
        "min-h-0 overscroll-contain",
        // A fitted sheet measures intrinsic content. Growing its scroller to
        // yesterday's measured height feeds that empty space back into the
        // next measurement (notably when a grip appears and replaces the
        // gripless top inset).
        isSheet && activeDetent === "content"
          ? "flex-initial"
          : layout.presentation === "side" || card
            ? "flex-auto"
            : "flex-1",
        // Without a grip or header the shell still supplies its top inset,
        // in a fitted bottom sheet as well as a side panel.
        !drawsHandle && !hasPanelHeader && "pt-4",
      ),
      // A finger scrolls the list natively at the largest detent, and below
      // it every touch is the sheet's. Which of the two a finger pulling down
      // at the list's top is, and one on a box that scrolls inside the
      // content, is the drag's to say (`hold`): `pan-down` said the first in
      // Chromium alone, and a browser that does not know a value keeps the
      // one before it, so on an iPhone the list stayed held.
      style: {
        // The content keeps the device's safe areas inside the sheet's
        // edge-to-edge surface; scrolling content runs under them to this
        // padding.
        // And 16 below the content's end, as above it (GAP-085): a short
        // list ends 16 above the panel's edge. A part that fills the panel
        // (the assistant) ends itself.
        paddingBottom:
          (isSheet ? chrome.bottom : 0) + (panelFills ? 0 : PANEL_END_INSET),
        paddingLeft: stand === "edge" ? chrome.left : undefined,
        paddingRight: stand === "edge" ? chrome.right : undefined,
        overflowY: scrollEnabled ? "auto" : "hidden",
        touchAction: scrollEnabled ? "pan-y" : "none",
        // The shell supplies either the grip's row, the header's bottom gap,
        // or gripless top padding. Hosted parts subtract this from their own
        // padding instead of adding it twice.
        // What the shell leaves below the content: a part that ends with
        // padding of its own gives it back (owned CSS).
        "--kozmos-panel-inset-bottom": panelFills
          ? "0px"
          : `${PANEL_END_INSET}px`,
        "--kozmos-panel-inset-top":
          drawsHandle && !hasPanelHeader
            ? "calc(var(--primitives-layout-spacing-200) * 1px)"
            : "1rem",
        // And how far its first control must still sit below that, so the
        // grip's target keeps its clear space.
        "--kozmos-panel-clearance-top": hasPanelHeader ? "0px" : gripClearance,
        // Decision 43: the panel's surface, solid or glass, is the one
        // surface. A part that fills its own box standing alone (the
        // category browser, the route preview) paints nothing on it, in a
        // sheet or a side panel; on a solid panel nothing changes, its fill
        // being the parts' colour. Said here and on the header, not on the
        // aside: its opening tag is what axe reports for the landmark it is,
        // and past 300 characters axe cuts every attribute value to 20.
        "--kozmos-panel-part-fill": "transparent",
        // The device's own edge under a sheet, which held actions clear.
        "--kozmos-panel-safe-bottom": holdsActions
          ? `${isSheet ? chrome.bottom : 0}px`
          : undefined,
      },
    },
  } as const;
}

export type MapShellLayout = ReturnType<typeof resolveMapShell>;

/** The shell's own box: the map fills it, and everything else is over that. */
export const MAP_SHELL_CLASS =
  "relative isolate h-full min-h-0 w-full overflow-hidden bg-muted";
/** Reads the device's safe areas (CSS env()) as padding, unseen. */
export const MAP_SHELL_SAFE_AREA = {
  "aria-hidden": "true",
  style: {
    position: "absolute",
    visibility: "hidden",
    pointerEvents: "none",
    paddingTop: "env(safe-area-inset-top, 0px)",
    paddingRight: "env(safe-area-inset-right, 0px)",
    paddingBottom: "env(safe-area-inset-bottom, 0px)",
    paddingLeft: "env(safe-area-inset-left, 0px)",
  },
} as const;
/** The top corners' row, and the bottom corners'. */
export const MAP_SHELL_TOP_ROW_CLASS = "flex flex-wrap items-start gap-4";
/** The top end corner with MapInfo's button under what the product put there. */
export const MAP_SHELL_TOP_END_STACK_CLASS = "flex flex-col items-end gap-4";
export const MAP_SHELL_BOTTOM_ROW_CLASS = "flex flex-wrap items-end gap-4";
export const MAP_SHELL_ATTRIBUTION_CONTENT = {
  display: "flex",
  justifyContent: "center",
  minWidth: 0,
} as const;
export const MAP_SHELL_STATUS_CONTENT = {
  width: "fit-content",
  maxWidth: "100%",
  marginInline: "auto",
  pointerEvents: "auto",
} as const;
export const MAP_SHELL_GRIP_CLASS = "kozmos-map-sheet-grip";

/**
 * Tells the product the layout `snapshot` holds, and its camera's insets
 * only when they are not those last told (`told`); returns the insets told.
 */
export function reportMapShell(
  snapshot: string,
  told: string,
  onLayoutChange?: (layout: AdaptiveMapLayoutSnapshot) => void,
  onCollisionInsetsChange?: (insets: MapCollisionInsets) => void,
): string {
  const value: AdaptiveMapLayoutSnapshot = JSON.parse(snapshot);
  const insets = { ...value.collisionInsets };
  const serialized = JSON.stringify(insets);
  onLayoutChange?.(value);
  if (told !== serialized) onCollisionInsetsChange?.(insets);
  return serialized;
}

/**
 * Calls `settled` once the sheet's own transitions end, including one a
 * newer detent started meanwhile; with none running (reduced motion, or the
 * same height) at once. Returns what stops the wait.
 */
export function waitForPanelToSettle(
  panel: () => HTMLElement | null,
  settled: () => void,
): () => void {
  let cancelled = false;
  const wait = () => {
    if (cancelled) return;
    const element = panel();
    const running =
      element && typeof element.getAnimations === "function"
        ? element
            .getAnimations()
            .filter(
              (animation) =>
                typeof CSSTransition !== "undefined" &&
                animation instanceof CSSTransition,
            )
        : [];
    if (running.length === 0) {
      settled();
      return;
    }
    void Promise.allSettled(
      running.map((animation) => animation.finished),
    ).then(wait);
  };
  const frame =
    typeof requestAnimationFrame === "function"
      ? requestAnimationFrame(wait)
      : null;
  if (frame === null) wait();
  return () => {
    cancelled = true;
    if (frame !== null) cancelAnimationFrame(frame);
  };
}

/** What a drag reads off a pointer event, React's or the DOM's. */
type SheetPointer = Pick<
  PointerEvent,
  | "button"
  | "clientX"
  | "clientY"
  | "currentTarget"
  | "pointerId"
  | "pointerType"
  | "target"
  | "timeStamp"
>;

/**
 * The sheet under one finger. The whole sheet drags, not only its handle:
 * the prototype's rule, with the content's scroll handed off by
 * `decidePanelDrag`. One for each shell, for as long as it is mounted.
 */
export function createPanelDrag() {
  let drag: {
    /** How many of the page's pixels one of the sheet's is. */
    zoom: number;
    pointerId: number;
    startX: number;
    startY: number;
    startHeight: number;
    startScrollTop: number;
    kind: PanelDragKind | null;
    /** Which way it goes before it is far enough to be told from a tap. */
    leans: PanelDragKind | null;
    samples: [number, number][];
  } | null = null;
  let suppressClick = false;
  return {
    down(event: SheetPointer, settledHeight: number) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      suppressClick = false;
      const target = event.target as Element;
      // A finger in a field selects text; on the handle the same drag works.
      if (target.closest("input, textarea, select")) return;
      // Whether anything under the finger that scrolls is off its top, from
      // what it stands on out to the sheet: a result group's members, the
      // list they are in, a box of the product's. On the handle and the
      // header nothing is, however far the content has scrolled.
      let startScrollTop = 0;
      for (
        let node: Element | null = target;
        node !== event.currentTarget;
        node = node.parentElement
      ) {
        // A menu the content draws outside the sheet, whose events React
        // sends here too, is not the sheet's to drag.
        if (!node) return;
        if (
          node.scrollTop > 0 &&
          /^(auto|scroll|overlay)$/.test(getComputedStyle(node).overflowY)
        )
          startScrollTop = node.scrollTop;
      }
      // All of it in the sheet's own pixels (the kiosk density).
      const zoom = zoomOf(event.currentTarget);
      drag = {
        zoom,
        pointerId: event.pointerId,
        startX: event.clientX / zoom,
        startY: event.clientY / zoom,
        startHeight: settledHeight,
        startScrollTop,
        kind: null,
        leans: null,
        samples: [[event.timeStamp, event.clientY / zoom]],
      };
    },
    /** The sheet's height under the finger, once the drag is the sheet's. */
    move(event: SheetPointer, atLargestDetent: boolean): number | undefined {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX / drag.zoom - drag.startX;
      const y = event.clientY / drag.zoom;
      const dy = y - drag.startY;
      if (drag.kind === null) {
        if (!dx && !dy) return;
        drag.leans = decidePanelDrag({
          dx,
          dy,
          atLargestDetent,
          scrollTop: drag.startScrollTop,
        });
        if (Math.hypot(dx, dy) < PANEL_DRAG_SLOP) return;
        drag.kind = drag.leans;
        if (drag.kind !== "sheet") return;
        try {
          (event.currentTarget as Element).setPointerCapture(event.pointerId);
        } catch {
          // A synthetic pointer has nothing to capture.
        }
      }
      if (drag.kind !== "sheet") return;
      drag.samples.push([event.timeStamp, y]);
      return drag.startHeight - dy;
    },
    /**
     * Keeps the browser from scrolling what is under a finger whose drag is
     * the sheet's: for a `touchmove` listener on the sheet that is not
     * passive. `touch-action` says which way a box may pan, not whose a drag
     * is, and each box that scrolls inside the content pans by its own.
     */
    hold(event: Event) {
      if (event.cancelable && (drag?.kind ?? drag?.leans) === "sheet")
        event.preventDefault();
    },
    /** The height a let go sheet is on its way to; undefined for no drag. */
    up(event: SheetPointer): number | undefined {
      const current = drag;
      if (!current || current.pointerId !== event.pointerId) return;
      drag = null;
      if (current.kind !== "sheet") return;
      suppressClick = true;
      const y = event.clientY / current.zoom;
      const dy = y - current.startY;
      // The flick's velocity over its last 100 ms, projected 120 ms on, so a
      // fast short drag still lands on the detent it was aiming for.
      const recent = current.samples.filter(
        ([time]) => event.timeStamp - time <= 100,
      );
      const first = recent[0] ?? current.samples[current.samples.length - 1]!;
      const elapsed = event.timeStamp - first[0];
      const velocity = elapsed > 0 ? (y - first[1]) / elapsed : 0;
      return current.startHeight - dy - velocity * 120;
    },
    // A tap that ends a drag must not open what the finger stopped on.
    click(event: Pick<Event, "stopPropagation" | "preventDefault">) {
      if (!suppressClick) return;
      suppressClick = false;
      event.stopPropagation();
      event.preventDefault();
    },
  };
}
