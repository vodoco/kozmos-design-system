/**
 * FloorSelector's recipe: the levels, what each is called, and the classes
 * of every variant, for every framework that draws one. React's
 * `FloorSelector` and Vue's `KozmosFloorSelector` draw from it, each under a
 * touch DensityScope (decision 89). The collapsible's tile and column are
 * the owned map-control and floor-selector rules
 * (`styles/owned-map-controls.css`); the classes here are the rest.
 * Framework-free (`recipes.framework-free.test.ts`).
 */
import type { FloorPresentation } from "@kozmos-ds/product-contracts";
import { cn } from "../utils";

/** A level: its presentation, or an id that is also its label. */
export type FloorOptionValue = FloorPresentation | string;

/**
 * How the levels are laid out: React's `FloorSelectorVariant`.
 * `compact-stepper` is deprecated for `collapsible` (decision 304).
 */
export type FloorSelectorVariantName =
  | "vertical-list"
  | "horizontal-list"
  | "compact-stepper"
  | "collapsible";

/** A level as every variant reads it: an id alone is its own label. */
export function normalizeFloor(floor: FloorOptionValue): FloorPresentation {
  if (typeof floor === "string") {
    return { id: floor, label: floor, shortLabel: floor };
  }
  return floor;
}

/**
 * The levels drawn, without mutating the host's search results: a count is
 * read only when the product opts in, so the visual marker and the spoken
 * label read the same presentation.
 */
export const floorOptions = (
  floors: readonly FloorOptionValue[],
  showResultCounts: boolean,
): FloorPresentation[] =>
  floors.map((floor) => {
    const option = normalizeFloor(floor);
    return showResultCounts ? option : { ...option, resultCount: undefined };
  });

/**
 * The count a level's button marks, or undefined for none: only a count above
 * zero. Absent is unknown, which is not the same as none; a real zero reads as
 * the level itself; and a negative count is no count at all. iOS and Android
 * read it the same way.
 */
export function markedResultCount(
  floor: FloorPresentation,
): number | undefined {
  const count = floor.resultCount;
  return count !== undefined && count > 0 ? count : undefined;
}

/** How a count is said by default: English, singular for one. */
export const defaultFloorResultCountLabel = (count: number): string =>
  count === 1 ? "1 result" : `${count} results`;

/**
 * What a level's button is called: its label, then what its marks say — the
 * visitor's level, where the switcher marks it, and the count of results.
 */
export function floorSpokenLabel(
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
 * Where the shown level sits among the levels: its index and presentation,
 * the levels the stepper steps to (the nearest that can be chosen above and
 * below it), and whether any can be chosen above or below, the tile's
 * availability cues. An unknown selection promises no direction.
 */
export function floorNeighbours(
  options: readonly FloorPresentation[],
  selectedFloor: string,
) {
  const selectedIndex = options.findIndex(
    (floor) => floor.id === selectedFloor,
  );
  const selectedOption = options[selectedIndex] as
    | FloorPresentation
    | undefined;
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
  return {
    selectedIndex,
    selectedOption,
    previousOption,
    nextOption,
    above: previousOption !== undefined,
    below: nextOption !== undefined,
  };
}

/**
 * The count, drawn once and said once: hidden from assistive technology
 * because the button's own label already carries it. Inside the button, not
 * hanging off it: the horizontal list scrolls on one axis, and CSS will not
 * let the other stay visible beside it. A prominent fill, the theme fill
 * with the theme foreground on it (decision 59); on the selected tile,
 * itself the theme fill, it inverts (Olcay, 2026-10-07). Logical inset so it
 * mirrors in Arabic. The lists mark it at the top; the collapsible's column
 * at the bottom, where it never covers the visitor's dot.
 */
export const floorResultMarkerClass = (
  corner: "top" | "bottom",
  onFill: boolean,
): string =>
  cn(
    "absolute end-0.5 min-w-4 rounded-pill px-1 text-[10px] font-semibold leading-4",
    onFill
      ? "bg-theme-fill-foreground text-theme-fill"
      : "bg-theme-fill text-theme-fill-foreground",
    corner === "top" ? "top-0.5" : "bottom-0.5",
  );

/**
 * The visitor's level (decision 38): a dot in the theme's primary with a
 * halo of the surface, at the top trailing corner of a positioned control,
 * as the SDK's level switcher marks it. AIMessageList's jump control carries
 * the same dot for new activity below (decision 261): Kozmos has no dot
 * Badge.
 */
export const USER_LEVEL_DOT_CLASS =
  "absolute end-1 top-1 h-2.5 w-2.5 rounded-pill border-2 border-background bg-primary";

/**
 * How far the column's levels sit inside its edge: its padding, the 4px
 * spacing step, and no border — the map-control surface has none (decision
 * 40). The column is placed so that its bottom level lies exactly over the
 * tile — the tile grows into the column — and its corner is the tile's grown
 * by this inset, so the two stay concentric. Its surface is the owned
 * `.kozmos-floor-selector-list` rule.
 */
export const FLOOR_COLUMN_INSET = 4;

/** The collapsible's tile: the map control's own, `relative` only for the dot. */
export const FLOOR_TILE_CLASS = "relative";
/** The tile's mark: the short label between its two direction cues. */
export const FLOOR_TILE_MARK_CLASS = "kozmos-reset kozmos-floor-selector-mark";
export const FLOOR_TILE_DIRECTION_CLASS =
  "kozmos-reset kozmos-floor-selector-direction";
export const FLOOR_TILE_SHORT_LABEL_CLASS =
  "kozmos-reset kozmos-floor-selector-short-label";
/** The open column's surface, an owned rule. */
export const FLOOR_COLUMN_CLASS = "kozmos-floor-selector-list";
/** The column's scroll box, inside its surface. */
export const FLOOR_COLUMN_SCROLL_CLASS = "kozmos-floor-selector-scroll";

/**
 * A level of the open column, as the board draws it: the current level
 * outlined in the theme's primary; on hover a light primary outline, and
 * pressed a full one; a closed level on the muted surface.
 */
export const floorColumnLevelClass = (isCurrent: boolean): string =>
  cn(
    "relative border border-transparent p-0 text-sm font-semibold text-foreground hover:bg-transparent active:border-primary active:text-primary disabled:bg-disabled disabled:text-disabled-foreground disabled:opacity-100",
    isCurrent
      ? "border-primary text-primary"
      : "hover:border-primary/40 hover:text-primary",
  );

/**
 * The stepper's surface. Opaque, as SwiftUI and Compose draw it and as the
 * floor column's map-control surface is (decision 40): it was white at 90%
 * with a 4px blur, glass outside the glass role (GAP-301).
 */
export const FLOOR_STEPPER_CLASS =
  "flex min-h-11 w-fit items-center overflow-hidden rounded-container border border-border bg-background shadow-floating";
/** The level the stepper shows, announced as it changes. */
export const FLOOR_STEPPER_VALUE_CLASS =
  "min-w-14 px-3 text-center text-sm font-semibold text-foreground";
export const FLOOR_STEPPER_BUTTONS_CLASS = "flex border-s border-border/70";
export const FLOOR_STEPPER_UP_CLASS =
  "h-11 w-11 rounded-none border-e border-border/70 bg-transparent p-0 shadow-none";
export const FLOOR_STEPPER_DOWN_CLASS =
  "h-11 w-11 rounded-none bg-transparent p-0 shadow-none";
export const FLOOR_STEPPER_CHEVRON_CLASS = "h-3.5 w-3.5";

/** The stepper's name: the selector's, then the level it shows. */
export const floorStepperLabel = (
  label: string,
  selectedOption: FloorPresentation | undefined,
): string => (selectedOption ? `${label}: ${selectedOption.label}` : label);

/** The two lists' surface: opaque (GAP-301), its levels 4 apart. */
export const floorListClass = (vertical: boolean): string =>
  cn(
    "flex w-fit gap-1 rounded-container border border-border bg-background p-1 shadow-floating",
    vertical ? "flex-col" : "max-w-full p-0",
  );

/**
 * A level of the two lists: black, on the hover grey under the pointer; the
 * chosen one its Button's.
 */
export const floorListLevelClass = (
  horizontal: boolean,
  selected: boolean,
): string =>
  cn(
    "relative h-11 w-11 p-0 font-medium",
    horizontal && "w-auto min-w-11 px-3",
    selected
      ? "shadow-raised"
      : "text-foreground hover:bg-hover-fill hover:text-foreground",
  );

/**
 * The horizontal list's scroll box (GAP-334): its own, padded by the
 * surface's 4px or the shadow's reach and taken back with a margin, marked
 * while the levels overflow it (`observeScrollsMark`).
 */
export const FLOOR_LIST_SCROLLER_CLASS =
  "kozmos-reset kozmos-floor-list-scroller";
