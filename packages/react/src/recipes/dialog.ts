/**
 * Dialog's recipe: the classes its scrim, panel, close, header, media,
 * footer, title and description are drawn with, for every framework that
 * draws one. React's `Dialog` parts build their elements from it, and so do
 * Vue's `KozmosDialog` parts. Framework-free (`recipes.framework-free.test.ts`).
 */
import { MODAL_CLOSE_CLASS } from "./drawer";

/** The scrim under a modal dialog. */
export const DIALOG_OVERLAY_CLASS =
  "kozmos-modal-overlay fixed inset-0 z-50 bg-overlay-scrim data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0";

/** The panel, centred in the window, at either size. */
export const DIALOG_CONTENT_CLASS =
  "kozmos-dialog-content fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto -translate-x-1/2 -translate-y-1/2 gap-6 border bg-background p-4 shadow-overlay transition-none duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] rounded-panel";

/**
 * `default`: at most 512 wide. `full`: the window less 16 on each side
 * (decision 202, GAP-259), the header keeping its height and the second
 * child taking the rest.
 */
export const DIALOG_CONTENT_SIZE_CLASSES = {
  default: "max-w-lg",
  full: "max-w-none h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)]",
} as const;

/** The panel's size classes: `full` for `full`, the default's otherwise. */
export const dialogContentSizeClass = (size: string | undefined) =>
  size === "full"
    ? DIALOG_CONTENT_SIZE_CLASSES.full
    : DIALOG_CONTENT_SIZE_CLASSES.default;

/**
 * The close, shown unless `showClose` is false: Drawer's and BottomSheet's
 * borderless grey close (decision 245, GAP-360), `MODAL_CLOSE_CLASS`, in the
 * panel's corner (decision 313): 8 from its top and its end at 44, and 14 at
 * 32, on the same middle (decision 82), level with the title's first line.
 */
export const DIALOG_CLOSE_CLASS = `kozmos-dialog-close kozmos-corner-close ${MODAL_CLOSE_CLASS}`;

export const DIALOG_HEADER_CLASS = "flex min-w-0 flex-col gap-2 text-start";

/** The header's illustration or photo above the title (decision 195). */
export const DIALOG_MEDIA_CLASS = "kozmos-dialog-media";

/** What a dialog's header says of it: nothing, or that it is a warning. */
export type DialogHeaderTone = "default" | "warning";

/**
 * A warning's header (GAP-531): a tinted band to the dialog's edges and top
 * corners, over Alert's warning edge. Its title holds Alert's mark, in its
 * warning ink, and the tone in words for a screen reader, so the dialog's
 * name says it. Owned, as the media that bleeds is.
 */
export const DIALOG_BAND_CLASS = "kozmos-dialog-band";
export const DIALOG_TITLE_MARK_CLASS = "kozmos-dialog-mark";
export const DIALOG_TITLE_TONE_CLASS = "sr-only";

/** The tone in words, before the title's own. */
export const dialogToneWords = (label: string) => `${label}, `;

/** The header's classes: `warning` on its band, the plain one otherwise. */
export const dialogHeaderClass = (tone: string | undefined) =>
  tone === "warning"
    ? `${DIALOG_HEADER_CLASS} ${DIALOG_BAND_CLASS}`
    : DIALOG_HEADER_CLASS;

export const DIALOG_FOOTER_CLASS =
  "kozmos-dialog-footer flex min-w-0 gap-2 [overflow-wrap:anywhere]";

/**
 * Responsive is a row that ends at the contents' end at every width. Labels
 * that do not fit in one stack, the last, which is the main one, on top.
 * Stacked is a column at every width, in the order the actions are written.
 */
export const DIALOG_FOOTER_LAYOUT_CLASSES = {
  stacked: "flex-col",
  responsive: "flex-wrap-reverse justify-end",
} as const;

/** The footer's layout classes: stacked for `stacked`, responsive otherwise. */
export const dialogFooterLayoutClass = (layout: string | undefined) =>
  layout === "stacked"
    ? DIALOG_FOOTER_LAYOUT_CLASSES.stacked
    : DIALOG_FOOTER_LAYOUT_CLASSES.responsive;

/**
 * The title, 18 on 24 semibold as Drawer's and Figma's (decision 300).
 * Its first line is level with the close (decision 313), and with none it
 * starts there too. GAP-275: 28 tall at least, so a description under a
 * one-line title starts where the close's 44 target ends (8 + 44 = 52 = 16 +
 * 28 + the header's 8), 10 under the line.
 */
export const DIALOG_TITLE_CLASS =
  "kozmos-corner-title min-h-7 min-w-0 text-lg font-semibold leading-6 [overflow-wrap:anywhere]";

/**
 * Room for the close at the title's end, and 12 before it, only while the close is drawn: with `showClose` false the
 * title takes the full width, as SwiftUI, Compose and Figma draw it
 * (decision 245, GAP-360).
 */
export const DIALOG_TITLE_CLOSE_ROOM_CLASS = "kozmos-corner-room";

/** The title's classes, with room for the close when it is drawn. */
export const dialogTitleClass = (closeShown: boolean) =>
  closeShown
    ? `${DIALOG_TITLE_CLASS} ${DIALOG_TITLE_CLOSE_ROOM_CLASS}`
    : DIALOG_TITLE_CLASS;

export const DIALOG_DESCRIPTION_CLASS =
  "min-w-0 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]";
