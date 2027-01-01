/**
 * The kiosk density (decision 279): everything in it is drawn 1.8 times as
 * large as on a phone, by CSS `zoom` (`owned-kiosk.css`), so a part's own
 * pixels are then larger than the page's. A box read with
 * `getBoundingClientRect` and a pointer's place are in the page's; a style, a
 * scroll position, `offsetWidth` and `clientWidth` are in the part's own. What
 * crosses from one to the other goes through here. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** How much larger. `--kozmos-zoom` in the stylesheet says the same. */
export const KIOSK_ZOOM = 1.8;

/** How many of the page's pixels one of `element`'s own is: 1 but in a kiosk. */
export const zoomOf = (element: EventTarget | null | undefined): number =>
  (element as { currentCSSZoom?: number } | null | undefined)?.currentCSSZoom ||
  1;

/**
 * An element's box in its own pixels, to read with its scroll position, its
 * `clientHeight` and its styles. Two boxes in one kiosk are in the same ones.
 */
export function ownBox(
  element: Element,
): Pick<DOMRect, "top" | "right" | "bottom" | "left" | "width" | "height"> {
  const box = element.getBoundingClientRect();
  const zoom = zoomOf(element);
  if (zoom === 1) return box;
  return {
    top: box.top / zoom,
    right: box.right / zoom,
    bottom: box.bottom / zoom,
    left: box.left / zoom,
    width: box.width / zoom,
    height: box.height / zoom,
  };
}

/**
 * So many of the page's rem, for a gap, a grid's tracks or a translate written
 * in a style: WebKit does not zoom a rem there, and zooms the length this
 * names. The stylesheet's own are written so by its build
 * (`packages/styles/postcss/zoomed-rem.cjs`).
 */
export const zoomedRem = (count: number): string =>
  `calc(${count} * var(--kozmos-rem, 1rem))`;

/** A part's length in the page's pixels, at a density. */
export const densityDistance = (
  distance: number,
  density: string | undefined,
): number => (density === "kiosk" ? distance * KIOSK_ZOOM : distance);

/** What Radix's and Reka's poppers take that is a length. */
const PLACEMENT_LENGTHS = [
  "sideOffset",
  "alignOffset",
  "arrowPadding",
  "collisionPadding",
] as const;

/**
 * A popup's distances from its trigger and from the edges, at a density: in
 * the props it is placed by, or any that hold them. A popper places the popup
 * from outside it, in the page's pixels.
 */
export function densityPlacement<Props extends object>(
  props: Props,
  density: string | undefined,
): Props {
  if (density !== "kiosk") return props;
  const placed = { ...props } as Record<string, unknown>;
  for (const name of PLACEMENT_LENGTHS) {
    const length = placed[name];
    if (typeof length === "number")
      placed[name] = densityDistance(length, density);
    else if (length)
      placed[name] = Object.fromEntries(
        Object.entries(length as Record<string, number>).map(([side, own]) => [
          side,
          densityDistance(own, density),
        ]),
      );
  }
  return placed as Props;
}

/**
 * The density of a scope or a provider that asks for `asked` inside `around`.
 * All of a kiosk is a kiosk's: the SDK's parts ask for touch for themselves,
 * and there they are touch's, drawn larger.
 */
export const densityWithin = <Density extends string>(
  around: Density | undefined,
  asked: Density,
): Density => (around === "kiosk" ? around : asked);
