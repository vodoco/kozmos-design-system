import React from "react";
import {
  SCAN_CARD_WORDS_CLASS,
  scanCardAlign,
  scanCardClass,
  scanCardWordsStyle,
  type ScanCardOrientation,
} from "../../recipes/scan-card";
import { Text } from "../Text/Text";

export type { ScanCardOrientation };

export interface ScanCardProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "title"
> {
  /** What the code is for: "Take it with you". */
  title: string;
  /** What scanning it does: "Scan to open the route on your phone." */
  description?: string;
  /** The heading level the title takes. Without one it is plain words. */
  titleLevel?: 2 | 3 | 4 | 5 | 6;
  /** The code beside its words, or over them, centred. */
  orientation?: ScanCardOrientation;
  /** The code: a QRCode, 96 wide beside its words and 132 over them. */
  children: React.ReactNode;
}

/**
 * A code to scan with the words that say what it opens, on a pale grey card
 * with no shadow, for a place inside another card or panel: a route to take
 * along, a map to open on a phone. Beside the code, the words go under it
 * where they have no room.
 */
const ScanCard = React.forwardRef<HTMLDivElement, ScanCardProps>(
  (
    {
      className,
      title,
      description,
      titleLevel,
      orientation = "horizontal",
      children,
      ...props
    },
    ref,
  ) => {
    const align = scanCardAlign(orientation);
    return (
      <div
        ref={ref}
        className={scanCardClass(orientation, className)}
        {...props}
      >
        {children}
        <div
          className={SCAN_CARD_WORDS_CLASS}
          style={scanCardWordsStyle(orientation)}
        >
          <Text
            align={align}
            as={titleLevel && `h${titleLevel}`}
            weight="semibold"
          >
            {title}
          </Text>
          {description && (
            <Text align={align} color="muted" size="sm">
              {description}
            </Text>
          )}
        </div>
      </div>
    );
  },
);
ScanCard.displayName = "ScanCard";

export { ScanCard };
