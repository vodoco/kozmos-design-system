import React from "react";
import { useComposedRefs } from "@radix-ui/react-compose-refs";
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

/** A layout effect where there is a layout; on the server, an effect. */
const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * The visitor's turn. Filled and right-aligned against the assistant's
 * outlined, left-aligned bubble — Story 5 AC2 asks only that the two be
 * visually distinct, and side plus fill distinguishes them without relying on
 * colour alone.
 *
 * Added to an AIMessageList, it brings the thread to its end, however far up
 * the visitor had scrolled: the message they just sent is in view, and the
 * reply that follows it is followed (decision 259, answered by the owner 17
 * Dec 2026), or, where the end would put this message above the top, the
 * message 16 below the top (decision 262). Once, as it is added below the
 * turns that were there: a render of the same turns, scrolling past it,
 * older history inserted above, or a key changed where it was, does not.
 * While it is the visitor's lowest message and in view, the thread never
 * follows a reply so far that it goes above the top: a long reply is read
 * from this question, its start in view and the rest below the fold.
 * Nothing while the thread's `followLatest` is off, and nothing outside a
 * thread.
 */
const UserMessage = React.forwardRef<HTMLDivElement, UserMessageProps>(
  ({ className, children, speakerLabel = "You said", ...props }, ref) => {
    const thread = React.useContext(AIMessageListThreadContext);
    const own = React.useRef<HTMLDivElement | null>(null);
    const composed = useComposedRefs(ref, own);
    // The thread's value never changes, so this runs as the turn is added
    // and not again. The thread reads where the message is from its element
    // (decision 262), and forgets it as it leaves. A layout effect: the
    // thread judges whether it was added below its turns against where they
    // ended before this update, which its observers measure after it.
    useLayoutEffect(() => {
      const message = own.current;
      if (!thread || !message) return;
      return thread.sent(message);
    }, [thread]);
    return (
      <div
        className={cn(USER_MESSAGE_ROW_CLASS, className)}
        ref={composed}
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
