import React from "react";
import { cn } from "../../utils";
import { DensityScope } from "../../theme/DensityScope";
import {
  AIMessageListThreadContext,
  type AIMessageListThread,
} from "./thread-end";

export interface AIMessageListProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Names the thread for assistive technology. */
  label?: string;
  /**
   * Keep the newest turn in view while the reader is at the end. On by
   * default: as the thread grows, a turn added or a reply's words growing,
   * it follows to the end while the reader is there, within 16px of it, and
   * leaves a reader who has scrolled up, by any amount, exactly where they
   * are, until they scroll back down to it. A message the visitor sends
   * (UserMessage) brings the thread to its end wherever they were, or to the
   * message 16px below the top where the end would put it above, and while
   * that message is in view the thread follows a reply only until the
   * message reaches the top: a long reply is read from its question. Off,
   * the thread never scrolls itself: the product does.
   */
  followLatest?: boolean;
}

/**
 * How near the bottom the reader must be to be at the end, in px: the
 * thread's own bottom padding (`py-4`), so the last turn is wholly in view
 * (decision 259). SwiftUI's and Compose's threads use the same 16.
 */
const AT_END = 16;

/**
 * How far below the top of the view the visitor's lowest message stops as a
 * long reply is followed, in px: the thread's own top padding (`py-4`), so
 * the question sits where the first turn does (decision 262). SwiftUI's and
 * Compose's threads use the same 16.
 */
const SENT_TOP = 16;

/**
 * The thread's own bottom padding (`py-4`), in px: its turns end this far
 * above its scrollable extent, so a message added below them starts at that
 * extent (decision 262's sends).
 */
const END_PADDING = 16;

/**
 * The thread.
 *
 * `role="log"` with `aria-live="polite"` because turns arrive over time and
 * the visitor must hear them without losing their place — Story 5 AC2, and
 * Story 10 where a streamed acknowledgement is itself an arrival. Polite, not
 * assertive: an assistant reply never interrupts. The log says every turn
 * wherever the reader has scrolled: nothing it announces depends on the
 * scroll.
 *
 * It keeps the reader's place (decision 259): it follows its growth only
 * while they are at the end, so scrolling up to read an earlier turn, by any
 * amount, is not undone by the next word of a reply. The visitor's own
 * message is the exception: UserMessage tells the thread it was added, and
 * the thread goes to its end, or to the message 16 below the top, whichever
 * is higher up. While the visitor's lowest message is in view, following
 * never moves it above the top (decision 262): a long reply scrolls up as it
 * grows until its question reaches the top, then grows below the fold.
 */
const AIMessageList = React.forwardRef<HTMLDivElement, AIMessageListProps>(
  (
    {
      className,
      children,
      label = "Assistant conversation",
      followLatest = true,
      ...props
    },
    ref,
  ) => {
    const inner = React.useRef<HTMLDivElement | null>(null);
    // The visitor's messages in the thread, as each told it, and every one
    // that ever did: a message is judged a send once (decision 262).
    const messages = React.useRef(new Set<HTMLElement>());
    const known = React.useRef(new WeakSet<HTMLElement>());
    // What the follow effect below does with a new visitor's message;
    // nothing while it is off.
    const judge = React.useRef<(message: HTMLElement) => void>(() => {});
    const thread = React.useMemo<AIMessageListThread>(
      () => ({
        sent: (message) => {
          messages.current.add(message);
          if (!known.current.has(message)) {
            known.current.add(message);
            judge.current(message);
          }
          return () => {
            messages.current.delete(message);
          };
        },
      }),
      [],
    );

    React.useEffect(() => {
      if (!followLatest) return;
      const node = inner.current;
      if (!node) return;

      // Where an element's top is in the thread's content.
      const offset = (element: Element) =>
        element.getBoundingClientRect().top -
        node.getBoundingClientRect().top +
        node.scrollTop;
      // The visitor's lowest message still in the thread, the last in its
      // order, not the last added: older history inserted above does not
      // replace it, and if it is removed the one before it holds (decision
      // 262).
      const latest = () => {
        let top: number | null = null;
        for (const message of messages.current) {
          if (!node.contains(message)) continue;
          const at = offset(message);
          if (top === null || at >= top) top = at;
        }
        return top;
      };
      const bottom = () => node.scrollHeight - node.clientHeight;

      // Decision 259: follow the thread's growth only while the reader is
      // at its end. Watch the subtree, not the child count: a streaming
      // turn grows its own text without adding one, and a reply below the
      // fold has not been delivered.
      //
      // Whether the reader is at the end is kept, not measured as the thread
      // grows: by then the growth has moved the end away from a reader who
      // was at it — 400px of reply at once leaves them 400 from it. They
      // leave it the moment they scroll up, by any amount, from where they
      // were last measured: the thread's growth never moves the scroll
      // position, so a smaller one is theirs. They rejoin it when a scroll
      // that does not move up brings them within AT_END of the bottom.
      const seen = { top: 0, content: 0, window: 0, atEnd: true };
      const record = () => {
        seen.top = node.scrollTop;
        seen.content = node.scrollHeight;
        seen.window = node.clientHeight;
      };
      // A move up that ends at the very bottom is the thread clamping the
      // scroll as it shrank, not the reader.
      const movedUp = () =>
        node.scrollTop < seen.top - 0.5 && bottom() - node.scrollTop > 0.5;
      const settle = (to: number) => {
        node.scrollTop = to;
        seen.atEnd = bottom() - node.scrollTop <= AT_END;
        record();
      };
      // A send, and opening (decision 262): the end, or the visitor's
      // lowest message SENT_TOP below the top, whichever is higher up; a
      // message taller than the window lands with its top there. It may
      // move up: "never up" is following's rule.
      const land = () => {
        const sent = latest();
        settle(sent === null ? bottom() : Math.min(bottom(), sent - SENT_TOP));
      };
      // Following (decision 262): it stops where it would move the visitor's
      // lowest message from in view to above the top, less SENT_TOP. In view
      // is judged in the larger of the window before and after a resize, so
      // a window shrinking under a question in view holds it at the top too.
      // Out of view (above the top, where the reader put it; or no message),
      // decision 259 alone applies.
      const follow = () => {
        const sent = latest();
        const window = Math.max(seen.window, node.clientHeight);
        let to = bottom();
        if (
          sent !== null &&
          sent >= node.scrollTop &&
          sent < node.scrollTop + window
        )
          // Never up: a message already nearer the top than SENT_TOP stays.
          to = Math.min(to, Math.max(node.scrollTop, sent - SENT_TOP));
        settle(to);
      };
      const scrolled = () => {
        if (movedUp()) seen.atEnd = false;
        else if (bottom() - node.scrollTop <= AT_END) seen.atEnd = true;
        record();
      };
      const changed = () => {
        // A move up the scroll event has not reported yet.
        if (movedUp()) seen.atEnd = false;
        if (seen.atEnd) follow();
        else record();
      };
      // It opens where a send would take it: a panel reopened mid-reply is
      // read from its question too.
      land();
      // A visitor's message, added below where the turns ended before this
      // update, less the bottom padding, is sent; one inserted above them, or
      // mounted again where one was, is not.
      judge.current = (message) => {
        if (offset(message) >= seen.content - END_PADDING - 0.5) land();
      };
      node.addEventListener("scroll", scrolled, { passive: true });

      const mutations =
        typeof MutationObserver === "undefined"
          ? undefined
          : new MutationObserver(changed);
      mutations?.observe(node, {
        characterData: true,
        childList: true,
        subtree: true,
      });
      // Its own box shrinking (a product resizing its panel) moves the end
      // away too: a reader at it stays there, as far as decision 262 allows.
      const resizes =
        typeof ResizeObserver === "undefined"
          ? undefined
          : new ResizeObserver(changed);
      resizes?.observe(node);
      return () => {
        judge.current = () => {};
        node.removeEventListener("scroll", scrolled);
        mutations?.disconnect();
        resizes?.disconnect();
      };
      // Deliberately NOT keyed on children. The observers already see every
      // change, and children is a fresh value on every render — keeping it
      // here tore down and rebuilt a MutationObserver once per streamed
      // token, in the one component guaranteed to re-render on each of them.
    }, [followLatest]);

    return (
      // The SDK's touch geometry under any density (decision 89).
      <AIMessageListThreadContext.Provider value={thread}>
        <DensityScope density="touch" asChild>
          <div
            aria-live="polite"
            aria-label={label}
            className={cn(
              "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-4",
              className,
            )}
            ref={(node) => {
              inner.current = node;
              if (typeof ref === "function") ref(node);
              else if (ref) ref.current = node;
            }}
            role="log"
            {...props}
          >
            {children}
          </div>
        </DensityScope>
      </AIMessageListThreadContext.Provider>
    );
  },
);
AIMessageList.displayName = "AIMessageList";

export { AIMessageList };
