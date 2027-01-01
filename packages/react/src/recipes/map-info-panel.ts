import { zoomOf } from "./kiosk";
import { safeHref } from "./safe-href";

/**
 * MapInfoPanel's and MapInfo's recipe: their classes and words, the width
 * from which the information opens at the map's end, and who keeps the focus
 * and the Escape, for every framework that draws them. React's `MapInfoPanel`
 * and `MapInfo` and Vue's `KozmosMapInfoPanel` and `KozmosMapInfo` draw from
 * it. Framework-free (`recipes.framework-free.test.ts`): it reads the host's
 * DOM, as both frameworks' do once they are drawn.
 */

/** The panel, a `<section>`, before a caller's classes. */
export const MAP_INFO_PANEL_CLASS = "kozmos-map-info-panel";
/**
 * The close: a place's and the assistant's (decision 319), black in the pale
 * edge, which `kozmos-place-actions` gives its button.
 */
export const MAP_INFO_CLOSE_CLASS =
  "kozmos-map-info-close kozmos-place-actions";
export const MAP_INFO_CLOSE_LOOK = {
  emotion: "neutral",
  variant: "outline",
  size: "icon",
} as const;
export const MAP_INFO_CLOSE_ICON_SIZE = 20;
export const MAP_INFO_HEADING_CLASS = "kozmos-map-info-heading";
export const MAP_INFO_BRAND_CLASS = "kozmos-map-info-brand";
export const MAP_INFO_TITLE_CLASS = "m-0 text-xl font-semibold text-foreground";
export const MAP_INFO_INTRODUCTION_CLASS =
  "m-0 text-sm text-muted-foreground whitespace-pre-line";
export const MAP_INFO_FAQ_CLASS = "kozmos-map-info-faq";
/** The FAQ's heading and the copyright's. */
export const MAP_INFO_SECTION_HEADING_CLASS =
  "m-0 mb-2 text-sm font-semibold text-muted-foreground";
export const MAP_INFO_QUESTION_CLASS = "gap-3 text-start text-sm";
export const MAP_INFO_ANSWER_CLASS =
  "text-muted-foreground whitespace-pre-line";
export const MAP_INFO_FOOTER_CLASS = "kozmos-map-info-footer";
/** Each may be a link, so they stand 8 apart, as on the phones. */
export const MAP_INFO_CREDITS_CLASS =
  "m-0 flex flex-col gap-2 list-none p-0 text-sm";
export const MAP_INFO_LINKS_CLASS =
  "m-0 flex flex-wrap gap-x-4 gap-y-2 list-none p-0 text-sm";
export const MAP_INFO_VERSION_CLASS = "m-0 text-xs text-muted-foreground";

/**
 * Where an entry's words lead, or nowhere: a web, mail or phone link that is
 * safe to draw. Any other destination leaves the words as text.
 */
export const mapInfoHref = (href: string | undefined): string | undefined =>
  safeHref(href, { contact: true });

/** The product's own content, last in the panel, at its foot. */
export const MAP_INFO_EXTRA_CLASS = "kozmos-map-info-extra";

/** Whether there is anything to draw in the footer. */
export const mapInfoHasFooter = (content: {
  credits?: readonly unknown[];
  links?: readonly unknown[];
  versions?: readonly unknown[];
}): boolean =>
  Boolean(
    content.credits?.length ||
    content.links?.length ||
    content.versions?.length,
  );

/** The map and its information, the host's classes. */
export const MAP_INFO_HOST_CLASS = "kozmos-map-info-host";
export const MAP_INFO_MAP_CLASS = "kozmos-map-info-map";
export const MAP_INFO_TRIGGER_CLASS = "kozmos-map-info-trigger";
export const MAP_INFO_BACKDROP_CLASS = "kozmos-map-info-backdrop";
export const MAP_INFO_DIALOG_CLASS = "kozmos-map-info-dialog";
/** Over the map's end where there is room, over all of it where there is not. */
export const mapInfoPresentation = (wide: boolean): "side" | "full-screen" =>
  wide ? "side" : "full-screen";

/**
 * Whether the host has room for the information at the map's end, over it: its
 * 24rem, which scales with text, so enlarged text must also get more room, and
 * 216 or more of the screen it opened from, so that there is a way back to it.
 * That is every screen but an upright phone. The map under it stays as it is.
 */
export const mapInfoIsWide = (host: HTMLElement): boolean =>
  Math.min(host.clientWidth, window.innerWidth / zoomOf(host)) >=
  216 + 24 * parseFloat(getComputedStyle(document.documentElement).fontSize);

/**
 * Tells `measured` whether the host is wide, now and at each change of its
 * width, its map's or the window's, and whether it is a kiosk's: there the
 * information is modal at the map's end too, over a dimmed map, and a press
 * on the map closes it. Who walks up to it next has never seen the map.
 * Returns what stops it.
 */
export function watchMapInfoWidth(
  host: HTMLElement,
  measured: (wide: boolean, kiosk: boolean) => void,
): () => void {
  const measure = () => measured(mapInfoIsWide(host), zoomOf(host) > 1);
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(host);
  if (host.firstElementChild) observer.observe(host.firstElementChild);
  window.addEventListener("resize", measure);
  return () => {
    observer.disconnect();
    window.removeEventListener("resize", measure);
  };
}

/**
 * Whether the visitor's focus is somewhere of its own. Focus that was in the
 * closed information is on the page's body by now, to give back; focus
 * anywhere else is the visitor's, left there.
 */
export function mapInfoFocusIsElsewhere(): boolean {
  const active = document.activeElement;
  return Boolean(active && active !== document.body);
}

/**
 * Whether an Escape is the map's. Over the map's end the information is not
 * modal: an Escape typed in the map's search or controls is theirs, not a
 * request to close it. But for a control that the information covers: there an
 * Escape takes the information away, and shows where the focus is.
 */
export function mapInfoEscapeIsTheMaps(
  wide: boolean,
  pane: Element | null | undefined,
): boolean {
  const active = document.activeElement;
  if (!wide || !active || active === document.body || pane?.contains(active))
    return false;
  const at = active.getBoundingClientRect();
  const over = pane?.getBoundingClientRect();
  const middle = (at.left + at.right) / 2;
  return !over || middle <= over.left || middle >= over.right;
}
