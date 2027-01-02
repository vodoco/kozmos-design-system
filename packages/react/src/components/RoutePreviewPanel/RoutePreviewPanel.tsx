import React, { useEffect, useRef } from "react";
import type {
  RouteOptionPresentation,
  RouteReadiness,
} from "@kozmos-ds/product-contracts";
import { ArrowLeft } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { impliedLive } from "../../utils/live-region";
import { emotionSurfaceProperties } from "../../utils/emotion";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { RouteOptionCard } from "../RouteOptionCard";
import { DensityScope } from "../../theme/DensityScope";
import { PANEL_STATUS_BOX_CLASS } from "../../recipes/panel-status-box";
import {
  ROUTE_PREVIEW_ALERT_CLASS,
  ROUTE_PREVIEW_BACK_EMOTION,
  ROUTE_PREVIEW_BACK_ICON_CLASS,
  ROUTE_PREVIEW_BACK_VARIANT,
  ROUTE_PREVIEW_BODY_CLASS,
  ROUTE_PREVIEW_CAPTION_CLASS,
  ROUTE_PREVIEW_CLASS,
  ROUTE_PREVIEW_CONTINUE_CLASS,
  ROUTE_PREVIEW_COUNT_CLASS,
  ROUTE_PREVIEW_DESTINATION_CLASS,
  ROUTE_PREVIEW_FOOTER_CLASS,
  ROUTE_PREVIEW_HEADER_CLASS,
  ROUTE_PREVIEW_OPTION_CLASS,
  ROUTE_PREVIEW_OPTIONS_CLASS,
  keepRouteOptionsInSight,
  routePreviewChoice,
  routePreviewIsAlert,
  routePreviewOptionCardClass,
  routePreviewOptionsColumns,
} from "../../recipes/route-preview-panel";

export interface RoutePreviewPanelProps extends React.HTMLAttributes<HTMLElement> {
  destinationName: string;
  destinationLabel?: string;
  options: readonly RouteOptionPresentation[];
  status: RouteReadiness;
  onOptionSelect: (routeId: string) => void;
  onBack: () => void;
  onContinue: (routeId: string) => void;
  backLabel: string;
  continueLabel: string;
  optionsLabel?: string;
  optionsCountLabel?: string;
  statusContent?: React.ReactNode;
  alert?: React.ReactNode;
  selectedRouteAnnouncement?: string;
}

/**
 * Not in the SDK yet, so use it only when it is asked for by name: the ways to
 * a place to choose from, such as the quickest and a step-free one, before the
 * route is shown.
 */
const RoutePreviewPanel = React.forwardRef<HTMLElement, RoutePreviewPanelProps>(
  (
    {
      className,
      destinationName,
      destinationLabel = "To",
      options,
      status,
      onOptionSelect,
      onBack,
      onContinue,
      backLabel,
      continueLabel,
      optionsLabel = "Route options",
      optionsCountLabel,
      statusContent,
      alert,
      selectedRouteAnnouncement,
      ...props
    },
    ref,
  ) => {
    const { validIds, ready, selectedOption } = routePreviewChoice(
      options,
      status,
    );
    const showsStatus = status !== "ready" && Boolean(statusContent);
    const statusIsAlert = routePreviewIsAlert(status);
    // The options come and go with the status that takes their place.
    const list = useRef<HTMLUListElement>(null);
    useEffect(
      () => (list.current ? keepRouteOptionsInSight(list.current) : undefined),
      [showsStatus],
    );
    const statusBox = (
      <div className={PANEL_STATUS_BOX_CLASS}>{statusContent}</div>
    );

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <section
          ref={ref}
          aria-label="Route preview"
          className={cn(ROUTE_PREVIEW_CLASS, className)}
          data-route-status={status}
          {...props}
        >
          <header className={ROUTE_PREVIEW_HEADER_CLASS}>
            <p className={ROUTE_PREVIEW_CAPTION_CLASS}>{destinationLabel}</p>
            <h2 className={ROUTE_PREVIEW_DESTINATION_CLASS}>
              {destinationName}
            </h2>
          </header>

          <div className={ROUTE_PREVIEW_BODY_CLASS}>
            <p aria-live="polite" className="sr-only">
              {selectedRouteAnnouncement}
            </p>

            {/* The status box goes into a live region that is mounted, empty,
                before it (GAP-226): one inserted with its words may not be
                said. A status and an error each have their own, so an error
                after a status is inserted into the alert region. Said as
                well as implied: an open popup hides every box not marked
                aria-live (GAP-193). */}
            <div role="status" aria-live={impliedLive("status")}>
              {showsStatus && !statusIsAlert && statusBox}
            </div>
            <div role="alert" aria-live={impliedLive("alert")}>
              {showsStatus && statusIsAlert && statusBox}
            </div>
            {showsStatus ? null : (
              <div aria-label={optionsLabel} role="group">
                <ul
                  className={ROUTE_PREVIEW_OPTIONS_CLASS}
                  {...routePreviewOptionsColumns(options.length)}
                  ref={list}
                >
                  {options.map((option, index) => (
                    <li
                      className={ROUTE_PREVIEW_OPTION_CLASS}
                      key={validIds ? option.id : index}
                    >
                      <RouteOptionCard
                        className={routePreviewOptionCardClass(options.length)}
                        disabled={!ready}
                        onSelect={onOptionSelect}
                        option={option}
                      />
                    </li>
                  ))}
                </ul>
                {options.length > 1 && optionsCountLabel && (
                  <p className={ROUTE_PREVIEW_COUNT_CLASS}>
                    {optionsCountLabel}
                  </p>
                )}
              </div>
            )}

            {/* Its own region, mounted before the notice (GAP-226). */}
            <div role="status" aria-live="polite">
              {alert && (
                <div
                  className={ROUTE_PREVIEW_ALERT_CLASS}
                  style={emotionSurfaceProperties("alert")}
                >
                  {alert}
                </div>
              )}
            </div>
          </div>

          <footer className={ROUTE_PREVIEW_FOOTER_CLASS}>
            <IconButton
              aria-label={backLabel}
              onClick={onBack}
              type="button"
              variant={ROUTE_PREVIEW_BACK_VARIANT}
              emotion={ROUTE_PREVIEW_BACK_EMOTION}
            >
              <ArrowLeft
                aria-hidden="true"
                className={ROUTE_PREVIEW_BACK_ICON_CLASS}
              />
            </IconButton>
            <Button
              className={ROUTE_PREVIEW_CONTINUE_CLASS}
              disabled={!ready || !selectedOption}
              isLoading={status === "calculating"}
              onClick={() =>
                ready && selectedOption && onContinue(selectedOption.id)
              }
              type="button"
            >
              {continueLabel}
            </Button>
          </footer>
        </section>
      </DensityScope>
    );
  },
);

RoutePreviewPanel.displayName = "RoutePreviewPanel";

export { RoutePreviewPanel };
