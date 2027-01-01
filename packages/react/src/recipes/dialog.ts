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
  "kozmos-dialog-content fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-h-[calc(100dvh/var(--kozmos-zoom,1)-2rem)] overflow-y-auto -translate-x-1/2 -translate-y-1/2 gap-6 border bg-background p-4 shadow-overlay transition-none duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] rounded-panel";

/**
 * `default`: at most 512 wide. `full`: the window less 16 on each side
 * (decision 202, GAP-259), the header keeping its height and the second
 * child taking the rest.
 */
export const DIALOG_CONTENT_SIZE_CLASSES = {
  default: "max-w-lg",
  full: "max-w-none h-[calc(100dvh/var(--kozmos-zoom,1)-2rem)] grid-rows-[auto_minmax(0,1fr)]",
} as const;

/** The panel's size classes: `full` for `full`, the default's otherwise. */
export const dialogContentSizeClass = (size: string | undefined) =>
  size === "full"
    ? DIALOG_CONTENT_SIZE_CLASSES.full
    : DIALOG_CONTENT_SIZE_CLASSES.default;

/**
 * The close, shown unless `showClose` is false: Drawer's and BottomSheet's
 * borderless grey close (decision 245, GAP-360), `MODAL_CLOSE_CLASS`, in the
 * panel's corner (decision 313): 8 from its top and its end at 44, and 12 at
 * 32 (decision 333), level with the title's first line.
 */
export const DIALOG_CLOSE_CLASS = `kozmos-dialog-close kozmos-corner-close ${MODAL_CLOSE_CLASS}`;

export const DIALOG_HEADER_CLASS = "flex min-w-0 flex-col gap-2 text-start";

/** The header's illustration or photo above the title (decision 195). */
export const DIALOG_MEDIA_CLASS = "kozmos-dialog-media";

/**
 * What a dialog's header says of it (GAP-531), in Toast's and Notice's names:
 * nothing, or the status it is about.
 */
export type DialogHeaderTone =
  | "default"
  | "warning"
  | "critical"
  | "success"
  | "info";

/**
 * Each status's mark, Toast's for it, by its icon's name, and its word, which
 * a screen reader hears before the title until the app gives its own.
 */
export const DIALOG_TONES = {
  warning: ["AlertTriangle", "Warning"],
  critical: ["AlertCircle", "Critical"],
  success: ["Check", "Success"],
  info: ["InfoCircle", "Information"],
} as const;

/** The status's mark and word, or none for no tone or `default`. */
export function dialogTone(tone: DialogHeaderTone | undefined) {
  return (tone && tone !== "default" && DIALOG_TONES[tone]) || undefined;
}

/**
 * A status's header (decision 323): the plain one, with a tint of the status's
 * colour behind the title that is gone where the title's area ends. Its title
 * holds the mark, in the status's ink, and the word, so the dialog's name says
 * what the colour does. Owned, as the media that bleeds is.
 */
export const DIALOG_TONE_CLASSES = {
  warning: "kozmos-dialog-tone kozmos-dialog-tone-warning",
  critical: "kozmos-dialog-tone kozmos-dialog-tone-critical",
  success: "kozmos-dialog-tone kozmos-dialog-tone-success",
  info: "kozmos-dialog-tone kozmos-dialog-tone-info",
} as const;
export const DIALOG_TITLE_MARK_CLASS = "kozmos-dialog-mark";
export const DIALOG_TITLE_TONE_CLASS = "sr-only";

/** The tone in words, before the title's own. */
export const dialogToneWords = (label: string) => `${label}, `;

/** The header's classes: a status's, or the plain ones. */
export function dialogHeaderClass(tone: DialogHeaderTone | undefined) {
  const own = tone && tone !== "default" && DIALOG_TONE_CLASSES[tone];
  return own ? `${DIALOG_HEADER_CLASS} ${own}` : DIALOG_HEADER_CLASS;
}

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

/** `m-0`: a page's own spacing for its paragraphs is not the dialog's. */
export const DIALOG_DESCRIPTION_CLASS =
  "m-0 min-w-0 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]";
