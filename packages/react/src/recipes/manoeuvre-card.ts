import type { Instruction } from "@kozmos-ds/product-contracts";
import { instructionText } from "./instruction";
import { surfaceClass, type SurfaceVariant } from "./surface";

/**
 * ManoeuvreCard's recipe: its classes, what it is filled with, how many lines
 * its instruction takes, what it says, and where focus goes as it opens and
 * closes, for every framework that draws one. React's `ManoeuvreCard` and
 * Vue's `KozmosManoeuvreCard` draw from it. The sizes of the symbol, the
 * instruction and the detail are owned CSS, by the card's own width (decision
 * 235): the large card from 343 wide (a 375pt phone), the smaller one below
 * it. Framework-free (`recipes.framework-free.test.ts`).
 */

/**
 * A caller that sets a surface asked for it: theme fill is the default only
 * where nothing was asked for (Olcay, 2026-10-04).
 */
export const manoeuvreAppearance = (
  appearance: "theme" | "background" | undefined,
  surface: SurfaceVariant | undefined,
): "theme" | "background" =>
  appearance ?? (surface !== undefined ? "background" : "theme");

/** The card, a `<section>`, before a caller's classes. */
export const manoeuvreCardClass = (
  appearance: "theme" | "background",
  surface: SurfaceVariant | undefined,
): string =>
  `kozmos-manoeuvre-card ${appearance === "background" ? surfaceClass(surface) : "kozmos-reset"} kozmos-guidance-text flex w-full flex-col gap-3 rounded-container px-4 pb-1 pt-4 shadow-floating`;

/** With no grab bar, 16 under the words as over them. */
export const MANOEUVRE_STILL_CLASS = "pb-4";

/** What the open card scrolls: the itinerary. */
export const MANOEUVRE_ITINERARY_CLASS =
  "kozmos-manoeuvre-itinerary overflow-y-auto";
/** The closed card's row, a button: the symbol, then the words. */
export const MANOEUVRE_ROW_CLASS =
  "kozmos-manoeuvre-row flex w-full items-start gap-3 bg-transparent p-0 text-start text-inherit";
export const MANOEUVRE_GLYPH_CLASS =
  "kozmos-guidance-accent kozmos-manoeuvre-glyph flex shrink-0 items-center justify-center";
export const MANOEUVRE_WORDS_CLASS = "flex min-w-0 flex-1 flex-col gap-0.5";
export const MANOEUVRE_INSTRUCTION_CLASS =
  "kozmos-manoeuvre-instruction kozmos-guidance-text";
/** Muted, and on glass the foreground colour (decision 48). */
export const MANOEUVRE_DETAIL_CLASS =
  "kozmos-manoeuvre-detail kozmos-muted-text";
/**
 * The grab bar: 4 above the card's edge (the card's own padding) and 12 under
 * the content, laid out as the grip alone; its 44 target reaches up from the
 * card's edge over that space, drawn in owned CSS (decision 74, GAP-140).
 */
export const MANOEUVRE_BAR_CLASS =
  "kozmos-manoeuvre-disclosure flex h-[5px] w-full items-end justify-center bg-transparent";
export const MANOEUVRE_GRIP_CLASS =
  "kozmos-manoeuvre-grip h-[5px] w-9 rounded-pill";

/** What assistive technology hears for the closed card: the instruction, then the detail. */
export function manoeuvreDescription(
  instruction: Instruction,
  detail?: string,
) {
  const text = instructionText(instruction);
  return detail ? `${text}, ${detail}` : text;
}

/**
 * The most lines the instruction is drawn in, as its attributes: the whole
 * lines a product's `instructionLines` asks for, or none, and the whole
 * instruction then (GAP-094). Owned CSS draws the limit, by `data-lines`.
 */
export const manoeuvreLines = (
  lines: number | undefined,
): { "data-lines"?: number; style?: object } => {
  if (lines === undefined || !Number.isFinite(lines) || lines < 1) return {};
  const whole = Math.floor(lines);
  return {
    "data-lines": whole,
    style: { "--kozmos-manoeuvre-instruction-lines": whole },
  };
};

/** The parts of the card that can hold focus. */
export type ManoeuvrePart = "instruction" | "itinerary" | "bar";

/**
 * Which part has focus, read as `expanded` changes and before the change is
 * drawn: once it is, the part holding focus may already be gone, and focus
 * with it, to the page. The bar is always drawn, so once the card is in the
 * page it says which document is the card's own.
 */
export function manoeuvreFocused(
  instruction: HTMLElement | null,
  itinerary: HTMLElement | null,
  bar: HTMLElement | null,
): ManoeuvrePart | null {
  const active = bar?.ownerDocument.activeElement;
  if (!active) return null;
  if (instruction?.contains(active)) return "instruction";
  if (itinerary?.contains(active)) return "itinerary";
  return bar.contains(active) ? "bar" : null;
}

/**
 * Focus goes with the disclosure (review T4), once the change is drawn:
 * opening takes away the instruction, and closing hides the grab bar, so
 * focus that was on the part that went (`from`) moves to the part that took
 * its place. Lost focus is focus dropped to the page with the part that held
 * it, or left on the bar the change hid; focus the product has put somewhere
 * since then stays there.
 */
export function moveManoeuvreFocus(
  expanded: boolean,
  from: ManoeuvrePart | null,
  instruction: HTMLElement | null,
  itinerary: HTMLElement | null,
  bar: HTMLElement | null,
): void {
  if (!from || !bar) return;
  const doc = bar.ownerDocument;
  const active = doc.activeElement;
  const lost = !active || active === doc.body || !active.isConnected;
  const to = expanded
    ? from === "instruction" && lost && itinerary
    : from !== "instruction" && (lost || active === bar) && instruction;
  if (to) to.focus({ preventScroll: true });
}
