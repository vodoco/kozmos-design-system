import React from "react";
import {
  ArrowDown,
  ArrowUp,
  MarkerPin01,
  Plus,
  SwitchVertical01,
  XClose,
} from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { DensityScope } from "../../theme/DensityScope";
import { useKozmosAnalytics } from "../../utils/analytics";
import { WithoutGenericClick } from "../../utils/generic-click";
import { useInputModality } from "../../utils/input-modality";
import { impliedLive } from "../../utils/live-region";
import { orderByGroup } from "../../recipes/option";
import {
  createRouteMove,
  focusRoutePoint,
  onLeaveRouteSteps,
  ROUTE_POINT_ACTION_ICON_CLASS,
  ROUTE_POINT_ACTIONS_CLASS,
  ROUTE_POINT_CLASS,
  ROUTE_POINT_FIELD_CLASS,
  ROUTE_POINT_GRIP,
  ROUTE_POINT_GRIP_CLASS,
  ROUTE_POINT_HANDLE_CLASS,
  ROUTE_POINT_HANDLE_STYLE,
  ROUTE_POINT_INPUT_CLASS,
  ROUTE_POINT_INPUT_ROOM_CLASS,
  ROUTE_POINT_INPUT_STYLE,
  ROUTE_POINT_LABEL_CLASS,
  ROUTE_POINT_LAST_ACTION_CLASS,
  ROUTE_POINT_LINE_OVER_CLASS,
  ROUTE_POINT_LINE_UNDER_CLASS,
  ROUTE_POINT_MARK_CLASS,
  ROUTE_POINT_PIN_CLASS,
  ROUTE_POINT_PLACE_CLASS,
  ROUTE_POINT_SEARCH_CLASS,
  ROUTE_POINTS_ADD_CLASS,
  ROUTE_POINTS_ADD_ICON_CLASS,
  ROUTE_POINTS_LIST_CLASS,
  ROUTE_POINTS_LIST_OF_PLACES_CLASS,
  ROUTE_POINTS_ROW_CLASS,
  ROUTE_POINTS_STATUS_CLASS,
  ROUTE_POINTS_SWAP_ICON_SIZE,
  routeActivePlace,
  routeFocusLost,
  routeNextPlace,
  routePointLabel,
  routePointLine,
  routePointMovedLabel,
  routePointMoveLabel,
  routePointNameClass,
  routePointPlaceholder,
  routePointRemoveLabel,
  routePointRingClass,
  routePointSaid,
  routePointsClass,
} from "../../recipes/route-points";
import { routingPointIsStop } from "../../recipes/routing-input-group";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { Listbox, listboxOptionId } from "../Listbox/Listbox";
import type { RoutingInputGroupProps } from "./RoutingInputGroup";

// useLayoutEffect warns on a server, where there is no focus to give.
const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** What the fields take beyond the typed points. */
export type RoutePointFieldsOwn =
  | "onEditPoint"
  | "editingPointId"
  | "query"
  | "options"
  | "onSelectPlace"
  | "onCancelEdit"
  | "statusText"
  | "onMovePoint"
  | "pointLabel"
  | "cancelEditLabel"
  | "movePointLabel"
  | "moveUpLabel"
  | "moveDownLabel"
  | "movedPointLabel";

const nothingFound: NonNullable<RoutingInputGroupProps["options"]> = [];

/**
 * RoutingInputGroup with each point a place in a field of its own (decision
 * 345), drawn while the group has `onEditPoint`. Internal: not exported from
 * the package.
 */
export const RoutePointFields = React.forwardRef<
  HTMLDivElement,
  RoutingInputGroupProps
>(
  (
    {
      className,
      surface,
      presentation,
      points,
      onPointChange,
      onEditPoint,
      editingPointId,
      onCancelEdit,
      query = "",
      options = nothingFound,
      onSelectPlace,
      statusText,
      onSwap,
      onAddPoint,
      onRemovePoint,
      onMovePoint,
      pointLabel = routePointLabel,
      swapLabel,
      addPointLabel = "Add a stop",
      removePointLabel = routePointRemoveLabel,
      cancelEditLabel,
      movePointLabel = routePointMoveLabel,
      moveUpLabel,
      moveDownLabel,
      movedPointLabel = routePointMovedLabel,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const modality = useInputModality();
    const list = React.useRef<HTMLDivElement>(null);
    const add = React.useRef<HTMLButtonElement>(null);
    const placesId = React.useId();
    const count = points.length;
    const edited = points.findIndex((point) => point.id === editingPointId);
    const editing = edited >= 0;

    // In the order the list draws them, which the arrows follow.
    const places = React.useMemo(() => orderByGroup(options), [options]);
    // The next search starts with none picked, though its words be the same.
    const search = JSON.stringify([editingPointId, query]);
    const [movedTo, setMovedTo] = React.useState<{
      place: string;
      search: string;
    } | null>(null);
    // Forgotten in an effect, as React 18 loses a store's change in a part
    // that sets its own state while it draws (`useInputModality`, above).
    React.useEffect(() => setMovedTo(null), [search]);
    const active = routeActivePlace(
      places,
      movedTo?.search === search ? movedTo.place : null,
      query,
    );
    const moveTo = (place: string | null) =>
      setMovedTo(place === null ? null : { place, search });

    const now = React.useRef({ edited, movedPointLabel, points });
    now.current = { edited, movedPointLabel, points };
    const order = JSON.stringify(points.map((point) => point.id));

    // What the focus goes back to, once the app has drawn what it was asked.
    const back = React.useRef<{ id: string; index: number } | null>(null);
    const drawnEdit = React.useRef(editingPointId);
    useLayoutEffect(() => {
      const rows = list.current;
      const was = back.current;
      const { edited, points } = now.current;
      const opened = edited >= 0 && drawnEdit.current !== editingPointId;
      drawnEdit.current = editingPointId;
      if (!rows || (edited >= 0 && !opened)) return;
      back.current = null;
      if (opened) focusRoutePoint(rows, edited);
      else if (was && routeFocusLost(rows)) {
        const at = points.findIndex((point) => point.id === was.id);
        if (!focusRoutePoint(rows, at < 0 ? was.index : at))
          add.current?.focus();
      }
    }, [editingPointId, order]);

    // Said once the app has moved the point, not when it is asked to.
    const moved = React.useRef<{
      id: string;
      to: number;
      by: number;
    } | null>(null);
    // The point whose handle was pressed: Move up and Move down stand in its
    // buttons' place.
    const [stepped, setStepped] = React.useState<string | null>(null);
    const moves = {
      move: (from: number, to: number) => {
        const { id } = points[from];
        trackEvent("RoutingInputGroup", "point_moved", { pointId: id });
        moved.current = { id, to, by: to - from };
        onMovePoint?.(id, to);
      },
      steps: (index: number | null) =>
        setStepped(index === null ? null : (points[index]?.id ?? null)),
    };
    const latest = React.useRef(moves);
    latest.current = moves;
    const [handle] = React.useState(() =>
      createRouteMove(() => latest.current),
    );
    const drawnSteps = React.useRef(stepped);
    useLayoutEffect(() => {
      const rows = list.current;
      const id = stepped ?? drawnSteps.current;
      drawnSteps.current = stepped;
      if (!rows || id === null) return;
      handle.refocus(
        rows,
        now.current.points.findIndex((point) => point.id === id),
      );
      if (stepped !== null)
        return onLeaveRouteSteps(rows, () => setStepped(null));
    }, [handle, stepped]);

    const [said, setSaid] = React.useState("");
    React.useEffect(() => {
      const was = moved.current;
      const { movedPointLabel, points } = now.current;
      moved.current = null;
      if (!was || points[was.to]?.id !== was.id) return;
      setSaid(movedPointLabel(points[was.to], was.to + 1, points.length));
      if (list.current) handle.refocus(list.current, was.to, was.by);
    }, [handle, order]);

    const cancel = () => {
      if (!editing) return;
      back.current = { id: points[edited].id, index: count };
      onCancelEdit?.(points[edited].id);
    };
    const choose = (place: string | null) => {
      const option = places.find((one) => one.value === place);
      if (!editing || !option || option.disabled) return;
      back.current = { id: points[edited].id, index: edited };
      onSelectPlace?.(points[edited].id, option);
    };

    const typed = (point: (typeof points)[number], label: string) => (
      <div className={ROUTE_POINT_SEARCH_CLASS}>
        <label className={ROUTE_POINT_INPUT_ROOM_CLASS}>
          <input
            type="text"
            role="combobox"
            aria-label={label}
            aria-autocomplete="list"
            aria-expanded={places.length > 0}
            aria-controls={places.length ? placesId : undefined}
            aria-activedescendant={listboxOptionId(placesId, places, active)}
            autoComplete="off"
            enterKeyHint="search"
            className={ROUTE_POINT_INPUT_CLASS}
            style={ROUTE_POINT_INPUT_STYLE}
            placeholder={routePointPlaceholder(point, edited, count)}
            value={query}
            onChange={(event) => onPointChange(point.id, event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp")
                moveTo(
                  routeNextPlace(
                    places,
                    active,
                    event.key === "ArrowDown" ? 1 : -1,
                  ),
                );
              else if (event.key === "Enter") choose(active);
              else if (event.key === "Escape" && onCancelEdit) cancel();
              else return;
              event.preventDefault();
            }}
          />
        </label>
        {onCancelEdit && (
          <IconButton
            type="button"
            emotion="neutral"
            className={ROUTE_POINT_LAST_ACTION_CLASS}
            aria-label={`${cancelEditLabel} ${label}`}
            onClick={cancel}
          >
            <XClose className={ROUTE_POINT_ACTION_ICON_CLASS} />
          </IconButton>
        )}
      </div>
    );

    const step = (
      by: 1 | -1,
      label: string | undefined,
      Arrow: typeof ArrowUp,
    ) => (
      <WithoutGenericClick>
        <IconButton
          type="button"
          emotion="neutral"
          aria-label={label}
          data-moves={by}
          onClick={(event) => handle.step(event, by)}
        >
          <Arrow className={ROUTE_POINT_ACTION_ICON_CLASS} />
        </IconButton>
      </WithoutGenericClick>
    );

    const chosen = (
      point: (typeof points)[number],
      index: number,
      label: string,
    ) => {
      const placeholder = routePointPlaceholder(point, index, count);
      const settled = count > 2 && !editing;
      const removable =
        settled && routingPointIsStop(index, count) && onRemovePoint;
      const movable = settled && onMovePoint;
      const stepping = movable && stepped === point.id;
      return (
        <div className={ROUTE_POINT_FIELD_CLASS}>
          <button
            type="button"
            className={ROUTE_POINT_PLACE_CLASS}
            aria-label={routePointSaid(point, label, placeholder)}
            onClick={() => {
              if (editing) onCancelEdit?.(points[edited].id);
              onEditPoint?.(point.id);
            }}
          >
            <span className={ROUTE_POINT_LABEL_CLASS}>
              {routePointLine(point, label)}
            </span>
            <span className={routePointNameClass(!!point.value)}>
              {point.value || placeholder}
            </span>
          </button>
          {stepping ? (
            <div
              key="steps"
              role="group"
              aria-label={movePointLabel(point)}
              data-steps=""
              className={ROUTE_POINT_ACTIONS_CLASS}
              onKeyDown={handle.stepsKeyDown}
            >
              {index > 0 && step(-1, moveUpLabel, ArrowUp)}
              {index < count - 1 && step(1, moveDownLabel, ArrowDown)}
            </div>
          ) : (
            (removable || movable) && (
              <div className={ROUTE_POINT_ACTIONS_CLASS}>
                {removable && (
                  <WithoutGenericClick>
                    <IconButton
                      type="button"
                      emotion="neutral"
                      aria-label={removePointLabel(point)}
                      onClick={() => {
                        trackEvent("RoutingInputGroup", "point_removed", {
                          pointId: point.id,
                        });
                        back.current = { id: point.id, index };
                        onRemovePoint(point.id);
                      }}
                    >
                      <XClose className={ROUTE_POINT_ACTION_ICON_CLASS} />
                    </IconButton>
                  </WithoutGenericClick>
                )}
                {movable && (
                  <WithoutGenericClick>
                    <IconButton
                      type="button"
                      emotion="neutral"
                      className={ROUTE_POINT_HANDLE_CLASS}
                      style={ROUTE_POINT_HANDLE_STYLE}
                      aria-label={movePointLabel(point)}
                      data-moves=""
                      onPointerDown={handle.pointerDown}
                      onKeyDown={handle.keyDown}
                      onPointerMove={handle.pointerMove}
                      onPointerUp={handle.pointerUp}
                      onPointerCancel={handle.pointerLost}
                      onLostPointerCapture={handle.pointerLost}
                      onClick={handle.click}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        className={ROUTE_POINT_GRIP_CLASS}
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeWidth="2.5"
                      >
                        <path d={ROUTE_POINT_GRIP} />
                      </svg>
                    </IconButton>
                  </WithoutGenericClick>
                )}
              </div>
            )
          )}
        </div>
      );
    };

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn(
            routePointsClass(presentation === "hosted", surface),
            className,
          )}
          {...props}
        >
          <div className={ROUTE_POINTS_ROW_CLASS}>
            <div ref={list} role="list" className={ROUTE_POINTS_LIST_CLASS}>
              {points.map((point, index) => {
                const label = point.label || pointLabel(index, count);
                const isLast = index === count - 1;
                return (
                  <div
                    key={point.id}
                    role="listitem"
                    data-point={point.id}
                    className={ROUTE_POINT_CLASS}
                  >
                    <span aria-hidden="true" className={ROUTE_POINT_MARK_CLASS}>
                      {index > 0 && (
                        <span className={ROUTE_POINT_LINE_OVER_CLASS} />
                      )}
                      {isLast && index > 0 ? (
                        <MarkerPin01 className={ROUTE_POINT_PIN_CLASS} />
                      ) : (
                        <span className={routePointRingClass(index === 0)} />
                      )}
                      {!isLast && (
                        <span className={ROUTE_POINT_LINE_UNDER_CLASS} />
                      )}
                    </span>
                    {index === edited
                      ? typed(point, label)
                      : chosen(point, index, label)}
                  </div>
                );
              })}
            </div>
            {count === 2 && onSwap && !editing && (
              <WithoutGenericClick>
                <IconButton
                  type="button"
                  variant="outline"
                  emotion="neutral"
                  aria-label={swapLabel}
                  onClick={() => {
                    trackEvent("RoutingInputGroup", "points_swapped", {});
                    onSwap();
                  }}
                >
                  <SwitchVertical01 size={ROUTE_POINTS_SWAP_ICON_SIZE} />
                </IconButton>
              </WithoutGenericClick>
            )}
          </div>
          {onAddPoint && !editing && (
            <WithoutGenericClick>
              <Button
                ref={add}
                type="button"
                variant="link"
                className={ROUTE_POINTS_ADD_CLASS}
                onClick={() => {
                  trackEvent("RoutingInputGroup", "point_added", {});
                  onAddPoint();
                }}
              >
                <span className={ROUTE_POINTS_ADD_ICON_CLASS}>
                  <Plus className={ROUTE_POINT_PIN_CLASS} />
                </span>
                {addPointLabel}
              </Button>
            </WithoutGenericClick>
          )}
          {editing && places.length > 0 && (
            <Listbox
              embedded
              id={placesId}
              aria-label={points[edited].label || pointLabel(edited, count)}
              className={ROUTE_POINTS_LIST_OF_PLACES_CLASS}
              tabIndex={-1}
              data-modality={modality}
              options={places}
              value=""
              activeValue={active}
              onActiveValueChange={moveTo}
              onValueChange={(_, option) => choose(option.value)}
            />
          )}
          {/* Each is on the page before its words (GAP-226). */}
          <div role="status" aria-live={impliedLive("status")}>
            {editing && statusText && (
              <p className={ROUTE_POINTS_STATUS_CLASS}>{statusText}</p>
            )}
          </div>
          <span
            role="status"
            aria-live={impliedLive("status")}
            className="sr-only"
          >
            {said}
          </span>
        </div>
      </DensityScope>
    );
  },
);
RoutePointFields.displayName = "RoutePointFields";
