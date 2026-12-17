import React from "react";
import { cn } from "../../utils";
import { DensityScope } from "../../theme/DensityScope";
import type { AIMessageStatus } from "@kozmos-ds/product-contracts";

// The status is a shared contract (`@kozmos-ds/product-contracts`), so
// Vue's AIMessage names the same type; React re-exports it unchanged.
export type { AIMessageStatus };

export interface AIMessageProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * The reply's state. Streaming, three dots pulse before the words, one
   * after another; they rest, drawn and still, while either the system or
   * DesignConfigProvider's `motion: "reduced"` asks for less motion.
   */
  status?: AIMessageStatus;
  children?: React.ReactNode;
  /**
   * Rich content under the bubble — an ActionCard holding results. A slot
   * rather than a prop, so the assistant surface never needs to know what a
   * result list is.
   */
  actionCard?: React.ReactNode;
  /** Beside the bubble: a read-aloud control, for example. */
  trailing?: React.ReactNode;
  /** Announced while streaming, in place of the dots. */
  streamingLabel?: string;
  timedOutLabel?: string;
  /**
   * Who is speaking, for a screen reader: read before the words, never
   * drawn. Side and fill tell the assistant's turn from the visitor's, and a
   * screen reader hears neither (row 61). English by default — the product
   * has the language. An empty string leaves it out, for a product that
   * names the speaker in words everyone can see.
   */
  speakerLabel?: string;
}

/** A streaming dot: 6 by 6 in the primary colour, pulsing unless motion is reduced. */
const DOT_CLASS = "kozmos-ai-message-dot h-1.5 w-1.5 rounded-pill bg-primary";

const AIMessage = React.forwardRef<HTMLDivElement, AIMessageProps>(
  (
    {
      className,
      status = "complete",
      children,
      actionCard,
      trailing,
      streamingLabel = "Assistant is replying",
      timedOutLabel = "The assistant did not reply in time.",
      speakerLabel = "Assistant said",
      ...props
    },
    ref,
  ) => (
    // The SDK's touch geometry under any density (decision 89).
    <DensityScope density="touch" asChild>
      <div
        className={cn("flex w-full flex-col gap-2", className)}
        data-status={status}
        ref={ref}
        {...props}
      >
        <div className="flex items-start gap-2">
          <div
            className={cn(
              "max-w-[85%] rounded-container border border-border bg-card px-4 py-3 text-sm text-foreground",
              status === "timedOut" && "text-muted-foreground",
            )}
          >
            {/* First, and on every turn: a label added only once a reply
              completed would be announced by the thread's log on its own.
              The space after it is what keeps it a word of its own: WebKit
              runs a hidden span into the text that follows it ("Assistant
              saidThe assistant…"), where Chromium and Firefox break the
              line. It sits at the start of the line, so it is never drawn. */}
            {speakerLabel && (
              <>
                <span className="sr-only">{speakerLabel}</span>{" "}
              </>
            )}
            {/* The dots sit BESIDE the text, not instead of it: the prototype
              streams "••• Looking through this building…", where the
              acknowledgement is the thing that arrives within 2.5s. */}
            {status === "streaming" && (
              // `me-2`, not `mr-2`: right to left the dots sit on the right,
              // and a physical margin put the gap on their far side.
              <span className="me-2 inline-flex items-center gap-1 align-middle">
                <span className="sr-only">{streamingLabel}</span>
                {/* The pulse and its stagger are the owned
                  `kozmos-ai-message-dot`, which rests under either
                  reduced-motion signal, the system's and the config's
                  (decision 260): a utility here would outweigh that rule. */}
                <span aria-hidden="true" className={DOT_CLASS} />
                <span aria-hidden="true" className={DOT_CLASS} />
                <span aria-hidden="true" className={DOT_CLASS} />
              </span>
            )}
            {children ?? (status === "timedOut" ? timedOutLabel : null)}
          </div>
          {trailing}
        </div>
        {actionCard}
      </div>
    </DensityScope>
  ),
);
AIMessage.displayName = "AIMessage";

export { AIMessage };
