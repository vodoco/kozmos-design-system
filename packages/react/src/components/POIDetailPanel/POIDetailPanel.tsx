import React from "react";
import type {
  POIAction,
  POIDetailsPresentation,
  POIPresentation,
  POISupplementaryAction,
} from "@kozmos-ds/product-contracts";
import { NavigationPointer01 as Navigation, X } from "@kozmos-ds/icons";
import { Bookmark, Heart, isKozmosIconKey } from "@kozmos-ds/icons";
import { cn, poiLocationLabel } from "../../utils";
import { travelEstimateBreakdownLabel } from "../../utils/travel-estimate";
import { impliedLive } from "../../utils/live-region";
import { scrollHorizontalWithKeyboard } from "../../utils/keyboard-scroll";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { Icon } from "../Icon";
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

function ActionMessage({ state }: { state?: POIActionState }) {
  const message = state?.message;
  const error = state?.messageTone === "error";
  const words = <p className="kozmos-poi-action-message">{message}</p>;
  // Each action keeps a status and an alert region mounted, empty, and its
  // message goes into one (GAP-226): a region inserted with its words may
  // not be said. The role's liveness said as well: an open popup hides
  // every box not marked aria-live (GAP-193). Empty, they take no room: the
  // card is a flex column with no gap.
  return (
    <>
      <div role="status" aria-live={impliedLive("status")}>
        {message && !error && words}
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

const px = (value: string) => parseFloat(value) || 0;
/** An element's width as its `width` and `max-inline-size` count it. */
const usedWidth = (element: Element) => px(getComputedStyle(element).width);
/** What an element adds to its parent's width: its margin box. */
function outerWidth(element: Element) {
  const style = getComputedStyle(element);
  const width = px(style.width);
  const edges =
    style.boxSizing === "border-box"
      ? 0
      : px(style.paddingLeft) +
        px(style.paddingRight) +
        px(style.borderLeftWidth) +
        px(style.borderRightWidth);
  return width + edges + px(style.marginLeft) + px(style.marginRight);
}
/** The width a strip's button may take: its content box, as `100%` reads it. */
function contentWidth(element: Element) {
  const style = getComputedStyle(element);
  const width = px(style.width);
  return style.boxSizing === "border-box"
    ? width -
        px(style.paddingLeft) -
        px(style.paddingRight) -
        px(style.borderLeftWidth) -
        px(style.borderRightWidth)
    : width;
}

/**
 * Go's words (decision 242, GAP-353): its label and the travel estimate on
 * one line, "Go · 1 min · 45 m", so Go is as tall as Share beside it. It
 * stacked the estimate under its label, and stood taller.
 *
 * An estimate that arrives after Go was drawn without one grows the button
 * from its label's width to the pair's, on the standard motion, and at once
 * under reduced motion; a place opened with its estimate known draws it at
 * once. Where the strip cannot hold Go on one line with its estimate, the
 * estimate goes before the label wraps: Go's name still says it.
 */
function POIGoLabel({
  label,
  estimate,
  busy,
}: {
  label: string;
  estimate?: string;
  /** Loading: the button draws its spinner before the pointer. */
  busy?: boolean;
}) {
  const root = React.useRef<HTMLSpanElement>(null);
  const [dropped, setDropped] = React.useState(false);
  // Derived from the renders, not an effect: the first render with the
  // estimate already knows to grow it.
  const [drawnBare, setDrawnBare] = React.useState(!estimate);
  if (!estimate && !drawnBare) setDrawnBare(true);

  // Whether Go, on one line with its estimate, is wider than the strip lets
  // a button be. Its one-line width is read with the strip's limit lifted
  // and put back before anything is painted; the estimate's own width is
  // read from its words, which keep it whether shown, growing or dropped.
  const measure = React.useCallback(() => {
    const go = root.current;
    const button = go?.closest("button");
    const strip = button?.closest(".kozmos-poi-actions");
    const box = go?.querySelector(".kozmos-poi-estimate");
    const words = go?.querySelector(".kozmos-poi-estimate-text");
    if (!button || !strip || !box || !words) return;
    const room = contentWidth(strip);
    button.setAttribute("data-measuring", "");
    const oneLine = usedWidth(button) - outerWidth(box) + outerWidth(words);
    button.removeAttribute("data-measuring");
    setDropped(room > 0 && oneLine > room + 0.01);
  }, []);

  useLayoutEffect(measure, [measure, label, estimate, busy]);

  // Again when the strip's width changes, and when the words do: a font
  // the host loads late, or a translation.
  const hasEstimate = Boolean(estimate);
  React.useEffect(() => {
    const go = root.current;
    const strip = go?.closest(".kozmos-poi-actions");
    if (!go || !strip || !hasEstimate || typeof ResizeObserver === "undefined")
      return;
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    go.querySelectorAll(
      ".kozmos-poi-go-label, .kozmos-poi-estimate-text",
    ).forEach((part) => observer.observe(part));
    return () => observer.disconnect();
  }, [measure, hasEstimate]);

  return (
    <span
      ref={root}
      className="kozmos-poi-go"
      data-estimate={estimate ? (dropped ? "dropped" : "shown") : undefined}
    >
      <span className="kozmos-poi-go-label">{label}</span>
      {estimate && (
        <small
          className="kozmos-poi-estimate"
          data-arrives={drawnBare || undefined}
        >
          <span>
            <span className="kozmos-poi-estimate-text">· {estimate}</span>
          </span>
        </small>
      )}
    </span>
  );
}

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
            <div className="kozmos-poi-header-actions">
              {poi.actions.filter(isToggle).map((action) => {
                const Icon = actionIcons[action];
                const state = actionStates[action];
                return (
                  <IconButton
                    key={action}
                    variant={state?.pressed ? "default" : "outline"}
                    emotion={state?.pressed ? "themed" : "neutral"}
                    aria-label={actionLabels[action]}
                    aria-pressed={state?.pressed ?? false}
                    disabled={state?.disabled}
                    isLoading={state?.loading}
                    onClick={() => onAction(action, poi.id)}
                    type="button"
                  >
                    <Icon aria-hidden="true" size={20} />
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
                  <X aria-hidden="true" size={20} />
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
                const estimate =
                  action === "navigate" ? details?.travelEstimate : undefined;
                return (
                  <Button
                    key={action}
                    className={cn(
                      "kozmos-poi-action",
                      action === "navigate" && "kozmos-poi-action-primary",
                    )}
                    data-has-estimate={Boolean(estimate) || undefined}
                    disabled={state?.disabled}
                    isLoading={state?.loading}
                    onClick={() => onAction(action, poi.id)}
                    type="button"
                    variant={action === "navigate" ? "default" : "outline"}
                    emotion={action === "navigate" ? "themed" : "neutral"}
                    // Said whole, "Go, 1 min, 45 m", whether the estimate is
                    // drawn or has given way for room (decision 242).
                    aria-label={
                      estimate
                        ? [
                            actionLabels[action],
                            estimate.durationLabel,
                            estimate.distanceLabel,
                            breakdownLabel,
                          ]
                            .filter(Boolean)
                            .join(", ")
                        : undefined
                    }
                  >
                    {action === "navigate" && (
                      <Navigation aria-hidden="true" size={24} />
                    )}
                    {action === "navigate" ? (
                      <POIGoLabel
                        label={actionLabels[action]}
                        busy={state?.loading}
                        estimate={
                          [estimate?.durationLabel, estimate?.distanceLabel]
                            .filter(Boolean)
                            .join(" · ") || undefined
                        }
                      />
                    ) : (
                      <span>{actionLabels[action]}</span>
                    )}
                  </Button>
                );
              })}
              {details?.supplementaryActions?.map(({ action, label }) => {
                const state = supplementaryActionStates[action];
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
                  >
                    {label}
                  </Button>
                );
              })}
              {hostActions.map(({ id, label, iconName, disabled }) => {
                const state = hostActionStates[id];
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
                  >
                    {iconName && isKozmosIconKey(iconName) && (
                      <Icon name={iconName} size="lg" />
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
                        <POIDetailAttribute item={service} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {details && (
                <POIDetailContent
                  key={poi.id}
                  details={details}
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
