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
import { cn } from "../../utils";
import { DensityScope } from "../../theme/DensityScope";

/** Legacy export retained as an alias of the shared semantic manoeuvre contract. */
export type DirectionType = DirectionKind;

export const DIRECTION_TYPES: readonly DirectionType[] = [
  "straight",
  "left",
  "right",
  "destination",
  "lift-up",
  "lift-down",
  "escalator-up",
  "escalator-down",
  "stairs-up",
  "stairs-down",
  "level-up",
  "level-down",
  "transition",
  "turn-back",
  "walking",
  "enter",
  "exit",
  "ramp-up",
  "ramp-down",
];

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
  const Icon = Object.prototype.hasOwnProperty.call(DIRECTION_ICONS, type)
    ? DIRECTION_ICONS[type]
    : undefined;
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
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn(
            "flex items-center p-3 bg-background border border-border rounded-container shadow-raised",
            className,
          )}
          {...props}
        >
          {/* 4 over and under it, so a step of one line is as tall as one
              with its distance. */}
          <div className="kozmos-direction-symbol my-1 me-3">
            <DirectionIcon type={type} className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-foreground">
              <InstructionText instruction={instruction} />
            </p>
            {(distance || duration) && (
              <p className="text-xs text-muted-foreground">
                {[distance, duration].filter(Boolean).join(" • ")}
              </p>
            )}
          </div>
        </div>
      </DensityScope>
    );
  },
);
DirectionStep.displayName = "DirectionStep";

export { DirectionStep };
