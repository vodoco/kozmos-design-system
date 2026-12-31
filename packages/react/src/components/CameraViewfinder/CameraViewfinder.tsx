import React from "react";
import { Button } from "../Button/Button";
import { SpinnerArc } from "../Spinner/SpinnerArc";
import { Text } from "../Text/Text";
import {
  ViewfinderChrome,
  type ViewfinderChromeProps,
} from "../ScannerViewfinder/ViewfinderChrome";
import {
  VIEWFINDER_PHOTO_SIZE,
  VIEWFINDER_SHUTTER,
  VIEWFINDER_SHUTTER_DISC,
  VIEWFINDER_SHUTTER_RING,
  VIEWFINDER_WORDS,
} from "../../recipes/viewfinder";

export interface CameraViewfinderProps extends ViewfinderChromeProps {
  /** The shutter's words, under it and its name: "Take the photo". */
  shutterLabel: string;
  /** The shutter is pressed: take the picture. */
  onShutter: () => void;
  /** Your app is taking the picture: the shutter turns an arc and hears no
   *  second press. It keeps focus. */
  busy?: boolean;
}

/**
 * What is drawn over a camera while a person takes a photo: its picture
 * dimmed but for a clear square 326 wide, a close button and a title over it,
 * and at its foot a card with a hint and the shutter. It fills the box it is
 * put in.
 *
 * It draws and does nothing else. Your app asks for the camera, puts its
 * picture in as `children`, and takes the photo when the shutter is pressed.
 */
const CameraViewfinder = React.forwardRef<
  HTMLDivElement,
  CameraViewfinderProps
>(({ titleLevel = 1, shutterLabel, onShutter, busy, ...props }, ref) => (
  <ViewfinderChrome
    ref={ref}
    {...props}
    titleLevel={titleLevel}
    size={VIEWFINDER_PHOTO_SIZE}
    shutter={
      <div style={VIEWFINDER_SHUTTER}>
        <Button
          type="button"
          variant="ghost"
          // 72 under any density.
          size={null}
          aria-label={shutterLabel}
          aria-busy={busy || undefined}
          aria-disabled={busy || undefined}
          onClick={() => {
            if (!busy) onShutter();
          }}
          style={VIEWFINDER_SHUTTER_RING}
        >
          <span style={VIEWFINDER_SHUTTER_DISC}>
            {busy && <SpinnerArc size={32} />}
          </span>
        </Button>
        {/* The button's name already says it. */}
        <Text
          size="sm"
          align="center"
          aria-hidden="true"
          style={VIEWFINDER_WORDS}
        >
          {shutterLabel}
        </Text>
      </div>
    }
  />
));
CameraViewfinder.displayName = "CameraViewfinder";

export { CameraViewfinder };
