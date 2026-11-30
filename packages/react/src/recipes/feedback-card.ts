/**
 * FeedbackCard's recipe: the card, its question, its thanks and its
 * comment's wash, for every framework that draws one. React's
 * `FeedbackCard` and Vue's `KozmosFeedbackCard` draw from it, and their
 * Rating, Textarea and Button from those parts' own. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { surfaceClass, type SurfaceVariant } from "./surface";

/** The card on its surface, before a caller's class. */
export function feedbackCardClass(surface: SurfaceVariant) {
  return `${surfaceClass(surface)} shadow-overlay rounded-panel p-6 flex flex-col gap-4 transition-all duration-300`;
}

/** The thanks, once sent, and its mark's disc and glyph. */
export const FEEDBACK_CARD_SUCCESS_CLASS =
  "flex flex-col items-center justify-center py-6 gap-2 text-center animate-in fade-in zoom-in duration-300";
/**
 * The success tokens, not Tailwind's palette: a fixed green would ignore a
 * product that re-themed Kozmos.
 */
export const FEEDBACK_CARD_SUCCESS_MARK_CLASS =
  "mb-2 flex h-12 w-12 items-center justify-center rounded-pill bg-success/10 text-success-text";
export const FEEDBACK_CARD_SUCCESS_ICON_CLASS = "h-6 w-6";
/**
 * The thanks' heading. Focused after a submit, as a place to read and not a
 * control, so it draws no ring (GAP-309).
 */
export const FEEDBACK_CARD_SUCCESS_HEADING_CLASS =
  "font-semibold text-foreground text-lg outline-none";

/** The question: its heading and its description. */
export const FEEDBACK_CARD_QUESTION_CLASS = "flex flex-col gap-1.5 text-center";
export const FEEDBACK_CARD_HEADING_CLASS =
  "font-semibold text-lg text-foreground tracking-tight";
/** Muted, and on glass the foreground colour (decision 48). */
export const FEEDBACK_CARD_DESCRIPTION_CLASS = "kozmos-muted-text text-sm";

/** The scale's row. */
export const FEEDBACK_CARD_RATING_CLASS = "flex justify-center py-4";

/** The comment and the submit. */
export const FEEDBACK_CARD_FORM_CLASS = "flex flex-col gap-3";
/**
 * The comment on a wash with no edge, not resizable. The owned classes draw
 * it in WebKit, which applies no scoped utility to a textarea (GAP-174);
 * the utilities stay, as the wash is a raw colour with no role, and
 * tokens:raw:check counts it here.
 */
export const FEEDBACK_CARD_COMMENT_CLASS =
  "kozmos-washed-field kozmos-feedback-comment min-h-[80px] resize-none bg-black/5 dark:bg-white/10 border-transparent focus-visible:bg-black/10 dark:focus-visible:bg-white/20 transition-all duration-300";
export const FEEDBACK_CARD_SUBMIT_CLASS = "w-full font-medium";
