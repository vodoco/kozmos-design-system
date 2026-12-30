import React from "react";
import { cn } from "../../utils";
import { Button } from "../Button";
import { MarkerPin01 } from "@kozmos-ds/icons";
import { Combobox, type ComboboxOption } from "../Combobox";
import { DensityScope } from "../../theme/DensityScope";
import {
  ROUTE_LOCATION_CLASS,
  ROUTE_LOCATION_MAP_ICON_CLASS,
  ROUTE_LOCATION_PLACE_DESCRIPTION_CLASS,
  ROUTE_LOCATION_PLACE_LABEL_CLASS,
  ROUTE_LOCATION_PLACE_NAME_CLASS,
  ROUTE_LOCATION_PLACE_WORDS_CLASS,
  ROUTE_LOCATION_SEARCH_ACTION_CLASS,
  ROUTE_LOCATION_SEARCH_ACTIONS_CLASS,
  ROUTE_LOCATION_SEARCH_LABEL_CLASS,
  ROUTE_LOCATION_SEARCH_ROW_CLASS,
  routeLocationIsUsable,
  routeLocationMessage,
  routeLocationPlaceActionClass,
  routeLocationPlaceClass,
  routeLocationPlaceRowClass,
  routeLocationSuggestions,
  routeLocationSuggests,
} from "../../recipes/route-location-field";

export type RouteLocationStatus =
  | "idle"
  | "loading"
  | "ready"
  | "empty"
  | "error";

export interface RouteLocationFieldProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onSelect"
> {
  label: string;
  /** A host-resolved place. Its value is a stable entity ID, never the query. */
  location: ComboboxOption | null;
  query: string;
  options: ComboboxOption[];
  /** Local substring filtering by default. Host preserves the supplied search results and ranking. */
  filterMode?: "local" | "host";
  onQueryChange: (query: string) => void;
  onSelect: (location: ComboboxOption) => void;
  /** Host clears the resolved identity/query and owns focus restoration. */
  onClear: () => void;
  /** Begin replacing a resolved place. The host retains its identity until selection and owns focus. */
  onEdit?: () => void;
  /** While showing an unresolved draft, restore the host's retained place and focus. */
  onCancelEdit?: () => void;
  changeLabel?: string;
  cancelEditLabel?: string;
  clearSearchLabel?: string;
  onChooseMap?: () => void;
  /** A usable blue-dot position resolved by the host, or null when unavailable. No permission/position inference. */
  currentPosition?: ComboboxOption | null;
  currentPositionLabel?: string;
  status?: RouteLocationStatus;
  /** Localized explanation of loading, empty or error state. */
  statusText?: string;
  placeholder?: string;
  clearLabel?: string;
  openLabel?: string;
  closeLabel?: string;
  mapLabel?: string;
  emptyText?: string;
  disabled?: boolean;
}

/** Controlled place search or resolved-place display, without routing or asynchronous request ownership. */
export const RouteLocationField = React.forwardRef<
  HTMLDivElement,
  RouteLocationFieldProps
>(
  (
    {
      label,
      location,
      query,
      options,
      filterMode = "local",
      onQueryChange,
      onSelect,
      onClear,
      onEdit,
      onCancelEdit,
      changeLabel = "Change",
      cancelEditLabel = "Cancel",
      clearSearchLabel = "Clear search",
      onChooseMap,
      currentPosition,
      currentPositionLabel = "Current position",
      status = "idle",
      statusText,
      placeholder = "Search for a place",
      clearLabel = "Clear location",
      openLabel = "Open options",
      closeLabel = "Close options",
      mapLabel = "Select from the map",
      emptyText = "No locations found",
      disabled = false,
      className,
      ...props
    },
    ref,
  ) => {
    const inputId = React.useId();
    const edits = !!onEdit;
    const allowed = routeLocationSuggests(status);
    const suggestions = routeLocationSuggestions(options, allowed);
    const message = routeLocationMessage(status, statusText, emptyText);
    const actions = (
      <div className={ROUTE_LOCATION_SEARCH_ACTIONS_CLASS}>
        {!location && query && (
          <Button
            type="button"
            className={ROUTE_LOCATION_SEARCH_ACTION_CLASS}
            variant="ghost"
            disabled={disabled}
            onClick={onClear}
            onMouseDown={(event) => event.preventDefault()}
          >
            {clearSearchLabel}
          </Button>
        )}
        {!location && onCancelEdit && (
          <Button
            type="button"
            variant="ghost"
            className={ROUTE_LOCATION_SEARCH_ACTION_CLASS}
            disabled={disabled}
            onClick={onCancelEdit}
            onMouseDown={(event) => event.preventDefault()}
            aria-label={`${cancelEditLabel} ${label}`}
          >
            {cancelEditLabel}
          </Button>
        )}
      </div>
    );
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          {...props}
          ref={ref}
          className={cn(ROUTE_LOCATION_CLASS, className)}
        >
          {location ? (
            <div className={routeLocationPlaceClass(edits)}>
              <div className={routeLocationPlaceRowClass(edits)}>
                <span className={ROUTE_LOCATION_PLACE_LABEL_CLASS}>
                  {label}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  className={routeLocationPlaceActionClass(edits)}
                  aria-label={edits ? `${changeLabel} ${label}` : clearLabel}
                  disabled={disabled}
                  onClick={onEdit ?? onClear}
                >
                  {edits ? changeLabel : clearLabel}
                </Button>
              </div>
              <div className={ROUTE_LOCATION_PLACE_WORDS_CLASS}>
                <p className={ROUTE_LOCATION_PLACE_NAME_CLASS}>
                  {location.label}
                </p>
                {location.description && (
                  <p className={ROUTE_LOCATION_PLACE_DESCRIPTION_CLASS}>
                    {location.description}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className={ROUTE_LOCATION_SEARCH_ROW_CLASS}>
                <label
                  htmlFor={inputId}
                  className={ROUTE_LOCATION_SEARCH_LABEL_CLASS}
                >
                  {label}
                </label>
                {actions}
              </div>
              <Combobox
                popupLayout="inline"
                id={inputId}
                includeValueInAnalytics={false}
                aria-label={label}
                value=""
                inputValue={query}
                onInputValueChange={onQueryChange}
                options={suggestions}
                popupActions={[
                  ...(routeLocationIsUsable(currentPosition)
                    ? [
                        {
                          id: "current-position",
                          label: currentPositionLabel,
                          onAction: () => onSelect(currentPosition),
                        },
                      ]
                    : []),
                  ...(onChooseMap
                    ? [
                        {
                          id: "choose-map",
                          label: mapLabel,
                          icon: (
                            <MarkerPin01
                              className={ROUTE_LOCATION_MAP_ICON_CLASS}
                            />
                          ),
                          onAction: onChooseMap,
                        },
                      ]
                    : []),
                ]}
                filterOption={filterMode === "host" ? () => true : undefined}
                onValueChange={(_, option) => {
                  if (!disabled && allowed && option && !option.disabled)
                    onSelect(option);
                }}
                clearable={false}
                openLabel={openLabel}
                closeLabel={closeLabel}
                disabled={disabled}
                placeholder={placeholder}
                status={status === "error" ? "error" : "default"}
                helperText={message}
                emptyText={message ?? emptyText}
              />
            </>
          )}
        </div>
      </DensityScope>
    );
  },
);
RouteLocationField.displayName = "RouteLocationField";
