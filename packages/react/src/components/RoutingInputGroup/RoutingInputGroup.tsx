import React from "react";
import { cn } from "../../utils";
import type { SurfaceVariant } from "../../recipes/surface";
import {
  ROUTING_ACTIONS_CLASS,
  ROUTING_FIELD_CLASS,
  ROUTING_FIELD_ROW_CLASS,
  ROUTING_FIELDS_CLASS,
  ROUTING_ICON_CLASS,
  ROUTING_INPUT_CLASS,
  ROUTING_LINE_UNDER_CLASS,
  ROUTING_MARK_CLASS,
  ROUTING_PIN_CLASS,
  ROUTING_REMOVE_CLASS,
  ROUTING_SWAP_CLASS,
  routingAddClass,
  routingInputGroupClass,
  routingLineOverClass,
  routingPointIsStop,
  routingPointLabel,
  routingPointPlaceholder,
  routingRemoveLabel,
  routingRingClass,
} from "../../recipes/routing-input-group";
import { Input } from "../Input";
import { Button } from "../Button";
import {
  SwitchVertical01 as ArrowDownUp,
  Plus,
  XClose,
  MarkerPin01 as MapPin,
} from "@kozmos-ds/icons";
import { useKozmosAnalytics } from "../../utils/analytics";
import { WithoutGenericClick } from "../../utils/generic-click";
import { DensityScope } from "../../theme/DensityScope";

export interface RoutePoint {
  id: string;
  value: string;
  placeholder?: string;
  /** Localized field identity, independent of the editable value or hint. */
  label?: string;
}

export interface RoutingInputGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** What the card sits on: solid by default, glass where the product asks for it. */
  surface?: SurfaceVariant;
  points: RoutePoint[];
  onPointChange: (id: string, value: string) => void;
  onSwap?: () => void;
  onAddPoint?: () => void;
  onRemovePoint?: (id: string) => void;
  swapLabel?: string;
  addPointLabel?: string;
  removePointLabel?: (point: RoutePoint) => string;
}

const RoutingInputGroup = React.forwardRef<
  HTMLDivElement,
  RoutingInputGroupProps
>(
  (
    {
      className,
      surface = "solid",
      points,
      onPointChange,
      onSwap,
      onAddPoint,
      onRemovePoint,
      swapLabel = "Swap route points",
      addPointLabel = "Add route point",
      removePointLabel = routingRemoveLabel,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();

    const handleSwap = () => {
      trackEvent("RoutingInputGroup", "points_swapped", {});
      onSwap?.();
    };

    const handleAdd = () => {
      trackEvent("RoutingInputGroup", "point_added", {});
      onAddPoint?.();
    };

    const handleRemove = (id: string) => {
      trackEvent("RoutingInputGroup", "point_removed", { pointId: id });
      onRemovePoint?.(id);
    };

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn(routingInputGroupClass(surface), className)}
          {...props}
        >
          <div className={ROUTING_FIELDS_CLASS}>
            {points.map((point, index) => (
              <div key={point.id} className={ROUTING_FIELD_ROW_CLASS}>
                <span className={ROUTING_MARK_CLASS}>
                  {index > 0 && (
                    <span
                      className={routingLineOverClass(
                        index === points.length - 1,
                      )}
                    />
                  )}
                  {index === points.length - 1 ? (
                    <MapPin className={ROUTING_PIN_CLASS} />
                  ) : (
                    <>
                      <span className={routingRingClass(index === 0)} />
                      <span className={ROUTING_LINE_UNDER_CLASS} />
                    </>
                  )}
                </span>
                <label className={ROUTING_FIELD_CLASS}>
                  <Input
                    aria-label={routingPointLabel(point, index, points.length)}
                    value={point.value}
                    onChange={(e) => onPointChange(point.id, e.target.value)}
                    placeholder={routingPointPlaceholder(point, index)}
                    className={ROUTING_INPUT_CLASS}
                  />
                </label>
                {routingPointIsStop(index, points.length) && onRemovePoint && (
                  <WithoutGenericClick>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={ROUTING_REMOVE_CLASS}
                      onClick={() => handleRemove(point.id)}
                      aria-label={removePointLabel(point)}
                    >
                      <XClose className={ROUTING_ICON_CLASS} />
                    </Button>
                  </WithoutGenericClick>
                )}
              </div>
            ))}
          </div>

          {/* Vertical Actions (Swap/Add) */}
          <div className={ROUTING_ACTIONS_CLASS}>
            {points.length === 2 && onSwap && (
              <WithoutGenericClick>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={ROUTING_SWAP_CLASS}
                  onClick={handleSwap}
                  aria-label={swapLabel}
                >
                  <ArrowDownUp className={ROUTING_ICON_CLASS} />
                </Button>
              </WithoutGenericClick>
            )}
            {onAddPoint && (
              <WithoutGenericClick>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={routingAddClass(points.length)}
                  onClick={handleAdd}
                  aria-label={addPointLabel}
                >
                  <Plus className={ROUTING_ICON_CLASS} />
                </Button>
              </WithoutGenericClick>
            )}
          </div>
        </div>
      </DensityScope>
    );
  },
);

RoutingInputGroup.displayName = "RoutingInputGroup";

export { RoutingInputGroup };
