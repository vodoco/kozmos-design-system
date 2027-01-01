import * as React from "react";
import { Presence } from "@radix-ui/react-presence";
import {
  createHotspot,
  HOTSPOT_CLASS,
  HOTSPOT_DOT_CLASS,
} from "../../recipes/hotspot";
import { OverlayContainerContext } from "../../theme/overlay-container";
import { cn } from "../../utils";
import type { BackdropTargetItem } from "../Backdrop/Backdrop";
import { BackdropPortal } from "../Backdrop/BackdropPortal";

/**
 * What a hotspot marks: an element, a ref to one, a virtual element or a
 * rect, one at a time, as TourStep's `target` and `anchor` are.
 */
export type HotspotTarget = BackdropTargetItem;

export interface HotspotProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /**
   * The control to mark: an element, a ref to one, a virtual element
   * (anything with `getBoundingClientRect()`), or a rect in the viewport's
   * coordinates. It is read every frame, so the dot follows a control that
   * scrolls, resizes or moves, and marks one that comes later. With nothing
   * there, or the control scrolled out of what holds it, no dot is drawn.
   */
  target: HotspotTarget;
  /** Whether it is drawn. False fades it out. */
  visible?: boolean;
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** The hotspot while it is on the page, its fade out included. */
const HotspotLayer = React.forwardRef<HTMLDivElement, HotspotProps>(
  ({ className, target, visible, ...props }, ref) => {
    // As state: in the portal it arrives a render after the hotspot.
    const [dot, setDot] = React.useState<HTMLSpanElement | null>(null);
    const [hotspot] = React.useState(createHotspot);
    // Inside a modal, drawn in its content, as Backdrop is.
    const overlay = React.useContext(OverlayContainerContext);
    useIsomorphicLayoutEffect(() => hotspot.sync(dot, target));
    useIsomorphicLayoutEffect(() => hotspot.release, [hotspot]);
    if (overlay === null) return null;
    return (
      <BackdropPortal container={overlay}>
        <div
          {...props}
          ref={ref}
          aria-hidden="true"
          className={cn(HOTSPOT_CLASS, className)}
          data-state={visible ? "open" : "closed"}
        >
          <span ref={setDot} className={HOTSPOT_DOT_CLASS} />
        </div>
      </BackdropPortal>
    );
  },
);
HotspotLayer.displayName = "HotspotLayer";

/**
 * A dot on the corner of the control to press (GAP-324). It ripples three
 * times as it arrives and once more when the control is hovered or focused,
 * and is still under reduced motion. It is drawn in the theme's portal, over
 * a Backdrop, takes no pointer and is hidden from assistive technology: say
 * what to press in the step or the hint beside it.
 */
const Hotspot = React.forwardRef<HTMLDivElement, HotspotProps>(
  ({ visible = true, ...props }, ref) => (
    <Presence present={visible}>
      <HotspotLayer {...props} visible={visible} ref={ref} />
    </Presence>
  ),
);
Hotspot.displayName = "Hotspot";

export { Hotspot };
