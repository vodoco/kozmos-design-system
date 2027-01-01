/**
 * AIMessage's recipe: the assistant's turn, an outlined bubble at the start
 * of its row with what stands beside and under it, for every framework that
 * draws one. React's `AIMessage` and Vue's `KozmosAIMessage` draw from it.
 * Framework-free (`recipes.framework-free.test.ts`).
 */
import type { AIMessageStatus } from "@kozmos-ds/product-contracts";
import { cn } from "../utils";

/** The turn, before a caller's class. */
export const AI_MESSAGE_CLASS = "flex w-full flex-col gap-2";

/** The bubble and what is beside it. */
export const AI_MESSAGE_ROW_CLASS = "flex items-start gap-2";

/** The bubble: muted words where the reply never came. */
export const aiMessageBubbleClass = (status: AIMessageStatus | undefined) =>
  cn(
    "kozmos-ai-message-bubble max-w-[85%] rounded-container border border-border bg-card px-4 py-3 text-sm text-foreground",
    status === "timedOut" && "text-muted-foreground",
  );

/** Who is speaking, and that a reply is on its way: read, never drawn. */
export const AI_MESSAGE_READ_CLASS = "sr-only";

/** What a coming reply says before its first word, in an app that says nothing. */
export const AI_MESSAGE_ACTIVITY = "Thinking";
/**
 * What the assistant is doing, before its first word (decision 330): muted
 * words that a light in the assistant's own colours passes over, from the
 * left to the right. The owned `kozmos-ai-activity` draws it, and leaves the
 * words plain and still under either reduced-motion signal.
 */
export const AI_MESSAGE_ACTIVITY_CLASS = "kozmos-ai-activity";
