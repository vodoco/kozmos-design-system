import React from "react";
import { cn } from "../../utils";
import { surfaceClass, type SurfaceVariant } from "../../recipes/surface";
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
      removePointLabel = (point) =>
        `Remove ${point.label || point.placeholder || point.value || "route point"}`,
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
          className={cn(
            `flex items-start gap-3 w-full ${surfaceClass(surface)} p-4 rounded-panel shadow-overlay transition-all duration-300`,
            className,
          )}
          {...props}
        >
          {/* The points: a mark, its field and its remove */}
          <div className="min-w-0 flex flex-col gap-3 grow">
            {points.map((point, index) => (
              <div key={point.id} className="flex items-center gap-2">
                {/* The point's mark stands in the middle of its own row, and
                  the line to the next is drawn in halves that meet between
                  the two, 8 clear of each mark, so both follow a row of any
                  height (decision 320). */}
                <span className="relative me-1 flex w-4 shrink-0 items-center justify-center self-stretch">
                  {index > 0 && (
                    <span
                      className={cn(
                        "absolute inset-x-[7px] -top-1.5 rounded-b-pill bg-border",
                        index === points.length - 1
                          ? "bottom-[calc(50%+1rem)]"
                          : "bottom-[calc(50%+15px)]",
                      )}
                    />
                  )}
                  {index === points.length - 1 ? (
                    <MapPin className="h-4 w-4 shrink-0 text-primary" />
                  ) : (
                    <span
                      className={cn(
                        "h-3.5 w-3.5 shrink-0 rounded-pill border-2",
                        index === 0
                          ? "border-primary bg-primary/20"
                          : "border-muted-foreground",
                      )}
                    />
                  )}
                  {index < points.length - 1 && (
                    <span className="absolute inset-x-[7px] -bottom-1.5 top-[calc(50%+15px)] rounded-t-pill bg-border" />
                  )}
                </span>
                {/* A field keeps the control radius and the standard focus ring,
                  as every other field does. Until 2026-09-22 this one was
                  rounded-panel (24) and drew no ring (ring-0): the only field
                  in the system with no visible focus. */}
                <Input
                  aria-label={
                    point.label ||
                    (index === 0
                      ? "Origin"
                      : index === points.length - 1
                        ? "Destination"
                        : `Stop ${index}`)
                  }
                  value={point.value}
                  onChange={(e) => onPointChange(point.id, e.target.value)}
                  placeholder={
                    point.placeholder ||
                    (index === 0
                      ? "Choose Starting Point"
                      : "Choose Destination")
                  }
                  // 40 tall on a wash with no edge. The owned classes draw it
                  // in WebKit, which applies no scoped utility to an <input>
                  // (GAP-174); the utilities stay, as the wash is a raw colour
                  // with no role, and tokens:raw:check counts it here.
                  className="kozmos-washed-field kozmos-routing-input h-10 text-sm bg-black/5 dark:bg-white/10 border-transparent focus-visible:bg-black/10 dark:focus-visible:bg-white/20 transition-all duration-300"
                />
                {points.length > 2 &&
                  index > 0 &&
                  index < points.length - 1 &&
                  onRemovePoint && (
                    <WithoutGenericClick>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="w-11 h-11 shrink-0 text-muted-foreground hover:text-destructive-text"
                        onClick={() => handleRemove(point.id)}
                        aria-label={removePointLabel(point)}
                      >
                        <XClose className="w-4 h-4" />
                      </Button>
                    </WithoutGenericClick>
                  )}
              </div>
            ))}
          </div>

          {/* Vertical Actions (Swap/Add) */}
          <div className="flex flex-col gap-2 shrink-0 justify-center">
            {points.length === 2 && onSwap && (
              <WithoutGenericClick>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="w-11 h-11 mt-6 shrink-0 bg-secondary hover:bg-secondary/80 text-foreground"
                  onClick={handleSwap}
                  aria-label={swapLabel}
                >
                  <ArrowDownUp className="w-4 h-4" />
                </Button>
              </WithoutGenericClick>
            )}
            {onAddPoint && (
              <WithoutGenericClick>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "w-11 h-11 shrink-0 text-muted-foreground",
                    points.length === 2 ? "mt-5" : "mt-0",
                  )}
                  onClick={handleAdd}
                  aria-label={addPointLabel}
                >
                  <Plus className="w-4 h-4" />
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
