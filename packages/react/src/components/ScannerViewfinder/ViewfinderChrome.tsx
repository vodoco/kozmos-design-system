import React from "react";
import { Check, XClose } from "@kozmos-ds/icons";
import { Card, CardContent } from "../Card/Card";
import { Heading } from "../Heading/Heading";
import { IconButton } from "../IconButton/IconButton";
import { Text } from "../Text/Text";
import {
  VIEWFINDER_CARD,
  VIEWFINDER_CARD_ROWS,
  VIEWFINDER_CLOSE,
  VIEWFINDER_FEED,
  VIEWFINDER_FEED_CLASS,
  VIEWFINDER_FOOT,
  VIEWFINDER_HINT,
  VIEWFINDER_MARK,
  VIEWFINDER_ROOT,
  VIEWFINDER_WORDS,
  viewfinderFrame,
  viewfinderHeader,
  viewfinderMiddle,
  viewfinderSquare,
} from "../../recipes/viewfinder";

/** What both viewfinders take. */
export interface ViewfinderChromeProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "title"
> {
  /** The camera's picture, a `<video>` you start and stop. It fills the part. */
  children?: React.ReactNode;
  /** What the camera is for, in white over the picture. */
  title: string;
  /** The title's rank: 1 when the viewfinder is a page of its own, 2 in a
   *  dialog or under a page's own title. */
  titleLevel?: 1 | 2;
  /** The close button's name. */
  closeLabel: string;
  /** The close button is pressed. */
  onClose: () => void;
  /** What a screen reader hears for the clear square. Left out, it is not
   *  read, and the hint alone says what to do. */
  frameLabel?: string;
  /** What to do, on the card at the foot. A new hint is read out. */
  hint: string;
}

/** The frame ScannerViewfinder and CameraViewfinder share. Not exported from
 *  the package. */
export const ViewfinderChrome = React.forwardRef<
  HTMLDivElement,
  ViewfinderChromeProps & {
    /** How wide the clear square is. */
    size: number;
    detected?: boolean;
    action?: React.ReactNode;
    /** What stands under the card. */
    shutter?: React.ReactNode;
  }
>(
  (
    {
      children,
      title,
      titleLevel,
      closeLabel,
      onClose,
      frameLabel,
      hint,
      size,
      detected,
      action,
      shutter,
      style,
      ...props
    },
    ref,
  ) => (
    <div
      ref={ref}
      data-detected={detected ? "" : undefined}
      style={{ ...VIEWFINDER_ROOT, ...style }}
      {...props}
    >
      <div className={VIEWFINDER_FEED_CLASS} style={VIEWFINDER_FEED}>
        {children}
      </div>
      <div style={viewfinderFrame(size)}>
        <div style={viewfinderHeader(size)}>
          <IconButton
            type="button"
            variant="glass"
            aria-label={closeLabel}
            onClick={onClose}
            style={VIEWFINDER_CLOSE}
          >
            <XClose aria-hidden="true" />
          </IconButton>
          <Heading
            level={4}
            as={titleLevel === 1 ? "h1" : "h2"}
            style={VIEWFINDER_WORDS}
          >
            {title}
          </Heading>
        </div>
        <div style={viewfinderMiddle(size)}>
          <div
            role={frameLabel ? "img" : undefined}
            aria-label={frameLabel}
            style={viewfinderSquare(size, detected)}
          >
            {detected && (
              <span style={VIEWFINDER_MARK}>
                <Check aria-hidden="true" size={32} />
              </span>
            )}
          </div>
        </div>
        <div style={VIEWFINDER_FOOT}>
          <Card padding="compact" style={VIEWFINDER_CARD}>
            <CardContent style={VIEWFINDER_CARD_ROWS}>
              <Text size="sm" role="status" style={VIEWFINDER_HINT}>
                {hint}
              </Text>
              {action}
            </CardContent>
          </Card>
          {shutter}
        </div>
      </div>
    </div>
  ),
);
ViewfinderChrome.displayName = "ViewfinderChrome";
