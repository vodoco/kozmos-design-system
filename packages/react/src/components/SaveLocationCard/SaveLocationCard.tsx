import React from "react";
import { cn } from "../../utils";
import type { SurfaceVariant } from "../../recipes/surface";
import {
  SAVE_LOCATION_ACTION_CLASS,
  SAVE_LOCATION_ACTION_ICON_CLASS,
  SAVE_LOCATION_ACTIONS_CLASS,
  SAVE_LOCATION_DESCRIPTION_CLASS,
  SAVE_LOCATION_DISC_ICON_CLASS,
  SAVE_LOCATION_EDIT_CLASS,
  SAVE_LOCATION_HEADER_CLASS,
  SAVE_LOCATION_TITLE_CLASS,
  SAVE_LOCATION_TITLES_CLASS,
  saveLocationCardClass,
  saveLocationDiscClass,
} from "../../recipes/save-location-card";
import { Button } from "../Button";
import {
  Car01 as Car,
  NavigationPointer01 as Navigation,
  MarkerPin01 as MapPin,
  Edit03 as Edit3,
} from "@kozmos-ds/icons";
import { useKozmosAnalytics } from "../../utils/analytics";
import { WithoutGenericClick } from "../../utils/generic-click";
import { DensityScope } from "../../theme/DensityScope";

export interface SaveLocationCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** What the card sits on: solid by default, glass where the product asks for it. */
  surface?: SurfaceVariant;
  title?: string;
  description?: string;
  isSaved?: boolean;
  /** The save button's words, "Save Location" unless the product passes its own. */
  saveLabel?: string;
  /** The same button's once saved, "Remove Location" by default. */
  removeLabel?: string;
  /** The route button's words, "Guide Me" by default. */
  routeLabel?: string;
  /** The note button's accessible name, "Edit location note" by default. */
  editNoteLabel?: string;
  onSaveToggle?: () => void;
  onRouteToLocation?: () => void;
  onEditNote?: () => void;
}

const SaveLocationCard = React.forwardRef<
  HTMLDivElement,
  SaveLocationCardProps
>(
  (
    {
      className,
      surface = "solid",
      title = "Mark My Car",
      description = "Remember where you parked",
      isSaved = false,
      saveLabel = "Save Location",
      removeLabel = "Remove Location",
      routeLabel = "Guide Me",
      editNoteLabel = "Edit location note",
      onSaveToggle,
      onRouteToLocation,
      onEditNote,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={cn(saveLocationCardClass(surface), className)}
          {...props}
        >
          {/* Header Information */}
          <div className={SAVE_LOCATION_HEADER_CLASS}>
            <div className={saveLocationDiscClass(isSaved)}>
              <Car className={SAVE_LOCATION_DISC_ICON_CLASS} />
            </div>
            <div className={SAVE_LOCATION_TITLES_CLASS}>
              <span className={SAVE_LOCATION_TITLE_CLASS}>{title}</span>
              <span className={SAVE_LOCATION_DESCRIPTION_CLASS}>
                {description}
              </span>
            </div>
            {isSaved && onEditNote && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onEditNote}
                type="button"
                className={SAVE_LOCATION_EDIT_CLASS}
                aria-label={editNoteLabel}
              >
                <Edit3 className={SAVE_LOCATION_ACTION_ICON_CLASS} />
              </Button>
            )}
          </div>

          {/* Primary Actions */}
          <div className={SAVE_LOCATION_ACTIONS_CLASS}>
            <WithoutGenericClick>
              <Button
                type="button"
                variant={isSaved ? "outline" : "default"}
                emotion={isSaved ? "neutral" : undefined}
                className={SAVE_LOCATION_ACTION_CLASS}
                onClick={() => {
                  trackEvent("SaveLocationCard", "save_toggled", {
                    isSaved: !isSaved,
                  });
                  onSaveToggle?.();
                }}
              >
                <MapPin className={SAVE_LOCATION_ACTION_ICON_CLASS} />
                {isSaved ? removeLabel : saveLabel}
              </Button>
            </WithoutGenericClick>

            {isSaved && onRouteToLocation && (
              <WithoutGenericClick>
                <Button
                  type="button"
                  variant="default"
                  emotion="success"
                  className={SAVE_LOCATION_ACTION_CLASS}
                  onClick={() => {
                    trackEvent("SaveLocationCard", "route_requested", {});
                    onRouteToLocation();
                  }}
                >
                  <Navigation className={SAVE_LOCATION_ACTION_ICON_CLASS} />
                  {routeLabel}
                </Button>
              </WithoutGenericClick>
            )}
          </div>
        </div>
      </DensityScope>
    );
  },
);

SaveLocationCard.displayName = "SaveLocationCard";

export { SaveLocationCard };
