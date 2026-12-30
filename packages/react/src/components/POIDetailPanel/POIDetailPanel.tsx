import React from "react";
import type {
  POIAction,
  POIDetailsPresentation,
  POIPresentation,
  POISupplementaryAction,
} from "@kozmos-ds/product-contracts";
import {
  Bookmark,
  Heart,
  NavigationPointer01 as Navigation,
  XClose,
  type KozmosIconComponent,
} from "@kozmos-ds/icons";
import { givenIcon } from "../../recipes/given-icon";
import { cn, poiLocationLabel } from "../../utils";
import { travelEstimateBreakdownLabel } from "../../utils/travel-estimate";
import { impliedLive } from "../../utils/live-region";
import { scrollHorizontalWithKeyboard } from "../../utils/keyboard-scroll";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { Heading } from "../Heading";
import { POIMediaGallery } from "../POIMediaGallery";
import {
  POIDetailAttribute,
  POIDetailContent,
  POIDetailSummaryStrip,
} from "./POIDetailContent";
import { DensityScope } from "../../theme/DensityScope";

export interface POIActionState {
  disabled?: boolean;
  loading?: boolean;
  /**
   * What the action is waiting for while `loading`, in the product's words
   * (decision 248): "Finding your location…", then "Finding your route…".
   * Go draws it under its label in its estimate's place, and is 56 tall
   * with or without it (decision 249); every action says it in its name
   * and politely as it changes. Blank, empty or white space, is none.
   */
  loadingLabel?: string;
  pressed?: boolean;
  message?: string;
  messageTone?: "status" | "error";
}

export interface POIDetailPanelProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "onAction"
> {
  poi: POIPresentation;
  /** Additive details; basic POI consumers do not need category-specific fields. */
  details?: POIDetailsPresentation;
  actionLabels: Readonly<Record<POIAction, string>>;
  /** Accessible name for the horizontally scrollable action group. */
  actionsLabel?: string;
  actionStates?: Partial<Record<POIAction, POIActionState>>;
  onAction: (action: POIAction, poiId: string) => void;
  /** Supplementary capabilities do not widen the required action label record. */
  onSupplementaryAction?: (
    action: POISupplementaryAction,
    poiId: string,
  ) => void;
  supplementaryActionStates?: Partial<
    Record<POISupplementaryAction, POIActionState>
  >;
  /**
   * Run one of the product's own actions, `details.hostActions` (GAP-130),
   * told its `id` and the POI's ID. They are drawn after the supplementary
   * actions in the same strip; without a handler they are drawn disabled.
   */
  onHostAction?: (actionId: string, poiId: string) => void;
  /** A host action's state, by its `id`: disabled, loading and a message, as a supplementary action's. */
  hostActionStates?: Readonly<Partial<Record<string, POIActionState>>>;
  /**
   * The icons the product's own actions and the place's tags draw, by the
   * `iconName` each gives: `{ "map-01": Map01, wifi: Wifi }`, the components
   * from `@kozmos-ds/icons`. The tags are `details.tags`, the items of
   * `details.groups` and the POI's `services`. The panel draws their icons
   * only from here; a name not given here draws no icon, and the label
   * stands alone. An item with an `iconUrl` draws that, and falls back to
   * its name's icon.
   *
   * Web only (decisions 140 and 290), as POIResultCard's `hostActionIcons`.
   * On the web a UI icon is a named import (decision 121), so an app bundles
   * the icons its places use: a lookup by name would bundle every icon a
   * name can reach, about 20 KB gzip, into any app that shows a place.
   * SwiftUI and Compose draw `iconName` by name themselves and take no such
   * map; the contract's `iconName` is the same on all three.
   */
  icons?: Readonly<Partial<Record<string, KozmosIconComponent>>>;
  onClose?: () => void;
  closeLabel?: string;
  mediaLabel?: string;
  mediaPositionLabel?: (current: number, total: number) => string;
  mediaPreviousLabel?: string;
  mediaNextLabel?: string;
  mediaUnavailableLabel?: string;
  mediaControlsLabel?: string;
  accessRestrictionsHeading?: string;
  servicesHeading?: string;
  readMoreLabel?: string;
  readLessLabel?: string;
  tagsLabel?: string;
  presentation?: "inline" | "sheet" | "panel";
  titleLevel?: 2 | 3;
  /**
   * The product's own content, drawn last in the body, inside its padding
   * and the card's scroll (GAP-131): a place's QR code on a desktop or
   * kiosk. It was dropped before.
   */
  children?: React.ReactNode;
}

const actionIcons = {
  favourite: Heart,
  bookmark: Bookmark,
};
const isToggle = (action: POIAction): action is "favourite" | "bookmark" =>
  action === "favourite" || action === "bookmark";

/**
 * What a loading action is waiting for, while it waits (decision 248).
 * Blank words, empty or white space, are none, as on SwiftUI and Compose.
 */
const waitFor = (state?: POIActionState) =>
  (state?.loading && state.loadingLabel?.trim() && state.loadingLabel) ||
  undefined;

function ActionMessage({ state }: { state?: POIActionState }) {
  const message = state?.message;
  const error = state?.messageTone === "error";
  const words = <p className="kozmos-poi-action-message">{message}</p>;
  const wait = waitFor(state);
  // Each action keeps a status and an alert region mounted, empty, and its
  // message goes into one (GAP-226): a region inserted with its words may
  // not be said. The role's liveness said as well: an open popup hides
  // every box not marked aria-live (GAP-193). Empty, they take no room: the
  // card is a flex column with no gap. A loading action's wait is said in
  // the status region too, and each phase as it changes: the action itself
  // takes no focus while it loads. Drawn in the action, so hidden here.
  return (
    <>
      <div role="status" aria-live={impliedLive("status")}>
        {message && !error && words}
        {wait && <p className="kozmos-poi-action-wait">{wait}</p>}
      </div>
      <div role="alert" aria-live={impliedLive("alert")}>
        {message && error && words}
      </div>
    </>
  );
}

function POILogo({ logo }: { logo: NonNullable<POIPresentation["logo"]> }) {
  const [failed, setFailed] = React.useState(false);
  if (failed) return null;
  return (
    <img
      alt={logo.alt}
      className="kozmos-reset kozmos-poi-logo"
      src={logo.src}
      onError={() => setFailed(true)}
    />
  );
}

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const POIDetailPanel = React.forwardRef<HTMLElement, POIDetailPanelProps>(
  (
    {
      className,
      poi,
      details,
      actionLabels,
      actionsLabel = "Place actions",
      actionStates = {},
      onAction,
      onSupplementaryAction,
      supplementaryActionStates = {},
      onHostAction,
      hostActionStates = {},
      icons,
      onClose,
      closeLabel = "Close details",
      mediaLabel = `${poi.name} photos`,
      mediaPositionLabel = (current, total) => `Image ${current} of ${total}`,
      mediaPreviousLabel = "Previous image",
      mediaNextLabel = "Next image",
      mediaUnavailableLabel = "Image unavailable",
      mediaControlsLabel,
      accessRestrictionsHeading = "Access restrictions",
      servicesHeading = "Service options",
      readMoreLabel = "Read more",
      readLessLabel = "Read less",
      tagsLabel = "Tags",
      presentation = "inline",
      titleLevel = 2,
      children,
      ...props
    },
    ref,
  ) => {
    const titleId = React.useId();
    const root = React.useRef<HTMLElement>(null);
    React.useImperativeHandle(ref, () => root.current!, []);
    useLayoutEffect(() => {
      // Preserve scroll through resize/content refresh, but a different place
      // starts at its identity. Focus remains the responsibility of the host.
      if (root.current) root.current.scrollTop = 0;
    }, [poi.id]);
    const locationLabel = poiLocationLabel(poi);
    const actions = poi.actions.filter((action) => !isToggle(action));
    const hostActions = details?.hostActions ?? [];
    // What the Navigate estimate includes (GAP-047): drawn under the strip
    // and said with the button's estimate, so only when Navigate carries it.
    const breakdownLabel = actions.includes("navigate")
      ? travelEstimateBreakdownLabel(details?.travelEstimate)
      : undefined;
    const SectionHeading = titleLevel === 2 ? "h3" : "h4";
    const hasRestriction =
      poi.accessRestrictions !== undefined &&
      poi.accessRestrictions !== "none" &&
      Boolean(poi.accessRestrictionsLabel);
    const hasContent = React.Children.count(children) > 0;
    const hasBody =
      hasContent ||
      hasRestriction ||
      poi.media.length > 0 ||
      Boolean(poi.services?.length) ||
      Boolean(
        details?.groups?.some((group) => group.items.length > 0) ||
        details?.openingHours ||
        details?.description?.preview ||
        details?.tags?.length,
      );
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <article
          ref={root}
          aria-labelledby={titleId}
          className={cn("kozmos-reset kozmos-poi-detail", className)}
          data-presentation={presentation}
          {...props}
        >
          <header className="kozmos-poi-header">
            <div className="kozmos-poi-identity">
              {poi.logo && <POILogo key={poi.logo.src} logo={poi.logo} />}
              <Heading
                level={titleLevel}
                className="kozmos-poi-title"
                id={titleId}
              >
                {poi.name}
              </Heading>
            </div>
            {/* On a card of its own they are in its corner (decision 313);
                in a sheet the corner is the sheet's. */}
            <div
              className={cn(
                "kozmos-poi-header-actions",
                presentation !== "sheet" && "kozmos-corner-end",
              )}
            >
              {poi.actions.filter(isToggle).map((action) => {
                const Icon = actionIcons[action];
                const state = actionStates[action];
                // While it waits, said with its name as every action's
                // wait is (decision 248), and its spinner in its icon's
                // place, never beside it.
                const wait = waitFor(state);
                return (
                  <IconButton
                    key={action}
                    variant={state?.pressed ? "default" : "outline"}
                    emotion={state?.pressed ? "themed" : "neutral"}
                    aria-label={
                      wait
                        ? `${actionLabels[action]} ${wait}`
                        : actionLabels[action]
                    }
                    aria-pressed={state?.pressed ?? false}
                    disabled={state?.disabled}
                    isLoading={state?.loading}
                    onClick={() => onAction(action, poi.id)}
                    type="button"
                  >
                    {!state?.loading && <Icon aria-hidden="true" size={20} />}
                  </IconButton>
                );
              })}
              {onClose && (
                <IconButton
                  variant="outline"
                  emotion="neutral"
                  aria-label={closeLabel}
                  onClick={onClose}
                  type="button"
                >
                  <XClose aria-hidden="true" size={20} />
                </IconButton>
              )}
            </div>
          </header>
          <div className="kozmos-poi-location">
            {locationLabel && <p>{locationLabel}</p>}
            {poi.availabilityLabel && (
              <p
                className="kozmos-poi-availability"
                data-availability={poi.availability ?? "unknown"}
              >
                {poi.availabilityLabel}
              </p>
            )}
          </div>
          {poi.description && (
            <p className="kozmos-poi-intro">{poi.description}</p>
          )}
          {(actions.length > 0 ||
            hostActions.length > 0 ||
            Boolean(details?.supplementaryActions?.length)) && (
            <div
              key={poi.id}
              className="kozmos-poi-actions"
              role="group"
              aria-label={actionsLabel}
              tabIndex={0}
              onKeyDown={scrollHorizontalWithKeyboard}
              onFocusCapture={(event) => {
                if (event.target === event.currentTarget) return;
                const target = event.target.getBoundingClientRect();
                const viewport = event.currentTarget.getBoundingClientRect();
                // Reveal the focused control and its ring within this strip only.
                // scrollIntoView would also move the panel/page ancestors.
                const delta =
                  target.left < viewport.left
                    ? target.left - viewport.left - 4
                    : target.right > viewport.right
                      ? target.right - viewport.right + 4
                      : 0;
                if (delta)
                  event.currentTarget.scrollBy({
                    left: delta,
                    behavior: "auto",
                  });
              }}
            >
              {actions.map((action) => {
                const state = actionStates[action];
                const navigate = action === "navigate";
                const estimate = navigate ? details?.travelEstimate : undefined;
                // While Go waits, the product's words take the estimate's
                // line and its place in Go's name (decision 248).
                const wait = waitFor(state);
                const second =
                  navigate && wait
                    ? wait
                    : estimate &&
                      [estimate.durationLabel, estimate.distanceLabel]
                        .filter(Boolean)
                        .join(" · ");
                return (
                  <Button
                    key={action}
                    className={cn(
                      "kozmos-poi-action",
                      navigate && "kozmos-poi-action-primary",
                    )}
                    disabled={state?.disabled}
                    isLoading={state?.loading}
                    onClick={() => onAction(action, poi.id)}
                    type="button"
                    variant={navigate ? "default" : "outline"}
                    emotion={navigate ? "themed" : "neutral"}
                    aria-label={
                      wait
                        ? `${actionLabels[action]} ${wait}`
                        : estimate
                          ? [
                              actionLabels[action],
                              estimate.durationLabel,
                              estimate.distanceLabel,
                              breakdownLabel,
                            ]
                              .filter(Boolean)
                              .join(" ")
                          : undefined
                    }
                  >
                    {/* The spinner takes the arrow's place. */}
                    {navigate && !state?.loading && (
                      <Navigation aria-hidden="true" size={24} />
                    )}
                    <span>
                      {actionLabels[action]}
                      {second && (
                        <small className="kozmos-poi-estimate"> {second}</small>
                      )}
                    </span>
                  </Button>
                );
              })}
              {details?.supplementaryActions?.map(({ action, label }) => {
                const state = supplementaryActionStates[action];
                const wait = waitFor(state);
                return (
                  <Button
                    key={action}
                    className="kozmos-poi-action"
                    variant="outline"
                    emotion="neutral"
                    type="button"
                    disabled={!onSupplementaryAction || state?.disabled}
                    isLoading={state?.loading}
                    onClick={() => onSupplementaryAction?.(action, poi.id)}
                    aria-label={wait && `${label} ${wait}`}
                  >
                    {label}
                  </Button>
                );
              })}
              {hostActions.map(({ id, label, iconName, disabled }) => {
                const state = hostActionStates[id];
                const wait = waitFor(state);
                const HostIcon = givenIcon(icons, iconName);
                return (
                  <Button
                    key={`host-${id}`}
                    className="kozmos-poi-action"
                    variant="outline"
                    emotion="neutral"
                    type="button"
                    disabled={!onHostAction || disabled || state?.disabled}
                    isLoading={state?.loading}
                    onClick={() => onHostAction?.(id, poi.id)}
                    aria-label={wait && `${label} ${wait}`}
                  >
                    {!state?.loading && HostIcon && (
                      <HostIcon
                        aria-hidden="true"
                        className="h-6 w-6 text-current"
                      />
                    )}
                    {label}
                  </Button>
                );
              })}
            </div>
          )}
          {breakdownLabel && (
            // Said as part of Navigate's name, after its time, so hidden here
            // rather than heard twice.
            <p aria-hidden="true" className="kozmos-poi-estimate-breakdown">
              {breakdownLabel}
            </p>
          )}
          {poi.actions.map((action) => (
            <ActionMessage key={action} state={actionStates[action]} />
          ))}
          {details?.supplementaryActions?.map(({ action }) => (
            <ActionMessage
              key={action}
              state={supplementaryActionStates[action]}
            />
          ))}
          {hostActions.map(({ id }) => (
            <ActionMessage key={`host-${id}`} state={hostActionStates[id]} />
          ))}
          {details && <POIDetailSummaryStrip details={details} />}
          {hasBody && (
            <div className="kozmos-poi-body">
              {poi.accessRestrictions !== undefined &&
                poi.accessRestrictions !== "none" &&
                poi.accessRestrictionsLabel && (
                  <section
                    aria-label={accessRestrictionsHeading}
                    className="kozmos-reset kozmos-poi-restrictions"
                  >
                    {poi.accessRestrictionsLabel}
                  </section>
                )}
              <POIMediaGallery
                key={`media-${poi.id}`}
                label={mediaLabel}
                media={poi.media}
                positionLabel={mediaPositionLabel}
                previousLabel={mediaPreviousLabel}
                nextLabel={mediaNextLabel}
                unavailableLabel={mediaUnavailableLabel}
                controlsLabel={mediaControlsLabel}
              />
              {Boolean(poi.services?.length) && (
                <section aria-label={servicesHeading}>
                  <SectionHeading className="kozmos-poi-section-heading">
                    {servicesHeading}
                  </SectionHeading>
                  <ul className="kozmos-poi-chips">
                    {poi.services!.map((service) => (
                      <li className="kozmos-reset" key={service.id}>
                        <POIDetailAttribute item={service} icons={icons} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {details && (
                <POIDetailContent
                  key={poi.id}
                  details={details}
                  icons={icons}
                  titleLevel={titleLevel}
                  readMoreLabel={readMoreLabel}
                  readLessLabel={readLessLabel}
                  tagsLabel={tagsLabel}
                />
              )}
              {children}
            </div>
          )}
        </article>
      </DensityScope>
    );
  },
);

POIDetailPanel.displayName = "POIDetailPanel";
export { POIDetailPanel };
