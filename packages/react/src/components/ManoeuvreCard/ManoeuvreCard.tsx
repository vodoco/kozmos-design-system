import React from "react";
import type { Instruction } from "@kozmos-ds/product-contracts";
import { InstructionText } from "../../utils/instruction";
import { cn } from "../../utils";
import {
  MapShellPresentationContext,
  scrollbarFor,
} from "../AdaptiveMapShell/map-shell-presentation";
import {
  MANOEUVRE_BAR_CLASS,
  MANOEUVRE_DETAIL_CLASS,
  MANOEUVRE_GLYPH_CLASS,
  MANOEUVRE_GRIP_CLASS,
  MANOEUVRE_INSTRUCTION_CLASS,
  MANOEUVRE_ITINERARY_CLASS,
  MANOEUVRE_ROW_CLASS,
  MANOEUVRE_STILL_CLASS,
  MANOEUVRE_WORDS_CLASS,
  manoeuvreAppearance,
  manoeuvreCardClass,
  manoeuvreDescription,
  manoeuvreFocused,
  manoeuvreLines,
  moveManoeuvreFocus,
  type ManoeuvrePart,
} from "../../recipes/manoeuvre-card";
import type { SurfaceVariant } from "../../recipes/surface";
import {
  DirectionIcon,
  type DirectionType,
} from "../DirectionStep/DirectionStep";
import { DensityScope } from "../../theme/DensityScope";

export interface ManoeuvreCardProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "children"
> {
  /**
   * Theme-filled by default. Background restores the neutral solid/glass
   * presentation, and is what a caller that sets `surface` gets unless it
   * also sets an appearance.
   */
  appearance?: "theme" | "background";
  /** Material for background appearance: solid by default. Setting it asks for background. */
  surface?: SurfaceVariant;
  type: DirectionType;
  /** Legacy text or ordered inline parts; caller owns spacing, word order and language. */
  instruction: Instruction;
  detail?: string;
  /**
   * The most lines the instruction is drawn in before it ends in an
   * ellipsis. Unset, the whole instruction shows and the card grows with
   * it: a cut instruction can lose the turn itself (GAP-094). A value
   * under one line shows the whole instruction. Assistive technology hears
   * the whole instruction either way.
   */
  instructionLines?: number;
  /** Open into the itinerary instead of the manoeuvre. Closed by default. */
  expanded?: boolean;
  /**
   * Asks to open into the itinerary, and to close it. Leave it out where the
   * steps are on the screen already, as in a desktop's panel: the card then
   * only says the turn, with nothing to press and no grab bar.
   */
  onToggle?: () => void;
  expandLabel?: string;
  collapseLabel?: string;
  /**
   * The card's accessible name in both states, including with custom
   * itinerary content. Use a name distinct from the itinerary's own label.
   */
  manoeuvreLabel?: string;
  /**
   * What the open card's scrolling itinerary is called when it takes focus:
   * the name the product gives the itinerary it holds (`Itinerary`'s
   * `label`).
   */
  itineraryLabel?: string;
  /** Past this height, in pixels, the itinerary scrolls. */
  maxItineraryHeight?: number;
  /** The itinerary the card opens into — `Itinerary`, in the products. */
  children?: React.ReactNode;
}

// Shared with @kozmos-ds/vue (recipes/manoeuvre-card.ts).
export { manoeuvreDescription };

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * The current manoeuvre, floating over the map during navigation: its arrow,
 * the instruction, how far and how long, and a grab bar that opens the full
 * itinerary in its place. The card owns the toggle and what assistive
 * technology hears of it; the itinerary it opens into is the caller's, so
 * the card never decides what a route is made of. Open, the card is as tall
 * as the itinerary up to `maxItineraryHeight`, past which the itinerary
 * scrolls: a long route must not cover the map.
 *
 * Focus goes with the disclosure (review T4). Opening takes away the
 * instruction, and closing hides the grab bar; focus that was on the part
 * that went moves to the part that took its place — the itinerary on
 * opening, the instruction on closing. Focus anywhere else, or none, is
 * left where it is, whether the change came from the card, a pointer or
 * the product.
 */
const ManoeuvreCard = React.forwardRef<HTMLElement, ManoeuvreCardProps>(
  (
    {
      className,
      type,
      instruction,
      detail,
      instructionLines,
      expanded = false,
      onToggle,
      expandLabel = "Show itinerary",
      collapseLabel = "Hide itinerary",
      manoeuvreLabel = "Current manoeuvre",
      itineraryLabel = "Itinerary",
      surface,
      appearance: appearanceProp,
      maxItineraryHeight = 320,
      children,
      ...props
    },
    ref,
  ) => {
    const appearance = manoeuvreAppearance(appearanceProp, surface);
    const instructionRef = React.useRef<HTMLButtonElement>(null);
    const presentation = React.useContext(MapShellPresentationContext);
    const itineraryRef = React.useRef<HTMLDivElement>(null);
    const barRef = React.useRef<HTMLButtonElement>(null);

    // Which part had focus as `expanded` changed, read while the card
    // renders the change: once it commits, the part holding focus may
    // already be gone, and focus with it, to the page. The same reading
    // AICompanionPanel makes of its opener.
    const [change, setChange] = React.useState<{
      expanded: boolean;
      focused: ManoeuvrePart | null;
    }>(() => ({ expanded, focused: null }));
    if (change.expanded !== expanded)
      setChange({
        expanded,
        focused: manoeuvreFocused(
          instructionRef.current,
          itineraryRef.current,
          barRef.current,
        ),
      });

    useLayoutEffect(
      () =>
        moveManoeuvreFocus(
          expanded,
          change.focused,
          instructionRef.current,
          itineraryRef.current,
          barRef.current,
        ),
      // `change` is set in the same render as `expanded` changes.
      [change],
    );

    const turn = (
      <>
        <span className={MANOEUVRE_GLYPH_CLASS}>
          <DirectionIcon type={type} />
        </span>
        <span className={MANOEUVRE_WORDS_CLASS}>
          <span
            className={MANOEUVRE_INSTRUCTION_CLASS}
            {...manoeuvreLines(instructionLines)}
          >
            <InstructionText instruction={instruction} />
          </span>
          {detail ? (
            <span className={MANOEUVRE_DETAIL_CLASS}>{detail}</span>
          ) : null}
        </span>
      </>
    );
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <section
          ref={ref}
          aria-label={manoeuvreLabel}
          className={cn(
            manoeuvreCardClass(appearance, surface),
            !onToggle && MANOEUVRE_STILL_CLASS,
            className,
          )}
          {...props}
          data-appearance={appearance}
        >
          {expanded ? (
            // The itinerary scrolls here past the cap, so the keyboard must be
            // able to reach it (GAP-100, axe's scrollable-region-focusable): a
            // stop of its own, named after the itinerary it holds. A group,
            // not another landmark: the card already supplies one, and a
            // nested Itinerary may supply its own distinct landmark.
            <div
              ref={itineraryRef}
              role="group"
              aria-label={itineraryLabel}
              tabIndex={0}
              className={MANOEUVRE_ITINERARY_CLASS}
              // No lasting scrollbar on a phone, Kozmos's thin one beside the
              // map or alone (decision 75, GAP-138/139).
              data-kozmos-scrollbar={scrollbarFor(presentation)}
              style={{ maxHeight: maxItineraryHeight }}
            >
              {children}
            </div>
          ) : !onToggle ? (
            <div className={MANOEUVRE_ROW_CLASS}>{turn}</div>
          ) : (
            // The instruction row is the button: a click anywhere on it opens
            // the itinerary, and assistive technology hears the manoeuvre.
            <button
              ref={instructionRef}
              type="button"
              className={MANOEUVRE_ROW_CLASS}
              onClick={onToggle}
              aria-expanded={false}
              // A flattened label would discard the inline foreign-language spans.
              // Keep the legacy string name unchanged; rich names come from content.
              aria-label={
                typeof instruction === "string"
                  ? manoeuvreDescription(instruction, detail)
                  : undefined
              }
            >
              {turn}
            </button>
          )}
          {/* The grab bar: the sign that the card opens, and the way to close
            it. Closed, its target reaches over the instruction row's foot,
            which opens the card too; open, the itinerary stops short of it,
            outside what scrolls. Closed, the instruction row already offers
            the way in, so the bar is silent then — and a pointer pressing it
            leaves focus where it was, so focus never rests on something
            assistive technology cannot hear. */}
          {onToggle && (
            <button
              ref={barRef}
              type="button"
              className={MANOEUVRE_BAR_CLASS}
              onClick={onToggle}
              onMouseDown={
                expanded ? undefined : (event) => event.preventDefault()
              }
              aria-label={expanded ? collapseLabel : expandLabel}
              aria-expanded={expanded}
              aria-hidden={expanded ? undefined : true}
              tabIndex={expanded ? 0 : -1}
            >
              <span className={MANOEUVRE_GRIP_CLASS} />
            </button>
          )}
        </section>
      </DensityScope>
    );
  },
);
ManoeuvreCard.displayName = "ManoeuvreCard";

export { ManoeuvreCard };
