import React from "react";
import { MapPopupRegionContext } from "../AdaptiveMapShell/map-popup-region";
import type { FloorPresentation } from "@kozmos-ds/product-contracts";
import { ChevronDown, ChevronUp } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import {
  MapShellPresentationContext,
  scrollbarFor,
} from "../AdaptiveMapShell/map-shell-presentation";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { MapControlButton } from "../MapControlButton";
import { Popover, PopoverContent, PopoverTrigger } from "../Popover";
import { useKozmosAnalytics } from "../../utils/analytics";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../Tooltip";
import { ThemeProviderContext } from "../../theme/theme-context";
import { WithoutGenericClick } from "../../utils/generic-click";
import { DensityScope } from "../../theme/DensityScope";
import { USER_LEVEL_DOT_CLASS } from "./user-level-dot";
import { useScrollsMark } from "../../hooks/useScrollsMark";

export type FloorSelectorOption = FloorPresentation | string;

/**
 * How the levels are laid out; see `FloorSelectorProps.variant`. Named, as
 * `RatingVariant` is, so the variant-parity check reads it: a union written
 * on the prop itself runs over one line and the check reads only one.
 */
export type FloorSelectorVariant =
  | "vertical-list"
  | "horizontal-list"
  | "compact-stepper"
  | "collapsible";

export interface FloorSelectorProps extends React.HTMLAttributes<HTMLDivElement> {
  floors: readonly FloorSelectorOption[];
  selectedFloor: string;
  onFloorSelect: (floor: string) => void;
  label?: string;
  /**
   * What the compact stepper's two buttons are called, for a visitor who
   * cannot see them: "Floor up" and "Floor down" unless the product passes
   * its own words, as on iOS and Android. The up chevron steps to the previous
   * level in `floors` and the down chevron to the next, so list the levels top
   * first and up goes up. Hard-coded English until row 67, so a German or
   * Japanese device heard English whatever else the product had translated.
   * Only the stepper draws them; the two list variants name each floor by its
   * own label.
   */
  previousFloorLabel?: string;
  /** The down chevron's name, "Floor down" unless the product passes its own. */
  nextFloorLabel?: string;
  /**
   * Opt in to per-floor result badges and their accessible descriptions.
   * Defaults to false, even when floors carry resultCount. Only positive
   * counts appear in lists; the collapsed tile and stepper never show them.
   */
  showResultCounts?: boolean;
  /**
   * How a level's result count is said, for a visitor who cannot see the
   * marker. Joined to the floor's own label: "Level 2, 3 results".
   *
   * A function because a count needs a plural rule, and the design system has
   * no locale to pick one with — the product does. The default is English,
   * singular for one, as on iOS and Android.
   */
  resultCountLabel?: (count: number) => string;
  /**
   * The level the visitor is on, by the same id as `selectedFloor`. The
   * collapsible switcher marks it with a dot, as the SDK's level switcher
   * does (decision 38): on the closed tile while the tile shows that level,
   * and on that level in the open column whichever level is shown. Left out,
   * nothing is marked. The product knows where the visitor is; the switcher
   * neither works it out nor chooses a level by it. Only the collapsible
   * draws it; the same parameter on iOS and Android.
   */
  userFloor?: string;
  /**
   * How the dot is said, for a visitor who cannot see it, joined to the
   * level's own label: "Level 1, your level". English until the product
   * passes its own words.
   */
  userFloorLabel?: string;
  /**
   * How the levels are laid out.
   *
   * `vertical-list` and `horizontal-list` show every level; `compact-stepper`
   * shows the current one between a Floor up and a Floor down button.
   *
   * `collapsible` is the SDK's level switcher, for a control parked in a
   * corner of a map (row 79): at rest one map-control tile showing the
   * current level's short label; activated, it grows into a column of every
   * level, top floor first, the current one outlined in the theme's primary.
   * A choice, Escape or a tap outside closes the column, and focus goes back
   * to the tile, which names the level now shown. The same variant,
   * `.collapsible` and `Collapsible`, on iOS and Android.
   */
  variant?: FloorSelectorVariant;
}

function normalizeFloor(floor: FloorSelectorOption): FloorPresentation {
  if (typeof floor === "string") {
    return { id: floor, label: floor, shortLabel: floor };
  }
  return floor;
}

/**
 * The count a level's button marks, or undefined for none: only a count above
 * zero. Absent is unknown, which is not the same as none; a real zero reads as
 * the level itself; and a negative count is no count at all. iOS and Android
 * read it the same way.
 */
function markedResultCount(floor: FloorPresentation): number | undefined {
  const count = floor.resultCount;
  return count !== undefined && count > 0 ? count : undefined;
}

/**
 * What a level's button is called: its label, then what its marks say — the
 * visitor's level, where the switcher marks it, and the count of results.
 */
function spokenLabel(
  floor: FloorPresentation,
  resultCountLabel: (count: number) => string,
  userLevel?: string,
): string {
  const count = markedResultCount(floor);
  return [
    floor.label,
    userLevel,
    count !== undefined ? resultCountLabel(count) : undefined,
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * The count, drawn once and said once: hidden from assistive technology
 * because the button's own label already carries it, and hearing "3" after
 * "Level 2, 3 results" is noise. Logical inset so it mirrors in Arabic. The
 * lists mark it at the top; the collapsible's column at the bottom, because
 * the top of a level there is where the visitor's dot goes, and the two must
 * never cover each other.
 */
function ResultMarker({
  count,
  corner = "top",
  onFill = false,
}: {
  count: number;
  corner?: "top" | "bottom";
  /** The tile under it is the theme fill: the selected level of a list. */
  onFill?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      // Inside the button, not hanging off it. The horizontal list scrolls
      // on one axis, and CSS will not let the other stay visible beside it —
      // `overflow-x: auto` computes `overflow-y` to `auto` too, so a badge two
      // pixels proud of the button would be clipped there, or would raise a
      // scrollbar. A prominent fill: the theme fill, with the theme
      // foreground on it, the same in both themes (decision 59). On the
      // selected tile, itself the theme fill, the badge inverts, the theme
      // foreground with the fill's number (Olcay, 2026-10-07), or it would
      // have no edge.
      className={cn(
        "absolute end-0.5 min-w-4 rounded-pill px-1 text-[10px] font-semibold leading-4",
        onFill
          ? "bg-theme-fill-foreground text-theme-fill"
          : "bg-theme-fill text-theme-fill-foreground",
        corner === "top" ? "top-0.5" : "bottom-0.5",
      )}
      data-floor-selector-result-count=""
    >
      {count}
    </span>
  );
}

/**
 * The visitor's level (decision 38): a dot in the theme's primary with a halo
 * of the surface, at the top trailing corner, as the SDK's level switcher
 * marks it. Hidden from assistive technology: the level's name says it.
 */
function UserLevelDot() {
  return (
    <span
      aria-hidden="true"
      className={USER_LEVEL_DOT_CLASS}
      data-floor-selector-user-level=""
    />
  );
}

/**
 * How far the column's levels sit inside its edge: its padding, the 4px
 * spacing step, and no border — the map-control surface has none (decision
 * 40). The column is placed so that its bottom level lies exactly over the
 * tile — the tile grows into the column — and its corner is the tile's grown
 * by this inset, so the two stay concentric. Its surface is the owned
 * `.kozmos-floor-selector-list` rule.
 */
const COLUMN_INSET = 4;

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

interface CollapsibleFloorSelectorProps extends React.HTMLAttributes<HTMLDivElement> {
  options: FloorPresentation[];
  selectedFloor: string;
  selectedOption: FloorPresentation | undefined;
  userFloor: string | undefined;
  userFloorLabel: string;
  label: string;
  resultCountLabel: (count: number) => string;
  onChoose: (floor: string) => void;
}

/**
 * The `collapsible` variant (row 79, GAP-080): the SDK's level switcher, as
 * Olcay's board draws it (decision 38).
 *
 * At rest it is one tile, drawn by `MapControlButton` so it is the map's own
 * control, not a lookalike, showing the current level's short label.
 * Activated, it grows into a column of every level in a `Popover`: a portal,
 * so a `MapOverlay`'s scroll box cannot clip a column that grows upwards out
 * of it, and Radix's own Escape, outside press and focus return. The column
 * lies over the tile, its bottom level where the tile was, and turns
 * downwards from the tile's top where there is no room above.
 */
const CollapsibleFloorSelector = React.forwardRef<
  HTMLDivElement,
  CollapsibleFloorSelectorProps
>(
  (
    {
      className,
      options,
      selectedFloor,
      selectedOption,
      userFloor,
      userFloorLabel,
      label,
      resultCountLabel,
      onChoose,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const [open, setOpen] = React.useState(false);
    const presentation = React.useContext(MapShellPresentationContext);
    const popupRegion = React.useContext(MapPopupRegionContext);
    const canExpand = (popupRegion?.available ?? true) && options.length > 0;
    const [hintOpen, setHintOpen] = React.useState(false);
    // The full name is a visual hint for a short label, and every button
    // already says that name, so the hint is not wired as a description, which
    // would read it twice. Nor does it open for focus this selector moves
    // itself, to the current level as the column opens or back to the tile as
    // it closes: that is not a visitor arriving at a level.
    const movingFocus = React.useRef(false);
    const moveFocus = (
      element: HTMLElement | null | undefined,
      options?: FocusOptions,
    ) => {
      movingFocus.current = true;
      try {
        element?.focus(options);
      } finally {
        movingFocus.current = false;
      }
    };
    const hintTrigger = {
      "aria-describedby": undefined,
      onFocus: (event: React.FocusEvent<HTMLElement>) => {
        if (movingFocus.current) event.preventDefault();
      },
    };
    // With no level to show, or no room to show them, the column closes in
    // the render that says so, not a commit later, and stays closed when it
    // can open again. State set while rendering: React renders again first.
    const [couldExpand, setCouldExpand] = React.useState(canExpand);
    if (couldExpand !== canExpand) {
      setCouldExpand(canExpand);
      if (!canExpand) {
        setOpen(false);
        setHintOpen(false);
      }
    }
    const theme = React.useContext(ThemeProviderContext);
    const tooltipSide = (props.dir ?? theme?.dir) === "rtl" ? "right" : "left";
    // The map control's own size, read off the tile as the column opens: the
    // column's levels take it and the column is placed by it, so its bottom
    // level lies exactly over the tile whatever size the shared map-control
    // surface — or text zoom — gives it. iOS and Android read it the same way.
    const [tileSize, setTileSize] = React.useState({ width: 44, height: 44 });
    const tileRef = React.useRef<HTMLButtonElement>(null);
    const currentRef = React.useRef<HTMLButtonElement>(null);
    const [content, setContent] = React.useState<HTMLDivElement | null>(null);
    const [popup, setPopup] = React.useState<HTMLDivElement | null>(null);
    // Whether the open column's list overflows, and so scrolls: it draws
    // `data-scrollable` and the scrollbar. Held with the list element it was
    // measured on, so that it belongs to one opening: a column that opens
    // again draws a new list, which starts out not scrollable, and a column
    // that closes keeps it through its exit animation, where the list is
    // still drawn (GAP-233).
    const [measured, setMeasured] = React.useState<{
      list: HTMLDivElement | null;
      scrollable: boolean;
    }>({ list: null, scrollable: false });
    const scrollable =
      content !== null && measured.list === content && measured.scrollable;
    // How many times Radix has placed the column. Until it is placed the
    // column has no available height, so nothing overflows; the commit that
    // places it gives it one, and its layout effect calls `onPlaced`. What
    // matters is that the measure below runs again then: that commit is
    // floating-ui's `flushSync`, so the state the measure sets is drawn
    // before the placed column is painted, and no painted frame of an
    // opening shows a list spilling out of its column, or the scroll
    // affordance of another opening (GAP-233). The measure is a layout
    // effect only as belt and braces, for a placement that is not
    // synchronous; as a plain effect it passes the same tests today.
    const [placements, setPlacements] = React.useState(0);
    // Popover's types leave out `onPlaced`, but its content passes it on to
    // Radix's Popper, which calls it.
    const placedProps = {
      onPlaced: () => setPlacements((count) => count + 1),
    } as object;
    // Where focus goes as the column opens: the current level, where a
    // visitor who opened the column to look around already is, rather than
    // the top floor. With no current level, the first that can be chosen, as
    // Radix would.
    const openingFocusTarget = () => {
      const current = currentRef.current;
      return current && !current.disabled
        ? current
        : content?.querySelector<HTMLButtonElement>("button:not(:disabled)");
    };
    // Where focus goes back to as the column closes with it inside: the
    // tile, or, with no room for the column any more, wherever the map's
    // region says.
    const returnFocus = () => {
      if (canExpand) moveFocus(tileRef.current);
      else popupRegion?.focusFallback();
    };
    // A closing column is going away: inert, so assistive technology neither
    // reads nor acts on it and the keyboard cannot reach it, through its exit
    // animation. Set in a layout effect, before the closing frame is painted.
    // Inert would blur a level that has focus and leave it on the page for
    // the exit, so focus inside goes back first, where `onCloseAutoFocus`
    // would put it once the column is gone. Opened again before it is gone,
    // the column is no longer inert, and focus outside it goes where an
    // opening puts it (GAP-233).
    useIsomorphicLayoutEffect(() => {
      if (!popup) return;
      const active = popup.ownerDocument.activeElement;
      const focusInside = active !== null && popup.contains(active);
      if (!open) {
        if (popup.hasAttribute("inert")) return;
        if (focusInside) returnFocus();
        popup.setAttribute("inert", "");
      } else if (popup.hasAttribute("inert")) {
        popup.removeAttribute("inert");
        if (!focusInside) {
          const target = openingFocusTarget();
          if (target) moveFocus(target, { preventScroll: true });
        }
      }
      // Only as the column opens or closes; the helpers read refs and the
      // render's own values.
    }, [open, popup]);
    useIsomorphicLayoutEffect(() => {
      if (!open || typeof ResizeObserver === "undefined") return;
      if (!content) return;
      const revealCurrent = () => {
        const current = currentRef.current;
        const overflows = content.scrollHeight > content.clientHeight;
        setMeasured((previous) =>
          previous.list === content && previous.scrollable === overflows
            ? previous
            : { list: content, scrollable: overflows },
        );
        if (!current || content.clientHeight <= 0 || !overflows) return;
        // Positioning supplies the scroll viewport after autofocus. Scroll
        // this list only; never move the embedding page to reveal the floor.
        const item = current.getBoundingClientRect();
        const viewport = content.getBoundingClientRect();
        if (item.top < viewport.top || item.bottom > viewport.bottom) {
          content.scrollTop +=
            item.top -
            viewport.top -
            (content.clientHeight - current.offsetHeight) / 2;
        }
      };
      const observer = new ResizeObserver(revealCurrent);
      observer.observe(content);
      revealCurrent();
      return () => observer.disconnect();
    }, [open, content, placements, scrollable, selectedFloor, options.length]);

    const setOpenState = (next: boolean) => {
      if (next && !canExpand) return;
      if (next && !open) {
        trackEvent("FloorSelector", "floor_selector_expanded", {
          floor: selectedOption?.id ?? selectedFloor,
        });
        const tile = tileRef.current;
        setTileSize({
          width: tile?.offsetWidth || 44,
          height: tile?.offsetHeight || 44,
        });
        // The column covers the tile, so a hover hint opened before it can
        // never see the pointer leave, and would reappear when it closes.
        setHintOpen(false);
      }
      setOpen(next);
    };

    // The closed tile marks the visitor's level only while it shows it.
    const tileIsUserLevel =
      userFloor !== undefined && selectedFloor === userFloor;
    const tileLabel = selectedOption?.label ?? selectedFloor;
    // Availability cues only. The entire tile remains one disclosure button.
    // Unknown selections cannot promise a direction; the host owns selection.
    const selectedIndex = options.findIndex(
      (floor) => floor.id === selectedFloor,
    );
    const above =
      selectedIndex >= 0 &&
      options.slice(0, selectedIndex).some((floor) => !floor.disabled);
    const below =
      selectedIndex >= 0 &&
      options.slice(selectedIndex + 1).some((floor) => !floor.disabled);

    return (
      <TooltipProvider>
        {/* The SDK's touch geometry under any density (decision 89). */}
        <DensityScope density="touch" asChild>
          <div
            ref={ref}
            aria-label={label}
            className={cn("w-fit", className)}
            role="group"
            {...props}
          >
            <Popover open={open} onOpenChange={setOpenState}>
              <Tooltip
                open={canExpand && !open && hintOpen}
                onOpenChange={setHintOpen}
              >
                <TooltipTrigger asChild {...hintTrigger}>
                  <PopoverTrigger asChild>
                    {/* The map's own control, surface and states and all: nothing
                here restyles it, so the tile follows the shared map-control
                surface wherever it goes. `relative` only places the dot.
                Named by the level it shows, as iOS's is: the group says what
                the control is, the tile which level is on. It marks no
                result count — it is the level already in view. */}
                    <MapControlButton
                      ref={tileRef}
                      disabled={!options.length}
                      className="relative"
                      icon={
                        <>
                          <span className="kozmos-reset kozmos-floor-selector-mark">
                            <span className="kozmos-reset kozmos-floor-selector-direction">
                              {above && (
                                <ChevronUp
                                  aria-hidden="true"
                                  data-floor-direction="up"
                                />
                              )}
                            </span>
                            <span className="kozmos-reset kozmos-floor-selector-short-label">
                              {selectedOption?.shortLabel ?? selectedFloor}
                            </span>
                            <span className="kozmos-reset kozmos-floor-selector-direction">
                              {below && (
                                <ChevronDown
                                  aria-hidden="true"
                                  data-floor-direction="down"
                                />
                              )}
                            </span>
                          </span>
                          {tileIsUserLevel ? <UserLevelDot /> : null}
                        </>
                      }
                      label={
                        tileIsUserLevel
                          ? `${tileLabel}, ${userFloorLabel}`
                          : tileLabel
                      }
                    />
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent
                  aria-hidden
                  side={tooltipSide}
                  portalContainer={tileRef.current?.parentElement}
                >
                  {tileLabel}
                </TooltipContent>
              </Tooltip>
              <PopoverContent
                collisionBoundary={popupRegion?.boundary ?? undefined}
                // Same-side panels can put the usable map region beside the
                // trigger. Do not tether the column back over that panel.
                sticky={popupRegion ? "always" : "partial"}
                collisionPadding={0}
                updatePositionStrategy="always"
                ref={setPopup}
                {...placedProps}
                data-scrollable={scrollable ? "true" : undefined}
                // A closing column plays its exit animation where it was, but
                // a level in it can no longer be chosen: it takes no pointer
                // (GAP-233). A tap there lands on the column's positioning
                // box, which does nothing, rather than falling through to the
                // tile under it and opening the column again.
                style={open ? undefined : { pointerEvents: "none" }}
                align="end"
                alignOffset={-COLUMN_INSET}
                aria-label={label}
                className="kozmos-floor-selector-list"
                side="top"
                sideOffset={-(tileSize.height + COLUMN_INSET)}
                onCloseAutoFocus={(event) => {
                  // Back to the tile after a choice, Escape, or a tap on the map
                  // that took focus nowhere. Not after a tap that put it on
                  // another control: the search field a visitor tapped is where
                  // they are typing next, and taking focus back would close their
                  // keyboard. Radix itself returns it only when nothing was
                  // pressed outside.
                  event.preventDefault();
                  const active = tileRef.current?.ownerDocument.activeElement;
                  if (!active || active === active.ownerDocument.body)
                    returnFocus();
                }}
                onOpenAutoFocus={(event) => {
                  // Moved here rather than by Radix, so that it opens no hint.
                  const target = openingFocusTarget();
                  if (target) {
                    event.preventDefault();
                    moveFocus(target, { preventScroll: true });
                  }
                }}
              >
                <div
                  ref={setContent}
                  className="kozmos-floor-selector-scroll"
                  // No lasting scrollbar on a phone, the thin one beside the
                  // map (decision 75, GAP-138/139). Only while it scrolls: the
                  // mark clips, and a list that fits paints its hints outside.
                  data-kozmos-scrollbar={
                    scrollable ? scrollbarFor(presentation) : undefined
                  }
                >
                  <WithoutGenericClick>
                    {options.map((floor) => {
                      const isCurrent = floor.id === selectedFloor;
                      const isUserLevel =
                        userFloor !== undefined && floor.id === userFloor;
                      const count = markedResultCount(floor);
                      return (
                        <Tooltip key={floor.id}>
                          <TooltipTrigger
                            asChild
                            disabled={floor.disabled}
                            {...hintTrigger}
                          >
                            <Button
                              ref={isCurrent ? currentRef : undefined}
                              aria-label={spokenLabel(
                                floor,
                                resultCountLabel,
                                isUserLevel ? userFloorLabel : undefined,
                              )}
                              aria-pressed={isCurrent}
                              // The board's states: the current level outlined in the
                              // theme's primary; on hover a light primary outline, and
                              // pressed a full one; a closed level on the muted surface.
                              className={cn(
                                "relative border border-transparent p-0 text-sm font-semibold text-foreground hover:bg-transparent active:border-primary active:text-primary disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100",
                                isCurrent
                                  ? "border-primary text-primary"
                                  : "hover:border-primary/40 hover:text-primary",
                              )}
                              disabled={floor.disabled}
                              onClick={() => {
                                // Closing, the column chooses nothing: not
                                // by a tap that lands as it starts to close,
                                // nor by Enter or Space on the level that
                                // keeps focus until it is gone (GAP-233).
                                if (!open) return;
                                onChoose(floor.id);
                                setOpen(false);
                              }}
                              size="icon"
                              style={{
                                height: tileSize.height,
                                flexShrink: 0,
                                minWidth: tileSize.width,
                              }}
                              type="button"
                              variant="ghost"
                            >
                              {floor.shortLabel}
                              {isUserLevel ? <UserLevelDot /> : null}
                              {count !== undefined ? (
                                <ResultMarker corner="bottom" count={count} />
                              ) : null}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent
                            aria-hidden
                            side={tooltipSide}
                            portalContainer={popup}
                            onEscapeKeyDown={() => setOpen(false)}
                          >
                            {floor.label}
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </WithoutGenericClick>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </DensityScope>
      </TooltipProvider>
    );
  },
);
CollapsibleFloorSelector.displayName = "CollapsibleFloorSelector";

const FloorSelector = React.forwardRef<HTMLDivElement, FloorSelectorProps>(
  (
    {
      className,
      floors,
      selectedFloor,
      onFloorSelect,
      label = "Floor selector",
      previousFloorLabel = "Floor up",
      nextFloorLabel = "Floor down",
      showResultCounts = false,
      resultCountLabel = (count) =>
        count === 1 ? "1 result" : `${count} results`,
      userFloor,
      userFloorLabel = "your level",
      variant = "vertical-list",
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();

    const handleFloorSelect = (floor: string) => {
      trackEvent("FloorSelector", "floor_selected", { floor });
      onFloorSelect(floor);
    };

    // Derive display data without mutating the host's search results. Both
    // the visual marker and spoken label read the same opt-in presentation.
    const options = floors.map((floor) => {
      const option = normalizeFloor(floor);
      return showResultCounts ? option : { ...option, resultCount: undefined };
    });
    const selectedIndex = options.findIndex(
      (floor) => floor.id === selectedFloor,
    );
    const selectedOption = options[selectedIndex];
    const previousOption =
      selectedIndex > 0
        ? [...options.slice(0, selectedIndex)]
            .reverse()
            .find((floor) => !floor.disabled)
        : undefined;
    const nextOption =
      selectedIndex >= 0
        ? options.slice(selectedIndex + 1).find((floor) => !floor.disabled)
        : undefined;

    if (variant === "collapsible") {
      return (
        <CollapsibleFloorSelector
          ref={ref}
          className={className}
          label={label}
          onChoose={handleFloorSelect}
          options={options}
          resultCountLabel={resultCountLabel}
          selectedFloor={selectedFloor}
          selectedOption={selectedOption}
          userFloor={userFloor}
          userFloorLabel={userFloorLabel}
          {...props}
        />
      );
    }

    if (variant === "compact-stepper") {
      return (
        // The SDK's touch geometry under any density (decision 89).
        <DensityScope density="touch" asChild>
          <div
            ref={ref}
            aria-label={
              selectedOption ? `${label}: ${selectedOption.label}` : label
            }
            // Opaque, as SwiftUI and Compose draw it and as the floor
            // column's map-control surface is (decision 40): it was white at
            // 90% with a 4px blur, glass outside the glass role (GAP-301).
            className={cn(
              "flex min-h-11 w-fit items-center overflow-hidden rounded-container border border-border bg-background shadow-floating",
              className,
            )}
            role="group"
            {...props}
          >
            <span
              aria-live="polite"
              className="min-w-14 px-3 text-center text-sm font-semibold text-foreground"
            >
              {selectedOption?.shortLabel ?? selectedFloor}
            </span>
            <span className="flex border-s border-border/70">
              <WithoutGenericClick>
                <IconButton
                  aria-label={previousFloorLabel}
                  className="h-11 w-11 rounded-none border-e border-border/70 bg-transparent p-0 shadow-none"
                  disabled={!previousOption}
                  onClick={() =>
                    previousOption && handleFloorSelect(previousOption.id)
                  }
                  type="button"
                  variant="ghost"
                >
                  <ChevronUp aria-hidden="true" className="h-3.5 w-3.5" />
                </IconButton>
              </WithoutGenericClick>
              <WithoutGenericClick>
                <IconButton
                  aria-label={nextFloorLabel}
                  className="h-11 w-11 rounded-none bg-transparent p-0 shadow-none"
                  disabled={!nextOption}
                  onClick={() => nextOption && handleFloorSelect(nextOption.id)}
                  type="button"
                  variant="ghost"
                >
                  <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
                </IconButton>
              </WithoutGenericClick>
            </span>
          </div>
        </DensityScope>
      );
    }

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          aria-label={label}
          // Opaque, as the stepper above is (GAP-301).
          className={cn(
            "flex w-fit rounded-container border border-border bg-background p-1 shadow-floating",
            variant === "vertical-list" ? "flex-col" : "max-w-full p-0",
            className,
          )}
          role="group"
          {...props}
        >
          <ListScroller scrolls={variant === "horizontal-list"}>
            <WithoutGenericClick>
              {options.map((floor) => {
                const count = markedResultCount(floor);
                return (
                  <Button
                    key={floor.id}
                    variant={selectedFloor === floor.id ? "default" : "ghost"}
                    size="sm"
                    aria-label={spokenLabel(floor, resultCountLabel)}
                    aria-pressed={selectedFloor === floor.id}
                    className={cn(
                      "relative h-11 w-11 p-0 font-medium",
                      variant === "horizontal-list" && "w-auto min-w-11 px-3",
                      selectedFloor === floor.id && "shadow-raised",
                    )}
                    disabled={floor.disabled}
                    onClick={() => handleFloorSelect(floor.id)}
                    type="button"
                  >
                    {floor.shortLabel}
                    {/* Only where the product gave a count above zero — absent is
                  unknown, which is not the same as none. */}
                    {count !== undefined ? (
                      <ResultMarker
                        count={count}
                        onFill={selectedFloor === floor.id}
                      />
                    ) : null}
                  </Button>
                );
              })}
            </WithoutGenericClick>
          </ListScroller>
        </div>
      </DensityScope>
    );
  },
);
FloorSelector.displayName = "FloorSelector";

/**
 * The horizontal list scrolls sideways inside its surface, and a scroll box
 * clips at its padding edge: as the surface itself, it cut the chosen
 * level's raised shadow 2px short below (GAP-334). So it scrolls in a box of
 * its own whose padding is the surface's 4px, or the shadow's reach where
 * that is more (.kozmos-floor-list-scroller), taken back with a margin: the
 * levels sit where they did and the surface keeps its size. While the
 * levels overflow it, the box is marked (data-scrolls) and has no room, so
 * what scrolls, and a classic scrollbar, stay inside the surface. The
 * vertical list never scrolls, and draws its levels straight in the surface.
 */
function ListScroller({
  scrolls,
  children,
}: {
  scrolls: boolean;
  children: React.ReactNode;
}) {
  const mark = useScrollsMark<HTMLDivElement>();
  return scrolls ? (
    <div ref={mark} className="kozmos-reset kozmos-floor-list-scroller">
      {children}
    </div>
  ) : (
    <>{children}</>
  );
}

export { FloorSelector };
