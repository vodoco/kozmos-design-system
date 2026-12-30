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
import {
  isPOIDetailToggle,
  POI_DETAIL_ACTIONS_CLASS,
  POI_DETAIL_ACTIONS_LABEL,
  POI_DETAIL_AVAILABILITY_CLASS,
  POI_DETAIL_BODY_CLASS,
  POI_DETAIL_BREAKDOWN_CLASS,
  POI_DETAIL_CHIP_CLASS,
  POI_DETAIL_CHIPS_CLASS,
  POI_DETAIL_CLASS,
  POI_DETAIL_CLOSE_LABEL,
  POI_DETAIL_ESTIMATE_CLASS,
  POI_DETAIL_GO_ICON_SIZE,
  POI_DETAIL_HEADER_CLASS,
  POI_DETAIL_HEADER_ICON_SIZE,
  POI_DETAIL_HOST_ICON_CLASS,
  POI_DETAIL_IDENTITY_CLASS,
  POI_DETAIL_INTRO_CLASS,
  POI_DETAIL_LOCATION_CLASS,
  POI_DETAIL_LOGO_CLASS,
  POI_DETAIL_MEDIA_NEXT_LABEL,
  POI_DETAIL_MEDIA_PREVIOUS_LABEL,
  POI_DETAIL_MEDIA_UNAVAILABLE_LABEL,
  POI_DETAIL_MESSAGE_CLASS,
  POI_DETAIL_READ_LESS_LABEL,
  POI_DETAIL_READ_MORE_LABEL,
  POI_DETAIL_RESTRICTIONS_CLASS,
  POI_DETAIL_RESTRICTIONS_HEADING,
  POI_DETAIL_SECTION_HEADING_CLASS,
  POI_DETAIL_SERVICES_HEADING,
  POI_DETAIL_TAGS_LABEL,
  POI_DETAIL_TITLE_CLASS,
  POI_DETAIL_WAIT_CLASS,
  poiDetailActionClass,
  poiDetailActionLook,
  poiDetailActionWords,
  poiDetailBreakdown,
  poiDetailHasBody,
  poiDetailHeaderActionsClass,
  poiDetailLocation,
  poiDetailMediaLabel,
  poiDetailMediaPositionLabel,
  poiDetailMessages,
  poiDetailRestriction,
  poiDetailSectionTag,
  poiDetailToggleLook,
  poiDetailWait,
  poiDetailWaitingName,
  revealInPOIActions,
} from "../../recipes/poi-detail-panel";
import { cn } from "../../utils";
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

function ActionMessage({ state }: { state?: POIActionState }) {
  const { status, alert } = poiDetailMessages(state);
  const wait = poiDetailWait(state);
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
        {status && <p className={POI_DETAIL_MESSAGE_CLASS}>{status}</p>}
        {wait && <p className={POI_DETAIL_WAIT_CLASS}>{wait}</p>}
      </div>
      <div role="alert" aria-live={impliedLive("alert")}>
        {alert && <p className={POI_DETAIL_MESSAGE_CLASS}>{alert}</p>}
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
      className={POI_DETAIL_LOGO_CLASS}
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
      actionsLabel = POI_DETAIL_ACTIONS_LABEL,
      actionStates = {},
      onAction,
      onSupplementaryAction,
      supplementaryActionStates = {},
      onHostAction,
      hostActionStates = {},
      icons,
      onClose,
      closeLabel = POI_DETAIL_CLOSE_LABEL,
      mediaLabel = poiDetailMediaLabel(poi.name),
      mediaPositionLabel = poiDetailMediaPositionLabel,
      mediaPreviousLabel = POI_DETAIL_MEDIA_PREVIOUS_LABEL,
      mediaNextLabel = POI_DETAIL_MEDIA_NEXT_LABEL,
      mediaUnavailableLabel = POI_DETAIL_MEDIA_UNAVAILABLE_LABEL,
      mediaControlsLabel,
      accessRestrictionsHeading = POI_DETAIL_RESTRICTIONS_HEADING,
      servicesHeading = POI_DETAIL_SERVICES_HEADING,
      readMoreLabel = POI_DETAIL_READ_MORE_LABEL,
      readLessLabel = POI_DETAIL_READ_LESS_LABEL,
      tagsLabel = POI_DETAIL_TAGS_LABEL,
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
    const locationLabel = poiDetailLocation(poi);
    const actions = poi.actions.filter((action) => !isPOIDetailToggle(action));
    const hostActions = details?.hostActions ?? [];
    const breakdownLabel = poiDetailBreakdown(actions, details?.travelEstimate);
    const SectionHeading = poiDetailSectionTag(titleLevel);
    const restriction = poiDetailRestriction(poi);
    const hasBody =
      React.Children.count(children) > 0 || poiDetailHasBody(poi, details);
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <article
          ref={root}
          aria-labelledby={titleId}
          className={cn(POI_DETAIL_CLASS, className)}
          data-presentation={presentation}
          {...props}
        >
          <header className={POI_DETAIL_HEADER_CLASS}>
            <div className={POI_DETAIL_IDENTITY_CLASS}>
              {poi.logo && <POILogo key={poi.logo.src} logo={poi.logo} />}
              <Heading
                level={titleLevel}
                className={POI_DETAIL_TITLE_CLASS}
                id={titleId}
              >
                {poi.name}
              </Heading>
            </div>
            <div className={poiDetailHeaderActionsClass(presentation)}>
              {poi.actions.filter(isPOIDetailToggle).map((action) => {
                const Icon = actionIcons[action];
                const state = actionStates[action];
                // While it waits, said with its name as every action's
                // wait is (decision 248), and its spinner in its icon's
                // place, never beside it.
                const wait = poiDetailWait(state);
                return (
                  <IconButton
                    key={action}
                    {...poiDetailToggleLook(state?.pressed)}
                    aria-label={
                      poiDetailWaitingName(actionLabels[action], wait) ??
                      actionLabels[action]
                    }
                    aria-pressed={state?.pressed ?? false}
                    disabled={state?.disabled}
                    isLoading={state?.loading}
                    onClick={() => onAction(action, poi.id)}
                    type="button"
                  >
                    {!state?.loading && (
                      <Icon
                        aria-hidden="true"
                        size={POI_DETAIL_HEADER_ICON_SIZE}
                      />
                    )}
                  </IconButton>
                );
              })}
              {onClose && (
                <IconButton
                  {...poiDetailToggleLook()}
                  aria-label={closeLabel}
                  onClick={onClose}
                  type="button"
                >
                  <XClose
                    aria-hidden="true"
                    size={POI_DETAIL_HEADER_ICON_SIZE}
                  />
                </IconButton>
              )}
            </div>
          </header>
          <div className={POI_DETAIL_LOCATION_CLASS}>
            {locationLabel && <p>{locationLabel}</p>}
            {poi.availabilityLabel && (
              <p
                className={POI_DETAIL_AVAILABILITY_CLASS}
                data-availability={poi.availability ?? "unknown"}
              >
                {poi.availabilityLabel}
              </p>
            )}
          </div>
          {poi.description && (
            <p className={POI_DETAIL_INTRO_CLASS}>{poi.description}</p>
          )}
          {(actions.length > 0 ||
            hostActions.length > 0 ||
            Boolean(details?.supplementaryActions?.length)) && (
            <div
              key={poi.id}
              className={POI_DETAIL_ACTIONS_CLASS}
              role="group"
              aria-label={actionsLabel}
              tabIndex={0}
              onKeyDown={scrollHorizontalWithKeyboard}
              onFocusCapture={revealInPOIActions}
            >
              {actions.map((action) => {
                const state = actionStates[action];
                const navigate = action === "navigate";
                const wait = poiDetailWait(state);
                const { second, name } = poiDetailActionWords({
                  action,
                  label: actionLabels[action],
                  wait,
                  estimate: details?.travelEstimate,
                  breakdownLabel,
                });
                return (
                  <Button
                    key={action}
                    className={poiDetailActionClass(navigate)}
                    disabled={state?.disabled}
                    isLoading={state?.loading}
                    onClick={() => onAction(action, poi.id)}
                    type="button"
                    {...poiDetailActionLook(navigate)}
                    aria-label={name}
                  >
                    {/* The spinner takes the arrow's place. */}
                    {navigate && !state?.loading && (
                      <Navigation
                        aria-hidden="true"
                        size={POI_DETAIL_GO_ICON_SIZE}
                      />
                    )}
                    <span>
                      {actionLabels[action]}
                      {second && (
                        <small className={POI_DETAIL_ESTIMATE_CLASS}>
                          {" "}
                          {second}
                        </small>
                      )}
                    </span>
                  </Button>
                );
              })}
              {details?.supplementaryActions?.map(({ action, label }) => {
                const state = supplementaryActionStates[action];
                const wait = poiDetailWait(state);
                return (
                  <Button
                    key={action}
                    className={poiDetailActionClass()}
                    {...poiDetailActionLook()}
                    type="button"
                    disabled={!onSupplementaryAction || state?.disabled}
                    isLoading={state?.loading}
                    onClick={() => onSupplementaryAction?.(action, poi.id)}
                    aria-label={poiDetailWaitingName(label, wait)}
                  >
                    {label}
                  </Button>
                );
              })}
              {hostActions.map(({ id, label, iconName, disabled }) => {
                const state = hostActionStates[id];
                const wait = poiDetailWait(state);
                const HostIcon = givenIcon(icons, iconName);
                return (
                  <Button
                    key={`host-${id}`}
                    className={poiDetailActionClass()}
                    {...poiDetailActionLook()}
                    type="button"
                    disabled={!onHostAction || disabled || state?.disabled}
                    isLoading={state?.loading}
                    onClick={() => onHostAction?.(id, poi.id)}
                    aria-label={poiDetailWaitingName(label, wait)}
                  >
                    {!state?.loading && HostIcon && (
                      <HostIcon
                        aria-hidden="true"
                        className={POI_DETAIL_HOST_ICON_CLASS}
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
            <p aria-hidden="true" className={POI_DETAIL_BREAKDOWN_CLASS}>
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
            <div className={POI_DETAIL_BODY_CLASS}>
              {restriction && (
                <section
                  aria-label={accessRestrictionsHeading}
                  className={POI_DETAIL_RESTRICTIONS_CLASS}
                >
                  {restriction}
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
                  <SectionHeading className={POI_DETAIL_SECTION_HEADING_CLASS}>
                    {servicesHeading}
                  </SectionHeading>
                  <ul className={POI_DETAIL_CHIPS_CLASS}>
                    {poi.services!.map((service) => (
                      <li className={POI_DETAIL_CHIP_CLASS} key={service.id}>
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
