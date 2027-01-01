/**
 * ScanCard's recipe (decision 354): a code to scan and the words that say what
 * it opens, for every framework that draws them. React's `ScanCard` and Vue's
 * `KozmosScanCard` build it from a QRCode and Text. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";

/** The code beside its words, or over them. */
export type ScanCardOrientation = "horizontal" | "vertical";

/**
 * A card with no edge and no shadow, on the pale grey, for a place inside
 * another. Its corner is 24 and its padding 16, so the code's tile, whose
 * corner is 8, runs parallel to it (decision 313).
 */
export const scanCardClass = (
  orientation: ScanCardOrientation,
  className?: string,
): string =>
  cn(
    "flex items-center gap-3 rounded-panel bg-[var(--primitives-colors-background-50)] p-4",
    orientation === "vertical" ? "flex-col text-center" : "flex-wrap",
    className,
  );

export const SCAN_CARD_WORDS_CLASS = "min-w-0 [overflow-wrap:anywhere]";

/**
 * Beside the code the words take what is left of the row. Where that is under
 * 8rem, on a narrow card or in large text, they go under the code.
 */
export const scanCardWordsStyle = (orientation: ScanCardOrientation) =>
  orientation === "vertical" ? undefined : { flex: "1 1 8rem" };

export const scanCardAlign = (orientation: ScanCardOrientation) =>
  orientation === "vertical" ? "center" : "start";
