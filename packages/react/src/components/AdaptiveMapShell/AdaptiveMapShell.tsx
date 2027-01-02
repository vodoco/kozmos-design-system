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
  MapInfoTriggerContext,
  MapShellScreenContext,
} from "./map-shell-presentation";
import type {
  AdaptiveMapLayoutSnapshot,
  MapCollisionInsets,
  MapLayoutRect,
  MapPanelPresentation,
  MapReadiness,
} from "@kozmos-ds/product-contracts";
import { cn } from "../../utils";
import type { SurfaceVariant } from "../../recipes/surface";
import {
  createPanelDrag,
  keepMapShellMeasures,
  leaveCoveredTurn,
  MAP_SHELL_ATTRIBUTION_CONTENT,
  MAP_SHELL_BOTTOM_ROW_CLASS,
  MAP_SHELL_CLASS,
  MAP_SHELL_CORNER_END,
  MAP_SHELL_CORNER_START,
  MAP_SHELL_GRIP_CLASS,
  MAP_SHELL_SAFE_AREA,
  MAP_SHELL_STATUS_CONTENT,
  MAP_SHELL_TOP_END_STACK_CLASS,
  MAP_SHELL_TOP_ROW_CLASS,
  type MapShellNodes,
  observeMapShell,
  observeMapShellKeyboard,
  reportMapShell,
  resolveMapShell,
  UNMEASURED_MAP_SHELL,
  waitForPanelToSettle,
} from "../../recipes/adaptive-map-shell";
import { panelDetentEquals, type PanelDetent } from "./panel-detents";
import { DensityScope } from "../../theme/DensityScope";
import { useScrollsMark } from "../../hooks/useScrollsMark";

// Moved to recipes/adaptive-map-shell.ts with the shell's measuring, layout
// and gestures, shared with @kozmos-ds/vue's shell: framework-free, so Vue
// builds it in. Re-exported by name, so the shell's card still owns them.
export {
  DEFAULT_PANEL_DETENTS,
  panelPeekAnchorProps,
} from "../../recipes/adaptive-map-shell";

export type {
  AdaptiveMapLayoutSnapshot,
  MapLayoutRect,
  MapPanelPresentation,
  MapScreen,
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
   * The map's logo and credits: centred on the full map at its bottom, or
   * just above the sheet. They never move for a control or a status, which
   * are drawn over them where they meet (decision 296). In the bottom-sheet
   * layout, a phone's, MapAttribution draws the Pointr logo alone (decision
   * 246): there the credits belong in the Information panel. With no brand
   * drawn, and beside a side panel, they show unless `showCredits` is off.
   */
  attribution?: React.ReactNode;
  /** Opt in to conservative bottom camera padding for the measured corner region. */
  bottomControlsPadCamera?: boolean;
  /**
   * The map's status, between the bottom corners and level with them
   * (GAP-123): a MapStatusPill saying "Calculating step-free route", or a
   * route notice (GAP-338). It is drawn over the credits, which never move
   * for it (decision 296), and moves off them while a keyboard's focus is in
   * them. It stays between the corners, as wide as the gap they leave, and
   * never over them (GAP-338, 1 Dec 2026): with no readable middle slot, or
   * no room above the sheet, it is not drawn and still announces. It never
   * pads the camera, and a tall panel or controls column it does not reach
   * keeps its height.
   */
  status?: React.ReactNode;
  /**
   * Logical top corners under the top bar, clear of the panel: the map's
   * information at the end, with Exit building above it on a wide map
   * (SDK-UI-006). A phone's map shows no Exit building (decision 298). They
   * share a row, or the start sits above the end; a `controls` column starts
   * below them. They pad the camera only with `controlsPadCamera`.
   */
  controlsTopStart?: React.ReactNode;
  controlsTopEnd?: React.ReactNode;
  /** Accessible name shared by both top corners, distinct from the other two. */
  topControlsLabel?: string;
  /**
   * Across the top of the map, for guidance (`ManoeuvreCard`) or the app banner
   * (`ClientAppBanner`). A desktop draws no ManoeuvreCard: give its panel the
   * route's steps (decision 351). Not for a search or a chosen category: those are the
   * first thing in the panel, `panelHeader`, in a side panel (decision 297) and
   * in a phone's sheet (decision 298).
   */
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
  /**
   * The side a side panel stands at: the start, where Pointr's web SDK opens
   * its search, results and place details — the left in English, the right in
   * a right-to-left page — or the end. Of the sheets it moves the one on a
   * phone on its side alone.
   */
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
   * a row of buttons and nothing to scroll. On a phone on its side and on a
   * tablet such a sheet goes down to collapsed by its grip too. A part that fills its panel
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
      panelPlacement = "start",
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
    const mapRegion = React.useRef<HTMLElement>(null);
    const [popupBoundary, setPopupBoundary] =
      React.useState<HTMLDivElement | null>(null);
    const topControls = React.useRef<HTMLDivElement>(null);
    const statusContent = React.useRef<HTMLDivElement>(null);
    const panelContent = React.useRef<HTMLDivElement>(null);
    const panelHeaderElement = React.useRef<HTMLDivElement>(null);
    const handleElement = React.useRef<HTMLDivElement>(null);
    const panelElement = React.useRef<HTMLElement>(null);
    const hasTopBar = Boolean(topBar);
    const hasControls = Boolean(controls);
    const hasBottomStart = fills(controlsBottomStart);
    const hasBottomEnd = fills(controlsBottomEnd);
    const hasTopStart = fills(controlsTopStart);
    const informationTrigger = React.useContext(MapInfoTriggerContext);
    const hasTopEnd = fills(controlsTopEnd) || informationTrigger !== null;
    const hasStatus = fills(status);
    const hasAttribution = fills(attribution);
    const hasPanel = Boolean(panel);
    const hasPanelHeader = panelHeader !== undefined && panelHeader !== null;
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
    const [measured, setMeasured] = React.useState(UNMEASURED_MAP_SHELL);
    // What the on-screen keyboard covers of the shell (GAP-084).
    const [keyboardInset, setKeyboardInset] = React.useState(0);
    React.useEffect(
      () =>
        observeMapShellKeyboard(
          () => root.current,
          followsKeyboard,
          setKeyboardInset,
        ),
      [followsKeyboard],
    );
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
    const [drag] = React.useState(createPanelDrag);
    React.useImperativeHandle(ref, () => root.current!, []);

    const reread = React.useRef(() => {});
    useLayoutEffect(() => {
      const observing = observeMapShell(
        () =>
          [
            root,
            safeArea,
            panelElement,
            handleElement,
            panelContent,
            panelHeaderElement,
            bar,
            buttons,
            bottomControls,
            bottomStart,
            bottomEnd,
            topControls,
            statusContent,
            attributionContent,
          ].map((node) => node.current) as unknown as MapShellNodes,
        panelFillRoots.current,
        (next) =>
          setMeasured((previous) => keepMapShellMeasures(previous, next)),
      );
      reread.current = observing.reread;
      return observing.stop;
    }, [
      hasTopBar,
      hasControls,
      hasBottomStart,
      hasBottomEnd,
      hasTopStart,
      hasTopEnd,
      hasStatus,
      hasAttribution,
      hasPanel,
      hasPanelHeader,
    ]);

    const attributionWasCompact = React.useRef(false);
    const shell = resolveMapShell({
      measured,
      keyboardInset,
      detent: panelDetent ?? uncontrolledDetent,
      dragHeight,
      settling,
      panelFills: panelFillClaims > 0,
      attributionCompact: attributionWasCompact.current,
      topBar: hasTopBar,
      controls: hasControls,
      controlsBottomStart: hasBottomStart,
      controlsBottomEnd: hasBottomEnd,
      controlsTopStart: hasTopStart,
      controlsTopEnd: hasTopEnd,
      status: hasStatus,
      attribution: hasAttribution,
      panel: hasPanel,
      panelHeader: hasPanelHeader,
      panelPlacement,
      panelPresentation,
      panelDetents,
      panelFraction,
      panelSizing,
      panelSurface,
      collisionInsets,
      safeAreaInsets,
      deviceSafeAreaInsets,
      controlsPadCamera,
      bottomControlsPadCamera,
      usableRegions,
    });
    attributionWasCompact.current = shell.attributionCompact;
    const setDetent = (detent: PanelDetent | undefined) => {
      if (!detent) return;
      if (panelDetent === undefined) setUncontrolledDetent(detent);
      if (!panelDetentEquals(detent, shell.activeDetent))
        onPanelDetentChange?.(detent);
    };
    const { snapshot } = shell;
    const callbacks = React.useRef({ onLayoutChange, onCollisionInsetsChange });
    useLayoutEffect(() => {
      callbacks.current = { onLayoutChange, onCollisionInsetsChange };
    });
    const previousInsets = React.useRef("");
    React.useEffect(() => {
      previousInsets.current = reportMapShell(
        snapshot,
        previousInsets.current,
        callbacks.current.onLayoutChange,
        callbacks.current.onCollisionInsetsChange,
      );
    }, [snapshot]);

    const popupRegion = (boundary: HTMLElement | null) => ({
      boundary,
      available: shell.popupsFit,
      focusFallback: () => mapRegion.current?.focus({ preventScroll: true }),
    });
    // Beside a panel on this side, a popup uses the clear map below the panel.
    const cornerPopupRegion = (placement: "start" | "end") =>
      popupRegion(
        shell.popupsBelow === placement ? belowPanelBoundary : popupBoundary,
      );
    // The handle is drawn, and the content's padding known, only once the
    // shell knows it is a sheet and what fills it, a render after its first
    // measurement, so both are measured then, before the paint, rather than
    // whenever something else happens to resize.
    useLayoutEffect(() => {
      if (measured.ready) reread.current();
    }, [shell.contentFrame]);
    useLayoutEffect(() => {
      if (shell.turnCovered)
        leaveCoveredTurn(bar.current, handleElement.current);
    }, [shell.turnCovered]);
    // A newly requested detent — from a drag, the handle, the keyboard or
    // the host — marks the sheet settling in the same render as its new
    // height, so the transition is in place when the height changes. The
    // request, not the detent it resolves to: the default resolves again once
    // the shell is measured, and that first placement must not ease.
    const detentKey = JSON.stringify(panelDetent ?? uncontrolledDetent ?? null);
    if (shownDetent !== detentKey) {
      setShownDetent(detentKey);
      if (shownDetent !== null && shell.isSheet && panelElement.current)
        setSettling(true);
    }
    React.useEffect(() => {
      if (settling)
        return waitForPanelToSettle(
          () => panelElement.current,
          () => setSettling(false),
        );
    }, [settling]);
    // By hand: React's own onTouchMove is passive, and holds nothing back.
    React.useEffect(() => {
      const sheet = shell.isSheet && panelElement.current;
      if (!sheet) return;
      sheet.addEventListener("touchmove", drag.hold, { passive: false });
      return () => sheet.removeEventListener("touchmove", drag.hold);
    }, [hasPanel, shell.isSheet, drag]);
    const onSheetPointerUp = (event: React.PointerEvent<HTMLElement>) => {
      const height = drag.up(event);
      if (height === undefined) return;
      // The release eases to the detent, even back to the one it left.
      setSettling(true);
      setDragHeight(null);
      setDetent(shell.nearest(height));
    };

    const showsMapStatus = mapStatus !== "ready" && Boolean(mapStatusContent);
    const mapStatusBox = <div {...shell.mapStatus}>{mapStatusContent}</div>;
    return (
      <MapShellPresentationContext.Provider value={shell.presentation}>
        {/* The SDK's touch geometry under any density (decision 89). */}
        <DensityScope density="touch" asChild>
          <div
            ref={root}
            className={cn(MAP_SHELL_CLASS, className)}
            data-map-status={mapStatus}
            {...shell.root}
            style={{ ...shell.root.style, ...style } as React.CSSProperties}
            {...props}
          >
            <div ref={safeArea} {...MAP_SHELL_SAFE_AREA} />
            <section ref={mapRegion} aria-label={mapLabel} {...shell.map}>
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
            {topBar && (
              <div ref={barBox} {...shell.topBar}>
                {topBar}
              </div>
            )}
            {(hasTopStart || hasTopEnd) && (
              <div
                ref={topControls}
                aria-label={topControlsLabel}
                {...shell.topControls}
              >
                <div className={MAP_SHELL_TOP_ROW_CLASS}>
                  {hasTopStart && (
                    <div style={MAP_SHELL_CORNER_START}>{controlsTopStart}</div>
                  )}
                  {hasTopEnd && (
                    <div
                      className={
                        informationTrigger
                          ? MAP_SHELL_TOP_END_STACK_CLASS
                          : undefined
                      }
                      style={MAP_SHELL_CORNER_END}
                    >
                      {controlsTopEnd}
                      {informationTrigger}
                    </div>
                  )}
                </div>
              </div>
            )}
            {controls && (
              <div
                ref={buttonsBox}
                aria-label={controlsLabel}
                {...shell.controls}
              >
                {controls}
              </div>
            )}
            {(hasBottomStart || hasBottomEnd) && (
              <MapPopupRegionContext.Provider
                value={popupRegion(popupBoundary)}
              >
                <div ref={setPopupBoundary} {...shell.popups} />
                {shell.belowPanel && (
                  <div ref={setBelowPanelBoundary} {...shell.belowPanel} />
                )}
                <div
                  ref={bottomControls}
                  aria-label={bottomControlsLabel}
                  {...shell.bottomControls}
                >
                  <div className={MAP_SHELL_BOTTOM_ROW_CLASS}>
                    {hasBottomStart && (
                      <div ref={bottomStart} style={MAP_SHELL_CORNER_START}>
                        <MapPopupRegionContext.Provider
                          value={cornerPopupRegion("start")}
                        >
                          {controlsBottomStart}
                        </MapPopupRegionContext.Provider>
                      </div>
                    )}
                    {hasBottomEnd && (
                      <div ref={bottomEnd} style={MAP_SHELL_CORNER_END}>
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
              <div {...shell.attribution}>
                <div
                  ref={attributionContent}
                  style={MAP_SHELL_ATTRIBUTION_CONTENT}
                >
                  <MapShellAttributionCompactContext.Provider
                    value={shell.attributionCompact}
                  >
                    <MapShellScreenContext.Provider value={shell.screen}>
                      {attribution}
                    </MapShellScreenContext.Provider>
                  </MapShellAttributionCompactContext.Provider>
                </div>
              </div>
            )}
            {hasStatus && (
              <div {...shell.status}>
                <div ref={statusContent} style={MAP_SHELL_STATUS_CONTENT}>
                  {status}
                </div>
              </div>
            )}
            {panel && (
              <aside
                ref={panelElement}
                aria-label={panelLabel}
                {...shell.panel}
                {...(shell.isSheet && {
                  onPointerDown: (event) =>
                    drag.down(event, shell.settledHeight),
                  onPointerMove: (event) => {
                    const height = drag.move(event, shell.atLargestDetent);
                    if (height !== undefined) setDragHeight(height);
                  },
                  onPointerUp: onSheetPointerUp,
                  onPointerCancel: onSheetPointerUp,
                  onClickCapture: drag.click,
                })}
              >
                {shell.handle && (
                  <div
                    ref={handleElement}
                    aria-label={panelHandleLabel}
                    {...shell.handle}
                    onClick={() => setDetent(shell.step())}
                    onKeyDown={(event) => {
                      const next = shell.step(event.key);
                      if (next) event.preventDefault();
                      setDetent(next);
                    }}
                  >
                    <span aria-hidden="true" className={MAP_SHELL_GRIP_CLASS} />
                  </div>
                )}
                {hasPanelHeader && (
                  <div ref={panelHeaderElement} {...shell.panelHeader}>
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
                  {...shell.panelContent}
                  aria-label={shell.panelContent.role && panelLabel}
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
