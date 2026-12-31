/**
 * WayfindingCard's and WayfindingInputRow's recipe: a titled card on the map
 * and the origin and destination it holds, for every framework that draws
 * them. React's `WayfindingCard` and `WayfindingInputRow` and Vue's
 * `KozmosWayfindingCard` and `KozmosWayfindingInputRow` draw them, each under
 * a touch DensityScope (decision 89). Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";

/**
 * The card, before a caller's classes. Close sits in the card's corner, which
 * is the panel's so that the two curves run parallel (decision 313).
 */
export const WAYFINDING_CARD_CLASS =
  "kozmos-corner-card w-full max-w-sm rounded-panel shadow-floating";
/** The header, with a close (`closes`) or its title alone. */
export const wayfindingCardHeaderClass = (closes: boolean): string =>
  cn(
    "flex flex-row justify-between gap-3 space-y-0 pb-2",
    closes ? "kozmos-corner-pad kozmos-corner-row items-start" : "items-center",
  );
export const wayfindingCardTitleClass = (closes: boolean): string =>
  cn(
    "min-w-0 text-sm font-medium [overflow-wrap:anywhere]",
    closes && "kozmos-corner-title",
  );
/**
 * The box round Close: the header spaces its children by their top margin, so
 * the corner's own margin is on the button inside this box. Close is black in
 * the pale edge, as a place's (decision 319).
 */
export const WAYFINDING_CARD_CLOSE_BOX_CLASS =
  "kozmos-place-actions flex shrink-0";
export const WAYFINDING_CARD_CLOSE_CLASS = "kozmos-corner-end shrink-0";
export const WAYFINDING_CARD_CLOSE_VARIANT = "outline";
export const WAYFINDING_CARD_CLOSE_EMOTION = "neutral";
export const WAYFINDING_CARD_CLOSE_ICON_SIZE = 20;
/** The content's class; with no close, the card pads it as any card's. */
export const wayfindingCardContentClass = (
  closes: boolean,
): string | undefined => (closes ? "kozmos-corner-pad" : undefined);
export const WAYFINDING_CARD_BODY_CLASS = "space-y-4";

/** Origin and destination: the marks at the start, then the fields. */
export const WAYFINDING_ROW_CLASS = "relative flex gap-3";
/**
 * The marks: a ring, a line and a pin. The line takes what the ring and the
 * pin leave. It was h-full until 2026-09-22, and flexbox took the overflow
 * from the ring and the pin: the ring drew 10 x 8.2, the pin 11.2 high.
 */
export const WAYFINDING_ROW_MARKS_CLASS = "flex flex-col items-center py-3";
export const WAYFINDING_ROW_START_CLASS =
  "w-2.5 h-2.5 shrink-0 rounded-pill border-2 border-primary";
export const WAYFINDING_ROW_LINE_CLASS =
  "w-[2px] flex-1 bg-border rounded-pill";
export const WAYFINDING_ROW_PIN_CLASS = "w-4 h-4 shrink-0 text-primary";
export const WAYFINDING_ROW_FIELDS_CLASS =
  "min-w-0 flex-1 flex flex-col gap-2 relative";
/**
 * A field, 40 tall, raised, with room for the swap: owned CSS, since WebKit
 * applies no scoped utility to an <input> (GAP-174). Each is in a label 2
 * taller above and below, in the 8 between them, so its tap target is 44
 * (GAP-313) and the column is no taller.
 */
export const WAYFINDING_ROW_FIELD_CLASS = "kozmos-wayfinding-field";
export const WAYFINDING_ROW_INPUT_CLASS = "kozmos-wayfinding-input";
/**
 * The swap: RoutingInputGroup's and the phones'. The secondary Button's fill
 * is a step lighter in the dark theme. Hovered, a step further from the page,
 * and opaque, since it stands over the two fields' edges. Its corner is the
 * Button's own, which is the fields' too (decision 302).
 */
export const WAYFINDING_ROW_SWAP_CLASS =
  "absolute end-3 top-1/2 -translate-y-1/2 h-11 w-11 bg-secondary text-foreground shadow-raised hover:bg-[var(--primitives-colors-background-300)] hover:text-foreground z-10";
export const WAYFINDING_ROW_SWAP_ICON_CLASS = "w-4 h-4";
