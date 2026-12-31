import React from "react";
import { cn } from "../../utils";
import { Card, CardContent, CardHeader, CardTitle } from "../Card/Card";
import { Button } from "../Button/Button";
import { IconButton } from "../IconButton";
import {
  XClose,
  MarkerPin01 as MapPin,
  SwitchVertical01 as ArrowDownUp,
} from "@kozmos-ds/icons";
import { Input } from "../Input/Input";
import { useKozmosAnalytics } from "../../utils/analytics";
import { WithoutGenericClick } from "../../utils/generic-click";
import { DensityScope } from "../../theme/DensityScope";
import {
  WAYFINDING_CARD_BODY_CLASS,
  WAYFINDING_CARD_CLASS,
  WAYFINDING_CARD_CLOSE_BOX_CLASS,
  WAYFINDING_CARD_CLOSE_CLASS,
  WAYFINDING_CARD_CLOSE_EMOTION,
  WAYFINDING_CARD_CLOSE_ICON_SIZE,
  WAYFINDING_CARD_CLOSE_VARIANT,
  WAYFINDING_ROW_CLASS,
  WAYFINDING_ROW_FIELD_CLASS,
  WAYFINDING_ROW_FIELDS_CLASS,
  WAYFINDING_ROW_INPUT_CLASS,
  WAYFINDING_ROW_LINE_CLASS,
  WAYFINDING_ROW_MARKS_CLASS,
  WAYFINDING_ROW_PIN_CLASS,
  WAYFINDING_ROW_START_CLASS,
  WAYFINDING_ROW_SWAP_CLASS,
  WAYFINDING_ROW_SWAP_ICON_CLASS,
  wayfindingCardContentClass,
  wayfindingCardHeaderClass,
  wayfindingCardTitleClass,
} from "../../recipes/wayfinding-card";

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

    const closes = !!onClose;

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
          className={cn(WAYFINDING_CARD_CLASS, className)}
          {...props}
        >
          <CardHeader className={wayfindingCardHeaderClass(closes)}>
            <CardTitle className={wayfindingCardTitleClass(closes)}>
              {title}
            </CardTitle>
            {closes && (
              <div className={WAYFINDING_CARD_CLOSE_BOX_CLASS}>
                <WithoutGenericClick>
                  <IconButton
                    variant={WAYFINDING_CARD_CLOSE_VARIANT}
                    emotion={WAYFINDING_CARD_CLOSE_EMOTION}
                    onClick={handleClose}
                    type="button"
                    aria-label={closeLabel}
                    className={WAYFINDING_CARD_CLOSE_CLASS}
                  >
                    <XClose
                      aria-hidden="true"
                      size={WAYFINDING_CARD_CLOSE_ICON_SIZE}
                    />
                  </IconButton>
                </WithoutGenericClick>
              </div>
            )}
          </CardHeader>
          <CardContent className={wayfindingCardContentClass(closes)}>
            <div className={WAYFINDING_CARD_BODY_CLASS}>{children}</div>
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
          className={cn(WAYFINDING_ROW_CLASS, className)}
          {...props}
        >
          <div className={WAYFINDING_ROW_MARKS_CLASS}>
            <div className={WAYFINDING_ROW_START_CLASS} />
            <div className={WAYFINDING_ROW_LINE_CLASS} />
            <MapPin className={WAYFINDING_ROW_PIN_CLASS} />
          </div>

          <div className={WAYFINDING_ROW_FIELDS_CLASS}>
            <label className={WAYFINDING_ROW_FIELD_CLASS}>
              <Input
                aria-label={originLabel}
                value={originValue}
                onChange={(e) => onOriginChange?.(e.target.value)}
                placeholder={originPlaceholder}
                className={WAYFINDING_ROW_INPUT_CLASS}
              />
            </label>
            <label className={WAYFINDING_ROW_FIELD_CLASS}>
              <Input
                aria-label={destinationLabel}
                value={destinationValue}
                onChange={(e) => onDestinationChange?.(e.target.value)}
                placeholder={destinationPlaceholder}
                className={WAYFINDING_ROW_INPUT_CLASS}
              />
            </label>

            <WithoutGenericClick>
              <Button
                aria-label={swapLabel}
                size="icon"
                variant="ghost"
                className={WAYFINDING_ROW_SWAP_CLASS}
                onClick={() => {
                  trackEvent("WayfindingInputRow", "wayfinding_route_swapped");
                  onSwap?.();
                }}
                type="button"
              >
                <ArrowDownUp className={WAYFINDING_ROW_SWAP_ICON_CLASS} />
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
