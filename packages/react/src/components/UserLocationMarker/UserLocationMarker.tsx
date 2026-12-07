import * as React from "react";
import { DensityScope } from "../../theme/DensityScope";
import {
  USER_LOCATION_CONE_CLASS,
  USER_LOCATION_CONE_COLOR,
  USER_LOCATION_CONE_PATH,
  USER_LOCATION_HALO_CLASS,
  USER_LOCATION_RING_CLASS,
  userLocationConeId,
  userLocationConeStyle,
  userLocationDotClass,
  userLocationMarkerClass,
} from "../../recipes/user-location-marker";

export interface UserLocationMarkerProps extends React.HTMLAttributes<HTMLDivElement> {
  heading?: number; // 0 to 360 degrees
  showHeading?: boolean;
  /** Dot only, without the map halo, heading cone or pulse (for compact compositions). */
  compact?: boolean;
  /**
   * What the marker is called, for a visitor who cannot see it. Hard-coded
   * English until row 67, so a German or Japanese device announced "User
   * location" whatever else the product had translated.
   */
  label?: string;
  /**
   * The visitor is on another level than the one in view.
   *
   * The dot goes hollow rather than merely dimming, so the state is carried
   * by shape and not by colour alone — and the halo and the heading cone go, because neither
   * means anything about a level you are not looking at.
   *
   * Without it the marker looked the same whatever level was in view, so the
   * map page hid it altogether and the visitor lost their position (GAP-069).
   */
  offFloor?: boolean;
  /**
   * What the marker is called while the visitor is on another level. Its own
   * string because "User location" would be a lie about what is on screen.
   */
  offFloorLabel?: string;
}

const UserLocationMarker = React.forwardRef<
  HTMLDivElement,
  UserLocationMarkerProps
>(
  (
    {
      className,
      heading = 0,
      showHeading = true,
      compact = false,
      label = "User location",
      offFloor = false,
      offFloorLabel = "User location, on another level",
      ...props
    },
    ref,
  ) => {
    const gradientId = userLocationConeId(React.useId());
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          role="img"
          aria-label={offFloor ? offFloorLabel : label}
          data-off-floor={offFloor || undefined}
          className={userLocationMarkerClass(compact, className)}
          {...props}
        >
          {/* The halo: 64 at 14 %, still. The ring: 48, pulsing. */}
          {!offFloor && !compact && (
            <>
              <div className={USER_LOCATION_HALO_CLASS} />
              <div className={USER_LOCATION_RING_CLASS} />
            </>
          )}

          {/* The heading cone, as SwiftUI and Compose draw it (Olcay,
            2026-10-05): in the 64 box, from the centre to 15 % and 85 % of
            the top edge, the top a quadratic curve whose control point is
            10 % above it, in the marker's blue fading from 40 % at the
            centre to nothing 32 out. The curve rises 5 % past the box, so
            the svg does not clip. */}
          {showHeading && !offFloor && !compact && (
            <div
              className={USER_LOCATION_CONE_CLASS}
              style={userLocationConeStyle(heading)}
            >
              <svg
                viewBox="0 0 64 64"
                overflow="visible"
                className="h-full w-full"
              >
                <path
                  d={USER_LOCATION_CONE_PATH}
                  fill={`url(#${gradientId})`}
                  opacity="0.4"
                />
                <defs>
                  <radialGradient
                    id={gradientId}
                    gradientUnits="userSpaceOnUse"
                    cx="32"
                    cy="32"
                    r="32"
                  >
                    <stop
                      offset="0%"
                      stopColor={USER_LOCATION_CONE_COLOR}
                      stopOpacity="1"
                    />
                    <stop
                      offset="100%"
                      stopColor={USER_LOCATION_CONE_COLOR}
                      stopOpacity="0"
                    />
                  </radialGradient>
                </defs>
              </svg>
            </div>
          )}

          {/* The dot: 18, the marker's blue, with a 3 ring and no shadow, as SwiftUI
            and Compose draw it (Olcay, 2026-10-05). The blue and the full
            marker's white ring are fixed in both themes, so the dot clears
            3:1 against its ring in dark as in light; the compact dot's ring
            is the background, the surface it sits on. */}
          <div className={userLocationDotClass(offFloor, compact)} />
        </div>
      </DensityScope>
    );
  },
);
UserLocationMarker.displayName = "UserLocationMarker";

export { UserLocationMarker };
