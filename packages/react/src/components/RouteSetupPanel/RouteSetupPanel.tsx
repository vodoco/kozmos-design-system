import React from "react";
import { XClose } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import type { SurfaceVariant } from "../../recipes/surface";
import {
  ROUTE_SETUP_CLOSE_CLASS,
  ROUTE_SETUP_CLOSE_EMOTION,
  ROUTE_SETUP_CLOSE_ICON_SIZE,
  ROUTE_SETUP_CLOSE_VARIANT,
  ROUTE_SETUP_CONTINUE_CLASS,
  ROUTE_SETUP_DESCRIPTION_CLASS,
  ROUTE_SETUP_TITLES_CLASS,
  routeSetupHeaderClass,
  routeSetupActionsClass,
  routeSetupPanelClass,
  routeSetupTitleClass,
} from "../../recipes/route-setup-panel";
import { DensityScope } from "../../theme/DensityScope";

export interface RouteSetupPanelProps extends React.HTMLAttributes<HTMLElement> {
  /** Host has resolved and validated every required route point. Text alone is not readiness. */
  ready: boolean;
  pending?: boolean;
  title?: string;
  description?: string;
  continueLabel?: string;
  closeLabel?: string;
  /** Left out, there is no Continue: a step that ends by itself, such as choosing a stop. */
  onContinue?: () => void;
  /** Remains available while pending; the host cancels requests and restores focus. */
  onClose: () => void;
  children: React.ReactNode;
  presentation?: "hosted" | "standalone";
  surface?: SurfaceVariant;
}

/** Setup content for an existing sheet. Hosts resolved-place fields; never calculates routes or owns dismissal. */
export const RouteSetupPanel = React.forwardRef<
  HTMLElement,
  RouteSetupPanelProps
>(
  (
    {
      ready,
      pending = false,
      title = "Set up a route",
      description,
      continueLabel = "Continue",
      closeLabel = "Close route setup",
      onContinue,
      onClose,
      children,
      presentation = "hosted",
      surface = "solid",
      className,
      ...props
    },
    ref,
  ) => {
    const titleId = React.useId();
    const standalone = presentation === "standalone";
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <section
          ref={ref}
          aria-labelledby={titleId}
          {...props}
          data-presentation={presentation}
          className={cn(routeSetupPanelClass(standalone, surface), className)}
        >
          <header className={routeSetupHeaderClass(standalone)}>
            <div className={ROUTE_SETUP_TITLES_CLASS}>
              <h2 id={titleId} className={routeSetupTitleClass(standalone)}>
                {title}
              </h2>
              {description && (
                <p className={ROUTE_SETUP_DESCRIPTION_CLASS}>{description}</p>
              )}
            </div>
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
          </header>
          {children}
          {onContinue && (
            <div className={routeSetupActionsClass(standalone)}>
              <Button
                type="button"
                className={ROUTE_SETUP_CONTINUE_CLASS}
                disabled={!ready || pending}
                aria-busy={pending || undefined}
                onClick={() => {
                  if (ready && !pending) onContinue();
                }}
              >
                {continueLabel}
              </Button>
            </div>
          )}
        </section>
      </DensityScope>
    );
  },
);
RouteSetupPanel.displayName = "RouteSetupPanel";
