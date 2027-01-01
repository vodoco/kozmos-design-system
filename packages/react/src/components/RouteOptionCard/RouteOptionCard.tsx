import React from "react";
import type { RouteOptionPresentation } from "@kozmos-ds/product-contracts";
import {
  Clock as Clock3,
  Sliders01 as SlidersHorizontal,
} from "@kozmos-ds/icons";
import { Accessibility } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { DensityScope } from "../../theme/DensityScope";
import {
  ROUTE_OPTION_DISTANCE_CLASS,
  ROUTE_OPTION_DURATION_CLASS,
  ROUTE_OPTION_FIGURES_CLASS,
  ROUTE_OPTION_GLYPH_CLASS,
  ROUTE_OPTION_HEAD_CLASS,
  ROUTE_OPTION_ICON_CLASS,
  ROUTE_OPTION_LABEL_CLASS,
  ROUTE_OPTION_WARNING_CLASS,
  routeOptionCardClass,
} from "../../recipes/route-option-card";

export interface RouteOptionCardProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick" | "onSelect"
> {
  option: RouteOptionPresentation;
  onSelect: (routeId: string) => void;
  icon?: React.ReactNode;
}

const preferenceIcons = {
  quickest: <Clock3 className={ROUTE_OPTION_GLYPH_CLASS} />,
  "step-free": <Accessibility className={ROUTE_OPTION_GLYPH_CLASS} />,
  custom: <SlidersHorizontal className={ROUTE_OPTION_GLYPH_CLASS} />,
};

/**
 * Not in the SDK yet, so use it only when it is asked for by name: one of the
 * ways a RoutePreviewPanel offers, with its time and distance.
 */
const RouteOptionCard = React.forwardRef<
  HTMLButtonElement,
  RouteOptionCardProps
>(
  (
    {
      className,
      option,
      onSelect,
      icon = preferenceIcons[option.preference],
      type = "button",
      disabled: disabledProp,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) => {
    const disabled = !option.available || disabledProp;
    const instanceId = React.useId();
    const warningId = option.warning ? `${instanceId}-warning` : undefined;

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <button
          ref={ref}
          aria-describedby={
            [describedBy, warningId].filter(Boolean).join(" ") || undefined
          }
          aria-pressed={option.selected}
          className={cn(routeOptionCardClass(option.selected), className)}
          data-route-id={option.id}
          disabled={disabled}
          onClick={() => onSelect(option.id)}
          type={type}
          {...props}
        >
          <span className={ROUTE_OPTION_HEAD_CLASS}>
            <span aria-hidden="true" className={ROUTE_OPTION_ICON_CLASS}>
              {icon}
            </span>
            <span className={ROUTE_OPTION_LABEL_CLASS}>{option.label}</span>
          </span>
          <span className={ROUTE_OPTION_FIGURES_CLASS}>
            <span className={ROUTE_OPTION_DURATION_CLASS}>
              {option.durationLabel}
            </span>
            <span className={ROUTE_OPTION_DISTANCE_CLASS}>
              {option.distanceLabel}
            </span>
          </span>
          {option.warning && (
            <span className={ROUTE_OPTION_WARNING_CLASS} id={warningId}>
              {option.warning}
            </span>
          )}
        </button>
      </DensityScope>
    );
  },
);

RouteOptionCard.displayName = "RouteOptionCard";

export { RouteOptionCard };
