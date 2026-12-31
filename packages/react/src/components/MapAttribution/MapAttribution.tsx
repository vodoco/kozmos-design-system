import React from "react";
import { Link } from "../Link";
import { safeHref } from "../../utils/safe-href";
import {
  MAP_ATTRIBUTION_BRAND_ATTRIBUTE,
  MAP_ATTRIBUTION_BRAND_MEASURED_ONLY,
  MAP_ATTRIBUTION_ITEM_CLASS,
  MAP_ATTRIBUTION_LINK_CLASS,
  MAP_ATTRIBUTION_LIST_CLASS,
  MAP_ATTRIBUTION_LOGO,
  MAP_ATTRIBUTION_MEASURED_ONLY,
  MAP_ATTRIBUTION_SCROLL_CLASS,
  MAP_ATTRIBUTION_TEXT_CLASS,
  mapAttributionBrandClass,
  mapAttributionClass,
  mapAttributionOverflows,
  mapAttributionOnPhone,
  mapAttributionShowsCredits,
  pointrLogo,
} from "../../recipes/map-attribution";
import { MapShellAttributionCompactContext } from "../AdaptiveMapShell/map-shell-attribution";
import {
  MapShellPresentationContext,
  MapShellScreenContext,
} from "../AdaptiveMapShell/map-shell-presentation";
import { DensityScope } from "../../theme/DensityScope";

/** Presentation data supplied by the host, in display order. IDs must be unique. */
export interface MapAttributionCredit {
  id: string;
  label: string;
  /** Absolute HTTP(S) destination. Unsupported URLs render as plain text. */
  href?: string;
}

export interface MapAttributionProps extends React.HTMLAttributes<HTMLElement> {
  credits: readonly MapAttributionCredit[];
  /** Replaces the bundled Pointr logo. Custom content owns accessibility and sizing. */
  brand?: React.ReactNode;
  /** Controls branding only, never the supplied credits. */
  showBrand?: boolean;
  /**
   * Whether the credits show (decision 246). Unset, they show everywhere but
   * on a phone, either way up, and wherever AdaptiveMapShell's panel is a
   * sheet: there an attribution that draws its brand is the Pointr logo
   * alone. A product whose map data's licence asks for a visible credit
   * (OpenStreetMap's, for one) turns them on there. With no brand drawn they
   * show unless turned off.
   */
  showCredits?: boolean;
  /** Map uses transparent, haloed credits; surface uses an opaque themed background. */
  appearance?: "map" | "surface";
  /** Localized accessible name of the attribution region. */
  label?: string;
}

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
// React 19 reads `inert` as a boolean; React 18 passes it on as a string.
const inert = (
  parseInt(React.version) > 18 ? { inert: true } : { inert: "" }
) as object;
/** Laid out where it would be drawn, but unseen and out of reach. */
const measuredOnly: React.CSSProperties = MAP_ATTRIBUTION_MEASURED_ONLY;

/**
 * Provider-neutral map credits with independently optional branding.
 * No SDK detection, provider wording, dates or persistence are owned here.
 */
export const MapAttribution = React.forwardRef<
  HTMLElement,
  MapAttributionProps
>(
  (
    {
      credits,
      brand = (
        <img
          src={pointrLogo}
          alt={MAP_ATTRIBUTION_LOGO.alt}
          width={MAP_ATTRIBUTION_LOGO.width}
          height={MAP_ATTRIBUTION_LOGO.height}
          className={MAP_ATTRIBUTION_LOGO.className}
        />
      ),
      showBrand = true,
      showCredits,
      appearance = "map",
      label = "Map attribution",
      className,
      style,
      ...props
    },
    ref,
  ) => {
    // In a map shell with no room for the whole attribution, the brand goes
    // first: the credits are what a map provider's licence asks for
    // (decision 58). Not on a phone (decision 246): there the credits under
    // a brand are off unless the product turns them on, and the logo never
    // gives way to them. With no brand drawn, the credits show unless turned
    // off, and keep their full height, wherever they are.
    const compact = React.useContext(MapShellAttributionCompactContext);
    const onPhone = mapAttributionOnPhone(
      React.useContext(MapShellScreenContext),
      React.useContext(MapShellPresentationContext),
    );
    const hasBrand = showBrand && brand != null && brand !== false;
    const hasCredits =
      mapAttributionShowsCredits(showCredits, onPhone, hasBrand) &&
      credits.length > 0;
    // The brand's box, which the shell measures to know whether the whole
    // attribution fits. Given way, it stays laid out at the width it would
    // have, out of flow, unseen and out of reach, so the shell can tell when
    // it fits again (GAP-135). With no credits it is the whole attribution,
    // and on a phone too: the logo and the credits under it are whole or
    // absent, never the credits without the logo.
    const whole = !hasCredits || (hasBrand && onPhone);
    const brandBox = {
      [MAP_ATTRIBUTION_BRAND_ATTRIBUTE]: "",
      ...(compact && { "aria-hidden": true, ...inert }),
    };
    // The credits are one line that scrolls sideways when it is longer than
    // the space. Only then is it a tab stop, so that a keyboard can scroll it;
    // a line that fits would be an unnamed stop that does nothing. It is taken
    // out explicitly, since Firefox makes any scroll box with overflow a stop,
    // and the line's underline ink overflows it by a pixel.
    const scrollRef = React.useRef<HTMLDivElement>(null);
    const [overflows, setOverflows] = React.useState(false);
    useLayoutEffect(() => {
      const node = scrollRef.current;
      if (!node) return;
      const measure = () => setOverflows(mapAttributionOverflows(node));
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const sizes = new ResizeObserver(measure);
      sizes.observe(node);
      if (node.firstElementChild) sizes.observe(node.firstElementChild);
      return () => sizes.disconnect();
    }, [hasCredits]);
    if (!hasBrand && !hasCredits) return null;
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <section
          ref={ref}
          aria-label={label}
          data-appearance={appearance}
          className={mapAttributionClass(appearance, className)}
          {...props}
          {...(whole && brandBox)}
          style={whole && compact ? { ...style, ...measuredOnly } : style}
        >
          {hasBrand && (
            <div
              className={mapAttributionBrandClass(hasCredits)}
              {...(!whole && brandBox)}
              style={
                !whole && compact
                  ? MAP_ATTRIBUTION_BRAND_MEASURED_ONLY
                  : undefined
              }
            >
              {brand}
            </div>
          )}
          {hasCredits && (
            <div
              ref={scrollRef}
              className={MAP_ATTRIBUTION_SCROLL_CLASS}
              {...(overflows
                ? { tabIndex: 0, role: "group", "aria-label": label }
                : { tabIndex: -1 })}
            >
              <ul className={MAP_ATTRIBUTION_LIST_CLASS}>
                {credits.map((credit) => {
                  const href = safeHref(credit.href);
                  return (
                    <li key={credit.id} className={MAP_ATTRIBUTION_ITEM_CLASS}>
                      {href ? (
                        <Link
                          href={href}
                          className={MAP_ATTRIBUTION_LINK_CLASS}
                        >
                          <bdi>{credit.label}</bdi>
                        </Link>
                      ) : (
                        <span className={MAP_ATTRIBUTION_TEXT_CLASS}>
                          <bdi>{credit.label}</bdi>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </DensityScope>
    );
  },
);
MapAttribution.displayName = "MapAttribution";
