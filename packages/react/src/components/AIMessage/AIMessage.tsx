import React from "react";
import { cn } from "../../utils";
import {
  AI_MESSAGE_CLASS,
  AI_MESSAGE_DOT_CLASS,
  AI_MESSAGE_DOTS_CLASS,
  AI_MESSAGE_READ_CLASS,
  AI_MESSAGE_ROW_CLASS,
  aiMessageBubbleClass,
} from "../../recipes/ai-message";
import { DensityScope } from "../../theme/DensityScope";
import { useAssistantDensity } from "../../theme/assistant-density";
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
  ) => {
    const density = useAssistantDensity();
    return (
      // The SDK's touch geometry under any density (decision 89), or its
      // panel's (GAP-500).
      <DensityScope density={density} asChild>
        <div
          className={cn(AI_MESSAGE_CLASS, className)}
          data-status={status}
          ref={ref}
          {...props}
        >
          <div className={AI_MESSAGE_ROW_CLASS}>
            <div className={aiMessageBubbleClass(status)}>
              {/* First, and on every turn: a label added only once a reply
              completed would be announced by the thread's log on its own.
              The space after it is what keeps it a word of its own: WebKit
              runs a hidden span into the text that follows it ("Assistant
              saidThe assistant…"), where Chromium and Firefox break the
              line. It sits at the start of the line, so it is never drawn. */}
              {speakerLabel && (
                <>
                  <span className={AI_MESSAGE_READ_CLASS}>
                    {speakerLabel}
                  </span>{" "}
                </>
              )}
              {/* The dots sit BESIDE the text, not instead of it: the prototype
              streams "••• Looking through this building…", where the
              acknowledgement is the thing that arrives within 2.5s. */}
              {status === "streaming" && (
                <span className={AI_MESSAGE_DOTS_CLASS}>
                  <span className={AI_MESSAGE_READ_CLASS}>
                    {streamingLabel}
                  </span>
                  <span aria-hidden="true" className={AI_MESSAGE_DOT_CLASS} />
                  <span aria-hidden="true" className={AI_MESSAGE_DOT_CLASS} />
                  <span aria-hidden="true" className={AI_MESSAGE_DOT_CLASS} />
                </span>
              )}
              {children ?? (status === "timedOut" ? timedOutLabel : null)}
            </div>
            {trailing}
          </div>
          {actionCard}
        </div>
      </DensityScope>
    );
  },
);
AIMessage.displayName = "AIMessage";

export { AIMessage };
