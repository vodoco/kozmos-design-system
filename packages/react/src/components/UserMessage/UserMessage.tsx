import React from "react";
import { cn } from "../../utils";
import {
  USER_MESSAGE_BUBBLE_CLASS,
  USER_MESSAGE_ROW_CLASS,
  USER_MESSAGE_SPEAKER_CLASS,
} from "../../recipes/user-message";
import { AIMessageListThreadContext } from "../AIMessageList/thread-end";

export interface UserMessageProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Who is speaking, for a screen reader: read before the words, never
   * drawn. Side and fill tell the visitor's turn from the assistant's, and a
   * screen reader hears neither (row 61). English by default — the product
   * has the language. An empty string leaves it out, for a product that
   * names the speaker in words everyone can see.
   */
  speakerLabel?: string;
}

/**
 * The visitor's turn. Filled and right-aligned against the assistant's
 * outlined, left-aligned bubble — Story 5 AC2 asks only that the two be
 * visually distinct, and side plus fill distinguishes them without relying on
 * colour alone.
 *
 * Added to an AIMessageList, it brings the thread to its end, however far up
 * the visitor had scrolled: the message they just sent is in view, and the
 * reply that follows it is followed (decision 259, answered by the owner 17
 * Dec 2026). Once, as it is added: a render of the same turns, or scrolling
 * past it, does not. Nothing while the thread's `followLatest` is off, and
 * nothing outside a thread.
 */
const UserMessage = React.forwardRef<HTMLDivElement, UserMessageProps>(
  ({ className, children, speakerLabel = "You said", ...props }, ref) => {
    const thread = React.useContext(AIMessageListThreadContext);
    // The thread's value never changes, so this runs as the turn is added
    // and not again.
    React.useEffect(() => {
      thread?.toEnd();
    }, [thread]);
    return (
      <div
        className={cn(USER_MESSAGE_ROW_CLASS, className)}
        ref={ref}
        {...props}
      >
        {/* The visitor's bubble is a prominent fill (recipes/user-message.ts). */}
        <div className={USER_MESSAGE_BUBBLE_CLASS}>
          {/* The space keeps the label a word of its own in WebKit, which runs
            a hidden span into the text after it; it is never drawn. */}
          {speakerLabel && (
            <>
              <span className={USER_MESSAGE_SPEAKER_CLASS}>
                {speakerLabel}
              </span>{" "}
            </>
          )}
          {children}
        </div>
      </div>
    );
  },
);
UserMessage.displayName = "UserMessage";

export { UserMessage };
