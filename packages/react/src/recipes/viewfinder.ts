/**
 * The viewfinders' recipe (decision 278; GAP-241 and GAP-246): what is drawn
 * over a camera's picture, for ScannerViewfinder and CameraViewfinder and for
 * every framework that draws them. The picture itself is the app's. It is
 * styled here, beside its numbers, but for the picture's own fit, which is the
 * stylesheet's. Framework-free (`recipes.framework-free.test.ts`).
 */
import { zoomedRem } from "./kiosk";

/** How wide the clear square is: a code's, and a photo's. */
export const VIEWFINDER_SCAN_SIZE = 250;
export const VIEWFINDER_PHOTO_SIZE = 326;

const WHITE = "var(--primitives-colors-white)";
const CENTRED = { display: "grid", placeItems: "center" } as const;
/** The foot's rows and the card's, each in the middle. */
const ROWS = { display: "grid", justifyItems: "center", gap: "12px" } as const;

const SHADE = "linear-gradient(var(--semantics-overlay-scrim) 0 0)";

/** It fills the box it is put in, and is dark until there is a picture: the
 *  page's colour under the scrim, twice. */
export const VIEWFINDER_ROOT = {
  position: "relative",
  isolation: "isolate",
  overflow: "hidden",
  // The stylesheet asks how wide it is, which leaves it no width of its own: in
  // a row it takes what there is.
  containerType: "inline-size",
  flexGrow: 1,
  height: "100%",
  background: `${SHADE}, ${SHADE}, var(--primitives-colors-background-0)`,
} as const;

/** The app's picture, edge to edge under everything. */
export const VIEWFINDER_FEED_CLASS = "kozmos-viewfinder-feed";
export const VIEWFINDER_FEED = { position: "absolute", inset: 0 } as const;

/** Over the picture: the header, the square and the foot. Where there is room
 *  the square's centre stands a little above the middle, whatever the card
 *  says, so a new hint never moves it under a person's aim. Where there is less it
 *  moves up to the header, then grows smaller; when even 96 is too much, all
 *  three scroll. On a phone on its side, which the stylesheet tells, they stand
 *  beside each other: the square in the middle, as tall as there is room for,
 *  the header at its start and the card at its end, 180 wide or more each. */
export function viewfinderFrame(size: number) {
  return {
    position: "relative",
    display: "var(--kozmos-viewfinder-flow, flex)",
    flexDirection: "column",
    gridTemplate: `minmax(96px, 1fr) / minmax(180px, 1fr) minmax(0, ${size + 6}px) minmax(180px, 1fr)`,
    gap: "16px",
    boxSizing: "border-box",
    height: "100%",
    overflowY: "auto",
    paddingTop: "max(1rem, calc(env(safe-area-inset-top) + 0.5rem))",
    paddingRight: "calc(env(safe-area-inset-right) + 1rem)",
    paddingBottom: "calc(env(safe-area-inset-bottom) + 1rem)",
    paddingLeft: "calc(env(safe-area-inset-left) + 1rem)",
  } as const;
}

/** The close button and the title, and the room down to the square. They and
 *  the foot stand over the dimming, so neither is dimmed with the picture. */
export function viewfinderHeader(size: number) {
  return {
    zIndex: 1,
    // Gives way a thousand times before the square does.
    flex: `0 1000 calc(40% - ${size / 2}px)`,
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr)",
    alignContent: "start",
    alignItems: "center",
    gap: "12px",
  } as const;
}

/** The close keeps its corner, however many lines the title takes. */
export const VIEWFINDER_CLOSE = { alignSelf: "start" } as const;

/** White words over a picture nobody chose: a shade behind them keeps them
 *  readable when it is white too. */
export const VIEWFINDER_WORDS = {
  color: WHITE,
  textShadow: [0, 0, 0]
    .map(() => "0 0 4px var(--semantics-overlay-scrim)")
    .join(),
} as const;

/** The square's room: as tall as the square and its edge, or what is left. */
export function viewfinderMiddle(size: number) {
  return {
    containerType: "size",
    flex: `0 1 ${size + 6}px`,
    minHeight: "96px",
    ...CENTRED,
  } as const;
}

/** The square, corner 24 in a white edge 3 wide. Its shadow is what dims the
 *  rest of the picture, 45% black: the scrim's half, at nine tenths. */
export function viewfinderSquare(size: number, detected = false) {
  // Both sides, and no aspect ratio: Playwright's WebKit 26 zooms the side a
  // ratio gives twice in a kiosk (Safari 27.2 does not).
  const side = `min(${size}px, 100cqw - 6px, 100cqh - 6px)`;
  return {
    ...CENTRED,
    width: side,
    height: side,
    borderRadius: "24px",
    outline: `3px solid ${detected ? "var(--primitives-colors-emotional-success-500)" : WHITE}`,
    boxShadow:
      "0 0 0 100vmax color-mix(in srgb, var(--semantics-overlay-scrim) 90%, transparent)",
  } as const;
}

/** A code is read: a tick on the success surface, in the square's middle. */
export const VIEWFINDER_MARK = {
  ...CENTRED,
  width: "56px",
  height: "56px",
  borderRadius: "50%",
  outline: "1px solid transparent",
  backgroundColor: "var(--semantics-emotion-success-surface)",
  color: "var(--semantics-emotion-success-text)",
} as const;

export const VIEWFINDER_FOOT = {
  ...ROWS,
  zIndex: 1,
  flex: "none",
  marginTop: "auto",
  // In its middle beside the square, and at the foot under it.
  marginBottom: "var(--kozmos-viewfinder-foot, 0px)",
  gridTemplateColumns: `minmax(0, ${zoomedRem(28)})`,
  justifyContent: "center",
} as const;

/** The card in the foot, as wide as its column: a hint over one action. */
export const VIEWFINDER_CARD = { width: "100%" } as const;
export const VIEWFINDER_CARD_ROWS = ROWS;
export const VIEWFINDER_HINT = { width: "100%" } as const;

/** The shutter over its words. */
export const VIEWFINDER_SHUTTER = { ...ROWS, gap: "8px" } as const;

/** The shutter: a button of 72, a white ring 4 wide round a white disc. */
export const VIEWFINDER_SHUTTER_RING = {
  width: "72px",
  height: "72px",
  padding: 0,
  border: `4px solid ${WHITE}`,
  borderRadius: "50%",
  background: "none",
} as const;

/** The disc, and the arc on it, half black, while the app takes the picture. */
export const VIEWFINDER_SHUTTER_DISC = {
  ...CENTRED,
  width: "56px",
  height: "56px",
  borderRadius: "50%",
  backgroundColor: WHITE,
  color: "var(--semantics-overlay-scrim)",
} as const;
