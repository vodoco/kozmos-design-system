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
import type { ComboboxOption } from "../Combobox";
import { RoutePointFields, type RoutePointFieldsOwn } from "./RoutePointFields";

export interface RoutePoint {
  id: string;
  /** The words in its field: what was typed, or with `onEditPoint` the place's name. */
  value: string;
  placeholder?: string;
  /** Localized field identity, independent of the editable value or hint. */
  label?: string;
  /** Where the place is, drawn after the field's name while the group has `onEditPoint`: "Ground floor". */
  description?: string;
}

export interface RoutingInputGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** What the card sits on: solid by default, glass where the product asks for it. */
  surface?: SurfaceVariant;
  /** "standalone" draws the card; "hosted" draws the points alone, in a RouteSetupPanel or a sheet that is the card. */
  presentation?: "hosted" | "standalone";
  points: RoutePoint[];
  /** What is typed in a point's field. With `onEditPoint` it is the search's words, which the host keeps in `query`. */
  onPointChange: (id: string, value: string) => void;
  /**
   * With it each point is a place in a field of its own, and a press on the
   * field asks to change the place: set `editingPointId` to the point's id.
   * Without it each point is typed in where it stands.
   */
  onEditPoint?: (id: string) => void;
  /** The point whose place is being looked for. Its field is typed in, and takes the focus as it opens. */
  editingPointId?: string | null;
  /** The words typed in that field. */
  query?: string;
  /** The places offered under the points, as given: the host searches and ranks. `group` is the heading over them, `trailing` what one adds to the way. */
  options?: ComboboxOption[];
  /** A place was chosen for the point: give the point its name, and clear `editingPointId`. */
  onSelectPlace?: (id: string, place: ComboboxOption) => void;
  /** The search was given up, or another point pressed. Clear `editingPointId`, and take the point out if it never had a place. */
  onCancelEdit?: (id: string) => void;
  /** What the search has to say: that it is looking, or found nothing. */
  statusText?: string;
  onSwap?: () => void;
  /** Add a point before the last one. With `onEditPoint`, set `editingPointId` to it too. */
  onAddPoint?: () => void;
  onRemovePoint?: (id: string) => void;
  /** With three points or more, each has a handle that moves it: the point, and the index it goes to. Needs `onEditPoint`. */
  onMovePoint?: (id: string, index: number) => void;
  /** A point's name by where it stands, which changes as it is moved: "From", "Stop", "To". A point's own `label` comes first. Needs `onEditPoint`. */
  pointLabel?: (index: number, count: number) => string;
  swapLabel?: string;
  /** "Add route point" by default, and "Add a stop" with `onEditPoint`, where it is drawn. */
  addPointLabel?: string;
  /** "Remove" and the point's label, hint or value by default; with `onEditPoint`, and its place. */
  removePointLabel?: (point: RoutePoint) => string;
  /** The search's close: this, then the field's name. */
  cancelEditLabel?: string;
  /** A handle's name: "Move Coffee" by default. */
  movePointLabel?: (point: RoutePoint) => string;
  /** What a press on a handle gives, for who cannot drag. */
  moveUpLabel?: string;
  moveDownLabel?: string;
  /** Said once a point has moved: "Coffee moved to 2 of 4" by default. */
  movedPointLabel?: (
    point: RoutePoint,
    position: number,
    count: number,
  ) => string;
}

/** The points typed in where they stand, as the group draws them without `onEditPoint`. */
const TypedPoints = React.forwardRef<
  HTMLDivElement,
  Omit<RoutingInputGroupProps, RoutePointFieldsOwn>
>(
  (
    {
      className,
      surface,
      presentation,
      points,
      onPointChange,
      onSwap,
      onAddPoint,
      onRemovePoint,
      swapLabel,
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
          className={cn(
            routingInputGroupClass(surface, presentation === "hosted"),
            className,
          )}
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

TypedPoints.displayName = "TypedPoints";

const RoutingInputGroup = React.forwardRef<
  HTMLDivElement,
  RoutingInputGroupProps
>(
  (
    {
      surface = "solid",
      presentation = "standalone",
      onEditPoint,
      editingPointId = null,
      query = "",
      options,
      onSelectPlace,
      onCancelEdit,
      statusText,
      onMovePoint,
      pointLabel,
      swapLabel = "Swap route points",
      cancelEditLabel = "Cancel",
      movePointLabel,
      moveUpLabel = "Move up",
      moveDownLabel = "Move down",
      movedPointLabel,
      ...props
    },
    ref,
  ) => {
    const shared = { ...props, ref, surface, presentation, swapLabel };
    return onEditPoint ? (
      <RoutePointFields
        {...shared}
        onEditPoint={onEditPoint}
        editingPointId={editingPointId}
        query={query}
        options={options}
        onSelectPlace={onSelectPlace}
        onCancelEdit={onCancelEdit}
        statusText={statusText}
        onMovePoint={onMovePoint}
        pointLabel={pointLabel}
        cancelEditLabel={cancelEditLabel}
        movePointLabel={movePointLabel}
        moveUpLabel={moveUpLabel}
        moveDownLabel={moveDownLabel}
        movedPointLabel={movedPointLabel}
      />
    ) : (
      <TypedPoints {...shared} />
    );
  },
);

RoutingInputGroup.displayName = "RoutingInputGroup";

export { RoutingInputGroup };
