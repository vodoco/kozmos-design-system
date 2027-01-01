import React from "react";
import { VIEWFINDER_SCAN_SIZE } from "../../recipes/viewfinder";
import {
  ViewfinderChrome,
  type ViewfinderChromeProps,
} from "./ViewfinderChrome";

export interface ScannerViewfinderProps extends ViewfinderChromeProps {
  /** One way on without the camera, under the hint: a link Button such as
   *  "Enter a code instead". */
  action?: React.ReactNode;
  /** Your scanner has read a code: the square's edge turns green, with a tick
   *  in its middle. Change the hint with it, so it is said too. */
  detected?: boolean;
}

/**
 * What is drawn over a camera while a person scans a code: its picture dimmed
 * but for a clear square 250 wide, a close button and a title over it, and a
 * card with a hint and one action at its foot. It fills the box it is put in.
 *
 * It draws and does nothing else. Your app asks for the camera, puts its
 * picture in as `children`, reads the code and says when it has one.
 */
const ScannerViewfinder = React.forwardRef<
  HTMLDivElement,
  ScannerViewfinderProps
>(({ titleLevel = 1, ...props }, ref) => (
  <ViewfinderChrome
    ref={ref}
    {...props}
    titleLevel={titleLevel}
    size={VIEWFINDER_SCAN_SIZE}
  />
));
ScannerViewfinder.displayName = "ScannerViewfinder";

export { ScannerViewfinder };
