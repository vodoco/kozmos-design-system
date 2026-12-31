/**
 * The assistant's colours, off its own round button (GAP-532, GAP-529): what
 * gives an app's icon the six colours of AISearchButton's ring, for every
 * framework. The colours are one rule in owned-components.css, which the
 * ring, Button's `ai` variant and NavigationItem's share; here is the paint
 * made of them. Framework-free (`recipes.framework-free.test.ts`).
 *
 * CSS cannot draw a gradient on an app's `<svg>` by itself: a line or a fill
 * takes one only from a gradient in the page. So the part that wears the
 * colours holds one, hidden, and names it in `--kozmos-ai-paint`, and the
 * stylesheet paints with it whatever in the icon is drawn in `currentColor`,
 * its lines and its fills. A colour of an icon's own, and an image, stay.
 */

/** On what holds the icon: what in it is `currentColor` takes the paint. */
export const AI_MARK_CLASS = "kozmos-ai-mark";

/**
 * The colours along an icon, from its bottom left corner to its top right, the
 * way a sparkle leans, so it takes them all and not the middle ones alone:
 * the ring's, each at the share given here and the rest the page's ink. On
 * white, yellow, green and teal are too pale for a mark; so mixed, every
 * colour along the gradient reads 3 to 1 or more on the page, the muted and
 * hover fills and theme 0, in both themes: 3.2 to 1 at the least.
 */
export const aiPaintColors = () =>
  [
    "red 100%",
    "yellow 85%",
    "green 70%",
    "teal 95%",
    "blue 100%",
    "purple 100%",
  ].map(
    (color) =>
      `color-mix(in srgb, var(--kozmos-ai-${color.replace(" ", ") ")}, var(--primitives-colors-foreground-0))`,
  );

/** A bar beside such an icon, in the same colours the same way up. */
export const aiBarStyle = () => ({
  backgroundImage: `linear-gradient(to top, ${aiPaintColors().join(", ")})`,
});

/** The gradient's id, from the framework's own. */
export const aiPaintId = (id: string) => `kozmos-ai-paint-${id}`;

/** What names the gradient to the stylesheet, on the icon's holder. */
export const aiPaintStyle = (id: string): Record<`--${string}`, string> => ({
  "--kozmos-ai-paint": `url(#${id})`,
});

/** The gradient's own `<svg>`: in the page, with no room and no place. */
export const AI_PAINT_BOX = {
  position: "absolute",
  width: 0,
  height: 0,
} as const;

/**
 * Stretches the gradient over an icon's `viewBox`. It is drawn from corner to
 * corner of a box of 1, its first and last colours an eighth in, since few
 * icons draw in their corners. Kozmos's icons are drawn in a box of 24, which
 * is also what a server draws.
 */
export function aiPaintFit(viewBox = "0 0 24 24") {
  const [x, y, width, height] = viewBox.trim().split(/[\s,]+/);
  return `matrix(${width} 0 0 ${height} ${x} ${y})`;
}

/**
 * Runs the colours across the icon beside the gradient, once it is in the
 * page: a gradient given to each of an icon's shapes would start again in
 * each, and draw nothing on a straight line.
 */
export function fitAIPaint(gradient: Element | null) {
  gradient?.setAttribute(
    "gradientTransform",
    aiPaintFit(
      gradient.parentElement?.parentElement
        ?.querySelector("svg[viewBox]:not(.kozmos-button-loader)")
        ?.getAttribute("viewBox") ?? undefined,
    ),
  );
}
