import React, { forwardRef } from "react";
import { cn } from "../../utils";
import { Card, CardContent, CardFooter, CardHeader } from "../Card/Card";
import { Heading } from "../Heading/Heading";
import { Text } from "../Text/Text";
import { useKozmosAnalytics } from "../../utils/analytics";
import { DensityScope } from "../../theme/DensityScope";
import {
  POI_CARD_ACTIONS_CLASS,
  POI_CARD_BADGES_CLASS,
  POI_CARD_CLASS,
  poiCardDescriptionClass,
  POI_CARD_IMAGE_CLASS,
  POI_CARD_IMAGE_FRAME_CLASS,
  POI_CARD_PADDING,
  POI_CARD_SELECT_CLASS,
  POI_CARD_SUBTITLE_CLASS,
  POI_CARD_TITLE_CLASS,
  POI_CARD_TITLES_CLASS,
  poiCardHeaderClass,
} from "../../recipes/poi-card";

export interface POICardProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onClick"
> {
  imageUrl?: string;
  imageAlt?: string;
  title: string;
  subtitle?: string;
  description?: React.ReactNode;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  selectionLabel?: string;
}

export const POICard = forwardRef<HTMLDivElement, POICardProps>(
  (
    {
      className,
      imageUrl,
      title,
      imageAlt = title,
      subtitle,
      description,
      badges,
      actions,
      onClick,
      selectionLabel,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();

    const identity = (
      <>
        {imageUrl && (
          <div className={POI_CARD_IMAGE_FRAME_CLASS}>
            <img
              alt={imageAlt}
              className={POI_CARD_IMAGE_CLASS}
              src={imageUrl}
            />
          </div>
        )}

        <CardHeader className={poiCardHeaderClass(!!(description || actions))}>
          <div className={POI_CARD_TITLES_CLASS}>
            <Heading className={POI_CARD_TITLE_CLASS} level={3}>
              {title}
            </Heading>
            {subtitle && (
              <Text className={POI_CARD_SUBTITLE_CLASS}>{subtitle}</Text>
            )}
          </div>
          {badges && <div className={POI_CARD_BADGES_CLASS}>{badges}</div>}
        </CardHeader>

        {description && (
          <CardContent className={poiCardDescriptionClass(!!actions)}>
            {description}
          </CardContent>
        )}
      </>
    );

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <Card
          ref={ref}
          className={cn(POI_CARD_CLASS, className)}
          padding={POI_CARD_PADDING}
          role="article"
          {...props}
        >
          {onClick ? (
            <button
              aria-label={selectionLabel}
              className={POI_CARD_SELECT_CLASS}
              onClick={(event) => {
                trackEvent("POICard", "poi_selected", { title, subtitle });
                onClick(event);
              }}
              type="button"
            >
              {identity}
            </button>
          ) : (
            <div>{identity}</div>
          )}

          {actions && (
            <CardFooter className={POI_CARD_ACTIONS_CLASS}>
              {actions}
            </CardFooter>
          )}
        </Card>
      </DensityScope>
    );
  },
);

POICard.displayName = "POICard";
