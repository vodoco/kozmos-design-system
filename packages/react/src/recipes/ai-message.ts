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

/**
 * The dots' row, beside the words. `me-2`, not `mr-2`: right to left the dots
 * sit on the right, and a physical margin put the gap on their far side.
 */
export const AI_MESSAGE_DOTS_CLASS =
  "me-2 inline-flex items-center gap-1 align-middle";

/**
 * A streaming dot: 6 by 6 in the primary colour, pulsing unless motion is
 * reduced. The pulse and its stagger are the owned `kozmos-ai-message-dot`,
 * which rests under either reduced-motion signal, the system's and the
 * config's (decision 260): a utility here would outweigh that rule.
 */
export const AI_MESSAGE_DOT_CLASS =
  "kozmos-ai-message-dot h-1.5 w-1.5 rounded-pill bg-primary";
