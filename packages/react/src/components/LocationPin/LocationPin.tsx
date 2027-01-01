import React from "react";
import { Check, CloudOff, SkipForward, SlashCircle01 } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import { DensityScope } from "../../theme/DensityScope";
import { useDoubleTapGate } from "../../utils/double-tap";
import {
  LOCATION_PIN_CLASS,
  LOCATION_PIN_GLYPH_BOX,
  LOCATION_PIN_LABEL_CLASS,
  LOCATION_PIN_MOVE_LINE_BOX,
  LOCATION_PIN_POINTER,
  LOCATION_PIN_TEARDROP,
  keepSecondTap,
  locationPinDescribedBy,
  locationPinKind,
  locationPinMoveLine,
  locationPinMoveRing,
  locationPinRouteMark,
  locationPinState,
  locationPinStatusColors,
  type LocationPinPoint,
  type LocationPinRoute,
  type LocationPinStatus,
} from "../../recipes/location-pin";

export type { LocationPinPoint, LocationPinRoute, LocationPinStatus };

/**
 * The SDK's map result markers (decision 71, GAP-120). In a product these
 * come from the map style's sprite sheet, and a featured place's tile from the
 * featured sprite Pointr's back end makes with its logo; LocationPin draws the
 * same markers for prototypes and boards (decision 81).
 */
export interface LocationPinProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The marker's accessible name. */
  label?: string;
  /** The result's number, as its card's number tab shows it, in the pill.
   *  Without one the pill shows a dot. */
  number?: number;
  /** A featured place's logo, normally an image: it fits inside the tile's
   *  rim, never cropped. Only the featured tile shows it. */
  markerContent?: React.ReactNode;
  /** Fills a result's pill, and grows a featured tile from 44 to 52. */
  selected?: boolean;
  /** A featured place: its logo in a rounded tile with a dark rim, no number
   *  and no accent colour (decision 81: a static sprite with the logo). */
  featured?: boolean;
  /** Added to `label` for a featured place, so assistive technology hears
   *  what the tile shows. Default "Featured"; pass it translated. */
  featuredLabel?: string;
  /** A place on its own, its details open: the green pin, the only marker
   *  shown. It wins over `featured` and `number`. */
  place?: boolean;
  disabled?: boolean;
  externalLabel?: string;
  labelPlacement?: "top" | "right" | "bottom" | "left";
  resultId?: string;
  /** A double tap on the marker opens the place's details (decision 71),
   *  rather than zooming the map: the first tap is the ordinary press, the
   *  second calls this once and is not passed on as another. By keyboard,
   *  Enter opens a pin that is already the current one (selected, or a place
   *  on its own) or that has `onOpen` alone; otherwise Enter, and Space
   *  always, is the ordinary press (Olcay, 16 Oct). */
  onOpen?: () => void;
  /** Read after the label while Enter opens the pin, so a screen-reader user
   *  knows. Default "Press Enter to open details"; pass it translated. */
  openHint?: string;
  route?: undefined;
  status?: undefined;
  icon?: undefined;
}

/**
 * A pin that isn't a search result but a thing with a state, such as a beacon
 * that is installed or not heard: a disc in the state's tone with a glyph.
 */
export interface LocationPinStatusProps extends Omit<
  LocationPinProps,
  "label" | "route" | "status" | "icon"
> {
  /** The state's tone, drawn as a disc of 28 with a glyph, its centre on the
   *  point: `success` a check, `alert` a cloud struck through, `danger` a
   *  struck circle, `neutral` a skip. When `selected` it is the numbered pin,
   *  with its `number` where it has one. It wins over `featured`. */
  status: LocationPinStatus;
  /** The marker's accessible name, which must say its state in words
   *  ("Beacon 12, installed"): a colour and a glyph say it to nobody who
   *  can't see them. Required with `status`. */
  label: string;
  /** Drawn in place of the tone's glyph, at 16, for a state the four don't
   *  tell apart. */
  icon?: React.ReactNode;
  /** A point of a route, which wins over its state
   *  (`LocationPinRouteProps`). */
  route?: LocationPinRoute;
}

/**
 * A point of a route on the map, in the mark its list of points gives it
 * (RoutingInputGroup): a ring, a smaller one, or a pin. No letter and no
 * number: an alphabet isn't Latin everywhere.
 */
export interface LocationPinRouteProps extends Omit<
  LocationPinProps,
  "label" | "route"
> {
  /** Where the route `start`s, a `stop` on its way, or its `end`: a ring of
   *  20 in the theme's colour, a grey one of 16, each with its centre on the
   *  point, and a pin of 32 in the theme's colour with its tip on it. When
   *  `selected` it is the map's chosen pin. It wins over `status` and
   *  `featured`. */
  route: LocationPinRoute;
  /** The marker's accessible name, which must say which point it is and where
   *  ("Start, Door 6"): a ring says it to nobody who can't see it. Required
   *  with `route`. */
  label: string;
}

const STATUS_GLYPHS = {
  neutral: SkipForward,
  success: Check,
  alert: CloudOff,
  danger: SlashCircle01,
};

const LocationPin = React.forwardRef<
  HTMLDivElement,
  LocationPinProps | LocationPinStatusProps | LocationPinRouteProps
>(
  (
    {
      className,
      label = "Location",
      number,
      markerContent,
      selected = false,
      featured = false,
      featuredLabel = "Featured",
      place = false,
      route,
      status,
      icon,
      disabled = false,
      externalLabel,
      labelPlacement = "bottom",
      resultId,
      onOpen,
      openHint = "Press Enter to open details",
      onClick,
      onDoubleClick,
      onKeyDown,
      style,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const doubleTap = useDoubleTapGate();
    const hintId = React.useId();
    const node = React.useRef<HTMLDivElement | null>(null);
    const setRefs = React.useCallback(
      (element: HTMLDivElement | null) => {
        node.current = element;
        if (typeof ref === "function") {
          ref(element);
        } else if (ref) {
          ref.current = element;
        }
      },
      [ref],
    );
    const kind = locationPinKind({ place, featured, route, status, selected });
    const mark =
      route && kind === "route" && locationPinRouteMark(route, disabled);
    const StatusGlyph = status && STATUS_GLYPHS[status];
    // What it is and does (recipes/location-pin.ts): a button with an
    // action, Enter opening the current pin, pointers taken only while
    // enabled, and a second tap kept from the map while it opens.
    const { isInteractive, opensOnEnter, takesPointers, keepsSecondTap } =
      locationPinState({
        opens: Boolean(onOpen),
        presses: Boolean(onClick),
        disabled,
        selected,
        place,
      });

    // The second tap opens the place "rather than zooming the map" (decision
    // 71): keepSecondTap listens on the pin itself, natively, so it holds
    // wherever React delegates its events.
    React.useEffect(() => {
      const element = node.current;
      if (!element || !keepsSecondTap) return;
      return keepSecondTap(element);
    }, [keepsSecondTap]);

    // A double click stops at the pin: React listens on the pin's own root or
    // portal container, which a map's marker element is, so the stop holds
    // below the map's container either way (measured as above, a portal
    // too).
    const handleDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
      if (onOpen && !disabled) event.stopPropagation();
      onDoubleClick?.(event);
    };

    const open = () => {
      trackEvent("LocationPin", "location_pin_opened", { kind, number });
      onOpen?.();
    };

    const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (onOpen) {
        const press = doubleTap(event);
        if (press === "ignore") return;
        if (press === "open") {
          open();
          return;
        }
      }
      trackEvent("LocationPin", "location_pin_clicked", {
        kind,
        number,
        selected,
      });
      onClick?.(event);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" && opensOnEnter) {
        event.preventDefault();
        // A held Enter opens once: the repeats that follow a first Enter
        // which selected the pin would otherwise open it too.
        if (!event.repeat) open();
      } else if (
        isInteractive &&
        !disabled &&
        (event.key === "Enter" || event.key === " ")
      ) {
        event.preventDefault();
        event.currentTarget.click();
      }
      onKeyDown?.(event);
    };
    const describedByIds = locationPinDescribedBy(
      describedBy,
      opensOnEnter ? hintId : null,
    );

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={setRefs}
          aria-controls={resultId}
          aria-current={selected || place ? "location" : undefined}
          aria-disabled={isInteractive && disabled ? true : undefined}
          aria-label={
            kind === "featured" ? `${label}, ${featuredLabel}` : label
          }
          // Owned CSS draws the markers, anchors them (the pointer's tip, or the
          // dot's centre) and keeps a 44px target round them, with or without
          // @scope.
          className={cn(LOCATION_PIN_CLASS, className)}
          data-disabled={disabled || undefined}
          data-interactive={takesPointers || undefined}
          data-kind={kind}
          data-selected={selected || undefined}
          onClick={isInteractive ? handleClick : undefined}
          onDoubleClick={handleDoubleClick}
          onKeyDown={handleKeyDown}
          role={isInteractive ? "button" : "img"}
          tabIndex={isInteractive && !disabled ? 0 : undefined}
          style={mark ? { ...mark.pin, ...style } : style}
          {...props}
          aria-describedby={describedByIds}
        >
          {kind === "result" && (
            <span aria-hidden="true" className="kozmos-location-pin-body">
              <span className="kozmos-location-pin-pill">
                {number != null ? (
                  number
                ) : (
                  <span className="kozmos-location-pin-pill-dot" />
                )}
              </span>
              <svg
                className="kozmos-location-pin-pointer"
                height="7"
                viewBox="0 0 12 7"
                width="12"
              >
                <path d={LOCATION_PIN_POINTER} />
              </svg>
            </span>
          )}
          {status && StatusGlyph && kind === "status" && (
            <span aria-hidden="true" className="kozmos-location-pin-body">
              <span
                className="kozmos-location-pin-pill"
                style={locationPinStatusColors(status, disabled)}
              >
                <span
                  className="kozmos-location-pin-logo"
                  style={LOCATION_PIN_GLYPH_BOX}
                >
                  {icon ?? <StatusGlyph />}
                </span>
              </span>
            </span>
          )}
          {mark && (
            <span aria-hidden="true" className="kozmos-location-pin-body">
              <svg {...mark.svg}>
                <path {...mark.path} />
                <circle {...mark.hole} />
              </svg>
            </span>
          )}
          {kind === "featured" && (
            <span aria-hidden="true" className="kozmos-location-pin-body">
              <span className="kozmos-location-pin-tile">
                <span className="kozmos-location-pin-logo">
                  {markerContent}
                </span>
              </span>
              <span className="kozmos-location-pin-dot" />
            </span>
          )}
          {kind === "place" && (
            <span aria-hidden="true" className="kozmos-location-pin-body">
              <svg
                className="kozmos-location-pin-teardrop"
                height="49"
                viewBox="0 0 40 49"
                width="40"
              >
                <path d={LOCATION_PIN_TEARDROP} transform="rotate(-45 20 20)" />
                <circle cx="20" cy="20" r="10" />
              </svg>
              <span className="kozmos-location-pin-dot" />
            </span>
          )}
          {/* The words beside the marker, 4 from it; at its side, centred on
              its shape (the pill, the tile, the circle), as on iOS and
              Compose. Owned CSS places it. */}
          {externalLabel && (
            <span
              aria-hidden="true"
              className={LOCATION_PIN_LABEL_CLASS}
              data-placement={labelPlacement}
            >
              {externalLabel}
            </span>
          )}
          {opensOnEnter && (
            // A description need not be shown to be read: hidden, it is still
            // the pin's accessible description, and nothing draws it.
            <span hidden id={hintId}>
              {openHint}
            </span>
          )}
        </div>
      </DensityScope>
    );
  },
);
LocationPin.displayName = "LocationPin";

export interface LocationPinMoveProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** Where it stood: the ring's centre. Both points are pixels from the top
   *  left of the box the pins stand in, as the map projects them; give them
   *  again when the map moves. */
  from: LocationPinPoint;
  /** Where it is now: the point its pin stands on, where the line ends. */
  to: LocationPinPoint;
  /** The ring's name, which says what stood there ("Beacon 7, its old
   *  place"). The line is not read. */
  label: string;
}

/**
 * Where a thing stood before it was moved, beside its pin: a dashed ring on
 * the old point and a dashed line from it to the new one. Put it before the
 * pins, so they are drawn over the line's end.
 */
const LocationPinMove = React.forwardRef<HTMLDivElement, LocationPinMoveProps>(
  ({ from, to, label, style, ...props }, ref) => {
    const line = locationPinMoveLine(from, to);
    return (
      <div
        ref={ref}
        aria-label={label}
        role="img"
        {...props}
        style={{ ...locationPinMoveRing(from), ...style }}
      >
        {line && (
          <svg
            aria-hidden="true"
            fill="none"
            height="1"
            style={LOCATION_PIN_MOVE_LINE_BOX}
            width="1"
          >
            <line
              {...line}
              stroke="currentColor"
              strokeDasharray="4"
              strokeWidth="2"
            />
          </svg>
        )}
      </div>
    );
  },
);
LocationPinMove.displayName = "LocationPinMove";

export { LocationPin, LocationPinMove };
