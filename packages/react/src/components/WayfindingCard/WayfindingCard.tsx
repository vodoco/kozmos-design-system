import React from "react";
import { cn } from "../../utils";
import { Card, CardContent, CardHeader, CardTitle } from "../Card/Card";
import { Button } from "../Button/Button";
import {
  XClose,
  MarkerPin01 as MapPin,
  SwitchVertical01 as ArrowDownUp,
} from "@kozmos-ds/icons";
import { Input } from "../Input/Input";
import { useKozmosAnalytics } from "../../utils/analytics";
import { WithoutGenericClick } from "../../utils/generic-click";
import { DensityScope } from "../../theme/DensityScope";

export interface WayfindingCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  onClose?: () => void;
  closeLabel?: string;
  children: React.ReactNode;
}

const WayfindingCard = React.forwardRef<HTMLDivElement, WayfindingCardProps>(
  (
    {
      className,
      title = "Navigation",
      closeLabel = "Close navigation",
      onClose,
      children,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();

    const handleClose = () => {
      trackEvent("WayfindingCard", "wayfinding_card_closed");
      if (onClose) onClose();
    };

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <Card
          ref={ref}
          padding="compact"
          className={cn("w-full max-w-sm shadow-floating", className)}
          {...props}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            {onClose && (
              <WithoutGenericClick>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleClose}
                  type="button"
                  aria-label={closeLabel}
                  className="h-11 w-11 shrink-0"
                >
                  <XClose className="h-4 w-4" />
                </Button>
              </WithoutGenericClick>
            )}
          </CardHeader>
          <CardContent>
            <div className="space-y-4">{children}</div>
          </CardContent>
        </Card>
      </DensityScope>
    );
  },
);
WayfindingCard.displayName = "WayfindingCard";

export interface WayfindingInputRowProps extends React.HTMLAttributes<HTMLDivElement> {
  originValue?: string;
  onOriginChange?: (val: string) => void;
  destinationValue?: string;
  onDestinationChange?: (val: string) => void;
  onSwap?: () => void;
  originPlaceholder?: string;
  destinationPlaceholder?: string;
  originLabel?: string;
  destinationLabel?: string;
  swapLabel?: string;
}

export const WayfindingInputRow = React.forwardRef<
  HTMLDivElement,
  WayfindingInputRowProps
>(
  (
    {
      className,
      originValue,
      onOriginChange,
      destinationValue,
      onDestinationChange,
      onSwap,
      originPlaceholder = "Choose starting point...",
      destinationPlaceholder = "Choose destination...",
      originLabel = "Origin",
      destinationLabel = "Destination",
      swapLabel = "Swap origin and destination",
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn("relative flex gap-3", className)}
          {...props}
        >
          {/* The line takes what the ring and the pin leave. It was h-full
            until 2026-09-22, and flexbox took the overflow from the ring
            and the pin: the ring drew 10 x 8.2, the pin 11.2 high. */}
          <div className="flex flex-col items-center py-3">
            <div className="w-2.5 h-2.5 shrink-0 rounded-pill border-2 border-primary" />
            <div className="w-[2px] flex-1 bg-border rounded-pill" />
            <MapPin className="w-4 h-4 shrink-0 text-primary" />
          </div>

          <div className="min-w-0 flex-1 flex flex-col gap-2 relative">
            {/* 40 tall, raised, with room for the swap: owned CSS, since
                WebKit applies no scoped utility to an <input> (GAP-174).
                Each in a label 2 taller above and below, in the 8 between
                them, so a field's tap target is 44 (GAP-313) and the column
                is no taller: kozmos-wayfinding-field. */}
            <label className="kozmos-wayfinding-field">
              <Input
                aria-label={originLabel}
                value={originValue}
                onChange={(e) => onOriginChange?.(e.target.value)}
                placeholder={originPlaceholder}
                className="kozmos-wayfinding-input"
              />
            </label>
            <label className="kozmos-wayfinding-field">
              <Input
                aria-label={destinationLabel}
                value={destinationValue}
                onChange={(e) => onDestinationChange?.(e.target.value)}
                placeholder={destinationPlaceholder}
                className="kozmos-wayfinding-input"
              />
            </label>

            <WithoutGenericClick>
              <Button
                aria-label={swapLabel}
                size="icon"
                variant="ghost"
                // RoutingInputGroup's swap and the phones': the secondary
                // Button's fill is a step lighter in the dark theme. Hovered,
                // a step further from the page, and opaque, since it stands
                // over the two fields' edges.
                className="absolute end-3 top-1/2 -translate-y-1/2 h-11 w-11 rounded-pill bg-secondary text-foreground shadow-raised hover:bg-[var(--primitives-colors-background-300)] hover:text-foreground z-10"
                onClick={() => {
                  trackEvent("WayfindingInputRow", "wayfinding_route_swapped");
                  onSwap?.();
                }}
                type="button"
              >
                <ArrowDownUp className="w-4 h-4" />
              </Button>
            </WithoutGenericClick>
          </div>
        </div>
      </DensityScope>
    );
  },
);
WayfindingInputRow.displayName = "WayfindingInputRow";

export { WayfindingCard };
