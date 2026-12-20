import React from "react";
import { useComposedRefs } from "@radix-ui/react-compose-refs";
import { MapPopupRegionContext } from "./map-popup-region";
import {
  MapShellPanelContext,
  MapShellPanelFillContext,
} from "./map-shell-panel";
import { MapShellAttributionCompactContext } from "./map-shell-attribution";
import {
  MapShellPresentationContext,
  scrollbarFor,
} from "./map-shell-presentation";
import type {
  AdaptiveMapLayoutSnapshot,
  MapCollisionInsets,
  MapLayoutRect,
  MapOcclusion,
  MapPanelPresentation,
  MapReadiness,
} from "@kozmos-ds/product-contracts";
import { cn } from "../../utils";
import { surfaceClass, type SurfaceVariant } from "../../recipes/surface";
import {
  emptyInsets,
  positive,
  resolveAdaptiveMapLayout,
  resolveMapInsets,
} from "../../layout/adaptive-map-layout";
import {
  decidePanelDrag,
  nearestPanelDetent,
  orderPanelDetents,
  panelDetentDescription,
  panelDetentEquals,
  panelDetentHeight,
  PANEL_DRAG_SLOP,
  type PanelDetent,
  type PanelDragKind,
} from "./panel-detents";
import { DensityScope } from "../../theme/DensityScope";
import { useScrollsMark } from "../../hooks/useScrollsMark";

/** Marks the row the sheet's smallest detent rests on: spread onto that element. */
export const panelPeekAnchorProps = { "data-kozmos-peek-anchor": "" } as const;

/** The detents a bottom sheet offers unless told otherwise; it rests at medium. */
export const DEFAULT_PANEL_DETENTS: readonly PanelDetent[] = [
  "collapsed",
  "medium",
  "large",
];

export type {
  AdaptiveMapLayoutSnapshot,
  MapLayoutRect,
  MapPanelPresentation,
} from "@kozmos-ds/product-contracts";

export interface AdaptiveMapShellProps extends React.HTMLAttributes<HTMLDivElement> {
  map: React.ReactNode;
  mapLabel?: string;
  mapStatus?: MapReadiness;
  mapStatusContent?: React.ReactNode;
  controls?: React.ReactNode;
  /** Accessible name of the legacy controls landmark. Supply translated words. */
  controlsLabel?: string;
  /** Logical bottom corners above the panel. Wide clusters wrap without overlapping. */
  controlsBottomStart?: React.ReactNode;
  controlsBottomEnd?: React.ReactNode;
  /** Accessible name shared by both registered bottom corners, distinct from controlsLabel. */
  bottomControlsLabel?: string;
  /**
   * Measured map credits above sheets, centered across the full map
   * independently of side panels. In the bottom-sheet layout, a phone's,
   * MapAttribution draws the Pointr logo alone unless its `showCredits` is
   * on (decision 246); with no brand drawn, and beside a side panel, the
   * credits show unless it is off.
   */
  attribution?: React.ReactNode;
  /** Opt in to conservative bottom camera padding for the measured corner region. */
  bottomControlsPadCamera?: boolean;
  /**
   * The map's status, between the bottom corners and level with them
   * (GAP-123): a MapStatusPill saying "Calculating step-free route", or a
   * route notice (GAP-338). The credits give way to it, directly above it,
   * and both stay centred on the map. It stays between the corners, as wide
   * as the gap they leave, and never over them (GAP-338, 1 Dec 2026): with no
   * readable middle slot, or no room above the sheet, it is not drawn and
   * still announces. It never pads the camera, and a tall panel or controls
   * column it and the credits do not reach keeps its height.
   */
  status?: React.ReactNode;
  /**
   * Logical top corners under the top bar, clear of the panel: Exit building
   * at the start (SDK-UI-006), the map's information at the end. They share a
   * row, or the start sits above the end; a `controls` column starts below
   * them. They pad the camera only with `controlsPadCamera`.
   */
  controlsTopStart?: React.ReactNode;
  controlsTopEnd?: React.ReactNode;
  /** Accessible name shared by both top corners, distinct from the other two. */
  topControlsLabel?: string;
  topBar?: React.ReactNode;
  panel?: React.ReactNode;
  /**
   * Drawn under the sheet's grip and above the panel's content, and not
   * scrolled with it: a search field, the assistant button, or a chosen
   * category stays put while the results under it scroll (row 73). Every
   * detent counts it: a sheet fitted to its content includes it, and a
   * collapsed sheet is always tall enough to show all of it — a header that
   * fits leaves the collapsed detent where it was, and a taller one raises
   * it. A peek anchor, in the header or the content, still decides where a
   * collapsed sheet rests.
   *
   * A vertical drag on it moves the sheet, whatever the content has
   * scrolled; a sideways one stays with the header, for a row of chips
   * that scrolls. Under a grab handle it keeps its first control clear of
   * the handle's target (WCAG 2.5.8). In a side panel it is the panel's
   * first row.
   */
  panelHeader?: React.ReactNode;
  panelLabel?: string;
  /**
   * The sheet handle's accessible name. It is a slider, and "Panel height" is
   * the only thing a screen reader has to go on — in English, whatever
   * language the interface is in.
   */
  panelHandleLabel?: string;
  panelPlacement?: "start" | "end";
  panelPresentation?: MapPanelPresentation;
  /**
   * Where a bottom sheet may rest: collapsed (a fifth of the shell, or the
   * content's peek anchor), medium (54 %), large (94 %), fitted to its
   * content, a fraction or a height. Dragged anywhere on the sheet, it snaps
   * to the nearest of these; its content scrolls only at the largest. Unset,
   * the sheet offers collapsed, medium and large and rests at medium.
   */
  panelDetents?: readonly PanelDetent[];
  /** The detent the sheet rests at: controlled, with `onPanelDetentChange`. */
  panelDetent?: PanelDetent;
  /** The detent an uncontrolled sheet starts at. */
  defaultPanelDetent?: PanelDetent;
  onPanelDetentChange?: (detent: PanelDetent) => void;
  /** A single-detent shorthand: the sheet rests at this fraction (0.12–0.94) and offers no other. */
  panelFraction?: number;
  /**
   * A single-detent shorthand: fitted to its content — as tall as what it
   * holds, between collapsed and large — for a sheet that holds a summary and
   * a row of buttons and nothing to scroll. A part that fills its panel
   * (AICompanionPanel) is measured as it lays out unstretched, its header,
   * whole conversation and input, and then fills the sheet.
   */
  panelSizing?: "fraction" | "content";
  /** What the panel sits on: solid by default, glass where the product asks for it. */
  panelSurface?: SurfaceVariant;
  /** Minimum renderer padding. Combined with measured chrome using max, not addition. */
  collisionInsets?: Partial<MapCollisionInsets>;
  /**
   * Shell-local exclusions the map and the panel both keep out of, e.g. a
   * keyboard. The device's own safe areas (CSS env()) are not these: the map
   * runs under them and the chrome keeps them.
   */
  safeAreaInsets?: Partial<MapCollisionInsets>;
  /**
   * Whether the shell keeps its sheet and its controls above the on-screen
   * keyboard on the web (GAP-084). On by default: the keyboard overlays the
   * page rather than resizing it, so the shell reads `window.visualViewport`
   * and takes what the keyboard covers of it as a bottom exclusion, the
   * larger of that and `safeAreaInsets.bottom`. A pinch zoom is not taken
   * for a keyboard. Off, only `safeAreaInsets` say where the keyboard is.
   */
  followsKeyboard?: boolean;
  /**
   * The device's own safe areas, which the chrome keeps out of and the map
   * runs under. Defaults to CSS `env(safe-area-inset-*)`, and the larger of
   * the two wins, so passing them can only ever add room.
   *
   * A prop because `env()` is not always the truth: inside a device frame on a
   * canvas, in a web view whose host draws its own bar, or anywhere system
   * chrome is painted over a page that reports zero, the controls end up under
   * the status bar with nothing able to say so (GAP-077).
   */
  deviceSafeAreaInsets?: Partial<MapCollisionInsets>;
  /**
   * Whether the floating controls pad the camera through
   * `onCollisionInsetsChange`. Off by default.
   *
   * Collision insets are four edge bands, so a 44px control column asked the
   * camera to give up the whole edge it sat on, at every height — measured at
   * 120px on a phone. A map following the visitor put them well off centre,
   * and the map shifted whenever the location button widened to show its mode
   * (GAP-079). A panel or a top bar really does span its edge; a small
   * floating cluster does not.
   *
   * The controls stay in the snapshot's `occlusions` with their true bounds,
   * so a product that wants to fit around them still can — and this stays a
   * boolean rather than a variant because it is camera behaviour, which no
   * Figma axis could ever carry.
   */
  controlsPadCamera?: boolean;
  /** Hinge-free physical rectangles in shell-local CSS pixels. Omit for a continuous host. */
  usableRegions?: readonly MapLayoutRect[];
  onCollisionInsetsChange?: (insets: MapCollisionInsets) => void;
  onLayoutChange?: (layout: AdaptiveMapLayoutSnapshot) => void;
}

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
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
  const top = sheet.getBoundingClientRect().top;
  const inHeader = header?.querySelector<HTMLElement>(
    "[data-kozmos-peek-anchor]",
  );
  const inContent = content?.querySelector<HTMLElement>(
    "[data-kozmos-peek-anchor]",
  );
  // An anchor in the content means there is content: it was found in it.
  const bottom = inHeader
    ? inHeader.getBoundingClientRect().bottom - top
    : inContent
      ? inContent.getBoundingClientRect().bottom - top + content!.scrollTop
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
  const bottom =
    header!.getBoundingClientRect().bottom -
    bottomPadding -
    sheet.getBoundingClientRect().top;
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
  if (fills.length === 0) return content.scrollHeight;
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
/** A box that scrolls is as tall as what it holds. */
const fullHeight = (node: HTMLElement | null) =>
  Math.max(node?.offsetHeight ?? 0, node?.scrollHeight ?? 0);
/**
 * The panel's place before the shell has measured itself (GAP-265): the
 * host's width, and transparent, not hidden, so a field in it can take
 * focus as it mounts (visibility: hidden can be focused by nothing). The
 * shell measures in a layout effect, before the first paint.
 */
const UNMEASURED_PANEL: React.CSSProperties = {
  position: "absolute",
  left: 0,
  top: 0,
  width: "100%",
  opacity: 0,
};

const position = (rect: MapLayoutRect): React.CSSProperties => ({
  position: "absolute",
  left: rect.x,
  top: rect.y,
  width: rect.width,
  height: rect.height,
});

/** Space below the panel's content, as above it (GAP-085). */
const PANEL_END_INSET = 16;
/** A corner keeps to its side of its row and takes presses from the map. */
const cornerAtStart: React.CSSProperties = {
  maxWidth: "100%",
  marginInlineEnd: "auto",
  pointerEvents: "auto",
};
const cornerAtEnd: React.CSSProperties = {
  maxWidth: "100%",
  marginInlineStart: "auto",
  pointerEvents: "auto",
};
/** What a slot prop draws: nothing for null, undefined and the booleans. */
const fills = (slot: React.ReactNode) =>
  slot != null && typeof slot !== "boolean";

const AdaptiveMapShell = React.forwardRef<
  HTMLDivElement,
  AdaptiveMapShellProps
>(
  (
    {
      className,
      map,
      mapLabel = "Map",
      mapStatus = "ready",
      mapStatusContent,
      controls,
      controlsLabel = "Map controls",
      controlsBottomStart,
      controlsBottomEnd,
      bottomControlsLabel = "Map corner controls",
      attribution,
      bottomControlsPadCamera = false,
      status,
      controlsTopStart,
      controlsTopEnd,
      topControlsLabel = "Map top corner controls",
      topBar,
      panel,
      panelHeader,
      panelLabel = "Map details",
      panelPlacement = "end",
      panelPresentation = "auto",
      panelDetents,
      panelDetent,
      defaultPanelDetent,
      onPanelDetentChange,
      panelFraction,
      panelSizing = "fraction",
      panelSurface = "solid",
      panelHandleLabel = "Panel height",
      collisionInsets,
      safeAreaInsets,
      followsKeyboard = true,
      deviceSafeAreaInsets,
      controlsPadCamera = false,
      usableRegions,
      onCollisionInsetsChange,
      onLayoutChange,
      style,
      ...props
    },
    ref,
  ) => {
    const root = React.useRef<HTMLDivElement>(null);
    const safeArea = React.useRef<HTMLDivElement>(null);
    const bar = React.useRef<HTMLDivElement>(null);
    const buttons = React.useRef<HTMLDivElement>(null);
    // The top bar's box and the column's scroll only while what they hold
    // overflows them (GAP-334, .kozmos-map-shell-room).
    const barScrolls = useScrollsMark<HTMLDivElement>();
    const buttonsScroll = useScrollsMark<HTMLDivElement>();
    const barBox = useComposedRefs(bar, barScrolls);
    const buttonsBox = useComposedRefs(buttons, buttonsScroll);
    const bottomControls = React.useRef<HTMLDivElement>(null);
    const bottomStart = React.useRef<HTMLDivElement>(null);
    const bottomEnd = React.useRef<HTMLDivElement>(null);
    const [belowPanelBoundary, setBelowPanelBoundary] =
      React.useState<HTMLDivElement | null>(null);
    const attributionContent = React.useRef<HTMLDivElement>(null);
    const hasAttribution = fills(attribution);
    const mapRegion = React.useRef<HTMLElement>(null);
    const [popupBoundary, setPopupBoundary] =
      React.useState<HTMLDivElement | null>(null);
    const hasBottomStart = fills(controlsBottomStart);
    const hasBottomEnd = fills(controlsBottomEnd);
    const topControls = React.useRef<HTMLDivElement>(null);
    const statusContent = React.useRef<HTMLDivElement>(null);
    const hasTopStart = fills(controlsTopStart);
    const hasTopEnd = fills(controlsTopEnd);
    const hasStatus = fills(status);
    const panelContent = React.useRef<HTMLDivElement>(null);
    const panelHeaderElement = React.useRef<HTMLDivElement>(null);
    const handleElement = React.useRef<HTMLDivElement>(null);
    const hasPanelHeader = panelHeader !== undefined && panelHeader !== null;
    const panelElement = React.useRef<HTMLElement>(null);
    // How many mounted parts fill their panel (AICompanionPanel): beside the
    // map such a panel takes its full height rather than hugging (GAP-124).
    // Their roots too, which a sheet fitted to its content measures
    // unstretched (`measurePanelContent`).
    const [panelFillClaims, setPanelFillClaims] = React.useState(0);
    const panelFillRoots = React.useRef(new Set<HTMLElement>());
    const claimPanelFill = React.useCallback((fillRoot: HTMLElement) => {
      panelFillRoots.current.add(fillRoot);
      setPanelFillClaims((count) => count + 1);
      return () => {
        panelFillRoots.current.delete(fillRoot);
        setPanelFillClaims((count) => count - 1);
      };
    }, []);
    const panelFills = panelFillClaims > 0;
    const [measured, setMeasured] = React.useState({
      ready: false,
      width: 0,
      height: 0,
      direction: "ltr" as "ltr" | "rtl",
      barHeight: 0,
      controlsWidth: 0,
      controlsHeight: 0,
      bottomControlsHeight: 0,
      bottomStartWidth: 0,
      bottomEndWidth: 0,
      topControlsHeight: 0,
      statusHeight: 0,
      /** The wider of the status and the credits, which it raises. */
      raisedWidth: 0,
      /** The attribution with its brand, and with its credits alone. */
      attributionFullHeight: 0,
      attributionCreditsHeight: 0,
      panelContentHeight: 0,
      panelHeaderHeight: 0,
      panelBorderHeight: 0,
      panelHeight: 0,
      /** The panel header's bottom edge from the sheet's top; 0 when none. */
      headerBottom: 0,
      /** The grab handle's row, when the sheet draws one; 0 otherwise. */
      handleHeight: 0,
      /** The peek anchor's bottom edge from the sheet's top; 0 when none. */
      peekBottom: 0,
      safe: emptyInsets,
    });
    // What the on-screen keyboard covers of the shell (GAP-084): on the web
    // it overlays the page, shrinking the visual viewport and not the
    // layout one, so the shell measures it and keeps out of it.
    const [keyboardInset, setKeyboardInset] = React.useState(0);
    React.useEffect(() => {
      const viewport = followsKeyboard ? globalThis.visualViewport : null;
      // A pinch zoom shrinks the visual viewport too; a keyboard does not
      // change its scale.
      const update = () =>
        setKeyboardInset(
          viewport && Math.abs(viewport.scale - 1) < 0.01
            ? Math.max(
                0,
                Math.round(
                  Math.min(
                    root.current!.getBoundingClientRect().bottom,
                    innerHeight,
                  ) -
                    viewport.offsetTop -
                    viewport.height,
                ),
              )
            : 0,
        );
      update();
      const events = ["resize", "scroll"];
      events.forEach((type) => viewport?.addEventListener(type, update));
      return () =>
        events.forEach((type) => viewport?.removeEventListener(type, update));
    }, [followsKeyboard]);
    const [uncontrolledDetent, setUncontrolledDetent] = React.useState<
      PanelDetent | undefined
    >(defaultPanelDetent);
    /** The sheet's height while a finger holds it; null when settled. */
    const [dragHeight, setDragHeight] = React.useState<number | null>(null);
    /**
     * True while the sheet eases to a new detent. Only a detent change or a
     * drag's release animates; the sheet's first placement and a change of
     * the host's size are immediate, so it never flies in from the top.
     */
    const [settling, setSettling] = React.useState(false);
    /** The detent last requested, to tell a new request apart. */
    const [shownDetent, setShownDetent] = React.useState<string | null>(null);
    const [scrolled, setScrolled] = React.useState(false);
    const drag = React.useRef<{
      pointerId: number;
      startX: number;
      startY: number;
      startHeight: number;
      startScrollTop: number;
      kind: PanelDragKind | null;
      samples: [number, number][];
    } | null>(null);
    const suppressClick = React.useRef(false);
    React.useImperativeHandle(ref, () => root.current!, []);

    useLayoutEffect(() => {
      const element = root.current!;
      const observer = new ResizeObserver(() => measure());
      // The peek anchor moves when the sheet's content changes shape.
      const contentObserver = new MutationObserver(() => measure());
      const measure = () => {
        const safeStyle = getComputedStyle(safeArea.current!);
        const [attributionFullHeight, attributionCreditsHeight] =
          measureAttribution(attributionContent.current);
        // A brand out of flow resizes without its slot doing so, and credits
        // widen without it.
        attributionContent.current
          ?.querySelectorAll(":scope > *, [data-kozmos-attribution-brand]")
          .forEach((node) => observer.observe(node));
        const panelStyle = panelElement.current
          ? getComputedStyle(panelElement.current)
          : null;
        const next = {
          ready: true,
          width: element.clientWidth,
          height: element.clientHeight,
          direction: getComputedStyle(element).direction as "ltr" | "rtl",
          barHeight: fullHeight(bar.current),
          controlsWidth: buttons.current?.offsetWidth ?? 0,
          bottomControlsHeight: bottomControls.current?.offsetHeight ?? 0,
          bottomStartWidth: bottomStart.current?.offsetWidth ?? 0,
          bottomEndWidth: bottomEnd.current?.offsetWidth ?? 0,
          topControlsHeight: topControls.current?.offsetHeight ?? 0,
          statusHeight: statusContent.current?.offsetHeight ?? 0,
          raisedWidth: Math.max(
            statusContent.current?.offsetWidth ?? 0,
            (attributionContent.current?.firstElementChild as HTMLElement)
              ?.offsetWidth ?? 0,
          ),
          attributionFullHeight,
          attributionCreditsHeight,
          controlsHeight: fullHeight(buttons.current),
          panelContentHeight: measurePanelContent(
            panelContent.current,
            panelFillRoots.current,
            panelElement.current,
          ),
          panelHeaderHeight: panelHeaderElement.current?.offsetHeight ?? 0,
          panelBorderHeight: panelStyle
            ? px(panelStyle.borderTopWidth) + px(panelStyle.borderBottomWidth)
            : 0,
          panelHeight: panelElement.current?.offsetHeight ?? 0,
          headerBottom: measureHeaderBottom(panelHeaderElement.current),
          handleHeight: handleElement.current?.offsetHeight ?? 0,
          peekBottom: measurePeekBottom(
            panelContent.current,
            panelHeaderElement.current,
          ),
          safe: {
            top: px(safeStyle.paddingTop),
            right: px(safeStyle.paddingRight),
            bottom: px(safeStyle.paddingBottom),
            left: px(safeStyle.paddingLeft),
          },
        };
        // The reading's own style writes, made and undone above, are not a
        // change in what the content holds.
        contentObserver.takeRecords();
        setMeasured((previous) =>
          JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
        );
      };
      measure();
      [
        element,
        bar.current,
        buttons.current,
        bottomControls.current,
        bottomStart.current,
        bottomEnd.current,
        topControls.current,
        statusContent.current,
        attributionContent.current,
        panelContent.current,
        panelHeaderElement.current,
      ].forEach((node) => {
        if (node) observer.observe(node);
      });
      for (const node of [panelContent.current, panelHeaderElement.current])
        if (node)
          contentObserver.observe(node, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["data-kozmos-peek-anchor", "style", "class"],
          });
      observer.observe(safeArea.current!, { box: "border-box" });
      // Inherited direction can change without a resize (including a host locale switch).
      const directionObserver = new MutationObserver(measure);
      for (
        let ancestor: HTMLElement | null = element;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        directionObserver.observe(ancestor, {
          attributes: true,
          attributeFilter: ["dir", "class", "style"],
        });
      }
      window.addEventListener("resize", measure);
      return () => {
        observer.disconnect();
        contentObserver.disconnect();
        directionObserver.disconnect();
        window.removeEventListener("resize", measure);
      };
    }, [
      Boolean(topBar),
      Boolean(controls),
      hasBottomStart,
      hasBottomEnd,
      hasTopStart,
      hasTopEnd,
      hasStatus,
      hasAttribution,
      Boolean(panel),
      hasPanelHeader,
    ]);

    // The device's safe areas (CSS env()) are the chrome's: the map runs
    // under them, as the prototype's does. What the host supplies — a
    // keyboard — is an exclusion the map and the panel both keep out of.
    // `env()` is the floor, not the answer: a host that knows better can only
    // widen it.
    const chrome = eachSide((side) =>
      mergeSafeInset(measured.safe[side], deviceSafeAreaInsets?.[side]),
    );
    const safe = eachSide((side) =>
      mergeSafeInset(
        0,
        side === "bottom" && keyboardInset > 0
          ? Math.max(safeAreaInsets?.bottom ?? 0, keyboardInset)
          : safeAreaInsets?.[side],
      ),
    );
    // The sheet's detents, in the height the sheet can use — the shell less
    // its safe areas, as the layout resolves it. The content detent and the
    // peek anchor are measured a render late, as the chrome is.
    const sheetHeight = Math.max(0, measured.height - safe.top - safe.bottom);
    const detents: readonly PanelDetent[] =
      panelDetents ??
      (panelSizing === "content"
        ? ["content"]
        : panelFraction !== undefined && Number.isFinite(panelFraction)
          ? [{ fraction: panelFraction }]
          : DEFAULT_PANEL_DETENTS);
    // What the sheet holds, the header included. Whether it draws a handle is
    // decided on this, without the handle, so the handle's own height can
    // never fold two detents into one and take the handle away again.
    const held =
      measured.panelHeaderHeight +
      measured.panelContentHeight +
      measured.panelBorderHeight;
    const showsHandle =
      orderPanelDetents(detents, sheetHeight, {
        contentHeight: held,
        peekBottom: measured.peekBottom,
        headerBottom: measured.headerBottom,
      }).length > 1;
    const measures = {
      // A sheet fitted to its content holds its handle too, when it draws one:
      // iOS measures its fitted sheet with the grabber in it, and without it
      // the web's was the handle's height short and clipped its last line.
      contentHeight: held + (showsHandle ? measured.handleHeight : 0),
      peekBottom: measured.peekBottom,
      headerBottom: measured.headerBottom,
    };
    const ordered = orderPanelDetents(detents, sheetHeight, measures);
    const activeDetent: PanelDetent =
      panelDetent ??
      uncontrolledDetent ??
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
    const setDetent = (detent: PanelDetent) => {
      if (panelDetent === undefined) setUncontrolledDetent(detent);
      if (!panelDetentEquals(detent, activeDetent))
        onPanelDetentChange?.(detent);
    };
    const effectivePanelFraction =
      sheetHeight > 0 ? liveHeight / sheetHeight : undefined;
    // The attribution is never clipped into a scroll region (GAP-135,
    // decision 58). The panel's sizing reserves its height with the brand,
    // so it never moves with the brand. Very long or localized credits
    // reserve at most half of the usable chrome band, rather than consuming
    // all space and removing the panel.
    const attributionFull = hasAttribution ? measured.attributionFullHeight : 0;
    const attributionWasCompact = React.useRef(false);
    const attributionCap =
      Math.max(
        0,
        measured.height -
          chrome.top -
          chrome.bottom -
          (topBar ? measured.barHeight + 32 : 0) -
          32,
      ) / 2;
    const reservedAttributionHeight = Math.min(attributionFull, attributionCap);
    const layout = resolveAdaptiveMapLayout({
      ...measured,
      hasPanel: Boolean(panel),
      panelPlacement,
      panelPresentation,
      panelFraction: effectivePanelFraction,
      // The sheet never covers the top bar; the controls yield to it instead
      // — their band above the sheet shrinks, and with none left they hide
      // (the iOS shell bounds them to the same band) — so the largest detent
      // is reachable with controls, as the prototype's full is.
      minimumMapHeight:
        (topBar ? measured.barHeight + 32 : 0) +
        (reservedAttributionHeight > 0 ? reservedAttributionHeight + 32 : 0),
      safeAreaInsets: safe,
      chromeInsets: chrome,
      usableRegions,
    });
    const unavailable =
      measured.ready && (!layout.mapBounds.width || !layout.mapBounds.height);
    // Side panels hug their DOM content, with a bounded scroller for long lists.
    // Content that fills its panel takes the cap instead (GAP-124).
    // Keep a continuous bottom control row at the map's edges.
    const isSheet = layout.presentation === "bottom";
    let sidePanelCap =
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
    if (sidePanelCap !== undefined && layout.panelBounds) {
      layout.panelBounds =
        sidePanelCap > 0
          ? {
              ...layout.panelBounds,
              height: panelFills
                ? sidePanelCap
                : Math.min(measured.panelHeight || sidePanelCap, sidePanelCap),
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
    // versus `.bottom` band); a React prop of that name meaning "which side"
    // would be a worse bug than the one this fixes. An override, if it is ever
    // wanted, gets designed across the three platforms at once.
    const controlsOnLeft = isSheet ? rtl : onRight;
    const available = {
      x: layout.mapBounds.x + chrome.left,
      y: layout.mapBounds.y + chrome.top,
      width: Math.max(0, layout.mapBounds.width - chrome.left - chrome.right),
      height: Math.max(0, layout.mapBounds.height - chrome.top - chrome.bottom),
    };
    const footerAvailable = { ...available };
    if (layout.panelBounds && layout.presentation === "side") {
      if (onRight) available.width = layout.panelBounds.x - available.x;
      else {
        available.x = layout.panelBounds.x + layout.panelBounds.width;
        available.width =
          layout.mapBounds.x + layout.mapBounds.width - available.x;
      }
    } else if (layout.panelBounds && isSheet) {
      available.height = Math.max(0, layout.panelBounds.y - available.y);
      footerAvailable.height = available.height;
    }
    const gap = Math.min(16, available.width / 4, available.height / 4);
    const chromeWidth = Math.max(0, available.width - 2 * gap);
    const chromeHeight = Math.max(0, available.height - 2 * gap);
    const barWidth = Math.min(672, chromeWidth);
    const barBounds = {
      x: available.x + (available.width - barWidth) / 2,
      y: available.y + gap,
      width: barWidth,
      height: topBar ? Math.min(measured.barHeight, chromeHeight) : 0,
    };
    // Under the top bar: the top corners, then the legacy controls.
    const topY = barBounds.y + (topBar ? barBounds.height + gap : 0);
    // The band the controls keep above a bottom sheet. A sheet that takes it
    // all leaves them no room: they are hidden then, not drawn under the
    // sheet where a keyboard or a screen reader would still reach them, and
    // they no longer pad the camera.
    const footerBottom = available.y + available.height - gap;
    // The top corners, at the logical start and end. They share a row, or
    // the start sits above the end, and give way only to the credits, which
    // are never clipped: with no room left, they stay mounted but leave the
    // region. What follows them starts below them.
    const topControlsHeight = measured.topControlsHeight;
    const creditsReserve = hasAttribution
      ? Math.min(measured.attributionCreditsHeight, attributionCap) + gap
      : 0;
    const topShown =
      (hasTopStart || hasTopEnd) &&
      topControlsHeight > 0 &&
      topY + topControlsHeight + creditsReserve <= footerBottom;
    const topBounds = {
      x: available.x + gap,
      y: topY,
      width: chromeWidth,
      height: topControlsHeight,
    };
    const controlsY = topY + (topShown ? topControlsHeight + gap : 0);
    const footerBand = Math.max(0, footerBottom - controlsY);
    // The status, level with the bottom corners, with the credits directly
    // above it, this far up. It gives way only to what is above it and the
    // credits; without room it is not drawn, and stays announced.
    // Reserve the larger corner equally on both sides: attribution is centered
    // on the whole map, never on the remainder beside a panel or wider button.
    const cornerReserve = Math.max(
      hasBottomStart ? measured.bottomStartWidth + gap : 0,
      hasBottomEnd ? measured.bottomEndWidth + gap : 0,
    );
    const footerWidth = Math.max(0, footerAvailable.width - 2 * gap);
    const statusHeight = hasStatus ? measured.statusHeight : 0;
    // It never goes over the corners (GAP-338): where they leave no middle
    // slot (the same 128 the credits lift at), it is not drawn. Read from
    // their widths alone, so it settles in one pass.
    const statusBetweenCorners =
      measured.bottomControlsHeight === 0 ||
      footerWidth - 2 * cornerReserve >= 128;
    const statusFits =
      statusBetweenCorners && statusHeight + creditsReserve <= footerBand;
    const statusShown = statusHeight > 0 && statusFits;
    const statusRaise = statusShown ? statusHeight + gap : 0;
    // A status comes and goes, so it costs only what it and the credits it
    // raises reach, centred on the map: a tall panel or controls column clear
    // of them keeps its height.
    const raisedOver = (x: number, width: number) =>
      Math.abs(
        x + width / 2 - (footerAvailable.x + footerAvailable.width / 2),
      ) <
      (width + measured.raisedWidth) / 2 + gap
        ? statusRaise
        : 0;
    // Preserve the legacy top controls: they take what an attribution this
    // tall leaves them, and the independent bottom corners the rest. The
    // corners need no more than their own height; with less, they keep their
    // state mounted but leave the region and interaction. A status never
    // decides that: its width depends on them, so it could flip them for ever.
    const hasBottomControls = hasBottomStart || hasBottomEnd;
    const controlsBandFor = (attribution: number) =>
      Math.max(0, footerBand - (attribution > 0 ? attribution + gap : 0));
    const cornersFitFor = (attribution: number) =>
      measured.bottomControlsHeight <=
        Math.max(
          0,
          footerBand -
            (controls
              ? Math.min(
                  measured.controlsHeight,
                  controlsBandFor(attribution),
                ) + gap
              : 0),
        ) && footerAvailable.width > 2 * gap;
    // Only the credits move when the two corners leave no readable middle
    // slot. Corner controls always retain their bottom and side edge insets.
    const liftFor = (attribution: number) =>
      measured.bottomControlsHeight > 0 &&
      footerWidth - 2 * cornerReserve < 128 &&
      cornersFitFor(attribution)
        ? measured.bottomControlsHeight + gap
        : 0;
    // Decision 58: the logo gives way first. It shows only when the whole
    // attribution fits the band, lifted above the corners when they leave no
    // middle slot, and above a status. On a phone (decision 246) the logo
    // never gives way to the credits: MapAttribution marks the whole of it,
    // which gives way whole, as a logo alone does. Each height is measured whatever is
    // drawn, so this settles in one pass; leaving takes a pixel to spare, so a
    // rounding never flips it back and forth.
    const attributionCompact =
      attributionFull >
      Math.min(
        attributionCap,
        Math.max(0, footerBand - liftFor(attributionFull) - statusRaise),
      ) -
        (attributionWasCompact.current ? 1 : 0);
    attributionWasCompact.current = attributionCompact;
    const attributionHeight = attributionCompact
      ? measured.attributionCreditsHeight
      : attributionFull;
    // Then the corners: credits lifted into the top bar send them away, and
    // return to the bottom row. The credits are never clipped.
    const lift = liftFor(attributionHeight);
    const bottomControlsFit =
      cornersFitFor(attributionHeight) &&
      (!lift || attributionHeight + statusRaise + lift <= footerBand);
    const controlsX = controlsOnLeft
      ? available.x + gap
      : available.x + available.width - gap - measured.controlsWidth;
    const controlsBand = Math.max(
      0,
      controlsBandFor(attributionHeight) -
        raisedOver(controlsX, measured.controlsWidth),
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
      footerBand - (controls ? controlsBounds.height + gap : 0),
    );
    const bottomControlsHeight = bottomControlsFit
      ? measured.bottomControlsHeight
      : 0;
    const bottomControlsBounds = {
      x: footerAvailable.x + gap,
      y: footerBottom - bottomControlsHeight,
      width: footerWidth,
      height: bottomControlsHeight,
    };
    // A long panel may leave only the trigger row underneath. In that case
    // the popup uses the clear map beside the panel, rather than a zero-height menu.
    const popupFitsBelowPanel =
      layout.panelBounds !== null &&
      footerBottom - (layout.panelBounds.y + layout.panelBounds.height + gap) >=
        bottomControlsHeight + 160;
    const attributionLift = bottomControlsFit ? lift : 0;
    const besideCorners =
      bottomControlsHeight > 0 && !attributionLift ? cornerReserve : 0;
    const attributionBounds = {
      x: footerAvailable.x + gap + besideCorners,
      y: footerBottom - attributionLift - statusRaise - attributionHeight,
      width: Math.max(0, footerWidth - 2 * besideCorners),
      height: attributionHeight,
    };
    // The status shares the credits' slot, centred in it.
    const statusBounds = {
      ...attributionBounds,
      y: footerBottom - attributionLift - statusHeight,
      height: statusHeight,
    };
    const panelRaise = layout.panelBounds
      ? raisedOver(layout.panelBounds.x, layout.panelBounds.width)
      : 0;
    const footerTop =
      attributionHeight > 0
        ? attributionBounds.y + statusRaise - panelRaise
        : panelRaise && statusBounds.y;
    if (sidePanelCap !== undefined && layout.panelBounds && footerTop) {
      // Keep a full-width footer band clear even with a tall side panel and no
      // registered corner controls. The attribution must not slide sideways,
      // and a status that reaches the panel keeps it clear too.
      sidePanelCap = Math.min(
        sidePanelCap,
        Math.max(0, footerTop - gap - layout.panelBounds.y),
      );
      layout.panelBounds = {
        ...layout.panelBounds,
        height: Math.min(layout.panelBounds.height, sidePanelCap),
      };
    }
    const occlusions = (
      [
        [layout.panelBounds, "panel", layout.panelBounds!],
        [topBar, "top-bar", barBounds],
        [attributionHeight > 0, "attribution", attributionBounds],
        [controls && !controlsOutOfRoom, "controls", controlsBounds],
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
      // it comes and goes, and the camera would move each time (GAP-079). So
      // the credits pad where they rest without it.
      occlusions
        .filter(
          ({ kind, bounds }) =>
            kind !== "status" &&
            (kind !== "controls" ||
              (bounds === bottomControlsBounds
                ? bottomControlsPadCamera
                : controlsPadCamera)),
        )
        .map(({ kind, bounds }) => ({
          bounds:
            kind === "attribution"
              ? { ...bounds, y: bounds.y + statusRaise }
              : bounds,
          edge:
            kind === "attribution"
              ? "bottom"
              : kind === "top-bar" || bounds === topBounds
                ? "top"
                : kind === "controls"
                  ? bounds === bottomControlsBounds
                    ? "bottom"
                    : controlsOnLeft
                      ? "left"
                      : "right"
                  : isSheet
                    ? "bottom"
                    : onRight
                      ? "right"
                      : "left",
        })),
      eachSide((side) => Math.max(collisionInsets?.[side] ?? 0, chrome[side])),
    );
    const snapshot = JSON.stringify({
      ...layout,
      occlusions,
      collisionInsets: insets,
    });
    const callbacks = React.useRef({ onLayoutChange, onCollisionInsetsChange });
    useLayoutEffect(() => {
      callbacks.current = { onLayoutChange, onCollisionInsetsChange };
    });
    const previousInsets = React.useRef("");
    React.useEffect(() => {
      const value: AdaptiveMapLayoutSnapshot = JSON.parse(snapshot);
      const insetValue = { ...value.collisionInsets };
      const serializedInsets = JSON.stringify(insetValue);
      callbacks.current.onLayoutChange?.(value);
      if (previousInsets.current !== serializedInsets) {
        previousInsets.current = serializedInsets;
        callbacks.current.onCollisionInsetsChange?.(insetValue);
      }
    }, [snapshot]);

    const footerSettling =
      isSheet && settling && dragHeight === null ? "" : undefined;
    const popupRegion = (boundary: HTMLElement | null) => ({
      boundary,
      available: bottomControlsFit && !unavailable,
      focusFallback: () => mapRegion.current?.focus({ preventScroll: true }),
    });
    // Beside a panel on this side, a popup uses the clear map below the panel.
    const cornerPopupRegion = (placement: "start" | "end") =>
      popupRegion(
        layout.presentation === "side" &&
          panelPlacement === placement &&
          popupFitsBelowPanel
          ? belowPanelBoundary
          : popupBoundary,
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
    // The handle is drawn only once the shell knows it is a sheet, a render
    // after its first measurement, so its row is measured when it appears
    // rather than whenever something else happens to resize.
    useLayoutEffect(() => {
      const handleHeight = handleElement.current?.offsetHeight ?? 0;
      setMeasured((previous) =>
        previous.handleHeight === handleHeight
          ? previous
          : { ...previous, handleHeight },
      );
    }, [drawsHandle]);
    // A newly requested detent — from a drag, the handle, the keyboard or
    // the host — marks the sheet settling in the same render as its new
    // height, so the transition is in place when the height changes. The
    // request, not the detent it resolves to: the default resolves again once
    // the shell is measured, and that first placement must not ease.
    const detentKey = JSON.stringify(panelDetent ?? uncontrolledDetent ?? null);
    if (shownDetent !== detentKey) {
      setShownDetent(detentKey);
      if (shownDetent !== null && isSheet && panelElement.current)
        setSettling(true);
    }
    // Settled once the sheet's own transitions end, including one a newer
    // detent started meanwhile; with none running (reduced motion, or the
    // same height) at once.
    React.useEffect(() => {
      if (!settling) return;
      let cancelled = false;
      const wait = () => {
        if (cancelled) return;
        const element = panelElement.current;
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
          setSettling(false);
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
    }, [settling]);
    // The content scrolls only at the largest detent, and never while the
    // sheet is being dragged: the change mid-drag cancels the content's own
    // pan, so one finger never scrolls the list and moves the sheet at once.
    const scrollEnabled = !isSheet || (atLargestDetent && dragHeight === null);
    const onContentScroll = (event: React.UIEvent<HTMLDivElement>) => {
      const isScrolled = event.currentTarget.scrollTop > 0;
      if (isScrolled !== scrolled) setScrolled(isScrolled);
    };
    const onSheetPointerDown = (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      suppressClick.current = false;
      // A finger in a field selects text; on the handle the same drag works.
      if ((event.target as Element).closest("input, textarea, select")) return;
      drag.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startHeight: settledHeight,
        // The header does not scroll, so a drag that starts on it is the
        // sheet's whatever the content under it has scrolled.
        startScrollTop: panelHeaderElement.current?.contains(
          event.target as Node,
        )
          ? 0
          : (panelContent.current?.scrollTop ?? 0),
        kind: null,
        samples: [[event.timeStamp, event.clientY]],
      };
    };
    const onSheetPointerMove = (event: React.PointerEvent<HTMLElement>) => {
      const current = drag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      const dx = event.clientX - current.startX;
      const dy = event.clientY - current.startY;
      if (current.kind === null) {
        if (Math.hypot(dx, dy) < PANEL_DRAG_SLOP) return;
        current.kind = decidePanelDrag({
          dx,
          dy,
          atLargestDetent,
          scrollTop: current.startScrollTop,
        });
        if (current.kind !== "sheet") return;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // A synthetic pointer has nothing to capture.
        }
      }
      if (current.kind !== "sheet") return;
      current.samples.push([event.timeStamp, event.clientY]);
      setDragHeight(current.startHeight - dy);
    };
    const onSheetPointerUp = (event: React.PointerEvent<HTMLElement>) => {
      const current = drag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      drag.current = null;
      if (current.kind !== "sheet") return;
      suppressClick.current = true;
      // The release eases to the detent, even back to the one it left.
      setSettling(true);
      const dy = event.clientY - current.startY;
      // The flick's velocity over its last 100 ms, projected 120 ms on, so a
      // fast short drag still lands on the detent it was aiming for.
      const recent = current.samples.filter(
        ([time]) => event.timeStamp - time <= 100,
      );
      const first = recent[0] ?? current.samples[current.samples.length - 1]!;
      const elapsed = event.timeStamp - first[0];
      const velocity = elapsed > 0 ? (event.clientY - first[1]) / elapsed : 0;
      const target = current.startHeight - dy - velocity * 120;
      setDragHeight(null);
      const nearest = nearestPanelDetent(
        ordered,
        target,
        sheetHeight,
        measures,
      );
      if (nearest) setDetent(nearest);
    };
    // A tap that ends a drag must not open what the finger stopped on.
    const onSheetClickCapture = (event: React.MouseEvent<HTMLElement>) => {
      if (!suppressClick.current) return;
      suppressClick.current = false;
      event.stopPropagation();
      event.preventDefault();
    };
    const stepDetent = (step: number) => {
      const next =
        ordered[Math.min(Math.max(activeIndex + step, 0), ordered.length - 1)];
      if (next) setDetent(next);
    };
    // Tapping the handle walks up the detents and wraps back to the shortest.
    const onHandleClick = () => {
      const next = ordered[(activeIndex + 1) % ordered.length];
      if (next) setDetent(next);
    };
    const onHandleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      const step = (
        {
          ArrowUp: 1,
          ArrowDown: -1,
          Home: -ordered.length,
          End: ordered.length,
        } as Record<string, number>
      )[event.key];
      if (!step) return;
      event.preventDefault();
      stepDetent(step);
    };

    const showsMapStatus = mapStatus !== "ready" && Boolean(mapStatusContent);
    const mapStatusBox = (
      <div
        style={{
          ...position(layout.mapBounds),
          display: unavailable ? "none" : undefined,
        }}
        hidden={unavailable}
        // A veil over the map while it is not ready: the page's surface at
        // 80%, as SwiftUI and Compose draw it. It had a 4px blur too, glass
        // outside the glass role that only the web drew (GAP-301).
        className="z-20 flex items-center justify-center overflow-auto bg-background/80 p-6 text-center"
      >
        {mapStatusContent}
      </div>
    );
    return (
      <MapShellPresentationContext.Provider value={layout.presentation}>
        {/* The SDK's touch geometry under any density (decision 89). */}
        <DensityScope density="touch" asChild>
          <div
            ref={root}
            className={cn(
              "relative isolate h-full min-h-0 w-full overflow-hidden bg-muted",
              className,
            )}
            data-map-status={mapStatus}
            data-panel-placement={panelPlacement}
            data-panel-presentation={layout.presentation}
            style={
              {
                "--kozmos-map-inset-top": `${insets.top}px`,
                "--kozmos-map-inset-right": `${insets.right}px`,
                "--kozmos-map-inset-bottom": `${insets.bottom}px`,
                "--kozmos-map-inset-left": `${insets.left}px`,
                ...style,
              } as React.CSSProperties
            }
            {...props}
          >
            <div
              ref={safeArea}
              aria-hidden="true"
              style={{
                position: "absolute",
                visibility: "hidden",
                pointerEvents: "none",
                paddingTop: "env(safe-area-inset-top, 0px)",
                paddingRight: "env(safe-area-inset-right, 0px)",
                paddingBottom: "env(safe-area-inset-bottom, 0px)",
                paddingLeft: "env(safe-area-inset-left, 0px)",
              }}
            />
            <section
              ref={mapRegion}
              tabIndex={-1}
              aria-label={mapLabel}
              hidden={unavailable}
              style={position(layout.mapBounds)}
              className="overflow-hidden"
            >
              {map}
            </section>
            {/* The map's status goes into a live region mounted, empty,
                before it (GAP-226): one inserted with its words may not be
                said. A status and an error each have their own, so an error
                after loading is inserted into the alert region. The regions
                are static boxes with nothing in them until then, so the
                status box is placed as it was. Said as well as implied: an
                open popup hides every box not marked aria-live, with its
                Retry still focusable (GAP-193). */}
            <div role="status" aria-live="polite">
              {showsMapStatus && mapStatus !== "error" && mapStatusBox}
            </div>
            <div role="alert" aria-live="assertive">
              {showsMapStatus && mapStatus === "error" && mapStatusBox}
            </div>
            {/* The top bar and the controls column are each a box exactly
                where the shell places it, and a scroll box only while what
                it holds overflows it: until then the shadows in it are whole
                (GAP-334, .kozmos-map-shell-room). */}
            {topBar && (
              <div
                ref={barBox}
                hidden={unavailable}
                className="kozmos-map-shell-room absolute z-30"
                style={{
                  left: barBounds.x,
                  top: barBounds.y,
                  width: barWidth,
                  maxHeight: chromeHeight,
                }}
              >
                {topBar}
              </div>
            )}
            {(hasTopStart || hasTopEnd) && (
              <div
                ref={topControls}
                role="region"
                aria-label={topControlsLabel}
                hidden={unavailable}
                className="absolute z-30"
                style={{
                  left: topBounds.x,
                  top: topY,
                  width: chromeWidth,
                  visibility: topShown ? "visible" : "hidden",
                  // The space between the corners is the map's.
                  pointerEvents: "none",
                }}
              >
                <div className="flex flex-wrap items-start gap-4">
                  {hasTopStart && (
                    <div style={cornerAtStart}>{controlsTopStart}</div>
                  )}
                  {hasTopEnd && <div style={cornerAtEnd}>{controlsTopEnd}</div>}
                </div>
              </div>
            )}
            {controls && (
              <div
                ref={buttonsBox}
                role="region"
                aria-label={controlsLabel}
                hidden={unavailable || controlsOutOfRoom}
                className="kozmos-map-shell-room absolute z-30"
                style={{
                  left: controlsOnLeft ? available.x + gap : undefined,
                  right: controlsOnLeft
                    ? undefined
                    : measured.width - available.x - available.width + gap,
                  top: controlsY,
                  maxWidth: chromeWidth,
                  maxHeight: controlsBand,
                }}
              >
                {controls}
              </div>
            )}
            {hasBottomControls && (
              <MapPopupRegionContext.Provider
                value={popupRegion(popupBoundary)}
              >
                <div
                  ref={setPopupBoundary}
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    pointerEvents: "none",
                    left: available.x + gap,
                    top: footerBottom - bottomControlsBand,
                    width: chromeWidth,
                    height: bottomControlsBand,
                  }}
                />
                {layout.presentation === "side" && layout.panelBounds && (
                  <div
                    ref={setBelowPanelBoundary}
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      pointerEvents: "none",
                      left: footerAvailable.x + gap,
                      top:
                        layout.panelBounds.y + layout.panelBounds.height + gap,
                      width: bottomControlsBounds.width,
                      height: Math.max(
                        0,
                        footerBottom -
                          (layout.panelBounds.y +
                            layout.panelBounds.height +
                            gap),
                      ),
                    }}
                  />
                )}
                <div
                  ref={bottomControls}
                  role="region"
                  aria-label={bottomControlsLabel}
                  data-kozmos-bottom-controls=""
                  data-settling={footerSettling}
                  hidden={unavailable}
                  className="kozmos-map-footer absolute z-30"
                  style={{
                    left: bottomControlsBounds.x,
                    bottom: measured.height - footerBottom,
                    width: bottomControlsBounds.width,
                    visibility: bottomControlsFit ? "visible" : "hidden",
                    pointerEvents: "none",
                  }}
                >
                  <div className="flex flex-wrap items-end gap-4">
                    {hasBottomStart && (
                      <div ref={bottomStart} style={cornerAtStart}>
                        <MapPopupRegionContext.Provider
                          value={cornerPopupRegion("start")}
                        >
                          {controlsBottomStart}
                        </MapPopupRegionContext.Provider>
                      </div>
                    )}
                    {hasBottomEnd && (
                      <div ref={bottomEnd} style={cornerAtEnd}>
                        <MapPopupRegionContext.Provider
                          value={cornerPopupRegion("end")}
                        >
                          {controlsBottomEnd}
                        </MapPopupRegionContext.Provider>
                      </div>
                    )}
                  </div>
                </div>
              </MapPopupRegionContext.Provider>
            )}
            {hasAttribution && (
              <div
                data-kozmos-attribution=""
                data-settling={footerSettling}
                hidden={unavailable}
                className="kozmos-map-footer absolute z-30"
                style={{
                  left: attributionBounds.x,
                  bottom:
                    measured.height -
                    footerBottom +
                    attributionLift +
                    statusRaise,
                  width: attributionBounds.width,
                }}
              >
                <div
                  ref={attributionContent}
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    minWidth: 0,
                  }}
                >
                  <MapShellAttributionCompactContext.Provider
                    value={attributionCompact}
                  >
                    {attribution}
                  </MapShellAttributionCompactContext.Provider>
                </div>
              </div>
            )}
            {hasStatus && (
              <div
                data-kozmos-map-status=""
                data-settling={footerSettling}
                hidden={unavailable}
                className="kozmos-map-footer absolute z-30"
                style={{
                  left: attributionBounds.x,
                  bottom: measured.height - footerBottom + attributionLift,
                  width: attributionBounds.width,
                  pointerEvents: "none",
                  // Not drawn without room, and still in the accessibility
                  // tree, so what it says is still announced.
                  clipPath: statusFits ? undefined : "inset(50%)",
                }}
              >
                <div
                  ref={statusContent}
                  style={{
                    width: "fit-content",
                    maxWidth: "100%",
                    marginInline: "auto",
                    pointerEvents: "auto",
                  }}
                >
                  {status}
                </div>
              </div>
            )}
            {panel && (
              <aside
                ref={panelElement}
                aria-label={panelLabel}
                hidden={panelHidden}
                style={{
                  // Before the first measure there are no bounds: laid out at
                  // width 0, WebKit could keep a grid's auto row at the height
                  // that gave it once the panel widened (GAP-265, #543). It
                  // is laid out at the host's width first, transparent.
                  ...(measured.ready
                    ? position(layout.panelBounds ?? zero)
                    : UNMEASURED_PANEL),
                  ...(sidePanelCap === undefined
                    ? {}
                    : panelFills
                      ? { height: sidePanelCap }
                      : { height: "auto", maxHeight: sidePanelCap }),
                }}
                className={cn(
                  surfaceClass(panelSurface),
                  "z-40 flex-col overflow-hidden shadow-overlay",
                  // Its own display would outrank the hidden attribute and keep
                  // a panel with no room drawn and in the accessibility tree.
                  panelHidden ? undefined : "flex",
                  isSheet
                    ? "kozmos-map-sheet rounded-t-container"
                    : "rounded-container",
                )}
                // What names the panel to a check that reads axe's snippet of it
                // (the website's GAP-17 exclusion): a value of 20 characters or
                // fewer, which axe keeps whole however long the tag grows.
                data-slot="map-shell-panel"
                data-dragging={dragHeight !== null ? "" : undefined}
                data-settling={isSheet && settling ? "" : undefined}
                data-detent={
                  isSheet ? panelDetentDescription(activeDetent) : undefined
                }
                // The whole sheet drags, not only its handle: the prototype's
                // rule, with the content's scroll handed off by `decidePanelDrag`.
                {...(isSheet && {
                  onPointerDown: onSheetPointerDown,
                  onPointerMove: onSheetPointerMove,
                  onPointerUp: onSheetPointerUp,
                  onPointerCancel: onSheetPointerUp,
                  onClickCapture: onSheetClickCapture,
                })}
              >
                {drawsHandle && (
                  <div
                    ref={handleElement}
                    className="kozmos-map-sheet-handle"
                    role="slider"
                    tabIndex={0}
                    aria-label={panelHandleLabel}
                    aria-orientation="vertical"
                    aria-valuemin={0}
                    aria-valuemax={ordered.length - 1}
                    aria-valuenow={activeIndex}
                    aria-valuetext={panelDetentDescription(activeDetent)}
                    onClick={onHandleClick}
                    onKeyDown={onHandleKeyDown}
                  >
                    <span
                      aria-hidden="true"
                      className="kozmos-map-sheet-grip"
                    />
                  </div>
                )}
                {hasPanelHeader && (
                  <div
                    ref={panelHeaderElement}
                    className={cn("flex-none pb-4", !drawsHandle && "pt-4")}
                    data-kozmos-panel-header=""
                    style={
                      {
                        paddingLeft: isSheet ? chrome.left : undefined,
                        paddingRight: isSheet ? chrome.right : undefined,
                        // The search field a header usually starts with keeps the
                        // handle's target clear (WCAG 2.5.8).
                        paddingTop: drawsHandle ? gripClearance : undefined,
                        // A vertical drag here is the sheet's; a sideways one stays
                        // with the header, for a row of chips that scrolls.
                        touchAction: isSheet ? "pan-x" : undefined,
                        // What the header holds sits on the panel's surface too
                        // (decision 43; the content's style says why).
                        "--kozmos-panel-part-fill": "transparent",
                      } as React.CSSProperties
                    }
                  >
                    {/* Hosted, as the content is: a part with a hosted
                    presentation, a RouteSummary in the header, takes it here
                    too, as SwiftUI and Compose host either slot. */}
                    <MapShellPanelContext.Provider value={true}>
                      {panelHeader}
                    </MapShellPanelContext.Provider>
                  </div>
                )}
                <div
                  ref={panelContent}
                  // A scroller even while it hides its overflow below the largest
                  // detent: a finger cannot scroll it there, but POIResultList
                  // brings a selected result into it (row 70), and a box that
                  // hides its overflow is otherwise only clipping.
                  data-kozmos-scroller=""
                  // A sheet draws no lasting scrollbar, as a phone shows none at
                  // rest; beside the map the thin Kozmos one (decision 75).
                  data-kozmos-scrollbar={scrollbarFor(layout.presentation)}
                  className={cn(
                    "min-h-0 overscroll-contain",
                    // A fitted sheet measures intrinsic content. Growing its
                    // scroller to yesterday's measured height feeds that empty
                    // space back into the next measurement (notably when a grip
                    // appears and replaces the gripless top inset).
                    isSheet && activeDetent === "content"
                      ? "flex-initial"
                      : layout.presentation === "side"
                        ? "flex-auto"
                        : "flex-1",
                    // Without a grip or header the shell still supplies its top
                    // inset, in a fitted bottom sheet as well as a side panel.
                    !drawsHandle && !hasPanelHeader && "pt-4",
                  )}
                  // A finger scrolls the list natively at the largest detent;
                  // at the list's top only downward panning (into the list) is
                  // native, so a finger pulling the other way reaches the sheet
                  // as pointer events. Below the largest detent every touch is
                  // the sheet's.
                  style={
                    {
                      // The content keeps the device's safe areas inside the
                      // sheet's edge-to-edge surface; scrolling content runs under
                      // them to this padding.
                      // And 16 below the content's end, as above it (GAP-085): a
                      // short list ends 16 above the panel's edge. A part that
                      // fills the panel (the assistant) ends itself.
                      paddingBottom:
                        (isSheet ? chrome.bottom : 0) +
                        (panelFills ? 0 : PANEL_END_INSET),
                      paddingLeft: isSheet ? chrome.left : undefined,
                      paddingRight: isSheet ? chrome.right : undefined,
                      overflowY: scrollEnabled ? "auto" : "hidden",
                      touchAction: scrollEnabled
                        ? scrolled
                          ? "pan-y"
                          : "pan-down"
                        : "none",
                      // The shell supplies either the grip's row, the header's
                      // bottom gap, or gripless top padding. Hosted parts subtract
                      // this from their own padding instead of adding it twice.
                      // What the shell leaves below the content: a part that ends
                      // with padding of its own gives it back (owned CSS).
                      "--kozmos-panel-inset-bottom": panelFills
                        ? "0px"
                        : `${PANEL_END_INSET}px`,
                      "--kozmos-panel-inset-top":
                        drawsHandle && !hasPanelHeader
                          ? "calc(var(--primitives-layout-spacing-200) * 1px)"
                          : "1rem",
                      // And how far its first control must still sit below that,
                      // so the grip's target keeps its clear space.
                      "--kozmos-panel-clearance-top": hasPanelHeader
                        ? "0px"
                        : gripClearance,
                      // Decision 43: the panel's surface, solid or glass, is the
                      // one surface. A part that fills its own box standing alone
                      // (the category browser, the route preview) paints nothing
                      // on it, in a sheet or a side panel; on a solid panel
                      // nothing changes, its fill being the parts' colour. Said
                      // here and on the header, not on the aside: its opening tag
                      // is what axe reports for the landmark it is, and past 300
                      // characters axe cuts every attribute value to 20.
                      "--kozmos-panel-part-fill": "transparent",
                    } as React.CSSProperties
                  }
                  onScroll={onContentScroll}
                >
                  <MapShellPanelContext.Provider value={true}>
                    <MapShellPanelFillContext.Provider value={claimPanelFill}>
                      {panel}
                    </MapShellPanelFillContext.Provider>
                  </MapShellPanelContext.Provider>
                </div>
              </aside>
            )}
          </div>
        </DensityScope>
      </MapShellPresentationContext.Provider>
    );
  },
);
AdaptiveMapShell.displayName = "AdaptiveMapShell";
export { AdaptiveMapShell };
