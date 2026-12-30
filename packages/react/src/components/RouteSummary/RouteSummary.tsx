import React from "react";
import type { LiveStatusPresentation } from "@kozmos-ds/product-contracts";
import { cn } from "../../utils";
import { LiveStatusText } from "../../utils/live-status";
import { surfaceClass, type SurfaceVariant } from "../../recipes/surface";
import { Button } from "../Button";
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
 * no End, and Go and Details in `actions`.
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

const LAYOUT =
  "kozmos-corner-card flex w-full flex-col rounded-panel text-foreground shadow-overlay transition-all duration-300";
const PADDING = "kozmos-corner-pad p-4";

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
    const corner = Boolean(onEndRoute) && !hosted;
    const heading = (
      <h2
        className={cn(
          corner && "kozmos-corner-title",
          "kozmos-route-summary-destination m-0 text-xl font-semibold leading-tight text-foreground",
          !underName && "min-w-0 flex-1 basis-40",
        )}
      >
        {destination}
      </h2>
    );
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn(
            hosted
              ? cn(
                  "kozmos-reset flex w-full flex-col text-foreground",
                  onEndRoute && "kozmos-corner-sheet",
                )
              : cn(surfaceClass(surface), LAYOUT, PADDING),
            "gap-3",
            className,
          )}
          {...props}
          data-presentation={presentation}
        >
          <div
            className={cn(
              "flex flex-wrap justify-between gap-3",
              // Wrapped under a long name, End keeps the row's 12 under it.
              corner ? "kozmos-corner-row items-start gap-y-5" : "items-center",
              hosted && "kozmos-route-summary-head",
            )}
          >
            {destinationImage && (
              <DestinationImage key={destinationImage} src={destinationImage} />
            )}
            {underName ? (
              <div className="min-w-0 flex-1 basis-40">
                {heading}
                <LiveStatusText
                  as="p"
                  status={destinationStatus}
                  className="kozmos-route-summary-destination m-0 text-sm font-semibold"
                />
                {/* Muted, and on glass the foreground colour (decision 48). */}
                {locationText && (
                  <p className="kozmos-route-summary-destination kozmos-muted-text m-0 text-sm">
                    {locationText}
                  </p>
                )}
              </div>
            ) : (
              heading
            )}
            {onEndRoute && (
              // The Button's own corner, a rounded rectangle, not a pill
              // (decision 234, 1 Dec 2026): End is a button among buttons.
              <Button
                type="button"
                variant="outline"
                emotion="danger"
                size="sm"
                className="kozmos-corner-end h-auto min-h-11 max-w-full shrink-0 whitespace-normal [overflow-wrap:anywhere]"
                onClick={onEndRoute}
              >
                {endLabel}
              </Button>
            )}
          </div>
          {(durationText || distanceText || arrivalText) && (
            <p className="m-0 flex flex-wrap items-baseline gap-3 text-[15px] text-foreground">
              {durationText && (
                <span className="font-semibold">{durationText}</span>
              )}
              {distanceText && <span>{distanceText}</span>}
              {arrivalText ? (
                <span className="ms-auto">{arrivalText}</span>
              ) : null}
            </p>
          )}
          {progress}
          {actions != null && actions !== false && (
            <div className="kozmos-route-summary-actions">{actions}</div>
          )}
        </div>
      </DensityScope>
    );
  },
);
RouteSummaryNavigation.displayName = "RouteSummaryNavigation";

const RouteSummary = React.forwardRef<HTMLDivElement, RouteSummaryProps>(
  (props, ref) => {
    if (props.destination !== undefined) {
      return <RouteSummaryNavigation ref={ref} {...props} />;
    }
    const {
      className,
      etaText,
      distanceText,
      onEndRoute,
      onStartNavigation,
      transportModeIcon,
      state = "active",
      endRouteLabel = "End route",
      startNavigationLabel = "Start navigation",
      surface = "solid",
      ...rest
    } = props;
    // With End the card is one row, its button in the middle of its height and
    // as far from the top and the foot as from the side (decision 314).
    const ends = state === "active" && Boolean(onEndRoute);
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn(
            surfaceClass(surface),
            LAYOUT,
            ends
              ? cn(
                  "kozmos-corner-bar",
                  Boolean(transportModeIcon) && "kozmos-corner-bar-marked",
                )
              : PADDING,
            "gap-4",
            className,
          )}
          {...rest}
        >
          {/* Information Row */}
          <div
            className={
              ends
                ? "kozmos-corner-bar-row"
                : "flex justify-between items-start"
            }
          >
            <div
              className={
                ends ? "kozmos-corner-bar-words" : "flex items-center gap-3"
              }
            >
              {transportModeIcon && (
                <div className="kozmos-direction-symbol">
                  {transportModeIcon}
                </div>
              )}
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight text-foreground">
                  {etaText}
                </span>
                {/* Muted, and on glass the foreground colour (decision 48). */}
                <span className="kozmos-muted-text text-sm font-medium">
                  {distanceText}
                </span>
              </div>
            </div>
            {ends && (
              // At the Button's own corner, which the card's curve is parallel
              // to: no longer a circle.
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="kozmos-corner-bar-end"
                onClick={onEndRoute}
                aria-label={endRouteLabel}
              >
                <XClose aria-hidden="true" className="w-5 h-5" />
              </Button>
            )}
          </div>

          {/* Primary Action Row - if in preview mode */}
          {state === "preview" && onStartNavigation && (
            <Button
              type="button"
              size="lg"
              className="w-full h-12 rounded-pill font-semibold text-base shadow-raised"
              onClick={onStartNavigation}
            >
              <Navigation aria-hidden="true" className="w-5 h-5" />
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
