import React, { useEffect, useRef, useState } from "react";
import { useKozmosAnalytics } from "../../utils/analytics";
import { DensityScope } from "../../theme/DensityScope";
import {
  NAVIGATION_ANNOUNCER_CLASS,
  nextNavigationAnnouncement,
} from "../../recipes/navigation-announcer";

export interface NavigationAnnouncerProps {
  message: string;
  isActive?: boolean;
}

/**
 * A structurally invisible primitive that pipes active wayfinding updates directly
 * into accessibility channels (VoiceOver, TalkBack) without altering layout DOM hierarchies.
 */
const NavigationAnnouncer: React.FC<NavigationAnnouncerProps> = ({
  message,
  isActive = true,
}) => {
  const [announcement, setAnnouncement] = useState("");
  const lastAnnouncementRef = useRef("");
  const { trackEvent } = useKozmosAnalytics();

  useEffect(() => {
    const next = nextNavigationAnnouncement(
      message,
      isActive,
      lastAnnouncementRef.current,
    );
    lastAnnouncementRef.current = next.text;
    setAnnouncement(next.text);
    if (next.announce !== null)
      trackEvent("A11y", "navigation_announced", { message: next.announce });
  }, [message, isActive, trackEvent]);

  return (
    // The SDK's touch geometry under any density (decision 89).
    <DensityScope density="touch" asChild>
      <div
        className={NAVIGATION_ANNOUNCER_CLASS}
        aria-live="assertive"
        aria-atomic="true"
        role="alert"
      >
        {announcement}
      </div>
    </DensityScope>
  );
};

NavigationAnnouncer.displayName = "NavigationAnnouncer";

export { NavigationAnnouncer };
