/**
 * RoutePreviewPanel's recipe: where to, the ways there and what goes on, for
 * every framework that draws one. React's `RoutePreviewPanel` and Vue's
 * `KozmosRoutePreviewPanel` draw it, each under a touch DensityScope (decision
 * 89), its options RouteOptionCards. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import type {
  RouteOptionPresentation,
  RouteReadiness,
} from "@kozmos-ds/product-contracts";
import { EMOTION_FILLED_CLASSES } from "./emotion";
import { zoomedRem } from "./kiosk";
import {
  alignToStripStart,
  watchStripDirection,
  watchStripWidth,
} from "./strip-start";

/**
 * The panel, before a caller's classes. Its fill is `kozmos-route-preview`'s:
 * the background colour on its own, and nothing in the shell's panel, whose
 * surface, solid or glass, is the one surface (decision 43). A
 * `bg-background` would outrank it.
 */
export const ROUTE_PREVIEW_CLASS =
  "kozmos-route-preview flex min-h-0 min-w-0 w-full flex-col text-foreground";
/**
 * The destination row, the top of AdaptiveMapShell's panel when the preview
 * is its content: `kozmos-route-preview-first-row` tops its 16 up to what the
 * panel already leaves above it rather than adding 16 to it, and keeps the
 * grip's clearance (decision 14, owned-components.css). Its top padding is
 * that class's alone; a `p-4` or `pt-4` beside it would outrank it. The
 * options under it keep their 16.
 */
export const ROUTE_PREVIEW_HEADER_CLASS =
  "kozmos-route-preview-first-row border-b border-border px-4 pb-4";
export const ROUTE_PREVIEW_CAPTION_CLASS =
  "kozmos-muted-text m-0 text-xs font-semibold uppercase tracking-wide";
export const ROUTE_PREVIEW_DESTINATION_CLASS =
  "m-0 mt-1 truncate text-xl font-semibold tracking-tight";
export const ROUTE_PREVIEW_BODY_CLASS =
  "min-h-0 flex-1 overflow-y-auto overscroll-contain p-4";
/** The ways there, side by side, each snapping to the start. */
export const ROUTE_PREVIEW_OPTIONS_CLASS =
  "m-0 grid snap-x snap-mandatory auto-cols-[min(78%,14rem)] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain p-0 pb-3";
/**
 * Two ways share the row in a panel under 381 wide, narrower than a phone 402
 * wide is, each 136 or more: the second was cut, with nothing after it to go
 * on to. A style, as the stylesheet has no class to spare for one list.
 */
export const routePreviewOptionsColumns = (count: number) =>
  count === 2
    ? {
        style: {
          gridAutoColumns: `min(${zoomedRem(14)}, max(${zoomedRem(8.5)}, 50% - ${zoomedRem(0.375)}, (100% - ${zoomedRem(21.8)}) * 999))`,
        },
      }
    : undefined;
export const ROUTE_PREVIEW_OPTION_CLASS = "list-none snap-start";
/** A card, as wide as its column where two share the row. */
export const routePreviewOptionCardClass = (count: number): string =>
  count === 2 ? "h-full min-w-0" : "h-full";
export const ROUTE_PREVIEW_COUNT_CLASS = "kozmos-muted-text m-0 text-xs";
/** A notice under them, on the alert emotion's filled surface. */
export const ROUTE_PREVIEW_ALERT_CLASS = `mt-3 rounded-control px-3 py-2 text-sm ${EMOTION_FILLED_CLASSES}`;
/** Back and Start, held at the edge of a shell's panel too short for all of it. */
export const ROUTE_PREVIEW_FOOTER_CLASS =
  "kozmos-place-actions kozmos-panel-actions flex gap-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]";
/**
 * Back, an IconButton: black in the pale edge, as a place's buttons are, so
 * Start is the one coloured button (decision 319).
 */
export const ROUTE_PREVIEW_BACK_VARIANT = "outline";
export const ROUTE_PREVIEW_BACK_EMOTION = "neutral";
/**
 * Back's arrow, drawn pointing left; mirrored right to left, so Back points
 * to the start edge.
 */
export const ROUTE_PREVIEW_BACK_ICON_CLASS =
  "kozmos-route-preview-back-arrow h-5 w-5";
export const ROUTE_PREVIEW_CONTINUE_CLASS = "flex-1";

/**
 * What the options allow. Each has an identity of its own, or none can be
 * chosen (`validIds`, `ready`), and Continue goes on with the one option
 * chosen and open: two chosen are ambiguous, never the first.
 */
export function routePreviewChoice(
  options: readonly RouteOptionPresentation[],
  status: RouteReadiness,
): {
  validIds: boolean;
  ready: boolean;
  selectedOption: RouteOptionPresentation | undefined;
} {
  const selected = options.filter((option) => option.selected);
  const validIds =
    options.every((option) => option.id.trim()) &&
    new Set(options.map((option) => option.id)).size === options.length;
  return {
    validIds,
    ready: status === "ready" && validIds,
    selectedOption:
      selected.length === 1 && selected[0].available ? selected[0] : undefined,
  };
}

/**
 * Keeps the options in sight while their list is drawn (GAP-587). Returns
 * what stops it.
 *
 * An option the keyboard reaches comes whole into view, at the start: every
 * browser leaves one that shows in part where it is. A press focuses its
 * option too, and is left alone, so that its card stays under it.
 *
 * A list turned round starts again from its new start, as Chromium and
 * Firefox leave it; WebKit snapped it to its far end. And one whose width
 * changes, as a phone's does turned on its side, keeps the option at its start.
 */
export function keepRouteOptionsInSight(list: HTMLElement) {
  const reveal = ({ target }: FocusEvent) => {
    const option = [...list.children].find((item) =>
      item.contains(target as Node),
    );
    if (!option || !(target as Element).matches(":focus-visible")) return;
    const viewport = list.getBoundingClientRect();
    const own = option.getBoundingClientRect();
    if (own.left < viewport.left - 1 || own.right > viewport.right + 1)
      alignToStripStart(list, option);
  };
  list.addEventListener("focusin", reveal);
  const unwatchDirection = watchStripDirection(list, () => {
    list.scrollLeft = 0;
  });
  const unwatchWidth = watchStripWidth(list);
  return () => {
    list.removeEventListener("focusin", reveal);
    unwatchDirection();
    unwatchWidth();
  };
}

/** Whether a status is said at once, as an alert, or in its turn. */
export const routePreviewIsAlert = (status: RouteReadiness): boolean =>
  status === "error" || status === "no-route";
