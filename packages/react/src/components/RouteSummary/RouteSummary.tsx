import React from "react";
import type { LiveStatusPresentation } from "@kozmos-ds/product-contracts";
import { cn } from "../../utils";
import { LiveStatusText } from "../../utils/live-status";
import { DIRECTION_SYMBOL_CLASS } from "../../recipes/direction-step";
import {
  ROUTE_SUMMARY_ACTIONS_CLASS,
  ROUTE_SUMMARY_ARRIVAL_CLASS,
  ROUTE_SUMMARY_BAR_END_CLASS,
  ROUTE_SUMMARY_DISTANCE_CLASS,
  ROUTE_SUMMARY_DURATION_CLASS,
  ROUTE_SUMMARY_END_CLASS,
  ROUTE_SUMMARY_ESTIMATE_CLASS,
  ROUTE_SUMMARY_ETA_CLASS,
  ROUTE_SUMMARY_ICON_CLASS,
  ROUTE_SUMMARY_LOCATION_CLASS,
  ROUTE_SUMMARY_NAME_ROOM_CLASS,
  ROUTE_SUMMARY_START_CLASS,
  ROUTE_SUMMARY_STATS_CLASS,
  ROUTE_SUMMARY_STATUS_CLASS,
  routeSummaryEstimateClass,
  routeSummaryHeadClass,
  routeSummaryNavigationClass,
  routeSummaryRowClass,
  routeSummaryTitleClass,
  routeSummaryWordsClass,
} from "../../recipes/route-summary";
import {
  ROUTE_SETUP_CLOSE_CLASS,
  ROUTE_SETUP_CLOSE_EMOTION,
  ROUTE_SETUP_CLOSE_ICON_SIZE,
  ROUTE_SETUP_CLOSE_VARIANT,
} from "../../recipes/route-setup-panel";
import type { SurfaceVariant } from "../../recipes/surface";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { DestinationImage } from "../../utils/navigation-presentation";
import { MapShellPanelContext } from "../AdaptiveMapShell/map-shell-panel";
import { XClose, NavigationPointer01 as Navigation } from "@kozmos-ds/icons";
import { DensityScope } from "../../theme/DensityScope";

interface RouteSummaryBaseProps extends React.HTMLAttributes<HTMLDivElement> {
  distanceText?: string;
  /** What the summary sits on: solid by default, glass where the product asks for it. */
  surface?: SurfaceVariant;
}

/**
 * The summary as it was: the estimate over the distance, and End as an icon in
 * the middle of the card's height when `onEndRoute` is passed.
 */
export interface RouteSummaryEstimateProps extends RouteSummaryBaseProps {
  distanceText: string;
  destination?: undefined;
  etaText: string;
  /** Ends the route. End is drawn only when it is passed, and only while `state` is `active` (decision 314). */
  onEndRoute?: () => void;
  onStartNavigation?: () => void;
  /**
   * How the route is travelled, before the time: drawn 24 in the theme's
   * primary, in the middle of a 32 box with nothing behind it (decision 315).
   * An `svg` in it is 24 whatever its own classes say.
   */
  transportModeIcon?: React.ReactNode;
  state?: "preview" | "active";
  endRouteLabel?: string;
  startNavigationLabel?: string;
}

/**
 * The navigation layout: the destination's name with End beside it in the
 * danger outline; the time, distance and arrival on one row; the caller's
 * progress — a `RouteProgressRail`, in the products — below, and the
 * journey's actions after it. Without `onEndRoute` it is the route preview:
 * no End, and Go and Details in `actions`, or, with `onClose`, directions to
 * read, with a close.
 */
export interface RouteSummaryNavigationProps extends RouteSummaryBaseProps {
  destination: string;
  /** The place's line under the destination, muted: "Store · Level 1 · Harbour Point Mall". */
  locationText?: string;
  /**
   * The destination's live status (decision 241, GAP-349), on the line
   * under its name, before `locationText`: its words in its emotion,
   * Available green, Busy red, Status unknown orange, and out of date grey
   * with its time, "Busy · As of 09:36". The place's
   * `POIPresentation.liveStatus`, passed as it is. Absent, as once it has
   * expired, nothing is drawn.
   */
  destinationStatus?: LiveStatusPresentation;
  /** Localized remaining estimate; omitted when the host cannot provide one. */
  durationText?: string;
  /** Decorative destination image; failures retain a same-size map-pin fallback. */
  destinationImage?: string;
  /**
   * Hosted content has no independent surface, radius, shadow or outer
   * padding. Unset, it is hosted in the map shell's panel and standalone
   * anywhere else (decision 43).
   */
  presentation?: "standalone" | "hosted";
  arrivalText?: string;
  endLabel?: string;
  /** Ends the route. End is drawn only when it is passed; the route preview leaves it out. */
  onEndRoute?: () => void;
  /**
   * Closes the directions: a close in End's place, for a route shown where
   * there is no live position, so no walk to end (decision 338). Not drawn
   * with `onEndRoute`.
   */
  onClose?: () => void;
  /** Names the close. */
  closeLabel?: string;
  progress?: React.ReactNode;
  /**
   * After the progress: the journey's actions — Previous and Next in static
   * wayfinding, Go and Details in the route preview. Drawn in equal columns in
   * reading order; a Kozmos Button here grows to two lines rather than
   * overflow, keeps its 44px, and reads unavailable through
   * `aria-disabled="true"`. The host owns what they do, when they are
   * unavailable, and announcing the new step.
   */
  actions?: React.ReactNode;
}

export type RouteSummaryProps =
  | RouteSummaryEstimateProps
  | RouteSummaryNavigationProps;

const RouteSummaryNavigation = React.forwardRef<
  HTMLDivElement,
  RouteSummaryNavigationProps
>(
  (
    {
      className,
      destination,
      locationText,
      destinationStatus,
      destinationImage,
      presentation: presentationProp,
      durationText,
      distanceText,
      arrivalText,
      endLabel = "End",
      progress,
      actions,
      surface = "solid",
      onEndRoute,
      onClose,
      closeLabel = "Close directions",
      ...props
    },
    ref,
  ) => {
    const inShellPanel = React.useContext(MapShellPanelContext);
    const presentation =
      presentationProp ?? (inShellPanel ? "hosted" : "standalone");
    // A line under the name: the destination's live status, its place, or both.
    const underName = Boolean(locationText || destinationStatus?.label);
    // On its own the summary is the card, and End is in its corner, level with
    // the name (decision 313); at the top of the map shell's panel, in that
    // panel's (decision 316, .kozmos-corner-sheet).
    const hosted = presentation === "hosted";
    const closes = Boolean(onClose && !onEndRoute);
    const hasButton = Boolean(onEndRoute) || closes;
    const corner = hasButton && !hosted;
    const heading = (
      <h2 className={routeSummaryTitleClass(corner, !underName)}>
        {destination}
      </h2>
    );
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn(
            routeSummaryNavigationClass(surface, hosted, hasButton),
            className,
          )}
          {...props}
          data-presentation={presentation}
        >
          <div className={routeSummaryHeadClass(hosted, corner, closes)}>
            {destinationImage && (
              <DestinationImage key={destinationImage} src={destinationImage} />
            )}
            {underName ? (
              <div className={ROUTE_SUMMARY_NAME_ROOM_CLASS}>
                {heading}
                <LiveStatusText
                  as="p"
                  status={destinationStatus}
                  className={ROUTE_SUMMARY_STATUS_CLASS}
                />
                {locationText && (
                  <p className={ROUTE_SUMMARY_LOCATION_CLASS}>{locationText}</p>
                )}
              </div>
            ) : (
              heading
            )}
            {onEndRoute && (
              <Button
                type="button"
                variant="outline"
                emotion="danger"
                size="sm"
                className={ROUTE_SUMMARY_END_CLASS}
                onClick={onEndRoute}
              >
                {endLabel}
              </Button>
            )}
            {closes && (
              <IconButton
                type="button"
                className={ROUTE_SETUP_CLOSE_CLASS}
                variant={ROUTE_SETUP_CLOSE_VARIANT}
                emotion={ROUTE_SETUP_CLOSE_EMOTION}
                aria-label={closeLabel}
                onClick={onClose}
              >
                <XClose aria-hidden="true" size={ROUTE_SETUP_CLOSE_ICON_SIZE} />
              </IconButton>
            )}
          </div>
          {(durationText || distanceText || arrivalText) && (
            <p className={ROUTE_SUMMARY_STATS_CLASS}>
              {durationText && (
                <span className={ROUTE_SUMMARY_DURATION_CLASS}>
                  {durationText}
                </span>
              )}
              {distanceText && <span>{distanceText}</span>}
              {arrivalText ? (
                <span className={ROUTE_SUMMARY_ARRIVAL_CLASS}>
                  {arrivalText}
                </span>
              ) : null}
            </p>
          )}
          {progress}
          {actions != null && actions !== false && (
            <div className={ROUTE_SUMMARY_ACTIONS_CLASS}>{actions}</div>
          )}
        </div>
      </DensityScope>
    );
  },
);
RouteSummaryNavigation.displayName = "RouteSummaryNavigation";

/**
 * The props as they can arrive: the types keep the layouts apart, and a caller
 * in JavaScript, or one that spreads what it has, may give the navigation
 * layout the estimate's as well.
 */
type ArrivingProps =
  | RouteSummaryEstimateProps
  | (RouteSummaryNavigationProps &
      Partial<
        Omit<RouteSummaryEstimateProps, keyof RouteSummaryNavigationProps>
      >);

const RouteSummary = React.forwardRef<HTMLDivElement, RouteSummaryProps>(
  (props: ArrivingProps, ref) => {
    // The estimate's own, taken off before either layout puts the rest on its
    // element: the navigation layout wrote them on the page (GAP-584).
    const {
      etaText,
      onStartNavigation,
      transportModeIcon,
      state = "active",
      endRouteLabel = "End route",
      startNavigationLabel = "Start navigation",
      surface = "solid",
      ...shared
    } = props;
    if (shared.destination !== undefined) {
      return <RouteSummaryNavigation ref={ref} surface={surface} {...shared} />;
    }
    const { className, distanceText, onEndRoute, ...rest } = shared;
    const ends = state === "active" && Boolean(onEndRoute);
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn(
            routeSummaryEstimateClass(
              surface,
              ends,
              Boolean(transportModeIcon),
            ),
            className,
          )}
          {...rest}
        >
          {/* Information Row */}
          <div className={routeSummaryRowClass(ends)}>
            <div className={routeSummaryWordsClass(ends)}>
              {transportModeIcon && (
                <div className={DIRECTION_SYMBOL_CLASS}>
                  {transportModeIcon}
                </div>
              )}
              <div className={ROUTE_SUMMARY_ESTIMATE_CLASS}>
                <span className={ROUTE_SUMMARY_ETA_CLASS}>{etaText}</span>
                <span className={ROUTE_SUMMARY_DISTANCE_CLASS}>
                  {distanceText}
                </span>
              </div>
            </div>
            {ends && (
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className={ROUTE_SUMMARY_BAR_END_CLASS}
                onClick={onEndRoute}
                aria-label={endRouteLabel}
              >
                <XClose
                  aria-hidden="true"
                  className={ROUTE_SUMMARY_ICON_CLASS}
                />
              </Button>
            )}
          </div>

          {/* Primary Action Row - if in preview mode */}
          {state === "preview" && onStartNavigation && (
            <Button
              type="button"
              size="lg"
              className={ROUTE_SUMMARY_START_CLASS}
              onClick={onStartNavigation}
            >
              <Navigation
                aria-hidden="true"
                className={ROUTE_SUMMARY_ICON_CLASS}
              />
              {startNavigationLabel}
            </Button>
          )}
        </div>
      </DensityScope>
    );
  },
);

RouteSummary.displayName = "RouteSummary";

export { RouteSummary };
