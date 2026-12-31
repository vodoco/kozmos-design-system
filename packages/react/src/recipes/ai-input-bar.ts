/**
 * AIInputBar's recipe: the assistant's field, its microphone and its send,
 * and what a spoken conversation draws, is named and says in each of its
 * states (decision 22), for every framework that draws one. React's
 * `AIInputBar` and Vue's `KozmosAIInputBar` draw from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import type { AIVoiceState } from "@kozmos-ds/product-contracts";
import { cn } from "../utils";
import {
  EMOTION_FILLED_CLASSES,
  EMOTION_OUTLINE_CLASSES,
  type Emotion,
} from "./emotion";

/**
 * The form at each density, before a caller's class (GAP-500): 12 above and
 * below its 44 controls on touch, 8 above and below 40 on a compact page.
 * `min-w-0`: in a row or a grid it may be narrower than the twenty characters
 * its field asks for.
 */
export const AI_INPUT_BAR_CLASS = {
  touch: "flex min-w-0 items-center gap-2 border-t border-border px-4 py-3",
  compact: "flex min-w-0 items-center gap-2 border-t border-border px-4 py-2",
} as const;

/**
 * The pill draws the focus the input cannot. The input is outline-none, and
 * until row 59 nothing showed in its place (WCAG 2.4.7); focus-within, as
 * SearchBar draws it, rings the whole field, `trailing` included. At least a
 * field's height, 44 on touch and 40 compact, level with send, as the
 * prototype draws the two. Disabled, it has the
 * Input family's look, one grey rather than a fade, on the field as well as
 * the button.
 */
export const aiInputBarFieldClass = (disabled: boolean | undefined) =>
  cn(
    "flex min-h-field min-w-0 flex-1 items-center gap-2 rounded-pill border border-border px-4 py-2 ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
    disabled ? "cursor-not-allowed bg-disabled" : "bg-card",
  );

/**
 * Owned CSS: WebKit applies no scoped utility to an `<input>` (GAP-174), and
 * drew a bordered native field in the pill.
 */
export const AI_INPUT_BAR_INPUT_CLASS = "kozmos-reset kozmos-ai-input";

/**
 * Send, on its icon button, and the size that is a field's height: the
 * default is 44 on touch, and the large one 40 compact.
 */
export const AI_INPUT_BAR_SEND_CLASS = "shrink-0 rounded-pill";
export const AI_INPUT_BAR_SEND_SIZE = {
  touch: "default",
  compact: "lg",
} as const;

/** The marks of send and of the microphone, and the spinner's own size. */
export const AI_INPUT_BAR_ICON_CLASS = "h-5 w-5";
export const AI_INPUT_BAR_SPINNER_SIZE = 20;

/** The region the microphone speaks through: read, never drawn. */
export const AI_INPUT_BAR_STATUS_CLASS = "sr-only";

/** Connecting, listening or speaking: a press ends it. */
const isLive = (state: AIVoiceState) =>
  state === "connecting" || state === "listening" || state === "speaking";

/** Which mark the microphone draws. */
export type AIVoiceMark = "microphone" | "spinner" | "speaker" | "struck";

/** The words of a spoken conversation, in the product's language. */
export interface AIVoiceWords {
  start: string;
  end: string;
  connecting: string;
  listening: string;
  speaking: string;
  ended: string;
  unavailable: string;
  error: string;
}

/**
 * The microphone in a state: whether a press ends the conversation (`live`)
 * or does nothing (`unavailable`), its class, the emotion its colours are,
 * its mark and its name, which is what a press does.
 *
 * Offline (`disabled`), a microphone that is not in use cannot start
 * anything. One that is listening can always be turned off: a visitor is
 * never left with a microphone they cannot close.
 */
export function aiVoice(
  state: AIVoiceState,
  disabled: boolean | undefined,
  words: AIVoiceWords,
): {
  live: boolean;
  unavailable: boolean;
  name: string;
  className: string;
  emotion: Emotion | undefined;
  mark: AIVoiceMark;
} {
  const live = isLive(state);
  const unavailable = state === "unavailable" || (Boolean(disabled) && !live);
  const failed = state === "error";
  return {
    live,
    unavailable,
    name: unavailable
      ? words.unavailable || words.start
      : live
        ? words.end
        : words.start,
    className: cn(
      "inline-flex h-field w-field shrink-0 items-center justify-center rounded-pill border ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      unavailable
        ? // The field's own disabled look.
          "cursor-not-allowed border-border bg-disabled text-disabled-foreground"
        : live
          ? // The themed emotion's tint in a primary edge: the prototype's
            // listening microphone, from tokens.
            cn(EMOTION_FILLED_CLASSES, "border-primary")
          : failed
            ? cn(EMOTION_OUTLINE_CLASSES, "bg-card hover:bg-hover-fill")
            : "border-border bg-card text-foreground hover:bg-hover-fill",
    ),
    emotion: unavailable
      ? undefined
      : live
        ? "themed"
        : failed
          ? "danger"
          : undefined,
    mark:
      state === "connecting"
        ? "spinner"
        : state === "speaking"
          ? "speaker"
          : unavailable || failed
            ? "struck"
            : "microphone",
  };
}

/**
 * While the conversation is live the empty field says where it is, as the
 * prototype's does: in words, not only in the microphone's colour and mark.
 * Empty for a state that is not live, or words the product blanks.
 */
export const aiVoicePlaceholder = (state: AIVoiceState, words: AIVoiceWords) =>
  isLive(state) ? words[state as "connecting"] : "";

/**
 * What the region says as the conversation moves from one state to another:
 * the state's words, and back to idle is an ending only from a live state.
 */
export const aiVoiceSaid = (
  from: AIVoiceState,
  to: AIVoiceState,
  words: AIVoiceWords,
) => (to !== "idle" ? words[to] : isLive(from) ? words.ended : "");
