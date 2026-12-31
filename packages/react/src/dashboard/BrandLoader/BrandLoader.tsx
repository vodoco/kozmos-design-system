import React from "react";
import { clsx } from "clsx";
import { MarkerPin01 } from "@kozmos-ds/icons";
import { Backdrop } from "../../components/Backdrop/Backdrop";
import { coverPage, watchReducedMotion } from "../recipes/brand-loader";

export interface BrandLoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * What assistive technology hears, once, when the loader appears: the
   * wait, in the product's words ("Loading Pointr Cloud"). Never shown.
   */
  label?: string;
  /**
   * Covers the page while it loads, as Pointr Cloud's loader does: the
   * theme's scrim (Backdrop's) over the whole window, the loader in its
   * middle. The scrim takes every pointer event, and everything else on the
   * page is inert and marked busy until the loader goes; focus is not moved
   * to it, and goes back where it was when it does. Left unset, the loader
   * draws in place, in a box of its own.
   */
  overlay?: boolean;
}

/** Whether the reader asks for reduced motion, kept current. */
function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => watchReducedMotion(setReduced), []);
  return reduced;
}

/**
 * Pointer events the overlay keeps to itself. Drawn in the theme's portal,
 * it is still inside the React tree it was rendered in, and React bubbles a
 * portal's events up that tree: without this, a click on the scrim would
 * reach the page's own handlers.
 */
const stop = (event: React.SyntheticEvent) => event.stopPropagation();
const SWALLOWED = {
  onClick: stop,
  onDoubleClick: stop,
  onContextMenu: stop,
  onPointerDown: stop,
  onPointerUp: stop,
  onMouseDown: stop,
  onMouseUp: stop,
  onTouchStart: stop,
  onTouchEnd: stop,
};

/**
 * The loader itself, its status region. The words are its own state, set
 * after it mounts: an overlay's Backdrop draws into the theme's portal a
 * render later than the BrandLoader, so words held by the BrandLoader were
 * already there when the region appeared, and nothing was announced.
 */
const Loader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { label: string }
>(({ className, label, ...props }, ref) => {
  const reduced = useReducedMotion();
  const [said, setSaid] = React.useState<string | null>(null);
  React.useEffect(() => {
    setSaid(label);
  }, [label]);
  return (
    <div
      ref={ref}
      role="status"
      // Said as well as implied: an open Select or Menu hides every box
      // not marked aria-live (GAP-193).
      aria-live="polite"
      data-motion={reduced ? "reduced" : undefined}
      className={clsx("kozmos-brand-loader", className)}
      {...props}
    >
      <span aria-hidden="true" className="kozmos-brand-loader-ring" />
      <span
        aria-hidden="true"
        className="kozmos-brand-loader-ring"
        data-ring="second"
      />
      <MarkerPin01
        aria-hidden="true"
        focusable="false"
        width={32}
        height={32}
        className="kozmos-brand-loader-pin"
      />
      <span className="kozmos-brand-loader-label">{said}</span>
    </div>
  );
});
Loader.displayName = "BrandLoaderStatus";

/**
 * Pointr Cloud's brand loader (CLOUD-UI-008): the pin, with two rings
 * rippling out from it in the theme's prominent colour (decision 176, theme
 * 500, as every prominent fill is: decision 59), while the product loads.
 *
 * It is said once: a status region, mounted empty, whose words arrive after
 * it, so a screen reader announces the change, and nothing that moves is in
 * it, so the loop says nothing more. Under reduced motion, the system's or
 * DesignConfigProvider's, the rings and the pin stand still: one ring, at
 * rest round the pin. The loop is Cloud's: 3 s, the second ring half a
 * second ahead, the pin wobbling for the first third of each.
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/react/dashboard`, with `@kozmos-ds/react/dashboard.css` after
 * the package's style.css.
 */
const BrandLoader = React.forwardRef<HTMLDivElement, BrandLoaderProps>(
  ({ label = "Loading", overlay = false, ...props }, ref) => {
    const [scrim, setScrim] = React.useState<HTMLDivElement | null>(null);
    React.useEffect(() => {
      if (!overlay || !scrim) return;
      return coverPage(scrim);
    }, [overlay, scrim]);

    const loader = <Loader ref={ref} label={label} {...props} />;

    if (!overlay) return loader;
    return (
      <Backdrop
        ref={setScrim}
        className="kozmos-brand-loader-overlay"
        {...SWALLOWED}
      >
        {loader}
      </Backdrop>
    );
  },
);
BrandLoader.displayName = "BrandLoader";

export { BrandLoader };
