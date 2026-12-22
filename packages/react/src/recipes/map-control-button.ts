/**
 * MapControlButton's recipe: the SDK's map control, a Button on the map's
 * own surface, for every framework that draws one. React's
 * `MapControlButton` and Vue's `KozmosMapControlButton` draw from it, each
 * under a touch DensityScope (decision 89). The surface, its size and
 * padding, the collapse and the tones are the owned map-control rules
 * (`styles/owned-map-controls.css`), keyed to `data-presentation` and
 * `aria-pressed`: the SDK's Tracking Indicator (decision 40). No utility
 * here restates them, because a scoped utility outweighs an owned rule.
 * Framework-free (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";

export type MapControlPresentationName = "icon-only" | "labelled";
export type MapControlLabelPlacementName = "inline" | "stacked";
export type MapControlEmphasisName = "tinted" | "filled";

/** The control's own class, before a caller's; a caller's still wins. */
export const MAP_CONTROL_CLASS = "kozmos-map-control";

/** The mark's box, never announced: the control's name says it. */
export const MAP_CONTROL_MARK_CLASS = "kozmos-reset kozmos-map-control-mark";

/** One line of the words: the name, or the state. */
export const MAP_CONTROL_LINE_CLASS = "kozmos-reset kozmos-map-control-line";

/**
 * The words' box: always mounted, and clipped when icon-only, so max-width
 * has something to animate between. Two equal lines when stacked, the
 * SDK's "Focus⏎Off": bold 16 on a 16 line, in the control's tone.
 */
export const mapControlWordsClass = (
  placement: MapControlLabelPlacementName,
): string =>
  cn(
    "kozmos-reset kozmos-map-control-words",
    placement === "stacked"
      ? "kozmos-map-control-words-stacked"
      : "kozmos-map-control-words-inline",
  );

/**
 * The accessible name: the name, then the state, then what the words leave
 * out (`stateDescription`), so it still begins with what a voice-control
 * user sees (WCAG 2.5.3).
 */
export const mapControlAccessibleLabel = (
  label: string,
  stateLabel?: string,
  stateDescription?: string,
): string => [label, stateLabel, stateDescription].filter(Boolean).join(", ");

/**
 * What a reveal watches: either half of the state can be what changed. A
 * toggle flips `pressed`, while a control that cycles through modes only
 * changes its stateLabel. `pressed` is read as a boolean, so a caller going
 * from unset to `false` while its state loads does not announce a change
 * nobody made.
 */
export const mapControlRevealKey = (
  pressed: boolean | undefined,
  stateLabel: string | undefined,
): string => `${Boolean(pressed)}\u0000${stateLabel ?? ""}`;

/** The presentation drawn: the reveal's while it decides, else the caller's. */
export const mapControlPresentation = (
  revealOnChange: boolean,
  revealed: boolean,
  presentation: MapControlPresentationName,
): MapControlPresentationName =>
  revealOnChange ? (revealed ? "labelled" : "icon-only") : presentation;

/**
 * The Button tier. A filled control inverts its surface, so it needs the
 * Button's primary tier. A tinted one keeps the map chrome and lets its
 * mark and words carry the state, so it stays on the ghost tier in both
 * states. A caller's variant wins.
 */
export function mapControlVariant<V extends string>(
  variant: V | null | undefined,
  emphasis: MapControlEmphasisName,
  pressed: boolean | undefined,
): V | "default" | "ghost" {
  return variant ?? (emphasis === "filled" && pressed ? "default" : "ghost");
}

/** Whether the name is drawn: asked for, or with no state to draw instead. */
export const mapControlDrawsLabel = (
  showLabel: boolean,
  stateLabel: string | undefined,
): boolean => showLabel || !stateLabel;
