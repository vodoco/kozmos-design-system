import React from "react";
import type { Instruction, DirectionKind } from "@kozmos-ds/product-contracts";
import { InstructionText } from "../../utils/instruction";
import {
  ArrowUp,
  ArrowDown,
  ArrowRight,
  FollowTheLine,
  HardLeft,
  HardRight,
  TurnBack,
  Arriving,
  ElevatorUp,
  ElevatorDown,
  EscalatorUp,
  EscalatorDown,
  StairsUp,
  StairsDown,
  RampUp,
  RampDown,
  RouteEnter,
  RouteExit,
  type KozmosIconComponent,
} from "@kozmos-ds/icons";
import {
  DIRECTION_KINDS,
  DIRECTION_STEP_CLASS,
  DIRECTION_STEP_ICON_CLASS,
  DIRECTION_STEP_INSTRUCTION_CLASS,
  DIRECTION_STEP_METRICS_CLASS,
  DIRECTION_STEP_SYMBOL_CLASS,
  DIRECTION_STEP_WORDS_CLASS,
  directionMetrics,
} from "../../recipes/direction-step";
import { givenIcon } from "../../recipes/given-icon";
import { cn } from "../../utils";
import { DensityScope } from "../../theme/DensityScope";

/** Legacy export retained as an alias of the shared semantic manoeuvre contract. */
export type DirectionType = DirectionKind;

export const DIRECTION_TYPES: readonly DirectionType[] = DIRECTION_KINDS;

/**
 * One mapping for step, card, itinerary and rail. Every direction but straight
 * on, level changes and transitions draws Pointr's wayfinding artwork from
 * Pointr Maps - Express (Olcay, 2026-10-04; walking its FollowTheLine,
 * 2026-10-05); those three, which the set has no glyph for, keep the Pointr
 * icon set's arrows.
 */
export const DIRECTION_ICONS: Record<DirectionType, KozmosIconComponent> = {
  straight: ArrowUp,
  left: HardLeft,
  right: HardRight,
  destination: Arriving,
  "lift-up": ElevatorUp,
  "lift-down": ElevatorDown,
  "escalator-up": EscalatorUp,
  "escalator-down": EscalatorDown,
  "stairs-up": StairsUp,
  "stairs-down": StairsDown,
  "level-up": ArrowUp,
  "level-down": ArrowDown,
  transition: ArrowRight,
  "turn-back": TurnBack,
  walking: FollowTheLine,
  enter: RouteEnter,
  exit: RouteExit,
  "ramp-up": RampUp,
  "ramp-down": RampDown,
};

/**
 * A direction's arrow. Decorative: the instruction beside it says what it
 * says, so assistive technology never hears it.
 */
export function DirectionIcon({
  type,
  className,
}: {
  type: DirectionType;
  className?: string;
}) {
  // Runtime adapters may still send an unknown value. Keep the instruction,
  // omit an unknown mark rather than inventing a straight or left turn.
  const Icon = givenIcon(DIRECTION_ICONS, type);
  return Icon ? <Icon aria-hidden="true" className={className} /> : null;
}

export interface DirectionStepProps extends React.HTMLAttributes<HTMLDivElement> {
  type: DirectionType;
  /** Legacy text or ordered inline parts with secondary emphasis and speech language. */
  instruction: Instruction;
  distance?: string;
  duration?: string;
}

const DirectionStep = React.forwardRef<HTMLDivElement, DirectionStepProps>(
  ({ className, type, instruction, distance, duration, ...props }, ref) => {
    const metrics = directionMetrics(distance, duration);
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn(DIRECTION_STEP_CLASS, className)}
          {...props}
        >
          <div className={DIRECTION_STEP_SYMBOL_CLASS}>
            <DirectionIcon type={type} className={DIRECTION_STEP_ICON_CLASS} />
          </div>
          <div className={DIRECTION_STEP_WORDS_CLASS}>
            <p className={DIRECTION_STEP_INSTRUCTION_CLASS}>
              <InstructionText instruction={instruction} />
            </p>
            {metrics && (
              <p className={DIRECTION_STEP_METRICS_CLASS}>{metrics}</p>
            )}
          </div>
        </div>
      </DensityScope>
    );
  },
);
DirectionStep.displayName = "DirectionStep";

export { DirectionStep };
