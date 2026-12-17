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
   * it follows to the end if the reader was within 16px of it, and leaves a
   * reader who has scrolled up exactly where they are, until they scroll
   * back down. A message the visitor sends (UserMessage) brings the thread
   * to its end wherever they were. Off, the thread never scrolls itself:
   * the product does.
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
 * while they are at the end, so scrolling up to read an earlier turn is not
 * undone by the next word of a reply. The visitor's own message is the
 * exception: UserMessage tells the thread it was added, and the thread goes
 * to its end.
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
    // Whatever the follow effect below set up; nothing while it is off.
    const toEnd = React.useRef<() => void>(() => {});
    const thread = React.useMemo<AIMessageListThread>(
      () => ({ toEnd: () => toEnd.current() }),
      [],
    );

    React.useEffect(() => {
      if (!followLatest) return;
      const node = inner.current;
      if (!node) return;

      // Decision 259: follow the thread's growth only while the reader is
      // at its end. Watch the subtree, not the child count: a streaming
      // turn grows its own text without adding one, and a reply below the
      // fold has not been delivered.
      //
      // "At the end" is judged from before the growth. By the time an
      // observer runs, the growth has already moved the end away from a
      // reader who was at it — 400px of reply at once leaves them 400 from
      // it. So the thread keeps its extent and window as last seen, and
      // asks where the reader is now against those: growth at the bottom
      // never moves scrollTop, so a reader at the end is still within
      // AT_END of the extent they were at.
      let seen = { extent: 0, window: 0 };
      const record = () => {
        seen = { extent: node.scrollHeight, window: node.clientHeight };
      };
      const follow = () => {
        node.scrollTop = node.scrollHeight;
        record();
      };
      const changed = () => {
        if (seen.extent - node.scrollTop - seen.window <= AT_END) follow();
        else record();
      };
      // It opens at its end.
      follow();
      toEnd.current = follow;
      // The reader moved: where they are is measured against the thread
      // as it is now.
      node.addEventListener("scroll", record, { passive: true });

      const mutations =
        typeof MutationObserver === "undefined"
          ? undefined
          : new MutationObserver(changed);
      mutations?.observe(node, {
        characterData: true,
        childList: true,
        subtree: true,
      });
      // Its own window shrinking (the on-screen keyboard opening under
      // AIInputBar, a panel resizing) moves the end away too: a reader at
      // it stays there.
      const resizes =
        typeof ResizeObserver === "undefined"
          ? undefined
          : new ResizeObserver(changed);
      resizes?.observe(node);
      return () => {
        toEnd.current = () => {};
        node.removeEventListener("scroll", record);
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
