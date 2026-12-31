import React from "react";
import { useComposedRefs } from "@radix-ui/react-compose-refs";
import { ArrowDown } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import {
  AI_MESSAGE_LIST_CLASS,
  AI_MESSAGE_LIST_JUMP_CLASS,
  AI_MESSAGE_LIST_LOG_CLASS,
  aiMessageListThread,
  type AIMessageListJump,
} from "../../recipes/ai-message-list";
import { DensityScope } from "../../theme/DensityScope";
import { useAssistantDensity } from "../../theme/assistant-density";
import { FloatingActionButton } from "../FloatingActionButton/FloatingActionButton";
import { FLOATING_ACTION_BUTTON_PLUS_CLASS } from "../../recipes/floating-action-button";
import { USER_LEVEL_DOT_CLASS } from "../FloorSelector/user-level-dot";
import { AIMessageListThreadContext } from "./thread-end";

/**
 * `className` and `style` place the thread's box in the product's layout, as
 * they placed the list before decision 261: a height, a width, a position, a
 * grid cell, `hidden`. The scrolling log fills that box with its own fixed
 * classes, its 16px padding among them, so a padding class pads the box, not
 * the turns. `ref` and every other prop (`aria-*`, `tabIndex`, handlers) are
 * the log's.
 */
export interface AIMessageListProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Names the thread for assistive technology. */
  label?: string;
  /**
   * Keep the newest turn in view while the reader is at the end. On by
   * default: as the thread grows, a turn added or a turn growing however it
   * grows (a reply's words, an image loading in it, a font swapping, a class
   * changing), it follows to the end while the reader is there, within 16px
   * of it, and leaves a reader who has scrolled up, by any amount, exactly
   * where they are, until they scroll back down to it. A message the visitor sends
   * (UserMessage) brings the thread to its end wherever they were, or to the
   * message 16px below the top where the end would put it above, and while
   * that message is in view the thread follows a reply only until the
   * message reaches the top: a long reply is read from its question. Off,
   * the thread never scrolls itself: the product does.
   */
  followLatest?: boolean;
  /**
   * Float a "jump to latest" control over the thread's bottom whenever the
   * reader is more than 16px from its end (decision 261): the small
   * FloatingActionButton, neutral, with an arrow down. Activated, it scrolls
   * to the end (at once under reduced motion), aiming again at the end as
   * the thread grows on its way, and following resumes, no longer held at
   * the visitor's question until they send again; if it had focus, focus
   * goes to the thread. Once the last turn has grown or a turn has been
   * added below it, it carries a dot and says so. On by default, whatever
   * `followLatest` is; off for a product that draws its own.
   */
  jumpToLatest?: boolean;
  /** The jump control's name. "Jump to latest" by default. */
  jumpToLatestLabel?: string;
  /**
   * What the jump control says once something new has arrived below, read
   * as its description. "New messages below" by default.
   */
  newActivityLabel?: string;
}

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
      style,
      children,
      label = "Assistant conversation",
      followLatest = true,
      jumpToLatest = true,
      jumpToLatestLabel = "Jump to latest",
      newActivityLabel = "New messages below",
      ...props
    },
    ref,
  ) => {
    const density = useAssistantDensity();
    const inner = React.useRef<HTMLDivElement | null>(null);
    const composed = useComposedRefs(ref, inner);
    // Decision 261: whether the jump control shows, and with its dot; and
    // the control.
    const [jump, setJump] = React.useState<AIMessageListJump>(0);
    const control = React.useRef<HTMLButtonElement | null>(null);
    const newsId = React.useId();
    // How it keeps the reader's place (decisions 259, 261 and 262) is the
    // recipe's, which Vue's thread follows by too.
    const [thread] = React.useState(aiMessageListThread);

    React.useEffect(() => {
      if (inner.current)
        return thread.follow(
          inner.current,
          followLatest,
          () => control.current,
          setJump,
        );
      // Deliberately NOT keyed on children. The observers already see every
      // change, and children is a fresh value on every render — keeping it
      // here tore down and rebuilt a MutationObserver once per streamed
      // token, in the one component guaranteed to re-render on each of them.
    }, [followLatest, thread]);

    return (
      // The SDK's touch geometry under any density (decision 89), or its
      // panel's (GAP-500).
      <AIMessageListThreadContext.Provider value={thread}>
        {/* The thread's box: its place in the product's layout, which
          the product's className and style give it, and the jump control
          floats in (decision 261). The root, so the log and the control
          are both at the density. */}
        <DensityScope density={density} asChild>
          <div className={cn(AI_MESSAGE_LIST_CLASS, className)} style={style}>
            <div
              aria-live="polite"
              aria-label={label}
              className={AI_MESSAGE_LIST_LOG_CLASS}
              // Its height is the room its box gives it: a shell reading its
              // panel at its content's height holds it there and reads what
              // it hides, so its scroll never moves (AdaptiveMapShell).
              data-kozmos-fill-scroller=""
              ref={composed}
              role="log"
              // A Tab stop: a keyboard scrolls the thread from it, which may
              // hold no control. Where the jump control hands focus as it
              // goes (decision 261). A product's own tabIndex wins.
              tabIndex={0}
              {...props}
            >
              {children}
            </div>
            {jumpToLatest && jump ? (
              // Outside the log, so it is never announced as a turn: its name,
              // and the news as its description, are read when it is reached.
              // Centred 16 above the thread's bottom.
              <FloatingActionButton
                aria-describedby={newsId}
                aria-label={jumpToLatestLabel}
                className={AI_MESSAGE_LIST_JUMP_CLASS}
                onClick={thread.toLatest}
                ref={control}
                size="sm"
                type="button"
                variant="secondary"
              >
                <ArrowDown className={FLOATING_ACTION_BUTTON_PLUS_CLASS} />
                {jump > 1 ? (
                  // FloorSelector's dot (decision 38): the theme's primary with
                  // a halo of the surface, at the top end corner.
                  <span aria-hidden="true" className={USER_LEVEL_DOT_CLASS} />
                ) : null}
                <span hidden id={newsId}>
                  {jump > 1 ? newActivityLabel : null}
                </span>
              </FloatingActionButton>
            ) : null}
          </div>
        </DensityScope>
      </AIMessageListThreadContext.Provider>
    );
  },
);
AIMessageList.displayName = "AIMessageList";

export { AIMessageList };
