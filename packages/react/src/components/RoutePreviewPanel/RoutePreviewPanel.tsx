import React from "react";
import type {
  RouteOptionPresentation,
  RouteReadiness,
} from "@kozmos-ds/product-contracts";
import { ArrowLeft } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { impliedLive } from "../../utils/live-region";
import {
  EMOTION_FILLED_CLASSES,
  emotionSurfaceProperties,
} from "../../utils/emotion";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { RouteOptionCard } from "../RouteOptionCard";
import { DensityScope } from "../../theme/DensityScope";
import { PANEL_STATUS_BOX_CLASS } from "../../recipes/panel-status-box";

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
    const selected = options.filter((option) => option.selected);
    const selectedOption =
      selected.length === 1 && selected[0].available ? selected[0] : undefined;
    const validIds =
      options.every((option) => option.id.trim()) &&
      new Set(options.map((option) => option.id)).size === options.length;
    const ready = status === "ready" && validIds;
    // The destination row is the top of AdaptiveMapShell's panel when the
    // preview is its content: `kozmos-route-preview-first-row` tops its 16 up
    // to what the panel already leaves above it rather than adding 16 to it,
    // and keeps the grip's clearance (decision 14, owned-components.css). Its
    // top padding is that class's alone; a `p-4` or `pt-4` beside it would
    // outrank it. The options under it keep their 16.
    // Its fill is `kozmos-route-preview`'s: the background colour on its own,
    // and nothing in the shell's panel, whose surface, solid or glass, is the
    // one surface (decision 43). A `bg-background` would outrank it.

    const showsStatus = status !== "ready" && Boolean(statusContent);
    const statusIsAlert = status === "error" || status === "no-route";
    const statusBox = (
      <div className={PANEL_STATUS_BOX_CLASS}>{statusContent}</div>
    );

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <section
          ref={ref}
          aria-label="Route preview"
          className={cn(
            "kozmos-route-preview flex min-h-0 min-w-0 w-full flex-col text-foreground",
            className,
          )}
          data-route-status={status}
          {...props}
        >
          <header className="kozmos-route-preview-first-row border-b border-border px-4 pb-4">
            <p className="kozmos-muted-text text-xs font-semibold uppercase tracking-wide">
              {destinationLabel}
            </p>
            <h2 className="mt-1 truncate text-xl font-semibold tracking-tight">
              {destinationName}
            </h2>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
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
                <ul className="m-0 grid snap-x snap-mandatory auto-cols-[min(78%,14rem)] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain p-0 pb-3">
                  {options.map((option, index) => (
                    <li
                      className="list-none snap-start"
                      key={validIds ? option.id : index}
                    >
                      <RouteOptionCard
                        className="h-full"
                        disabled={!ready}
                        onSelect={onOptionSelect}
                        option={option}
                      />
                    </li>
                  ))}
                </ul>
                {options.length > 1 && optionsCountLabel && (
                  <p className="kozmos-muted-text text-xs">
                    {optionsCountLabel}
                  </p>
                )}
              </div>
            )}

            {/* Its own region, mounted before the notice (GAP-226). */}
            <div role="status" aria-live="polite">
              {alert && (
                <div
                  className={cn(
                    "mt-3 rounded-control px-3 py-2 text-sm",
                    EMOTION_FILLED_CLASSES,
                  )}
                  style={emotionSurfaceProperties("alert")}
                >
                  {alert}
                </div>
              )}
            </div>
          </div>

          {/* Back is black in the pale edge, as a place's buttons are, so Start
            is the one coloured button (decision 319). */}
          <footer className="kozmos-place-actions flex gap-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <IconButton
              aria-label={backLabel}
              onClick={onBack}
              type="button"
              variant="outline"
              emotion="neutral"
            >
              {/* Drawn pointing left; mirrored right to left, so Back points
                to the start edge (kozmos-route-preview-back-arrow). */}
              <ArrowLeft
                aria-hidden="true"
                className="kozmos-route-preview-back-arrow h-5 w-5"
              />
            </IconButton>
            <Button
              className="flex-1"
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
